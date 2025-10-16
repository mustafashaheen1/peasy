// Simple Gmail test script
import nodemailer from 'nodemailer';

async function testGmail() {
  console.log('Testing Gmail connection...');
  console.log('Gmail User:', process.env.GMAIL_USER ? 'Set' : 'Not set');
  console.log('Gmail Password:', process.env.GMAIL_APP_PASSWORD ? 'Set' : 'Not set');
  
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.log('Missing Gmail credentials');
    return;
  }
  
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
    
    // Test connection
    await transporter.verify();
    console.log('✓ Gmail connection successful');
    
    // Send test email
    const info = await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: process.env.GMAIL_USER, // Send to yourself for testing
      subject: 'MentorMatch Test Email',
      text: 'Your Gmail integration is working perfectly!',
      html: '<h2>MentorMatch Test</h2><p>Your Gmail integration is working perfectly!</p>'
    });
    
    console.log('✓ Test email sent:', info.messageId);
    
  } catch (error) {
    console.log('✗ Gmail error:', error.message);
    
    if (error.message.includes('Application-specific password')) {
      console.log('\nApp Password Setup Instructions:');
      console.log('1. Go to myaccount.google.com');
      console.log('2. Click Security → 2-Step Verification');
      console.log('3. Scroll down to "App passwords"');
      console.log('4. Select "Mail" and "Other" (name it "MentorMatch")');
      console.log('5. Copy the 16-character password (spaces don\'t matter)');
      console.log('6. Use that password, NOT your regular Gmail password');
    }
  }
}

testGmail();