/* Request a Demo form: what it offers and where it sends.

   The site is static, so it does not send email itself. The form sends the
   request to EmailJS (emailjs.com), which emails it through the mailbox
   connected in the EmailJS dashboard. No server or SMTP settings here.

   Who receives it (To and Bcc) is set in the EmailJS template, not in this
   file: anything here ships to every visitor's browser, and a recipient sent
   from the page could be swapped by anyone, turning the form into a free mail
   relay. Changing the recipients is an edit to the template in the EmailJS
   dashboard and needs no redeploy.

   The three ids below come from the EmailJS dashboard. They are meant to be
   public. Until they are filled in, the form says requests cannot be sent. */

export const EMAILJS = {
  serviceId: "service_7y1a0bm", // Email Services → the connected mailbox, e.g. "service_abc123"
  templateId: "template_ze0fnq6", // Email Templates → the demo request template, e.g. "template_xyz789"
  publicKey: "f6B5XZ-pLQ_Z0GcnF", // Account → General → Public Key
};

export const EMAILJS_SEND_URL = "https://api.emailjs.com/api/v1.0/email/send";

// The solutions a demo can be requested for. `pages` are the product page ids
// (see PRODUCT_SLUGS in App.jsx) that preselect the option when the form is
// opened from that page.
export const DEMO_SOLUTIONS = [
  { value: "AIO AI Buddy", label: "AIO AI Buddy", pages: [4] },
  { value: "AIO Insight", label: "AIO Insight", pages: [15, 16, 20] },
];

export const solutionForPage = (pageId) =>
  DEMO_SOLUTIONS.find((solution) => solution.pages.includes(pageId))?.value ?? "";
