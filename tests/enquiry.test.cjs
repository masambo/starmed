const { test } = require("node:test");
const assert = require("node:assert/strict");
const resendPath = require.resolve("resend");
let sent = [];
let sendResult = { data: { id: "test-email" }, error: null };
require.cache[resendPath] = {
  id: resendPath,
  filename: resendPath,
  loaded: true,
  exports: {
    Resend: class {
      constructor() {
        this.emails = {
          send: async (message) => {
            sent.push(message);
            return sendResult;
          },
        };
      }
    },
  },
};
const handler = require("../api/submit-enquiry");
const retiredHandler = require("../api/submit-uluntu");
const originalKey = process.env.RESEND_API_KEY;
process.env.RESEND_API_KEY = "test-only";
process.on("exit", () => {
  if (originalKey === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = originalKey;
});
const valid = {
  enquiry_type: "corporate",
  name: "Test Person",
  surname: "Example",
  phone: "081 000 0000",
  email: "test@example.com",
  company: "Example Company",
  employees: "12",
  message: "Please quote for workplace assessments.",
  consent: "yes",
  first_visit: "yes",
};
async function request(body = valid, method = "POST", endpoint = handler) {
  const response = {
    code: 200,
    headers: {},
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  await endpoint({ method, body }, response);
  return response;
}
test("each enquiry is delivered only to its configured team with a reply address", async () => {
  for (const [enquiry_type, to] of [
    ["appointment", "info@starmednamibia.com"],
    ["corporate", "info@starmednamibia.com"],
    ["uluntu", "info@starmednamibia.com"],
    ["aesthetic", "info@starmednamibia.com"],
  ]) {
    const response = await request({
      ...valid,
      enquiry_type,
      to: "attacker@example.com",
    });
    assert.equal(response.code, 200);
    assert.deepEqual(sent.at(-1).to, [to]);
    assert.equal(sent.at(-1).replyTo, valid.email);
    assert.ok(sent.at(-1).text.includes("https://starmednamibia.com"));
    assert.equal(sent.at(-1).subject, { appointment: 'Appointment Request', corporate: 'Corporate Quote Request', uluntu: 'Uluntu Enquiry', aesthetic: 'Aesthetic Consultation Request' }[enquiry_type]);
  }
});
test("invalid inputs never send email", async () => {
  const count = sent.length;
  const inputs = [
    null,
    "invalid json",
    [],
    {},
    { ...valid, enquiry_type: "__proto__" },
    { ...valid, enquiry_type: "unknown" },
    { ...valid, name: "" },
    { ...valid, surname: "" },
    { ...valid, enquiry_type: 'appointment', first_visit: '' },
    { ...valid, enquiry_type: 'aesthetic', first_visit: 'invalid' },
    { ...valid, email: "bad" },
    { ...valid, email: "x@example.com\nBcc:x@example.com" },
    { ...valid, company: "" },
    { ...valid, message: "x".repeat(3001) },
    { ...valid, message: {} },
    { ...valid, consent: "" },
    { ...valid, website: "spam" },
    { ...valid, employees: "-1" },
  ];
  for (const input of inputs) assert.equal((await request(input)).code, 400);
  assert.equal(sent.length, count);
  const response = await request(valid, "GET");
  assert.equal(response.code, 405);
  assert.equal(response.headers.Allow, "POST");
});
test("untrusted email content is escaped and cannot alter the subject", async () => {
  await request({
    ...valid,
    name: "<img src=x onerror=alert(1)>",
    message: "<script>alert(1)</script>\nDetails",
  });
  const message = sent.at(-1);
  assert.ok(!message.html.includes("<script>"));
  assert.ok(!message.html.includes("<img"));
  assert.ok(message.html.includes("&lt;script&gt;"));
  assert.equal(message.subject, "Corporate Quote Request");
});
test("delivery failures never report success", async () => {
  sendResult = { error: { message: "provider failure" } };
  assert.equal((await request()).code, 502);
  sendResult = { data: null, error: null };
  assert.equal((await request()).code, 502);
  sendResult = { data: { id: "test-email" }, error: null };
  delete process.env.RESEND_API_KEY;
  assert.equal((await request()).code, 503);
  process.env.RESEND_API_KEY = "test-only";
});
test("old subscription submissions are retired", async () => {
  const response = await request(valid, "POST", retiredHandler);
  assert.equal(response.code, 410);
  assert.equal(
    response.body.url,
    "https://starmednamibia.com/?enquiry=uluntu#contact",
  );
});
test('only fields relevant to the chosen request are included in email', async () => {
  await request({ ...valid, enquiry_type: 'uluntu', medical_aid: 'Private medical aid', company: 'Old company value' });
  assert.ok(!sent.at(-1).text.includes('Private medical aid'));
  assert.ok(!sent.at(-1).text.includes('Old company value'));
  await request({ ...valid, enquiry_type: 'appointment', company: '', medical_aid: 'Medical aid test' });
  assert.ok(sent.at(-1).text.includes('Medical aid test'));
  assert.ok(sent.at(-1).text.includes('First visit: yes'));
  await request({ ...valid, first_visit: '', medical_aid: 'Do not include' });
  assert.ok(sent.at(-1).text.includes('Example Company'));
  assert.ok(!sent.at(-1).text.includes('Do not include'));
});
