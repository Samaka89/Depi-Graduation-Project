export function isServerMailerEnabled() {
  return Boolean(
    process.env.EMAILJS_SERVICE_ID &&
      process.env.EMAILJS_TEMPLATE_ID &&
      process.env.EMAILJS_PUBLIC_KEY &&
      process.env.EMAILJS_PRIVATE_KEY
  );
}

export async function sendServerAuthEmail({
  toEmail,
  toName,
  verifyCode = "",
  resetLink = "",
  message,
  customTemplate = "",
}) {
  if (!isServerMailerEnabled()) return false;

  const templateId = customTemplate || process.env.EMAILJS_TEMPLATE_ID;
  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: process.env.EMAILJS_SERVICE_ID,
      template_id: templateId,
      user_id: process.env.EMAILJS_PUBLIC_KEY,
      accessToken: process.env.EMAILJS_PRIVATE_KEY,
      template_params: {
        to_email: toEmail,
        email: toEmail,
        to_name: toName,
        passcode: verifyCode || resetLink,
        verify_code: verifyCode,
        time: new Date(Date.now() + 15 * 60 * 1000).toLocaleString("en-US", {
          timeZone: "Africa/Cairo",
        }),
        reset_link: resetLink,
        message,
      },
    }),
  });

  if (!res.ok) {
    const details = await res.text().catch(() => "");
    throw new Error(details || `EmailJS server send failed (${res.status})`);
  }

  return true;
}
