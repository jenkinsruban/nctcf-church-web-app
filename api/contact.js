const nodemailer = require('nodemailer');

const SENDER_EMAIL = 'office@nctcf.org';
const CONTACT_RECIPIENT = 'unitedbodyofjesus@gmail.com';

function jsonResponse(res, statusCode, body) {
    res.status(statusCode).json(body);
}

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return jsonResponse(res, 405, { error: 'Method not allowed.' });
    }

    const requiredVariables = ['ZOHO_SMTP_PASS'];
    const missingVariables = requiredVariables.filter((name) => !process.env[name]);

    if (missingVariables.length > 0) {
        return jsonResponse(res, 500, { error: 'Email service is not configured.' });
    }

    const {
        firstName,
        lastName,
        email,
        phone,
        subject,
        newsletter,
        message
    } = req.body || {};

    if (!firstName || !lastName || !email || !subject || !message) {
        return jsonResponse(res, 400, { error: 'Please complete all required fields.' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse(res, 400, { error: 'Please enter a valid email address.' });
    }

    const transporter = nodemailer.createTransport({
        host: process.env.ZOHO_SMTP_HOST || 'smtp.zoho.com',
        port: Number(process.env.ZOHO_SMTP_PORT || 587),
        secure: false,
        auth: {
            user: SENDER_EMAIL,
            pass: process.env.ZOHO_SMTP_PASS
        }
    });

    const emailBody = [
        'Contact form submission',
        '',
        `First Name: ${firstName}`,
        `Last Name: ${lastName}`,
        `Email: ${email}`,
        `Phone Number: ${phone || 'Not provided'}`,
        `Subject: ${subject}`,
        `Newsletter Updates: ${newsletter === 'Yes' ? 'Yes' : 'No'}`,
        '',
        'Message:',
        message
    ].join('\n');

    try {
        await transporter.sendMail({
            from: `"Website Contact Form" <${SENDER_EMAIL}>`,
            to: CONTACT_RECIPIENT,
            replyTo: email,
            subject: `Website Contact: ${subject}`,
            text: emailBody
        });

        return jsonResponse(res, 200, { success: true });
    } catch (error) {
        console.error('Unable to send contact email:', error);
        return jsonResponse(res, 502, { error: 'Unable to send your message. Please try again.' });
    }
};
