import nodemailer from "nodemailer";

// SMTP transporter - works with Mailtrap, SendGrid, Gmail, or any SMTP server

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT || 587,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

const sendEmail = async (to, subject, html) => {
  await transporter.sendMail({
    from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
    to,
    subject,
    html,
  });
};

const sendVerificationEmail = async (email, token) => {
  const verificationLink = `${process.env.CLIENT_URL}/api/auth/verify-email/${token}`;
  const subject = "Verify Your Email Address";
  const html = `
        <p>Please click the link below to verify your email address:</p>
        <a href="${verificationLink}">Verify Email</a>
    `;
  await sendEmail(email, subject, html);
};

const sendPasswordResetEmail = async (email, token) => {
  const html = `
    <p>Your password reset token:</p>
    <p><strong>${token}</strong></p>
    <p>Use this token in the request: PUT /api/auth/reset-password/${token}</p>
  `;
  await sendEmail(email, "Reset Your Password", html);
};

const sendOrderConfirmationEmail = async (email, orderDetails) => {
  const subject = "Your Order Confirmation";
  const html = `
        <h1>Thank you for your order!</h1>
        <p>Your order has been received and is being processed.</p>
        <h2>Order Details:</h2>
        <ul>
            ${orderDetails.items.map((item) => `<li>${item.name} - ${item.quantity} x $${item.price}</li>`).join("")}
        </ul>
        <p>Total: $${orderDetails.total}</p>
    `;
  await sendEmail(email, subject, html);
};

export {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendOrderConfirmationEmail,
};
