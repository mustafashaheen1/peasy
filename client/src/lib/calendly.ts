import { apiRequest } from './queryClient';

// Define types for Calendly API responses
export interface CalendlyEventType {
  uri: string;
  name: string;
  slug: string;
  active: boolean;
  scheduling_url: string;
  duration: number;
}

export interface CalendlyScheduledEvent {
  uri: string;
  name: string;
  status: string;
  start_time: string;
  end_time: string;
  event_type: string;
  invitees: { email: string }[];
}

// Generate a Calendly link from a username or custom URL
export function generateCalendlyLink(username: string): string {
  return username.includes('calendly.com') 
    ? username 
    : `https://calendly.com/${username}`;
}

// Validate if a string is a proper Calendly URL
export function validateCalendlyLink(link: string): boolean {
  // Basic validation to check if the link is a valid Calendly URL
  return link.startsWith('https://calendly.com/') || 
         link.startsWith('http://calendly.com/');
}

// Fetch available event types for a mentor using Calendly API
export async function getCalendlyEventTypes(): Promise<CalendlyEventType[]> {
  try {
    const response = await apiRequest<CalendlyEventType[]>('/api/calendly/event-types');
    return response;
  } catch (error) {
    console.error('Error fetching Calendly event types:', error);
    throw error;
  }
}

// Get scheduled events for a specific match
export async function getScheduledEvents(matchId: number): Promise<CalendlyScheduledEvent[]> {
  try {
    const response = await apiRequest<CalendlyScheduledEvent[]>(`/api/calendly/events?matchId=${matchId}`);
    return response;
  } catch (error) {
    console.error('Error fetching scheduled events:', error);
    throw error;
  }
}

// Track that a meeting was scheduled for a specific match
export async function trackScheduledMeeting(
  matchId: number, 
  eventUri: string, 
  eventTime: string
): Promise<any> {
  try {
    const response = await apiRequest('/api/calendly/track-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId, eventUri, eventTime })
    });
    return response;
  } catch (error) {
    console.error('Error tracking scheduled event:', error);
    throw error;
  }
}

// Extract username from calendly link
export function extractCalendlyUsername(link: string): string | null {
  if (!validateCalendlyLink(link)) return null;
  
  try {
    const url = new URL(link);
    // Remove leading slash and any trailing path elements
    const pathname = url.pathname.replace(/^\//, '').split('/')[0];
    return pathname || null;
  } catch {
    return null;
  }
}
