
"use client";

import type { FormEvent } from "react";

export default function ContactForm() {
 
function handleSubmit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();

  const form = e.currentTarget;
  const data = new FormData(form);

  const whatsappMessage = [
    "Hello Pickle Fusion!",
    "",
    `Name: ${data.get("Name")}`,
    `Email: ${data.get("Email")}`,
    `Phone: ${data.get("Phone") || "Not provided"}`,
    `Subject: ${data.get("Subject")}`,
    "",
    `Message: ${data.get("Message")}`,
  ].join("\n");

  const whatsappUrl =
    `https://wa.me/918885851441?text=${encodeURIComponent(whatsappMessage)}`;

  // Reset all form fields
  form.reset();

  // Open WhatsApp with the submitted details
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
}


  return (
    <form className="contact-message-form" onSubmit={handleSubmit}>
      <div className="contact-form-row">
        <label>
          Full Name <b>*</b>
          <input name="Name" placeholder="Your name" autoComplete="name" required />
        </label>

        <label>
          Email Address <b>*</b>
          <input
            type="email"
            name="Email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </label>
      </div>

      <label>
        Phone Number
        <input name="Phone" type="tel" placeholder="+91 Your phone number" />
      </label>

      <label>
        Subject <b>*</b>
        <select name="Subject" defaultValue="" required>
          <option value="" disabled>Select a topic</option>
          <option value="Order enquiry">Order enquiry</option>
          <option value="Product information">Product information</option>
          <option value="Shipping and delivery">Shipping and delivery</option>
          <option value="Returns and refunds">Returns and refunds</option>
          <option value="Feedback">Feedback</option>
          <option value="Other">Other</option>
        </select>
      </label>

      <label>
        Message <b>*</b>
        <textarea
          name="Message"
          placeholder="How can we help you?"
          rows={4}
          required
        />
      </label>

      <div className="contact-form-footer">
        <button className="button primary" type="submit">
          Send Message <span>→</span>
        </button>

        <p>
          Usually replies within a few hours
          <br />
          during business hours.
        </p>
      </div>
    </form>
  );
}
