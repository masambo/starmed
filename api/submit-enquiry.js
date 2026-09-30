const { Resend } = require("resend");

// Routing is controlled on the server; a visitor cannot choose an email recipient.
const routes = {
  appointment: { to: "info@starmednamibia.com", title: "Appointment Request" },
  corporate: {
    to: "info@starmednamibia.com",
    title: "Corporate Quote Request",
  },
  uluntu: { to: "info@starmednamibia.com", title: "Uluntu Enquiry" },
  aesthetic: {
    to: "info@starmednamibia.com",
    title: "Aesthetic Consultation Request",
  },
};
const escapeHtml = (value) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  let data;
  try {
    data = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: "Invalid request" });
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    return res.status(400).json({ error: "Invalid request" });
  const route = Object.hasOwn(routes, data.enquiry_type)
    ? routes[data.enquiry_type]
    : null;
  if (!route)
    return res.status(400).json({ error: "Choose a valid enquiry type" });
  if (data.website) return res.status(400).json({ error: "Invalid request" });
  const limits = {
    name: 120,
    surname: 120,
    email: 254,
    phone: 40,
    company: 160,
    employees: 7,
    service: 160,
    message: 3000,
    medical_aid: 160,
    first_visit: 3,
  };
  const fields = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = data[key] ?? "";
    if (typeof value !== "string" || value.length > max)
      return res.status(400).json({ error: "Please check your details" });
    fields[key] = value.trim();
  }
  if (
    !fields.name ||
    !fields.surname ||
    !emailPattern.test(fields.email) ||
    /[\r\n]/.test(fields.email) ||
    !fields.phone ||
    !fields.message ||
    data.consent !== "yes"
  ) {
    return res
      .status(400)
      .json({ error: "Please complete the required fields and consent" });
  }
  if (data.enquiry_type === "corporate" && !fields.company)
    return res.status(400).json({ error: "Company name is required" });
  const isAppointment = ['appointment', 'aesthetic'].includes(data.enquiry_type);
  if (isAppointment && !['yes', 'no'].includes(fields.first_visit))
    return res.status(400).json({ error: 'Please tell us whether this is your first visit' });
  if (!isAppointment) {
    fields.medical_aid = '';
    fields.first_visit = '';
  }
  if (data.enquiry_type !== 'corporate') {
    fields.company = '';
    fields.employees = '';
  }
  if (fields.employees && !/^[1-9]\d{0,6}$/.test(fields.employees))
    return res.status(400).json({ error: "Please check the employee count" });
  if (!process.env.RESEND_API_KEY)
    return res
      .status(503)
      .json({ error: "Email service is temporarily unavailable" });
  const labels = {
    name: "Name",
    surname: "Surname",
    email: "Email",
    phone: "Phone",
    company: "Company",
    employees: "Number of employees",
    service: "Service of interest",
    message: "Message",
    medical_aid: "Medical aid",
    first_visit: "First visit",
  };
  const entries = Object.entries(fields).filter(([, value]) => value);
  const text = [
    route.title,
    ...entries.map(([key, value]) => `${labels[key]}: ${value}`),
    "Consent: agreed to be contacted about this enquiry",
    "Website: https://starmednamibia.com",
  ].join("\n\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:640px;color:#23384d"><h1 style="background:#00478f;color:white;padding:24px;border-radius:12px">${route.title}</h1>${entries.map(([key, value]) => `<p><strong>${labels[key]}</strong><br>${escapeHtml(value).replace(/\n/g, "<br>")}</p>`).join("")}<p>Consent: agreed to be contacted about this enquiry.</p><p>Sent from <a href="https://starmednamibia.com">starmednamibia.com</a></p></div>`;
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: "Star Medical Forms <forms@forms.starmednamibia.com>",
      to: [route.to],
      replyTo: fields.email,
      subject: route.title,
      html,
      text,
    });
    if (result.error || !result.data?.id)
      return res
        .status(502)
        .json({ error: "Unable to send enquiry. Please try again." });
    return res.status(200).json({ success: true });
  } catch {
    return res
      .status(502)
      .json({ error: "Unable to send enquiry. Please try again." });
  }
};
