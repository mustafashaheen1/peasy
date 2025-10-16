import { storage } from "./storage";
import nodemailer from "nodemailer";
import { ScheduledMeeting } from "@shared/schema";

// Email configuration with Gmail support
const getTransporter = () => {
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    return null; // No email configuration available
  }
};

interface MeetingWithParticipants extends ScheduledMeeting {
  mentor: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  mentee: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}

// Send reminder email to both mentor and mentee
async function sendMeetingReminder(meeting: MeetingWithParticipants, hoursBeforeMeeting: number): Promise<boolean> {
  try {
    const meetingDateTime = new Date(`${meeting.meetingDate}T${meeting.startTime}`);
    const formattedDate = meetingDateTime.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const formattedTime = meetingDateTime.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });

    // Create reminder emails for both participants
    const mentorEmailSubject = `Reminder: Mentoring Session Tomorrow at ${formattedTime}`;
    const menteeEmailSubject = `Reminder: Mentoring Session Tomorrow at ${formattedTime}`;

    const mentorEmailBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Mentoring Session Reminder</h2>
        
        <p>Hi ${meeting.mentor.firstName},</p>
        
        <p>This is a friendly reminder about your upcoming mentoring session:</p>
        
        <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #1e40af;">Meeting Details</h3>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${formattedTime}</p>
          <p><strong>Mentee:</strong> ${meeting.mentee.firstName} ${meeting.mentee.lastName}</p>
          <p><strong>Contact Method:</strong> ${meeting.contactMethod === 'phone' ? 'Phone Call' : 'Video Call'}</p>
          ${meeting.contactMethod === 'phone' ? 
            `<p><strong>Phone Number:</strong> ${meeting.phoneNumber}</p>` : 
            `<p><strong>Meeting Link:</strong> <a href="${meeting.meetingLink}" target="_blank">${meeting.meetingLink}</a></p>`
          }
          ${meeting.notes ? `<p><strong>Notes:</strong> ${meeting.notes}</p>` : ''}
        </div>
        
        <p>Please make sure to be available at the scheduled time. If you need to reschedule, please contact your mentee as soon as possible.</p>
        
        <p>Best regards,<br>MentorMatch Team</p>
      </div>
    `;

    const menteeEmailBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Mentoring Session Reminder</h2>
        
        <p>Hi ${meeting.mentee.firstName},</p>
        
        <p>This is a friendly reminder about your upcoming mentoring session:</p>
        
        <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #1e40af;">Meeting Details</h3>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${formattedTime}</p>
          <p><strong>Mentor:</strong> ${meeting.mentor.firstName} ${meeting.mentor.lastName}</p>
          <p><strong>Contact Method:</strong> ${meeting.contactMethod === 'phone' ? 'Phone Call' : 'Video Call'}</p>
          ${meeting.contactMethod === 'phone' ? 
            `<p><strong>Phone Number:</strong> ${meeting.phoneNumber}</p>` : 
            `<p><strong>Meeting Link:</strong> <a href="${meeting.meetingLink}" target="_blank">${meeting.meetingLink}</a></p>`
          }
          ${meeting.notes ? `<p><strong>Notes:</strong> ${meeting.notes}</p>` : ''}
        </div>
        
        <p>Please make sure to be available at the scheduled time. If you need to reschedule, please contact your mentor as soon as possible.</p>
        
        <p>Best regards,<br>MentorMatch Team</p>
      </div>
    `;

    // Get email transporter
    const transporter = getTransporter();
    if (!transporter) {
      console.log(`No email configuration available - skipping reminder for meeting ${meeting.id}`);
      return false;
    }

    // Send emails to both participants
    await Promise.all([
      transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.GMAIL_USER || '"MentorMatch" <noreply@mentormatch.com>',
        to: meeting.mentor.email,
        subject: mentorEmailSubject,
        html: mentorEmailBody
      }),
      transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.GMAIL_USER || '"MentorMatch" <noreply@mentormatch.com>',
        to: meeting.mentee.email,
        subject: menteeEmailSubject,
        html: menteeEmailBody
      })
    ]);

    console.log(`Reminder emails sent for meeting ${meeting.id} (${hoursBeforeMeeting}h before)`);
    return true;
  } catch (error) {
    console.error(`Failed to send reminder for meeting ${meeting.id}:`, error);
    return false;
  }
}

// Get meetings that need reminders
export async function getMeetingsNeedingReminders(): Promise<MeetingWithParticipants[]> {
  try {
    const now = new Date();
    const twentyFourHoursFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    // Get all confirmed meetings that haven't had reminders sent
    const meetings = await storage.getScheduledMeetings();
    const meetingsNeedingReminders: MeetingWithParticipants[] = [];
    
    for (const meeting of meetings) {
      // Only send reminders for confirmed meetings
      if (meeting.status !== 'Confirmed' || meeting.reminderSent) {
        continue;
      }
      
      const meetingDateTime = new Date(`${meeting.meetingDate}T${meeting.startTime}`);
      
      // Check if meeting is within the next 24 hours
      if (meetingDateTime > now && meetingDateTime <= twentyFourHoursFromNow) {
        // Get mentor and mentee details
        const mentor = await storage.getMentor(meeting.mentorId);
        const mentee = await storage.getMentee(meeting.menteeId);
        
        if (mentor && mentee) {
          meetingsNeedingReminders.push({
            ...meeting,
            mentor: {
              id: mentor.id,
              firstName: mentor.firstName,
              lastName: mentor.lastName,
              email: mentor.email
            },
            mentee: {
              id: mentee.id,
              firstName: mentee.firstName,
              lastName: mentee.lastName,
              email: mentee.email
            }
          });
        }
      }
    }
    
    return meetingsNeedingReminders;
  } catch (error) {
    console.error("Error getting meetings needing reminders:", error);
    return [];
  }
}

// Process all pending reminders
export async function processReminders(): Promise<void> {
  try {
    console.log("🔔 Starting reminder processing...");
    
    const meetingsNeedingReminders = await getMeetingsNeedingReminders();
    
    if (meetingsNeedingReminders.length === 0) {
      console.log("No meetings need reminders at this time");
      return;
    }
    
    console.log(`Found ${meetingsNeedingReminders.length} meetings needing reminders`);
    
    for (const meeting of meetingsNeedingReminders) {
      const meetingDateTime = new Date(`${meeting.meetingDate}T${meeting.startTime}`);
      const now = new Date();
      const hoursUntilMeeting = Math.round((meetingDateTime.getTime() - now.getTime()) / (1000 * 60 * 60));
      
      try {
        const reminderSent = await sendMeetingReminder(meeting, hoursUntilMeeting);
        
        if (reminderSent) {
          // Mark reminder as sent in database
          await storage.updateScheduledMeeting(meeting.id, { reminderSent: true });
          console.log(`✅ Reminder sent for meeting ${meeting.id} (${hoursUntilMeeting}h before)`);
        } else {
          console.log(`❌ Failed to send reminder for meeting ${meeting.id}`);
        }
      } catch (error) {
        console.error(`Error processing reminder for meeting ${meeting.id}:`, error);
      }
    }
    
    console.log("🏁 Reminder processing completed");
  } catch (error) {
    console.error("Error in processReminders:", error);
  }
}

// Initialize reminder scheduler (runs every hour)
export function startReminderScheduler(): void {
  console.log("📅 Starting automated reminder scheduler...");
  
  // Run immediately on startup
  processReminders();
  
  // Then run every hour
  setInterval(() => {
    processReminders();
  }, 60 * 60 * 1000); // 1 hour in milliseconds
  
  console.log("✅ Reminder scheduler started (runs every hour)");
}

// Manual trigger for testing
export async function sendTestReminder(meetingId: number): Promise<boolean> {
  try {
    const meeting = await storage.getScheduledMeetingById(meetingId);
    if (!meeting) {
      console.log(`Meeting ${meetingId} not found`);
      return false;
    }
    
    const mentor = await storage.getMentor(meeting.mentorId);
    const mentee = await storage.getMentee(meeting.menteeId);
    
    if (!mentor || !mentee) {
      console.log(`Mentor or mentee not found for meeting ${meetingId}`);
      return false;
    }
    
    const meetingWithParticipants: MeetingWithParticipants = {
      ...meeting,
      mentor: {
        id: mentor.id,
        firstName: mentor.firstName,
        lastName: mentor.lastName,
        email: mentor.email
      },
      mentee: {
        id: mentee.id,
        firstName: mentee.firstName,
        lastName: mentee.lastName,
        email: mentee.email
      }
    };
    
    const result = await sendMeetingReminder(meetingWithParticipants, 24);
    
    if (result) {
      await storage.updateScheduledMeeting(meetingId, { reminderSent: true });
    }
    
    return result;
  } catch (error) {
    console.error(`Error sending test reminder for meeting ${meetingId}:`, error);
    return false;
  }
}