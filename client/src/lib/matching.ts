// This file contains the matching algorithm logic
// import { MatchWithDetails, MatchingPreferences } from '@shared/schema';
import { apiRequest } from './queryClient';

export interface GenerateMatchesResponse {
  message: string;
  matches?: any[];
}

export async function generateMatches(preferences: any): Promise<GenerateMatchesResponse> {
  const response = await fetch('/api/generate-matches', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(preferences),
    credentials: 'include'
  });
  
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || response.statusText);
  }
  
  return await response.json();
}

export const algorithmOptions = [
  { value: "Skill-based", label: "Skill-based" },
  { value: "Interest-based", label: "Interest-based" },
  { value: "Experience Level", label: "Experience Level" },
  { value: "Industry Focus", label: "Industry Focus" },
  { value: "Hybrid", label: "Hybrid" }
];

export const priorityOptions = [
  { value: "Balanced", label: "Balanced" },
  { value: "Prioritize unmatched mentees", label: "Prioritize unmatched mentees" },
  { value: "Prioritize experienced mentors", label: "Prioritize experienced mentors" },
  { value: "Maximize match quality", label: "Maximize match quality" }
];

// Helper function to format match score for display
export function formatMatchScore(score: number): string {
  return `${score}%`;
}
