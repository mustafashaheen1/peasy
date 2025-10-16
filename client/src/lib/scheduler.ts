import { apiRequest, queryClient } from './queryClient';
import { type MentorAvailability, type ScheduledMeeting, type InsertMentorAvailability, type InsertScheduledMeeting } from '@shared/schema';

// Mentor availability functions
export async function getMentorAvailability(mentorId: number): Promise<MentorAvailability[]> {
  return await apiRequest<MentorAvailability[]>(`/api/mentors/${mentorId}/availability`);
}

export async function createMentorAvailability(mentorId: number, data: Omit<InsertMentorAvailability, 'mentorId'>): Promise<MentorAvailability> {
  const result = await apiRequest<MentorAvailability>(`/api/mentors/${mentorId}/availability`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  
  // Invalidate availability cache
  queryClient.invalidateQueries({ queryKey: [`/api/mentors/${mentorId}/availability`] });
  
  return result;
}

export async function deleteMentorAvailability(mentorId: number, availabilityId: number): Promise<boolean> {
  const result = await apiRequest<Response>(`/api/mentors/availability/${availabilityId}`, {
    method: 'DELETE'
  });
  
  // Invalidate availability cache
  queryClient.invalidateQueries({ queryKey: [`/api/mentors/${mentorId}/availability`] });
  
  return true; // If the request succeeded, the function would have thrown an error otherwise
}

// Scheduled meeting functions
export async function getScheduledMeetings(): Promise<ScheduledMeeting[]> {
  return await apiRequest<ScheduledMeeting[]>('/api/meetings');
}

export async function getScheduledMeetingByMatchId(matchId: number): Promise<ScheduledMeeting | null> {
  try {
    return await apiRequest<ScheduledMeeting>(`/api/matches/${matchId}/meeting`, {
      on401: 'returnNull'
    });
  } catch (error) {
    // If 404 or other error, return null
    console.error("Error fetching meeting for match:", error);
    return null;
  }
}

export async function scheduleMeeting(matchId: number, data: Omit<InsertScheduledMeeting, 'matchId' | 'mentorId' | 'menteeId'>): Promise<ScheduledMeeting> {
  const result = await apiRequest<ScheduledMeeting>(`/api/matches/${matchId}/schedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  
  // Invalidate relevant caches
  queryClient.invalidateQueries({ queryKey: ['/api/meetings'] });
  queryClient.invalidateQueries({ queryKey: [`/api/matches/${matchId}/meeting`] });
  
  return result;
}

export async function updateMeeting(meetingId: number, data: Partial<InsertScheduledMeeting>): Promise<ScheduledMeeting> {
  const result = await apiRequest<ScheduledMeeting>(`/api/meetings/${meetingId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  
  // Invalidate relevant caches
  queryClient.invalidateQueries({ queryKey: ['/api/meetings'] });
  
  return result;
}

export async function deleteMeeting(meetingId: number): Promise<boolean> {
  await apiRequest<Response>(`/api/meetings/${meetingId}`, {
    method: 'DELETE'
  });
  
  // Invalidate relevant caches
  queryClient.invalidateQueries({ queryKey: ['/api/meetings'] });
  
  return true; // If the request succeeded, the function would have thrown an error otherwise
}

// hooks for use in components using tanstack-query
export function useMentorAvailability(mentorId: number) {
  return queryClient.fetchQuery({
    queryKey: [`/api/mentors/${mentorId}/availability`],
    queryFn: () => getMentorAvailability(mentorId),
  });
}

export function useScheduledMeetings() {
  return queryClient.fetchQuery({
    queryKey: ['/api/meetings'],
    queryFn: () => getScheduledMeetings(),
  });
}

export function useScheduledMeeting(matchId: number) {
  return queryClient.fetchQuery({
    queryKey: [`/api/matches/${matchId}/meeting`],
    queryFn: () => getScheduledMeetingByMatchId(matchId),
  });
}