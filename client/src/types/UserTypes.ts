export interface User {
  id: number;
  email: string;
  password?: string;
  userType: string;
  isAdmin: boolean;
  firstName?: string;
  lastName?: string;
  mentorId?: number;
  menteeId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Mentor {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  company?: string;
  bio: string;
  expertise: string[];
  yearsOfExperience: number;
  linkedinUrl?: string;
  githubUrl?: string;
  websiteUrl?: string;
  calendlyLink?: string;
  maxMentees: number;
  photoUrl?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Mentee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  company?: string;
  goals: string;
  interests: string[];
  experience: 'Beginner' | 'Intermediate' | 'Advanced';
  linkedinUrl?: string;
  githubUrl?: string;
  websiteUrl?: string;
  photoUrl?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Match {
  id: number;
  mentorId: number;
  menteeId: number;
  status: 'Pending' | 'Active' | 'Completed' | 'Cancelled';
  matchScore: number;
  emailSent: boolean | null;
  questions: string[] | null;
  createdAt: Date | null;
  meetingScheduled: boolean | null;
  meetingDate: Date | null;
}

export interface MatchWithDetails extends Match {
  mentor: Mentor;
  mentee: Mentee;
}

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  body: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Stats {
  id: number;
  totalMentors: number;
  totalMentees: number;
  totalMatches: number;
  activeMatches: number;
  completedMatches: number;
  pendingMatches: number;
  cancelledMatches: number;
  lastUpdated: string;
}

export interface MatchingPreferences {
  algorithm: string;
  priority: string;
  maxMatchesPerMentor: number;
  considerLocation: boolean;
  considerLanguage: boolean;
  industryWeight: number;
  skillsWeight: number;
  goalsWeight: number;
  experienceWeight: number;
}