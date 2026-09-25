import nodemailer, { type Transporter } from "nodemailer";

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
}

let transporter: Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST) return null;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });
  return transporter;
}

/**
 * Sends a real email when SMTP_HOST is configured (see .env.example). Without it,
 * falls back to logging the email to the server console - this keeps the password
 * reset flow fully functional and testable in local development without requiring
 * a live email provider, while never pretending an email was actually delivered.
 */
export async function sendEmail({ to, subject, text, html }: SendEmailInput): Promise<{ delivered: boolean }> {
  const client = getTransporter();

  if (!client) {
    console.log(
      `[email:dev-fallback] SMTP_HOST is not configured - logging email instead of sending.\nTo: ${to}\nSubject: ${subject}\n\n${text}`
    );
    return { delivered: false };
  }

  await client.sendMail({
    from: process.env.EMAIL_FROM ?? "Fitness Gym Companion <no-reply@fitnessgymcompanion.dev>",
    to,
    subject,
    text,
    html,
  });
  return { delivered: true };
}
