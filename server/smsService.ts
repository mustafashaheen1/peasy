import { storage } from "./storage";

interface SMSMessage {
  to: string;
  message: string;
}

// Simple SMS service (you can replace with Twilio, TextMagic, etc.)
export async function sendSMS(to: string, message: string): Promise<boolean> {
  try {
    // For development - log SMS instead of sending
    console.log(`📱 SMS to ${to}: ${message}`);
    
    // In production, you would integrate with an SMS service like:
    // - Twilio: https://www.twilio.com
    // - TextMagic: https://www.textmagic.com
    // - AWS SNS: https://aws.amazon.com/sns/
    
    // Example Twilio integration (uncomment and add your credentials):
    /*
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      const twilio = require('twilio');
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      
      await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: to
      });
    }
    */
    
    return true;
  } catch (error) {
    console.error('SMS sending failed:', error);
    return false;
  }
}

// Send meeting reminder via SMS
export async function sendMeetingReminderSMS(meetingId: number): Promise<boolean> {
  try {
    // Get meeting details (you'd need to implement this query)
    const meeting = await storage.getScheduledMeeting(meetingId);
    if (!meeting) return false;

    const meetingDateTime = new Date(`${meeting.meetingDate}T${meeting.startTime}`);
    const formattedDate = meetingDateTime.toLocaleDateString();
    const formattedTime = meetingDateTime.toLocaleTimeString();

    const message = `🎯 MentorMatch Reminder: Your mentoring session is tomorrow at ${formattedTime} on ${formattedDate}. Contact method: ${meeting.contactMethod}`;

    // Send to both mentor and mentee (if phone numbers available)
    const results = await Promise.all([
      meeting.mentor?.phoneNumber ? sendSMS(meeting.mentor.phoneNumber, message) : false,
      meeting.mentee?.phoneNumber ? sendSMS(meeting.mentee.phoneNumber, message) : false
    ]);

    return results.some(result => result);
  } catch (error) {
    console.error('Failed to send SMS reminder:', error);
    return false;
  }
}

// Send welcome SMS to new users
export async function sendWelcomeSMS(phoneNumber: string, firstName: string, userType: 'Mentor' | 'Mentee'): Promise<boolean> {
  const message = `🎉 Welcome to MentorMatch, ${firstName}! You've successfully registered as a ${userType}. We'll help you find great ${userType === 'Mentor' ? 'mentees' : 'mentors'}. Check your dashboard for updates.`;
  return sendSMS(phoneNumber, message);
}