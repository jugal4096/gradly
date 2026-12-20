interface BrevoEmailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Sends transactional mail through Brevo's HTTPS API.
 * HTTPS works on Render's Free plan, where direct SMTP ports are restricted.
 */
export async function sendBrevoTransactionalEmail(input: BrevoEmailInput) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_FROM_EMAIL;
  const senderName = process.env.BREVO_FROM_NAME || "Gradly";

  if (!apiKey || !senderEmail) {
    throw new Error("Brevo email delivery is not configured. Set BREVO_API_KEY and BREVO_FROM_EMAIL.");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: input.to }],
      subject: input.subject,
      textContent: input.text,
      htmlContent: input.html,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    console.error("[BrevoEmail] Transactional email request failed:", response.status, details);
    throw new Error(`Brevo could not send the email (HTTP ${response.status}). Check the Brevo API key, sender verification and account status.`);
  }
}
