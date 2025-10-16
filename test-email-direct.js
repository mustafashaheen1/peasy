import nodemailer from 'nodemailer';

async function sendTestEmail() {
  console.log('Testing direct Gmail email to dcfgm7@gmail.com...');
  
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD
    }
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: 'dcfgm7@gmail.com',
      subject: 'MentorMatch Platform Test Email',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Test Email from MentorMatch Platform</h2>
          <p>This is a test email to verify Gmail integration is working correctly.</p>
          <p><strong>Platform Status:</strong> ✅ Operational</p>
          <p><strong>Email System:</strong> ✅ Functional</p>
          <p><strong>Test Time:</strong> ${new Date().toLocaleString()}</p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 14px;">
            Sent from MentorMatch - Connecting Mentors and Mentees
          </p>
        </div>
      `
    });

    console.log('✅ Test email sent successfully!');
    console.log('Message ID:', info.messageId);
    return true;
  } catch (error) {
    console.log('❌ Email failed:', error.message);
    return false;
  }
}

sendTestEmail();