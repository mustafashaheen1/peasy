import nodemailer from 'nodemailer';

async function sendDirectEmail() {
  console.log('Sending email to dcfgm7@gmail.com...');
  
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: 'afmx hvlo dtzd xiqw'
    }
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: 'dcfgm7@gmail.com',
      subject: 'Test Email from MentorMatch Platform',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Test Email from MentorMatch Platform</h2>
          <p>Hello! This is a test email from your MentorMatch platform.</p>
          <p>The Gmail integration is now working correctly with the updated App Password.</p>
          <p>Your platform is fully operational and ready for production use.</p>
          <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 14px;">
            Sent from MentorMatch - Connecting Mentors and Mentees
          </p>
        </div>
      `
    });

    console.log('✅ Email sent successfully to dcfgm7@gmail.com');
    console.log('Message ID:', info.messageId);
    return true;
  } catch (error) {
    console.log('❌ Email failed:', error.message);
    return false;
  }
}

sendDirectEmail();