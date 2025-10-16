import { pgTable, text, serial, integer, boolean, timestamp, json, uniqueIndex, time, date, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Nonprofit focus areas and skills tags
export const skillsEnum = [
  "Communications",
  "Policy",
  "Legal",
  "Finance", 
  "Operations",
  "HR",
  "Organizing",
  "IT",
  "Fundraising",
  "Grant Writing",
  "Program Development",
  "Community Outreach",
  "Volunteer Management",
  "Nonprofit Management",
  "Strategic Planning",
  "Leadership",
  "Board Development",
  "Donor Relations",
  "Marketing",
  "Data Analysis",
  "Research",
  "Advocacy",
  "Campaign Management",
  "Event Planning",
  "Social Media"
] as const;

export const userRoleEnum = ["Member", "Admin"] as const;

export const connectionStatusEnum = ["Pending", "Connected", "Declined"] as const;

export const reportStatusEnum = ["Open", "Under Review", "Resolved", "Dismissed"] as const;

export const jobTypeEnum = ["Full-time", "Part-time", "Contract", "Internship", "Fellowship", "Volunteer"] as const;

export const rfpTypeEnum = ["Consulting", "Grant", "Service", "Product", "Research", "Other"] as const;

// Experience level enum
export const experienceLevelEnum = [
  "Student/Recent Graduate",
  "Entry Level (0-2 years)",
  "Mid Level (3-5 years)", 
  "Senior Level (6-9 years)",
  "Expert (10+ years)",
  "Executive/Leadership (15+ years)"
] as const;

// Organization types
export const organizationTypeEnum = [
  "Nonprofit",
  "Foundation", 
  "Government",
  "Social Enterprise",
  "Advocacy Group",
  "Think Tank",
  "Academic Institution",
  "Other"
] as const;

// Users schema - simplified for peer coaching platform
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  userType: text("user_type").notNull().$type<(typeof userRoleEnum)[number]>(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  isAdmin: boolean("is_admin").default(false),
  isBlocked: boolean("is_blocked").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

// Member profiles - all users have a profile
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  currentRole: text("current_role").notNull(),
  organization: text("organization"),
  organizationType: text("organization_type").$type<(typeof organizationTypeEnum)[number]>(),
  experienceLevel: text("experience_level").$type<(typeof experienceLevelEnum)[number]>(),
  yearsExperience: integer("years_experience"),
  bio: text("bio"),
  skills: json("skills").notNull().$type<string[]>(),
  interests: json("interests").notNull().$type<string[]>(),
  location: text("location"),
  linkedin: text("linkedin"),
  website: text("website"),
  photoUrl: text("photo_url"),
  isAvailableForCoaching: boolean("is_available_for_coaching").default(true),
  isSeekingMentorship: boolean("is_seeking_mentorship").default(false),
  timeCommitment: text("time_commitment"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Peer connections schema - for connecting users for coaching/mentorship
export const connections = pgTable("connections", {
  id: serial("id").primaryKey(),
  requesterId: integer("requester_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  recipientId: integer("recipient_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().$type<(typeof connectionStatusEnum)[number]>().default("Pending"),
  message: text("message"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertConnectionSchema = createInsertSchema(connections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Reports schema - for reporting problematic connections
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  connectionId: integer("connection_id").notNull().references(() => connections.id, { onDelete: "cascade" }),
  reporterId: integer("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportedUserId: integer("reported_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  details: text("details"),
  status: text("status").notNull().$type<(typeof reportStatusEnum)[number]>().default("Open"),
  adminNotes: text("admin_notes"),
  resolvedAt: timestamp("resolved_at"),
  resolvedById: integer("resolved_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
});

// Job listings schema
export const jobs = pgTable("jobs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  organization: text("organization").notNull(),
  jobType: text("job_type").notNull().$type<(typeof jobTypeEnum)[number]>(),
  location: text("location"),
  isRemote: boolean("is_remote").default(false),
  salaryMin: decimal("salary_min", { precision: 10, scale: 2 }),
  salaryMax: decimal("salary_max", { precision: 10, scale: 2 }),
  summary: text("summary").notNull(),
  tags: json("tags").notNull().$type<string[]>(),
  requirements: text("requirements"),
  benefits: text("benefits"),
  applicationUrl: text("application_url").notNull(),
  applicationDeadline: date("application_deadline"),
  isActive: boolean("is_active").default(true),
  postedById: integer("posted_by_id").references(() => users.id),
  originalJobPosting: text("original_job_posting"), // Store original text for AI processing
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// RFP listings schema  
export const rfps = pgTable("rfps", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  organization: text("organization").notNull(),
  rfpType: text("rfp_type").notNull().$type<(typeof rfpTypeEnum)[number]>(),
  budget: decimal("budget", { precision: 12, scale: 2 }),
  location: text("location"),
  isRemote: boolean("is_remote").default(false),
  summary: text("summary").notNull(),
  tags: json("tags").notNull().$type<string[]>(),
  requirements: text("requirements"),
  proposalDeadline: date("proposal_deadline"),
  projectStartDate: date("project_start_date"),
  projectEndDate: date("project_end_date"),
  contactEmail: text("contact_email"),
  submissionUrl: text("submission_url"),
  isActive: boolean("is_active").default(true),
  postedById: integer("posted_by_id").references(() => users.id),
  originalRfpPosting: text("original_rfp_posting"), // Store original text for AI processing
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertRfpSchema = createInsertSchema(rfps).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Chat messages between connected users
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  connectionId: integer("connection_id").notNull().references(() => connections.id, { onDelete: "cascade" }),
  senderId: integer("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

// Feedback from users about the platform
export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  category: text("category"), // Feature Request, Bug Report, General Feedback, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  createdAt: true,
});

// Insert schemas for profile
export const insertProfileSchema = createInsertSchema(profiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  linkedin: z.string().url('Must be a valid URL').or(z.literal('')).optional().nullable(),
  bio: z.string().optional().nullable().refine((val) => !val || val.split(/\s+/).filter(Boolean).length <= 150, {
    message: "Bio must be 150 words or less"
  }),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

export type Connection = typeof connections.$inferSelect;
export type InsertConnection = z.infer<typeof insertConnectionSchema>;

export type Job = typeof jobs.$inferSelect;
export type InsertJob = z.infer<typeof insertJobSchema>;

export type RFP = typeof rfps.$inferSelect;
export type InsertRFP = z.infer<typeof insertRfpSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type Report = typeof reports.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;

export type Feedback = typeof feedback.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;

export type FeedbackWithUser = Feedback & {
  user?: {
    id: number;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
};

// Enhanced types for full data
export type ProfileWithUser = Profile & {
  user: User;
};

export type ConnectionWithProfiles = Connection & {
  requester: ProfileWithUser;
  recipient: ProfileWithUser;
};

export type JobWithPoster = Job & {
  poster?: ProfileWithUser;
};

export type RFPWithPoster = RFP & {
  poster?: ProfileWithUser;
};

// Authentication schemas
export const loginSchema = z.object({
  email: z.string().min(3, { message: "Email is required" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

export const registerSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string().min(6, { message: "Password must be at least 6 characters" }),
  firstName: z.string().min(1, { message: "First name is required" }),
  lastName: z.string().min(1, { message: "Last name is required" }),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// Profile form schema
export const profileFormSchema = insertProfileSchema.extend({
  skills: z.array(z.string()).min(1, { message: "Select at least one skill" }),
  interests: z.array(z.string()).min(1, { message: "Select at least one interest" }),
});

// Job posting AI schema for parsing
export const jobParsingSchema = z.object({
  rawJobPosting: z.string().min(10, { message: "Job posting text is required" }),
  applicationUrl: z.string().optional(),
});

// Form validation types
export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProfileFormValues = z.infer<typeof profileFormSchema>;
export type JobParsingValues = z.infer<typeof jobParsingSchema>;

