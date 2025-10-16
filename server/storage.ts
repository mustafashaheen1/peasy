import {
  users,
  profiles, 
  connections,
  jobs,
  rfps,
  messages,
  reports,
  feedback,
  type User,
  type InsertUser,
  type Profile,
  type InsertProfile,
  type Connection,
  type InsertConnection,
  type Job,
  type InsertJob,
  type RFP,
  type InsertRFP,
  type Message,
  type InsertMessage,
  type Report,
  type InsertReport,
  type Feedback,
  type InsertFeedback,
  type FeedbackWithUser,
  type ProfileWithUser,
  type ConnectionWithProfiles,
  type JobWithPoster,
  type RFPWithPoster
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, asc, like, ilike } from "drizzle-orm";
import bcrypt from "bcryptjs";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";

const PgSession = connectPgSimple(session);

// Interface for storage operations
export interface IStorage {
  // User operations
  getUserById(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(userData: InsertUser): Promise<User>;
  updateUser(userId: number, userData: Partial<InsertUser>): Promise<User | undefined>;
  validateUser(email: string, password: string): Promise<User | null>;

  // Profile operations
  getProfileByUserId(userId: number): Promise<Profile | undefined>;
  getProfileById(profileId: number): Promise<ProfileWithUser | undefined>;
  getProfileWithUser(userId: number): Promise<ProfileWithUser | undefined>;
  createProfile(profileData: InsertProfile): Promise<Profile>;
  updateProfile(userId: number, profileData: Partial<InsertProfile>): Promise<Profile | undefined>;
  deleteProfile(userId: number): Promise<boolean>;
  searchProfiles(filters: {
    skills?: string[];
    location?: string;
    experienceLevel?: string;
    isAvailableForCoaching?: boolean;
    isSeekingMentorship?: boolean;
  }): Promise<ProfileWithUser[]>;
  
  // User operations (additional)
  deleteUser(userId: number): Promise<boolean>;

  // Connection operations
  getConnectionsByUserId(userId: number): Promise<ConnectionWithProfiles[]>;
  createConnection(connectionData: InsertConnection): Promise<Connection>;
  updateConnectionStatus(id: number, status: "Pending" | "Connected" | "Declined"): Promise<Connection | undefined>;
  getConnectionById(id: number): Promise<ConnectionWithProfiles | undefined>;
  deleteConnection(id: number): Promise<boolean>;

  // Job operations
  getAllJobs(filters?: {
    tags?: string[];
    jobType?: string;
    location?: string;
    isRemote?: boolean;
  }): Promise<JobWithPoster[]>;
  getJobById(id: number): Promise<JobWithPoster | undefined>;
  createJob(jobData: InsertJob): Promise<Job>;
  updateJob(id: number, jobData: Partial<InsertJob>): Promise<Job | undefined>;
  deleteJob(id: number): Promise<boolean>;

  // RFP operations
  getAllRFPs(filters?: {
    tags?: string[];
    rfpType?: string;
    location?: string;
    isRemote?: boolean;
  }): Promise<RFPWithPoster[]>;
  getRFPById(id: number): Promise<RFPWithPoster | undefined>;
  createRFP(rfpData: InsertRFP): Promise<RFP>;
  updateRFP(id: number, rfpData: Partial<InsertRFP>): Promise<RFP | undefined>;
  deleteRFP(id: number): Promise<boolean>;

  // Message operations
  getMessagesByConnectionId(connectionId: number): Promise<Message[]>;
  createMessage(messageData: InsertMessage): Promise<Message>;
  markMessagesAsRead(connectionId: number, userId: number): Promise<void>;

  // Report operations
  createReport(reportData: InsertReport): Promise<Report>;
  getAllReports(): Promise<Report[]>;
  getReportById(id: number): Promise<Report | undefined>;
  updateReportStatus(id: number, status: string, adminNotes?: string, resolvedById?: number): Promise<Report | undefined>;

  // Feedback operations
  createFeedback(feedbackData: InsertFeedback): Promise<Feedback>;
  getAllFeedback(): Promise<FeedbackWithUser[]>;

  // Admin operations
  blockUser(userId: number): Promise<User | undefined>;
  unblockUser(userId: number): Promise<User | undefined>;
  resetUserPassword(userId: number, newPassword: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getAllConnections(): Promise<ConnectionWithProfiles[]>;
}

export class DatabaseStorage implements IStorage {
  public sessionStore: session.Store;

  constructor() {
    // Initialize PostgreSQL session store
    this.sessionStore = new PgSession({
      pool: new pg.Pool({
        connectionString: process.env.DATABASE_URL,
      }),
      tableName: 'session',
      createTableIfMissing: true,
    });
  }

  // User operations
  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        password: hashedPassword,
        userType: userData.userType || "Member"
      })
      .returning();
    
    return user;
  }

  async updateUser(userId: number, userData: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(userData)
      .where(eq(users.id, userId))
      .returning();
    
    return user;
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user) return null;

    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  // Profile operations
  async getProfileByUserId(userId: number): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async getProfileWithUser(userId: number): Promise<ProfileWithUser | undefined> {
    const [result] = await db
      .select()
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .where(eq(profiles.userId, userId));
    
    if (!result) return undefined;
    
    return {
      ...result.profiles,
      user: result.users
    };
  }

  async getProfileById(profileId: number): Promise<ProfileWithUser | undefined> {
    const [result] = await db
      .select()
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .where(eq(profiles.id, profileId));
    
    if (!result) return undefined;
    
    return {
      ...result.profiles,
      user: result.users
    };
  }

  async createProfile(profileData: InsertProfile): Promise<Profile> {
    const [profile] = await db
      .insert(profiles)
      .values(profileData)
      .returning();
    
    return profile;
  }

  async updateProfile(userId: number, profileData: Partial<InsertProfile>): Promise<Profile | undefined> {
    const [profile] = await db
      .update(profiles)
      .set({ ...profileData, updatedAt: new Date() })
      .where(eq(profiles.userId, userId))
      .returning();
    
    return profile;
  }

  async deleteProfile(userId: number): Promise<boolean> {
    await db
      .delete(profiles)
      .where(eq(profiles.userId, userId));
    
    return true;
  }

  async deleteUser(userId: number): Promise<boolean> {
    await db
      .delete(users)
      .where(eq(users.id, userId));
    
    return true;
  }

  async searchProfiles(filters: {
    skills?: string[];
    location?: string;
    experienceLevel?: string;
    isAvailableForCoaching?: boolean;
    isSeekingMentorship?: boolean;
  }): Promise<ProfileWithUser[]> {
    let query = db
      .select()
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id));

    // Apply filters
    const conditions = [];
    
    if (filters.location) {
      conditions.push(ilike(profiles.location, `%${filters.location}%`));
    }
    
    if (filters.experienceLevel) {
      conditions.push(eq(profiles.experienceLevel, filters.experienceLevel));
    }
    
    if (filters.isAvailableForCoaching !== undefined) {
      conditions.push(eq(profiles.isAvailableForCoaching, filters.isAvailableForCoaching));
    }
    
    if (filters.isSeekingMentorship !== undefined) {
      conditions.push(eq(profiles.isSeekingMentorship, filters.isSeekingMentorship));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query.orderBy(desc(profiles.updatedAt));
    
    return results.map(result => ({
      ...result.profiles,
      user: result.users
    }));
  }

  // Connection operations
  async getConnectionsByUserId(userId: number): Promise<ConnectionWithProfiles[]> {
    const results = await db
      .select()
      .from(connections)
      .where(or(
        eq(connections.requesterId, userId),
        eq(connections.recipientId, userId)
      ))
      .orderBy(desc(connections.createdAt));

    // Fetch full profile data for each connection
    const connectionsWithProfiles = await Promise.all(
      results.map(async (conn) => {
        const requesterProfile = await this.getProfileWithUser(conn.requesterId);
        const recipientProfile = await this.getProfileWithUser(conn.recipientId);
        
        return {
          ...conn,
          requester: requesterProfile!,
          recipient: recipientProfile!
        };
      })
    );

    return connectionsWithProfiles.filter(c => c.requester && c.recipient);
  }

  async createConnection(connectionData: InsertConnection): Promise<Connection> {
    const [connection] = await db
      .insert(connections)
      .values(connectionData)
      .returning();
    
    return connection;
  }

  async updateConnectionStatus(id: number, status: "Pending" | "Connected" | "Declined"): Promise<Connection | undefined> {
    const [connection] = await db
      .update(connections)
      .set({ status, updatedAt: new Date() })
      .where(eq(connections.id, id))
      .returning();
    
    return connection;
  }

  async getConnectionById(id: number): Promise<ConnectionWithProfiles | undefined> {
    const [connection] = await db
      .select()
      .from(connections)
      .where(eq(connections.id, id));

    if (!connection) return undefined;

    const requesterProfile = await this.getProfileWithUser(connection.requesterId);
    const recipientProfile = await this.getProfileWithUser(connection.recipientId);

    if (!requesterProfile || !recipientProfile) return undefined;

    return {
      ...connection,
      requester: requesterProfile,
      recipient: recipientProfile
    };
  }

  async deleteConnection(id: number): Promise<boolean> {
    const result = await db
      .delete(connections)
      .where(eq(connections.id, id))
      .returning();
    
    return result.length > 0;
  }

  // Job operations
  async getAllJobs(filters?: {
    tags?: string[];
    jobType?: string;
    location?: string;
    isRemote?: boolean;
  }): Promise<JobWithPoster[]> {
    let query = db
      .select()
      .from(jobs)
      .leftJoin(profiles, eq(jobs.postedById, profiles.userId))
      .leftJoin(users, eq(profiles.userId, users.id))
      .where(eq(jobs.isActive, true));

    const results = await query.orderBy(desc(jobs.createdAt));
    
    return results.map(result => ({
      ...result.jobs,
      poster: result.profiles && result.users ? {
        ...result.profiles,
        user: result.users
      } : undefined
    }));
  }

  async getJobById(id: number): Promise<JobWithPoster | undefined> {
    const [result] = await db
      .select()
      .from(jobs)
      .leftJoin(profiles, eq(jobs.postedById, profiles.userId))
      .leftJoin(users, eq(profiles.userId, users.id))
      .where(eq(jobs.id, id));

    if (!result) return undefined;

    return {
      ...result.jobs,
      poster: result.profiles && result.users ? {
        ...result.profiles,
        user: result.users
      } : undefined
    };
  }

  async createJob(jobData: InsertJob): Promise<Job> {
    const [job] = await db
      .insert(jobs)
      .values(jobData)
      .returning();
    
    return job;
  }

  async updateJob(id: number, jobData: Partial<InsertJob>): Promise<Job | undefined> {
    const [job] = await db
      .update(jobs)
      .set({ ...jobData, updatedAt: new Date() })
      .where(eq(jobs.id, id))
      .returning();
    
    return job;
  }

  async deleteJob(id: number): Promise<boolean> {
    const result = await db
      .update(jobs)
      .set({ isActive: false })
      .where(eq(jobs.id, id));
    
    return true;
  }

  // RFP operations
  async getAllRFPs(filters?: {
    tags?: string[];
    rfpType?: string;
    location?: string;
    isRemote?: boolean;
  }): Promise<RFPWithPoster[]> {
    let query = db
      .select()
      .from(rfps)
      .leftJoin(profiles, eq(rfps.postedById, profiles.userId))
      .leftJoin(users, eq(profiles.userId, users.id))
      .where(eq(rfps.isActive, true));

    const results = await query.orderBy(desc(rfps.createdAt));
    
    return results.map(result => ({
      ...result.rfps,
      poster: result.profiles && result.users ? {
        ...result.profiles,
        user: result.users
      } : undefined
    }));
  }

  async getRFPById(id: number): Promise<RFPWithPoster | undefined> {
    const [result] = await db
      .select()
      .from(rfps)
      .leftJoin(profiles, eq(rfps.postedById, profiles.userId))
      .leftJoin(users, eq(profiles.userId, users.id))
      .where(eq(rfps.id, id));

    if (!result) return undefined;

    return {
      ...result.rfps,
      poster: result.profiles && result.users ? {
        ...result.profiles,
        user: result.users
      } : undefined
    };
  }

  async createRFP(rfpData: InsertRFP): Promise<RFP> {
    const [rfp] = await db
      .insert(rfps)
      .values(rfpData)
      .returning();
    
    return rfp;
  }

  async updateRFP(id: number, rfpData: Partial<InsertRFP>): Promise<RFP | undefined> {
    const [rfp] = await db
      .update(rfps)
      .set({ ...rfpData, updatedAt: new Date() })
      .where(eq(rfps.id, id))
      .returning();
    
    return rfp;
  }

  async deleteRFP(id: number): Promise<boolean> {
    const result = await db
      .update(rfps)
      .set({ isActive: false })
      .where(eq(rfps.id, id));
    
    return true;
  }

  // Message operations
  async getMessagesByConnectionId(connectionId: number): Promise<Message[]> {
    const messages = await db
      .select()
      .from(messages)
      .where(eq(messages.connectionId, connectionId))
      .orderBy(asc(messages.createdAt));
    
    return messages;
  }

  async createMessage(messageData: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(messageData)
      .returning();
    
    return message;
  }

  async markMessagesAsRead(connectionId: number, userId: number): Promise<void> {
    await db
      .update(messages)
      .set({ isRead: true })
      .where(
        and(
          eq(messages.connectionId, connectionId),
          eq(messages.senderId, userId)
        )
      );
  }

  // Report operations
  async createReport(reportData: InsertReport): Promise<Report> {
    const [report] = await db
      .insert(reports)
      .values(reportData)
      .returning();
    
    return report;
  }

  async getAllReports(): Promise<Report[]> {
    const allReports = await db
      .select()
      .from(reports)
      .orderBy(desc(reports.createdAt));
    
    return allReports;
  }

  async getReportById(id: number): Promise<Report | undefined> {
    const [report] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, id));
    
    return report;
  }

  async updateReportStatus(id: number, status: string, adminNotes?: string, resolvedById?: number): Promise<Report | undefined> {
    const updateData: any = { 
      status,
      adminNotes: adminNotes || undefined,
      resolvedById: resolvedById || undefined
    };

    if (status === "Resolved" || status === "Dismissed") {
      updateData.resolvedAt = new Date();
    }

    const [report] = await db
      .update(reports)
      .set(updateData)
      .where(eq(reports.id, id))
      .returning();
    
    return report;
  }

  // Feedback operations
  async createFeedback(feedbackData: InsertFeedback): Promise<Feedback> {
    const [feedbackItem] = await db
      .insert(feedback)
      .values(feedbackData)
      .returning();
    
    return feedbackItem;
  }

  async getAllFeedback(): Promise<FeedbackWithUser[]> {
    const results = await db
      .select({
        id: feedback.id,
        userId: feedback.userId,
        message: feedback.message,
        category: feedback.category,
        createdAt: feedback.createdAt,
        userEmail: users.email,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userIdFromJoin: users.id,
      })
      .from(feedback)
      .leftJoin(users, eq(feedback.userId, users.id))
      .orderBy(desc(feedback.createdAt));
    
    // Transform to FeedbackWithUser type
    return results.map(row => ({
      id: row.id,
      userId: row.userId,
      message: row.message,
      category: row.category,
      createdAt: row.createdAt,
      user: row.userIdFromJoin ? {
        id: row.userIdFromJoin,
        email: row.userEmail!,
        firstName: row.userFirstName,
        lastName: row.userLastName,
      } : null
    }));
  }

  // Admin operations
  async blockUser(userId: number): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ isBlocked: true })
      .where(eq(users.id, userId))
      .returning();
    
    return user;
  }

  async unblockUser(userId: number): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ isBlocked: false })
      .where(eq(users.id, userId))
      .returning();
    
    return user;
  }

  async resetUserPassword(userId: number, newPassword: string): Promise<User | undefined> {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    const [user] = await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, userId))
      .returning();
    
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    const allUsers = await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));
    
    return allUsers;
  }

  async getAllConnections(): Promise<ConnectionWithProfiles[]> {
    const allConnections = await db
      .select()
      .from(connections)
      .leftJoin(profiles, eq(connections.requesterId, profiles.userId))
      .leftJoin(users, eq(profiles.userId, users.id))
      .orderBy(desc(connections.createdAt));

    const connectionsWithProfiles = await Promise.all(
      allConnections.map(async (result) => {
        const [recipientProfile] = await db
          .select()
          .from(profiles)
          .leftJoin(users, eq(profiles.userId, users.id))
          .where(eq(profiles.userId, result.connections.recipientId));

        return {
          ...result.connections,
          requester: result.profiles && result.users ? {
            ...result.profiles,
            user: result.users
          } : undefined,
          recipient: recipientProfile?.profiles && recipientProfile?.users ? {
            ...recipientProfile.profiles,
            user: recipientProfile.users
          } : undefined
        } as ConnectionWithProfiles;
      })
    );

    return connectionsWithProfiles;
  }
}

export const storage = new DatabaseStorage();