export {};

document
  .querySelectorAll<HTMLFormElement>("[data-enquiry-form]")
  .forEach((form) => {
    const button = form.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;
    const status = form.querySelector<HTMLElement>("[data-enquiry-status]")!;
    const typeSelect = form.querySelector<HTMLSelectElement>('[name="enquiry_type"]')!;
    const requestTypes: Record<string, { button: string; success: string }> = {
      appointment: { button: 'Request Appointment', success: 'Thank you. Your appointment request has been sent. Our team will contact you to confirm your booking.' },
      corporate: { button: 'Request a Corporate Quote', success: 'Thank you. Your corporate quote request has been sent. Our team will contact you about your requirements.' },
      uluntu: { button: 'Send Uluntu Enquiry', success: 'Thank you. Your Uluntu enquiry has been sent. Our team will contact you to help you access care.' },
      aesthetic: { button: 'Request Aesthetic Consultation', success: 'Thank you. Your aesthetic consultation request has been sent. Our team will contact you to confirm your booking.' },
    };
    const updateFields = (): void => {
      form.querySelectorAll<HTMLFieldSetElement>('[data-request-fields]').forEach(group => {
        const visible = group.dataset.requestFields!.split(' ').includes(typeSelect.value);
        group.hidden = !visible;
        group.disabled = !visible;
      });
      button.textContent = requestTypes[typeSelect.value]?.button || 'Send Request';
    };
    const requestedType = new URLSearchParams(window.location.search).get('enquiry');
    if (requestedType && Object.prototype.hasOwnProperty.call(requestTypes, requestedType)) typeSelect.value = requestedType;
    updateFields();
    typeSelect.addEventListener('change', () => {
      status.textContent = '';
      updateFields();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity() || button.disabled) return;
      const label = button.textContent;
      const requestType = typeSelect.value;
      const payload = Object.fromEntries(new FormData(form));
      button.disabled = true;
      button.textContent = "Sending…";
      form.setAttribute("aria-busy", "true");
      form.inert = true;
      status.textContent = "";
      try {
        const response = await fetch("/api/submit-enquiry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!response.ok || result.success !== true)
          throw new Error("Submission failed");
        status.dataset.state = "success";
        status.textContent =
          requestTypes[requestType]?.success ||
          "Thank you. Your request has been sent. Our team will contact you.";
        form.reset();
        typeSelect.value = requestType;
        updateFields();
      } catch {
        status.dataset.state = "error";
        status.textContent = `We could not send your enquiry. Your details are still here; please try again or email ${form.dataset.contactEmail}.`;
      } finally {
        button.disabled = false;
        button.textContent = label;
        form.removeAttribute("aria-busy");
        form.inert = false;
      }
    });
  });
