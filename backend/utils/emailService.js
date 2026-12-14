const nodemailer = require('nodemailer');

let cachedTransporter = null;

/**
 * Returns true only when optional email notifications are explicitly enabled and SMTP credentials exist.
 */
const isEmailEnabled = () => {
  return (
    process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true' &&
    Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
  );
};

const getTransporter = () => {
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
};

/**
 * Sends an email notification if enabled via env flag. Fails silently with warning so API flow is never blocked.
 */
const sendEmailNotification = async ({ to, subject, text, html }) => {
  if (!isEmailEnabled() || !to) return false;

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'Bengaluru Civic Connect <noreply@bengalurucivicconnect.in>',
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`,
    });
    return true;
  } catch (err) {
    console.warn('Email notification failed:', err.message);
    return false;
  }
};

module.exports = {
  isEmailEnabled,
  sendEmailNotification,
};

