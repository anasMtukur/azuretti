import nodemailer from "nodemailer";

const APP_URL  = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const FROM     = process.env.EMAIL_FROM ?? "noreply@azuretti.com";

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST,
  port:   Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === "true",   // true for port 465, false for 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendIntakeRequestEmail(opts: {
  to: string[];
  requestRef: string;
  requesterName: string;
  summary: string;
  url: string;
}) {
  if (!opts.to.length) return;
  await transporter.sendMail({
    from:    `"Azuretti" <${FROM}>`,
    bcc:     opts.to,
    subject: `New intake request ${opts.requestRef}`,
    text:
      `${opts.requesterName} has submitted an intake request (${opts.requestRef}).\n\n` +
      `${opts.summary}\n\nReview it here: ${opts.url}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
        <div style="background:#1c7d4a;color:#fff;padding:20px 28px;font-weight:700;font-size:18px">Azuretti</div>
        <div style="padding:28px">
          <p style="margin:0 0 8px;font-size:18px;font-weight:700;color:#111827">New intake request</p>
          <p style="margin:0 0 16px;color:#6b7280;font-size:14px">
            <strong>${opts.requesterName}</strong> submitted <strong>${opts.requestRef}</strong>.
          </p>
          <pre style="background:#f9fafb;border-radius:8px;padding:12px;font-size:13px;white-space:pre-wrap;margin:0 0 20px">${opts.summary}</pre>
          <a href="${opts.url}" style="display:inline-block;background:#1c7d4a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px">Review request</a>
        </div>
      </div>`,
  });
}