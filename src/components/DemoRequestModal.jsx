import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, CheckCircle2, Loader2, X } from "lucide-react";
import SolutionSelect from "./SolutionSelect";
import HoldToCancelButton from "./HoldToCancelButton";
import { DEMO_SOLUTIONS, EMAILJS, EMAILJS_SEND_URL } from "../config/demoRequest";

/* The Request a Demo form, opened by every Request a Demo button.

   Every field is required. Errors show once a field has been left, or for
   every field at once on a submit attempt, which also moves focus to the
   first field that needs fixing.

   Two ways out while filling it in: the X in the top-right corner, which
   closes at once, and holding Cancel. Escape and a click on the backdrop
   do nothing until the request is sent, so a stray key or click never
   loses a half-written request.

   Submit sends the request straight from the page through EmailJS (see
   src/config/demoRequest.js); the visitor needs no email app. Who receives
   it is set in the EmailJS template.

   No backdrop-filter blur anywhere here: the page behind keeps animating
   (sparkles, stars, videos), and a blur over it has to be redrawn every
   frame, which made typing and the Cancel fill stutter. The background
   animations are also paused while the form is open (see index.css and
   SparkleField.jsx, keyed on <html data-demo-form>). */

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;
const NAME_MAX = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FIELD_ORDER = ["name", "email", "solution", "message"];

function validate(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const message = values.message.trim();

  if (!name) errors.name = "Please enter your name.";
  else if (name.length > NAME_MAX) errors.name = `Please keep your name under ${NAME_MAX} characters.`;

  if (!email) errors.email = "Please enter your email address.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Please enter a valid email address, like name@company.com.";

  if (!values.solution) errors.solution = "Please choose a solution.";

  if (!message) errors.message = "Please tell us what you'd like to see in the demo.";
  else if (message.length < MESSAGE_MIN)
    errors.message = `Please write a little more (at least ${MESSAGE_MIN} characters).`;
  else if (message.length > MESSAGE_MAX)
    errors.message = `Please keep it under ${MESSAGE_MAX} characters.`;

  return errors;
}

const SEND_TIMEOUT_MS = 15000;

// The message for the HTML email: escaped, so nothing typed can add markup,
// with its line breaks kept as <br>. The template inserts it unescaped with
// {{{message_html}}}; every other variable stays escaped ({{...}}).
const messageHtml = (message) =>
  message
    .trim()
    .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
    .replace(/\r?\n/g, "<br>");

async function sendRequest(values) {
  if (!EMAILJS.serviceId || !EMAILJS.templateId || !EMAILJS.publicKey) {
    console.warn("Request a Demo: fill in EMAILJS in src/config/demoRequest.js to send requests.");
    throw Object.assign(new Error("not-configured"), { notConfigured: true });
  }

  const response = await fetch(EMAILJS_SEND_URL, {
    method: "POST",
    signal: AbortSignal.timeout?.(SEND_TIMEOUT_MS),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS.serviceId,
      template_id: EMAILJS.templateId,
      user_id: EMAILJS.publicKey,
      // The template's {{variables}}. Recipients are not among them: they
      // are fixed in the template.
      template_params: {
        from_name: values.name.trim(),
        reply_to: values.email.trim(),
        solution: values.solution,
        message: values.message.trim(),
        message_html: messageHtml(values.message),
        page_url: window.location.href,
        submitted_at: new Date().toLocaleString("en-MY", {
          timeZone: "Asia/Kuala_Lumpur",
          dateStyle: "medium",
          timeStyle: "short",
        }),
      },
    }),
  });
  if (!response.ok) {
    const error = new Error(`EmailJS ${response.status}: ${await response.text()}`);
    error.status = response.status;
    throw error;
  }
}

export default function DemoRequestModal({ initialSolution = "", onClose }) {
  const [values, setValues] = useState({
    name: "",
    email: "",
    solution: initialSolution,
    message: "",
    website: "", // honeypot: hidden from people, filled in by bots
  });
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState("editing"); // editing | sending | sent
  const [sendError, setSendError] = useState("");
  const dialogRef = useRef(null);
  const fieldRefs = {
    name: useRef(null),
    email: useRef(null),
    solution: useRef(null),
    message: useRef(null),
  };
  const ids = useId();
  const fieldId = (name) => `${ids}-${name}`;

  const errors = validate(values);
  const showError = (name) => touched[name] && errors[name];
  const sent = status === "sent";

  // Focus the first field (with a mouse only: on a phone that would throw
  // the keyboard up over the form before it has been read), hide the chat
  // launcher (it sits above every dialog), and keep the page behind from
  // scrolling.
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) fieldRefs.name.current?.focus();
    else dialogRef.current?.focus();
    const root = document.documentElement;
    root.setAttribute("data-demo-form", "open");
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      root.removeAttribute("data-demo-form");
      document.body.style.overflow = overflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep Tab inside the dialog, and let Escape close it only once it is sent.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && sent) {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [
        ...dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled])'
        ),
      ];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sent, onClose]);

  const setField = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setSendError("");
  };
  const touch = (name) => setTouched((current) => ({ ...current, [name]: true }));

  const onSubmit = async (event) => {
    event.preventDefault();
    if (status === "sending") return;

    setTouched({ name: true, email: true, solution: true, message: true });
    const firstInvalid = FIELD_ORDER.find((name) => errors[name]);
    if (firstInvalid) {
      fieldRefs[firstInvalid].current?.focus();
      return;
    }

    // A bot filled in the hidden field: act as if it worked, send nothing.
    if (values.website) {
      setStatus("sent");
      return;
    }

    setStatus("sending");
    setSendError("");
    try {
      await sendRequest(values);
      setStatus("sent");
    } catch (error) {
      if (!error.notConfigured) console.error(error);
      setStatus("editing");
      setSendError(
        error.notConfigured
          ? "Demo requests can't be sent yet: the email service isn't set up."
          : error.status === 429
            ? "Too many requests right now. Please wait a minute and try again."
            : "Sorry, your request couldn't be sent. Please check your connection and try again."
      );
    }
  };

  const describedBy = (name, extra) =>
    [showError(name) ? `${fieldId(name)}-error` : null, extra].filter(Boolean).join(" ") || undefined;

  const errorText = (name) =>
    showError(name) ? (
      <p id={`${fieldId(name)}-error`} className="demo-error mt-1.5 text-xs sm:text-sm">
        {errors[name]}
      </p>
    ) : null;

  const labelClass = "mb-1.5 block text-sm font-medium text-white";
  const firstName = values.name.trim().split(/\s+/)[0];

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/80"
      onClick={sent ? onClose : undefined}
    >
      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${ids}-title`}
          aria-describedby={`${ids}-intro`}
          tabIndex={-1}
          onClick={(event) => event.stopPropagation()}
          className="relative w-full max-w-xl rounded-2xl outline-none border border-white/10 bg-[#0a0f1a]/95 p-6 text-white shadow-[0_10px_40px_rgba(0,0,0,0.5)] sm:p-8"
        >
          {sent ? (
            <div className="py-6 text-center" role="status">
              <CheckCircle2 aria-hidden="true" className="mx-auto h-14 w-14 text-green-500" />
              <h2 id={`${ids}-title`} className="mt-4 text-2xl font-bold sm:text-3xl">
                Thank you{firstName ? `, ${firstName}` : ""}!
              </h2>
              <p id={`${ids}-intro`} className="mx-auto mt-3 max-w-md text-sm text-gray-400 sm:text-base">
                Your demo request for {values.solution} is in. We'll get back to you at{" "}
                <span className="text-white">{values.email.trim()}</span>.
              </p>
              <button
                type="button"
                autoFocus
                onClick={onClose}
                className="mt-8 inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-green-500 px-5 py-2.5 text-sm font-medium text-black transition-colors duration-300 hover:bg-green-400 sm:text-base"
              >
                Close
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={onSubmit}>
              {/* pr-10 keeps the title clear of the X. */}
              <h2 id={`${ids}-title`} className="pr-10 text-2xl font-bold tracking-[-0.003em] sm:text-3xl">
                Request a Demo
              </h2>
              <p id={`${ids}-intro`} className="mt-2 text-sm text-gray-400 sm:text-base">
                Tell us which solution you'd like to see and what matters to you, and we'll arrange
                a demo. All fields are required.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label htmlFor={fieldId("name")} className={labelClass}>
                    Name
                  </label>
                  <input
                    ref={fieldRefs.name}
                    id={fieldId("name")}
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={NAME_MAX + 20}
                    placeholder="Your full name"
                    value={values.name}
                    onChange={(event) => setField("name", event.target.value)}
                    onBlur={() => touch("name")}
                    aria-invalid={showError("name") ? true : undefined}
                    aria-describedby={describedBy("name")}
                    className={`demo-field block ${showError("name") ? "demo-field-invalid" : ""}`}
                  />
                  {errorText("name")}
                </div>

                <div>
                  <label htmlFor={fieldId("email")} className={labelClass}>
                    Email
                  </label>
                  <input
                    ref={fieldRefs.email}
                    id={fieldId("email")}
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="name@company.com"
                    value={values.email}
                    onChange={(event) => setField("email", event.target.value)}
                    onBlur={() => touch("email")}
                    aria-invalid={showError("email") ? true : undefined}
                    aria-describedby={describedBy("email")}
                    className={`demo-field block ${showError("email") ? "demo-field-invalid" : ""}`}
                  />
                  {errorText("email")}
                </div>

                <div>
                  {/* The drop-down is a button, so a click on this label would
                      not reach it without the explicit focus. */}
                  <label
                    htmlFor={fieldId("solution")}
                    className={labelClass}
                    onClick={() => fieldRefs.solution.current?.focus()}
                  >
                    Solution
                  </label>
                  <SolutionSelect
                    ref={fieldRefs.solution}
                    id={fieldId("solution")}
                    value={values.solution}
                    options={DEMO_SOLUTIONS}
                    placeholder="Choose a solution"
                    onChange={(value) => {
                      setField("solution", value);
                      touch("solution");
                    }}
                    onBlur={() => touch("solution")}
                    invalid={Boolean(showError("solution"))}
                    describedBy={describedBy("solution")}
                  />
                  {errorText("solution")}
                </div>

                <div>
                  <label htmlFor={fieldId("message")} className={labelClass}>
                    Message
                  </label>
                  <textarea
                    ref={fieldRefs.message}
                    id={fieldId("message")}
                    name="message"
                    rows={5}
                    placeholder="What would you like the demo to cover? For example, your team, the work you'd like to speed up, or questions you have."
                    value={values.message}
                    onChange={(event) => setField("message", event.target.value)}
                    onBlur={() => touch("message")}
                    aria-invalid={showError("message") ? true : undefined}
                    aria-describedby={describedBy("message", `${fieldId("message")}-count`)}
                    className={`demo-field block resize-y min-h-[8rem] ${
                      showError("message") ? "demo-field-invalid" : ""
                    }`}
                  />
                  <div className="flex items-start justify-between gap-4">
                    <div>{errorText("message")}</div>
                    <p
                      id={`${fieldId("message")}-count`}
                      className={`mt-1.5 shrink-0 text-xs ${
                        values.message.trim().length > MESSAGE_MAX ? "demo-error" : "text-gray-400"
                      }`}
                    >
                      {values.message.trim().length}/{MESSAGE_MAX}
                    </p>
                  </div>
                </div>

                {/* Honeypot. Off screen rather than display:none, which some
                    bots skip. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor={fieldId("website")}>Website</label>
                  <input
                    id={fieldId("website")}
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.website}
                    onChange={(event) => setField("website", event.target.value)}
                  />
                </div>
              </div>

              {sendError && (
                <p role="alert" className="demo-error demo-alert mt-6 rounded-lg px-4 py-3 text-sm">
                  {sendError}
                </p>
              )}

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end sm:gap-4">
                <HoldToCancelButton onComplete={onClose} />
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-green-500 px-5 py-2.5 text-sm font-medium text-black transition-colors duration-300 hover:bg-green-400 disabled:cursor-wait disabled:opacity-70 sm:text-base"
                >
                  {status === "sending" ? (
                    <>
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin sm:h-5 sm:w-5" />
                      Sending…
                    </>
                  ) : (
                    <>
                      Submit Request
                      <ArrowUpRight aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Last in the markup so Tab reaches it after the form, though it
              sits in the corner. */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors duration-200 hover:bg-white/5 hover:text-white sm:right-4 sm:top-4"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
