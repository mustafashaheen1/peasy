// This file handles interactions with the database via the API
// Functions are named to maintain compatibility with existing code

import { Mentor, Mentee, Match, MatchWithDetails } from '@shared/schema';
import { apiRequest } from './queryClient';

export async function fetchMentorsFromSheets(): Promise<Mentor[]> {
  return apiRequest<Mentor[]>('/api/mentors');
}

export async function fetchMenteesFromSheets(): Promise<Mentee[]> {
  return apiRequest<Mentee[]>('/api/mentees');
}

export async function fetchMatchesFromSheets(): Promise<MatchWithDetails[]> {
  return apiRequest<MatchWithDetails[]>('/api/matches');
}

export async function addMentorToSheets(mentor: Omit<Mentor, 'id'>): Promise<Mentor> {
  return apiRequest<Mentor>('/api/mentors', {
    method: 'POST',
    body: JSON.stringify(mentor),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function addMenteeToSheets(mentee: Omit<Mentee, 'id'>): Promise<Mentee> {
  return apiRequest<Mentee>('/api/mentees', {
    method: 'POST',
    body: JSON.stringify(mentee),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function updateMentorInSheets(id: number, mentor: Partial<Mentor>): Promise<Mentor> {
  return apiRequest<Mentor>(`/api/mentors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(mentor),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function updateMenteeInSheets(id: number, mentee: Partial<Mentee>): Promise<Mentee> {
  return apiRequest<Mentee>(`/api/mentees/${id}`, {
    method: 'PUT',
    body: JSON.stringify(mentee),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function deleteMentorFromSheets(id: number): Promise<void> {
  await apiRequest(`/api/mentors/${id}`, {
    method: 'DELETE'
  });
}

export async function deleteMenteeFromSheets(id: number): Promise<void> {
  await apiRequest(`/api/mentees/${id}`, {
    method: 'DELETE'
  });
}

export async function updateMatchInSheets(id: number, match: Partial<Match>): Promise<Match> {
  return apiRequest<Match>(`/api/matches/${id}`, {
    method: 'PUT',
    body: JSON.stringify(match),
    headers: { 'Content-Type': 'application/json' }
  });
}
