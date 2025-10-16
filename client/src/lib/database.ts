// This file handles interactions with the database via the API

import { Mentor, Mentee, Match, MatchWithDetails } from '@shared/schema';
import { apiRequest } from './queryClient';

// Mentor operations
export async function fetchMentors(): Promise<Mentor[]> {
  return apiRequest<Mentor[]>('/api/mentors');
}

export async function getMentor(id: number): Promise<Mentor> {
  return apiRequest<Mentor>(`/api/mentors/${id}`);
}

export async function createMentor(mentor: Omit<Mentor, 'id'>): Promise<Mentor> {
  return apiRequest<Mentor>('/api/mentors', {
    method: 'POST',
    body: JSON.stringify(mentor),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function updateMentor(id: number, mentor: Partial<Mentor>): Promise<Mentor> {
  return apiRequest<Mentor>(`/api/mentors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(mentor),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function deleteMentor(id: number): Promise<void> {
  await apiRequest(`/api/mentors/${id}`, {
    method: 'DELETE'
  });
}

// Mentee operations
export async function fetchMentees(): Promise<Mentee[]> {
  return apiRequest<Mentee[]>('/api/mentees');
}

export async function getMentee(id: number): Promise<Mentee> {
  return apiRequest<Mentee>(`/api/mentees/${id}`);
}

export async function createMentee(mentee: Omit<Mentee, 'id'>): Promise<Mentee> {
  return apiRequest<Mentee>('/api/mentees', {
    method: 'POST',
    body: JSON.stringify(mentee),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function updateMentee(id: number, mentee: Partial<Mentee>): Promise<Mentee> {
  return apiRequest<Mentee>(`/api/mentees/${id}`, {
    method: 'PUT',
    body: JSON.stringify(mentee),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function deleteMentee(id: number): Promise<void> {
  await apiRequest(`/api/mentees/${id}`, {
    method: 'DELETE'
  });
}

// Match operations
export async function fetchMatches(): Promise<MatchWithDetails[]> {
  return apiRequest<MatchWithDetails[]>('/api/matches');
}

export async function getMatch(id: number): Promise<Match> {
  return apiRequest<Match>(`/api/matches/${id}`);
}

export async function createMatch(match: Omit<Match, 'id'>): Promise<Match> {
  return apiRequest<Match>('/api/matches', {
    method: 'POST',
    body: JSON.stringify(match),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function updateMatch(id: number, match: Partial<Match>): Promise<Match> {
  return apiRequest<Match>(`/api/matches/${id}`, {
    method: 'PUT',
    body: JSON.stringify(match),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function deleteMatch(id: number): Promise<void> {
  await apiRequest(`/api/matches/${id}`, {
    method: 'DELETE'
  });
}

export async function generateMatches(preferences: any): Promise<Match[]> {
  return apiRequest<Match[]>('/api/generate-matches', {
    method: 'POST',
    body: JSON.stringify(preferences),
    headers: { 'Content-Type': 'application/json' }
  });
}

// For backward compatibility with existing code
export const fetchMentorsFromSheets = fetchMentors;
export const fetchMenteesFromSheets = fetchMentees;
export const fetchMatchesFromSheets = fetchMatches;
export const addMentorToSheets = createMentor;
export const addMenteeToSheets = createMentee;
export const updateMentorInSheets = updateMentor;
export const updateMenteeInSheets = updateMentee;
export const deleteMentorFromSheets = deleteMentor;
export const deleteMenteeFromSheets = deleteMentee;
export const updateMatchInSheets = updateMatch;