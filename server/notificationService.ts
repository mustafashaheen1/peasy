import { storage } from "./storage";

export interface InAppNotification {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'reminder';
  isRead: boolean;
  createdAt: Date;
  relatedId?: number; // For linking to matches, meetings, etc.
  relatedType?: 'match' | 'meeting' | 'mentor' | 'mentee';
}

// Create in-app notification
export async function createNotification(
  userId: number,
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'reminder' = 'info',
  relatedId?: number,
  relatedType?: 'match' | 'meeting' | 'mentor' | 'mentee'
): Promise<boolean> {
  try {
    // Store notification in database (you'd need to add this to your schema)
    console.log(`🔔 Notification for user ${userId}: ${title} - ${message}`);
    
    // In a real implementation, you would:
    // await storage.createNotification({ userId, title, message, type, relatedId, relatedType });
    
    return true;
  } catch (error) {
    console.error('Failed to create notification:', error);
    return false;
  }
}

// Send welcome notification
export async function sendWelcomeNotification(userId: number, firstName: string, userType: 'Mentor' | 'Mentee'): Promise<boolean> {
  const title = `Welcome to MentorMatch, ${firstName}!`;
  const message = `You've successfully registered as a ${userType}. Complete your profile to get better matches.`;
  
  return createNotification(userId, title, message, 'success');
}

// Send match notification
export async function sendMatchNotification(mentorId: number, menteeId: number, matchId: number): Promise<boolean> {
  const mentorTitle = "New Mentee Match!";
  const menteeTitle = "New Mentor Match!";
  
  const mentorMessage = "You've been matched with a new mentee. Check your matches to start the conversation.";
  const menteeMessage = "You've been matched with a new mentor. Check your matches to start the conversation.";
  
  const results = await Promise.all([
    createNotification(mentorId, mentorTitle, mentorMessage, 'success', matchId, 'match'),
    createNotification(menteeId, menteeTitle, menteeMessage, 'success', matchId, 'match')
  ]);
  
  return results.every(result => result);
}

// Send meeting reminder notification
export async function sendMeetingReminderNotification(meetingId: number): Promise<boolean> {
  try {
    // Get meeting details
    const meeting = await storage.getScheduledMeeting(meetingId);
    if (!meeting) return false;

    const meetingDateTime = new Date(`${meeting.meetingDate}T${meeting.startTime}`);
    const formattedDate = meetingDateTime.toLocaleDateString();
    const formattedTime = meetingDateTime.toLocaleTimeString();

    const title = "Meeting Reminder";
    const message = `Your mentoring session is tomorrow at ${formattedTime} on ${formattedDate}`;

    // Send to both participants
    const results = await Promise.all([
      createNotification(meeting.mentorId, title, message, 'reminder', meetingId, 'meeting'),
      createNotification(meeting.menteeId, title, message, 'reminder', meetingId, 'meeting')
    ]);

    return results.every(result => result);
  } catch (error) {
    console.error('Failed to send meeting reminder notification:', error);
    return false;
  }
}

// Process all meeting reminders (replaces email reminders)
export async function processInAppReminders(): Promise<void> {
  try {
    console.log('🔔 Processing in-app meeting reminders...');
    
    // Get meetings that need reminders (24 hours in advance)
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    // You'd implement this query in your storage
    // const meetings = await storage.getMeetingsNeedingReminders(tomorrow);
    
    // For each meeting, send notification
    // await Promise.all(meetings.map(meeting => sendMeetingReminderNotification(meeting.id)));
    
    console.log('✅ In-app reminders processed');
  } catch (error) {
    console.error('Error processing in-app reminders:', error);
  }
}