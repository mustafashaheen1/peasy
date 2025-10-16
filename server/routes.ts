import express, { type Express, type Request, type Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { db } from "../db";
import { messages } from "@shared/schema";
import { eq, and, asc } from "drizzle-orm";

// Helper function to calculate end time based on start time (adds 30 minutes)
function calculateEndTime(startTime: string): string {
  const [hours, minutes] = startTime.split(':').map(Number);
  let endHour = hours;
  let endMinute = minutes + 30;
  
  if (endMinute >= 60) {
    endHour += 1;
    endMinute -= 60;
  }
  
  if (endHour >= 24) {
    endHour -= 24;
  }
  
  return `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`;
}
import { 
  loginSchema,
  registerSchema,
  profileFormSchema,
  jobParsingSchema,
  insertProfileSchema,
  insertJobSchema,
  insertRfpSchema,
  insertConnectionSchema,
  insertMessageSchema,
  type User,
  type Profile,
  type Job,
  type RFP,
  type Connection,
  type Message,
  type ProfileWithUser,
  type JobWithPoster,
  type RFPWithPoster
} from "@shared/schema";
// import { assignUserRole, getRoleAssignmentReason } from "./roleAssignment";
// import { processReminders, sendTestReminder, getMeetingsNeedingReminders } from "./reminderService";
import nodemailer from "nodemailer";
import { setupAuth } from "./auth";
import multer from "multer";
import path from "path";
import fs from "fs";
import axios from "axios";
import { WebSocketServer, WebSocket } from "ws";
import passport from "passport";

// Email sending function with Gmail support and error handling
async function sendEmail(to: string, subject: string, html: string) {
  try {
    let transporter;
    
    // Check if Gmail credentials are provided
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      // Use Gmail SMTP
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_APP_PASSWORD,
        },
      });
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      // Use custom SMTP settings
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      // Fallback to test account for development
      let testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }
    
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.GMAIL_USER || '"MentorMatch" <noreply@mentormatch.com>',
      to,
      subject,
      html,
    });
    
    console.log("Message sent: %s", info.messageId);
    return info;
  } catch (error) {
    console.log("Email sending failed, logging message:", { to, subject });
    if (error instanceof Error && error.message.includes('Application-specific password')) {
      console.log("Gmail requires App Password - please update GMAIL_APP_PASSWORD with 16-character Google App Password");
    }
    throw error;
  }
}

// Helper function to send welcome email to new mentor
async function sendMentorWelcomeEmail(mentor: Mentor) {
  try {
    // Get the mentor welcome email template
    const template = await storage.getEmailTemplateByName("mentor_welcome");
    if (!template) {
      console.error("Mentor welcome email template not found");
      return null;
    }
    
    // Replace placeholders in the template
    let subject = template.subject;
    let body = template.body;
    
    // Replace name placeholder
    subject = subject.replace(/{name}/g, `${mentor.firstName}`);
    body = body.replace(/{name}/g, `${mentor.firstName} ${mentor.lastName}`);
    
    // Send the email
    return await sendEmail(mentor.email, subject, body);
  } catch (error) {
    console.error("Error sending mentor welcome email:", error);
    return null;
  }
}

// Helper function to send welcome email to new mentee
async function sendMenteeWelcomeEmail(mentee: Mentee) {
  try {
    // Get the mentee welcome email template
    const template = await storage.getEmailTemplateByName("mentee_welcome");
    if (!template) {
      console.error("Mentee welcome email template not found");
      return null;
    }
    
    // Replace placeholders in the template
    let subject = template.subject;
    let body = template.body;
    
    // Replace name placeholder
    subject = subject.replace(/{name}/g, `${mentee.firstName}`);
    body = body.replace(/{name}/g, `${mentee.firstName} ${mentee.lastName}`);
    
    // Send the email
    return await sendEmail(mentee.email, subject, body);
  } catch (error) {
    console.error("Error sending mentee welcome email:", error);
    return null;
  }
}

// Function to generate questions based on mentor and mentee profiles
function generateQuestions(mentorExpertise: string[], menteeInterests: string[], menteeGoals: string): string[] {
  const commonInterests = mentorExpertise.filter(item => menteeInterests.includes(item));
  
  const questions = [
    "What specific goals would you like to achieve through this peer coaching partnership?",
    "How can we best support each other's professional growth?",
    "What are your expectations from our coaching relationship?",
  ];
  
  // Add questions based on common interests
  if (commonInterests.length > 0) {
    commonInterests.forEach(interest => {
      questions.push(`What experience do you have with ${interest}?`);
      questions.push(`What challenges are you facing in ${interest}?`);
    });
  }
  
  // Add questions based on mentee goals
  if (menteeGoals) {
    questions.push(`How can we work together to achieve your goal of "${menteeGoals}"?`);
    questions.push(`What obstacles are preventing you from achieving "${menteeGoals}"?`);
  }
  
  // Limit to 10 questions maximum
  return questions.slice(0, 10);
}

// Function to match mentors with mentees
async function matchMentorsWithMentees(preferences: z.infer<typeof matchingPreferencesSchema>) {
  const mentors = await storage.getMentors();
  const mentees = await storage.getMentees();
  const existingMatches = await storage.getMatches();
  
  // Get already matched mentee IDs
  const matchedMenteeIds = new Set(existingMatches.map(match => match.menteeId));
  
  // Get mentees that are not yet matched
  const unmatchedMentees = mentees.filter(mentee => !matchedMenteeIds.has(mentee.id));
  
  // Count matches per mentor
  const mentorMatchCounts = new Map<number, number>();
  existingMatches.forEach(match => {
    mentorMatchCounts.set(match.mentorId, (mentorMatchCounts.get(match.mentorId) || 0) + 1);
  });
  
  // Find available mentors (those who haven't reached their limit)
  const availableMentors = mentors.filter(mentor => 
    (mentorMatchCounts.get(mentor.id) || 0) < (mentor.maxMentees || preferences.mentorLimit)
  );
  
  if (availableMentors.length === 0 || unmatchedMentees.length === 0) {
    return { matches: [], error: "No available mentors or unmatched mentees" };
  }
  
  // Calculate compatibility scores between mentors and mentees
  const potentialMatches: Array<{
    mentorId: number;
    menteeId: number;
    score: number;
  }> = [];
  
  for (const mentor of availableMentors) {
    for (const mentee of unmatchedMentees) {
      // Calculate compatibility score based on the selected algorithm
      let score = 0;
      
      if (preferences.algorithm === "Skill-based") {
        // Match based on mentor expertise matching mentee interests
        const commonSkills = mentor.expertise.filter(skill => 
          mentee.interests.includes(skill)
        ).length;
        score = (commonSkills / Math.max(mentor.expertise.length, mentee.interests.length)) * 100;
      } 
      else if (preferences.algorithm === "Interest-based") {
        // Match based on interests alignment
        const menteeInterestsSet = new Set(mentee.interests);
        let matchCount = 0;
        mentor.expertise.forEach(skill => {
          if (menteeInterestsSet.has(skill)) {
            matchCount++;
          }
        });
        score = (matchCount / mentor.expertise.length) * 100;
      }
      else if (preferences.algorithm === "Experience Level") {
        // Simple matching - can be enhanced with real experience level data
        score = Math.random() * 100;
      }
      else if (preferences.algorithm === "Industry Focus") {
        // Simple matching - can be enhanced with real industry data
        score = Math.random() * 100;
      }
      else {
        // Hybrid approach - for now just a random score
        score = Math.random() * 100;
      }
      
      potentialMatches.push({
        mentorId: mentor.id,
        menteeId: mentee.id,
        score: Math.round(score),
      });
    }
  }
  
  // Sort potential matches by score (descending)
  potentialMatches.sort((a, b) => b.score - a.score);
  
  // Assign mentees to mentors based on priorities
  const finalMatches: Array<{
    mentorId: number;
    menteeId: number;
    score: number;
  }> = [];
  
  const matchedMentors = new Set<number>();
  const newlyMatchedMentees = new Set<number>();
  
  if (preferences.priority === "Prioritize unmatched mentees") {
    // Try to match every mentee with their best mentor
    for (const mentee of unmatchedMentees) {
      const bestMatch = potentialMatches
        .filter(match => match.menteeId === mentee.id)
        .sort((a, b) => b.score - a.score)[0];
      
      if (bestMatch && !matchedMentors.has(bestMatch.mentorId)) {
        finalMatches.push(bestMatch);
        matchedMentors.add(bestMatch.mentorId);
        newlyMatchedMentees.add(bestMatch.menteeId);
      }
    }
  }
  else if (preferences.priority === "Prioritize experienced mentors") {
    // Sort mentors by some experience metric (for now just use ID as placeholder)
    const sortedMentors = [...availableMentors].sort((a, b) => b.id - a.id);
    
    for (const mentor of sortedMentors) {
      const bestMatch = potentialMatches
        .filter(match => 
          match.mentorId === mentor.id && 
          !newlyMatchedMentees.has(match.menteeId)
        )
        .sort((a, b) => b.score - a.score)[0];
      
      if (bestMatch) {
        finalMatches.push(bestMatch);
        newlyMatchedMentees.add(bestMatch.menteeId);
      }
    }
  }
  else if (preferences.priority === "Maximize match quality") {
    // Just take the top scoring matches until mentees are matched
    for (const match of potentialMatches) {
      if (!newlyMatchedMentees.has(match.menteeId) && 
          (mentorMatchCounts.get(match.mentorId) || 0) < preferences.mentorLimit) {
        finalMatches.push(match);
        newlyMatchedMentees.add(match.menteeId);
        mentorMatchCounts.set(match.mentorId, (mentorMatchCounts.get(match.mentorId) || 0) + 1);
      }
      
      if (newlyMatchedMentees.size === unmatchedMentees.length) {
        break;
      }
    }
  }
  else {
    // Balanced approach - use top scoring matches with a limit per mentor
    const mentorMatches = new Map<number, number>();
    
    for (const match of potentialMatches) {
      const currentMentorMatches = mentorMatches.get(match.mentorId) || 0;
      const totalMentorMatches = (mentorMatchCounts.get(match.mentorId) || 0) + currentMentorMatches;
      
      if (!newlyMatchedMentees.has(match.menteeId) && 
          totalMentorMatches < preferences.mentorLimit) {
        finalMatches.push(match);
        newlyMatchedMentees.add(match.menteeId);
        mentorMatches.set(match.mentorId, currentMentorMatches + 1);
      }
      
      if (newlyMatchedMentees.size === unmatchedMentees.length) {
        break;
      }
    }
  }
  
  return { matches: finalMatches, error: null };
}

// Helper function to verify a user has access to a match

async function verifyMatchAccess(userId: number, match: Match): Promise<boolean> {
  // First, get the user
  const user = await storage.getUserById(userId);
  if (!user) return false;
  
  // Check if user is admin (admins have access to all matches)
  if (user.isAdmin) return true;
  
  // If user is a mentor, check if they are the mentor for this match
  if (user.mentorId && match.mentorId === user.mentorId) return true;
  
  // If user is a mentee, check if they are the mentee for this match
  if (user.menteeId && match.menteeId === user.menteeId) return true;
  
  // User doesn't have access
  return false;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Setup authentication and get auth middleware
  const { isAuthenticated, isAdmin } = setupAuth(app);
  
  // Setup WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  // Client connection map for WebSocket: Map<userId, WebSocket>
  const clients = new Map<number, WebSocket>();
  
  // Handle WebSocket connections
  wss.on('connection', (ws) => {
    console.log('New WebSocket connection established');
    let userId: number | null = null;
    
    // Handle messages from the client
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        // Handle client authentication
        if (data.type === 'auth') {
          userId = parseInt(data.userId);
          if (!isNaN(userId)) {
            clients.set(userId, ws);
            console.log(`User ${userId} authenticated with WebSocket`);
          }
        }
        
        // Handle chat messages
        if (data.type === 'chat_message' && userId) {
          // Only process if we have an authenticated user
          const { matchId, content } = data;
          
          if (!matchId || !content) {
            return;
          }
          
          // Verify user has access to this connection
          const user = await storage.getUserById(userId);
          if (!user) return;
          
          const connection = await storage.getConnectionById(parseInt(matchId));
          if (!connection) return;
          
          // Check if user is part of this connection
          const requesterUserId = connection.requester.userId;
          const recipientUserId = connection.recipient.userId;
          
          if (requesterUserId !== userId && recipientUserId !== userId) {
            return;
          }
          
          // Save the message to the database using connectionId
          const [message] = await db.insert(messages).values({
            connectionId: parseInt(matchId),
            senderId: userId,
            content,
            isRead: false
          }).returning();
          
          // Determine the recipient userId
          let recipientId: number | null = null;
          
          if (user.mentorId && match.mentorId === user.mentorId) {
            // Sender is mentor, recipient is mentee
            const menteeUser = await storage.getUserByMenteeId(match.menteeId);
            if (menteeUser) recipientId = menteeUser.id;
          } else if (user.menteeId && match.menteeId === user.menteeId) {
            // Sender is mentee, recipient is mentor
            const mentorUser = await storage.getUserByMentorId(match.mentorId);
            if (mentorUser) recipientId = mentorUser.id;
          }
          
          // Find the recipient's WebSocket connection and send the message
          if (recipientId && clients.has(recipientId)) {
            const recipientWs = clients.get(recipientId);
            if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
              recipientWs.send(JSON.stringify({
                type: 'new_message',
                message
              }));
            }
          }
          
          // Send confirmation back to the sender
          ws.send(JSON.stringify({
            type: 'message_sent',
            message
          }));
        }
        
        // Handle "read" messages
        if (data.type === 'mark_read' && userId) {
          const { matchId } = data;
          if (!matchId) return;
          
          // Verify user has access to this match
          const user = await storage.getUserById(userId);
          if (!user) return;
          
          const match = await storage.getMatch(parseInt(matchId));
          if (!match) return;
          
          const hasAccess = await verifyMatchAccess(userId, match);
          if (!hasAccess) return;
          
          // Mark messages as read
          await storage.markMessagesAsRead(parseInt(matchId), userId);
          
          // Send confirmation back to the client
          ws.send(JSON.stringify({
            type: 'messages_marked_read',
            matchId
          }));
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    // Handle connection closing
    ws.on('close', () => {
      if (userId) {
        clients.delete(userId);
        console.log(`User ${userId} disconnected from WebSocket`);
      }
    });
  });
  
  // Setup file upload for profile pictures
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  
  // Serve uploads directory statically
  app.use('/uploads', express.static(uploadsDir));
  
  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, uploadsDir);
      },
      filename: (_req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
      }
    }),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
    fileFilter: (_req, file, cb) => {
      const allowedTypes = /jpeg|jpg|png|gif/;
      const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
      const mimetype = allowedTypes.test(file.mimetype);
      
      if (ext && mimetype) {
        return cb(null, true);
      }
      
      cb(new Error('Only images are allowed'));
    }
  });
  
  // Authentication is set up in setupAuth function with middleware imported above
  
  // API routes
  app.get("/api/stats", async (_req: Request, res: Response) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });
  
  // Mentor routes
  app.get("/api/mentors", async (_req: Request, res: Response) => {
    try {
      const mentors = await storage.getMentors();
      res.json(mentors);
    } catch (error) {
      console.error("Error fetching mentors:", error);
      res.status(500).json({ message: "Failed to fetch mentors" });
    }
  });
  
  app.get("/api/mentors/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid mentor ID" });
      }
      
      const mentor = await storage.getMentor(id);
      if (!mentor) {
        return res.status(404).json({ message: "Mentor not found" });
      }
      
      res.json(mentor);
    } catch (error) {
      console.error("Error fetching mentor:", error);
      res.status(500).json({ message: "Failed to fetch mentor" });
    }
  });
  
  app.post("/api/mentors", async (req: Request, res: Response) => {
    try {
      const result = insertMentorSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid mentor data", errors: result.error.format() });
      }
      
      const existingMentor = await storage.getMentorByEmail(result.data.email);
      if (existingMentor) {
        return res.status(409).json({ message: "A mentor with this email already exists" });
      }
      
      const mentor = await storage.createMentor(result.data);
      
      // Send welcome email to the new mentor
      try {
        await sendMentorWelcomeEmail(mentor);
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
        // Continue with the response even if email fails
      }
      
      res.status(201).json(mentor);
    } catch (error) {
      console.error("Error creating mentor:", error);
      res.status(500).json({ message: "Failed to create mentor" });
    }
  });
  
  app.put("/api/mentors/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid mentor ID" });
      }
      
      const result = insertMentorSchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid mentor data", errors: result.error.format() });
      }
      
      const updatedMentor = await storage.updateMentor(id, result.data);
      if (!updatedMentor) {
        return res.status(404).json({ message: "Mentor not found" });
      }
      
      res.json(updatedMentor);
    } catch (error) {
      console.error("Error updating mentor:", error);
      res.status(500).json({ message: "Failed to update mentor" });
    }
  });
  
  app.delete("/api/mentors/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid mentor ID" });
      }
      
      const deleted = await storage.deleteMentor(id);
      if (!deleted) {
        return res.status(404).json({ message: "Mentor not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting mentor:", error);
      res.status(500).json({ message: "Failed to delete mentor" });
    }
  });
  
  // Mentee routes
  app.get("/api/mentees", async (_req: Request, res: Response) => {
    try {
      const mentees = await storage.getMentees();
      res.json(mentees);
    } catch (error) {
      console.error("Error fetching mentees:", error);
      res.status(500).json({ message: "Failed to fetch mentees" });
    }
  });
  
  app.get("/api/mentees/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid mentee ID" });
      }
      
      const mentee = await storage.getMentee(id);
      if (!mentee) {
        return res.status(404).json({ message: "Mentee not found" });
      }
      
      res.json(mentee);
    } catch (error) {
      console.error("Error fetching mentee:", error);
      res.status(500).json({ message: "Failed to fetch mentee" });
    }
  });
  
  app.post("/api/mentees", async (req: Request, res: Response) => {
    try {
      const result = insertMenteeSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid mentee data", errors: result.error.format() });
      }
      
      const existingMentee = await storage.getMenteeByEmail(result.data.email);
      if (existingMentee) {
        return res.status(409).json({ message: "A mentee with this email already exists" });
      }
      
      const mentee = await storage.createMentee(result.data);
      
      // Send welcome email to the new mentee
      try {
        await sendMenteeWelcomeEmail(mentee);
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
        // Continue with the response even if email fails
      }
      
      res.status(201).json(mentee);
    } catch (error) {
      console.error("Error creating mentee:", error);
      res.status(500).json({ message: "Failed to create mentee" });
    }
  });
  
  app.put("/api/mentees/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid mentee ID" });
      }
      
      const result = insertMenteeSchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid mentee data", errors: result.error.format() });
      }
      
      const updatedMentee = await storage.updateMentee(id, result.data);
      if (!updatedMentee) {
        return res.status(404).json({ message: "Mentee not found" });
      }
      
      res.json(updatedMentee);
    } catch (error) {
      console.error("Error updating mentee:", error);
      res.status(500).json({ message: "Failed to update mentee" });
    }
  });
  
  app.delete("/api/mentees/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid mentee ID" });
      }
      
      const deleted = await storage.deleteMentee(id);
      if (!deleted) {
        return res.status(404).json({ message: "Mentee not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting mentee:", error);
      res.status(500).json({ message: "Failed to delete mentee" });
    }
  });
  
  // Match routes
  app.get("/api/matches", async (_req: Request, res: Response) => {
    try {
      const matches = await storage.getMatchesWithDetails();
      res.json(matches);
    } catch (error) {
      console.error("Error fetching matches:", error);
      res.status(500).json({ message: "Failed to fetch matches" });
    }
  });
  
  app.get("/api/matches/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid match ID" });
      }
      
      const match = await storage.getMatchWithDetails(id);
      if (!match) {
        return res.status(404).json({ message: "Match not found" });
      }
      
      res.json(match);
    } catch (error) {
      console.error("Error fetching match:", error);
      res.status(500).json({ message: "Failed to fetch match" });
    }
  });
  
  app.post("/api/matches", async (req: Request, res: Response) => {
    try {
      const result = insertMatchSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid match data", errors: result.error.format() });
      }
      
      // Verify mentor and mentee exist
      const mentor = await storage.getMentor(result.data.mentorId);
      if (!mentor) {
        return res.status(404).json({ message: "Mentor not found" });
      }
      
      const mentee = await storage.getMentee(result.data.menteeId);
      if (!mentee) {
        return res.status(404).json({ message: "Mentee not found" });
      }
      
      // Generate questions if not provided
      let questions = result.data.questions;
      if (!questions || questions.length === 0) {
        questions = generateQuestions(mentor.expertise, mentee.interests, mentee.goals);
      }
      
      const match = await storage.createMatch({ ...result.data, questions });
      res.status(201).json(match);
    } catch (error) {
      console.error("Error creating match:", error);
      res.status(500).json({ message: "Failed to create match" });
    }
  });
  
  app.put("/api/matches/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid match ID" });
      }
      
      const result = insertMatchSchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid match data", errors: result.error.format() });
      }
      
      const updatedMatch = await storage.updateMatch(id, result.data);
      if (!updatedMatch) {
        return res.status(404).json({ message: "Match not found" });
      }
      
      res.json(updatedMatch);
    } catch (error) {
      console.error("Error updating match:", error);
      res.status(500).json({ message: "Failed to update match" });
    }
  });
  
  app.delete("/api/matches/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid match ID" });
      }
      
      const deleted = await storage.deleteMatch(id);
      if (!deleted) {
        return res.status(404).json({ message: "Match not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting match:", error);
      res.status(500).json({ message: "Failed to delete match" });
    }
  });
  
  // Email template routes
  app.get("/api/email-templates", async (_req: Request, res: Response) => {
    try {
      const templates = await storage.getEmailTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching email templates:", error);
      res.status(500).json({ message: "Failed to fetch email templates" });
    }
  });
  
  app.get("/api/email-templates/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid template ID" });
      }
      
      const template = await storage.getEmailTemplate(id);
      if (!template) {
        return res.status(404).json({ message: "Email template not found" });
      }
      
      res.json(template);
    } catch (error) {
      console.error("Error fetching email template:", error);
      res.status(500).json({ message: "Failed to fetch email template" });
    }
  });
  
  app.put("/api/email-templates/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid template ID" });
      }
      
      const result = insertEmailTemplateSchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid template data", errors: result.error.format() });
      }
      
      const updatedTemplate = await storage.updateEmailTemplate(id, result.data);
      if (!updatedTemplate) {
        return res.status(404).json({ message: "Email template not found" });
      }
      
      res.json(updatedTemplate);
    } catch (error) {
      console.error("Error updating email template:", error);
      res.status(500).json({ message: "Failed to update email template" });
    }
  });
  
  // Generate matches endpoint
  app.post("/api/generate-matches", async (req: Request, res: Response) => {
    try {
      const result = matchingPreferencesSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid matching preferences", errors: result.error.format() });
      }
      
      const { matches, error } = await matchMentorsWithMentees(result.data);
      
      if (error) {
        return res.status(400).json({ message: error });
      }
      
      if (matches.length === 0) {
        return res.status(200).json({ message: "No new matches could be generated", matches: [] });
      }
      
      // Create matches in storage
      const createdMatches = [];
      
      for (const match of matches) {
        const mentor = await storage.getMentor(match.mentorId);
        const mentee = await storage.getMentee(match.menteeId);
        
        if (!mentor || !mentee) {
          continue;
        }
        
        // Generate questions based on mentor and mentee profiles
        const questions = generateQuestions(mentor.expertise, mentee.interests, mentee.goals);
        
        const createdMatch = await storage.createMatch({
          mentorId: match.mentorId,
          menteeId: match.menteeId,
          matchScore: match.score,
          status: "Pending",
          emailSent: false,
          questions,
          meetingScheduled: false,
        });
        
        // Send emails if requested
        if (result.data.sendEmails) {
          try {
            const template = await storage.getEmailTemplateByName("match_notification");
            
            if (template) {
              // Send email to mentor
              let mentorEmail = template.body
                .replace(/{name}/g, `${mentor.firstName} ${mentor.lastName}`)
                .replace(/{mentorOrMentee}/g, "mentee")
                .replace(/{matchName}/g, `${mentee.firstName} ${mentee.lastName}`)
                .replace(/{matchRole}/g, mentee.role)
                .replace(/{matchBio}/g, mentee.goals)
                .replace(/{calendlyLink}/g, mentor.personalCalendarLink || "https://calendly.com/")
                .replace(/{questions}/g, questions.map(q => `- ${q}`).join("\n"));
              
              let mentorSubject = template.subject.replace(/{mentorOrMentee}/g, "mentee");
              
              await sendEmail(mentor.email, mentorSubject, mentorEmail);
              
              // Send email to mentee
              let menteeEmail = template.body
                .replace(/{name}/g, `${mentee.firstName} ${mentee.lastName}`)
                .replace(/{mentorOrMentee}/g, "mentor")
                .replace(/{matchName}/g, `${mentor.firstName} ${mentor.lastName}`)
                .replace(/{matchRole}/g, mentor.role)
                .replace(/{matchBio}/g, mentor.bio)
                .replace(/{calendlyLink}/g, mentor.personalCalendarLink || "https://calendly.com/")
                .replace(/{questions}/g, questions.map(q => `- ${q}`).join("\n"));
              
              let menteeSubject = template.subject.replace(/{mentorOrMentee}/g, "mentor");
              
              await sendEmail(mentee.email, menteeSubject, menteeEmail);
              
              // Update match to indicate emails were sent
              await storage.updateMatch(createdMatch.id, { emailSent: true });
            }
          } catch (emailError) {
            console.error(`Error sending email for match ${createdMatch.id}:`, emailError);
          }
        }
        
        const matchWithDetails = await storage.getMatchWithDetails(createdMatch.id);
        if (matchWithDetails) {
          createdMatches.push(matchWithDetails);
        }
      }
      
      res.status(201).json({
        message: `Successfully created ${createdMatches.length} matches`,
        matches: createdMatches
      });
    } catch (error) {
      console.error("Error generating matches:", error);
      res.status(500).json({ message: "Failed to generate matches" });
    }
  });
  
  // Send match email endpoint
  app.post("/api/matches/:id/send-email", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid match ID" });
      }
      
      const match = await storage.getMatchWithDetails(id);
      if (!match) {
        return res.status(404).json({ message: "Match not found" });
      }
      
      const template = await storage.getEmailTemplateByName("match_notification");
      if (!template) {
        return res.status(404).json({ message: "Email template not found" });
      }
      
      // Send email to mentor
      let mentorEmail = template.body
        .replace(/{name}/g, `${match.mentor.firstName} ${match.mentor.lastName}`)
        .replace(/{mentorOrMentee}/g, "mentee")
        .replace(/{matchName}/g, `${match.mentee.firstName} ${match.mentee.lastName}`)
        .replace(/{matchRole}/g, match.mentee.role)
        .replace(/{matchBio}/g, match.mentee.goals)
        .replace(/{calendlyLink}/g, match.mentor.personalCalendarLink || "https://calendly.com/")
        .replace(/{questions}/g, match.questions ? match.questions.map(q => `- ${q}`).join("\n") : "");
      
      let mentorSubject = template.subject.replace(/{mentorOrMentee}/g, "mentee");
      
      await sendEmail(match.mentor.email, mentorSubject, mentorEmail);
      
      // Send email to mentee
      let menteeEmail = template.body
        .replace(/{name}/g, `${match.mentee.firstName} ${match.mentee.lastName}`)
        .replace(/{mentorOrMentee}/g, "mentor")
        .replace(/{matchName}/g, `${match.mentor.firstName} ${match.mentor.lastName}`)
        .replace(/{matchRole}/g, match.mentor.role)
        .replace(/{matchBio}/g, match.mentor.bio)
        .replace(/{calendlyLink}/g, match.mentor.personalCalendarLink || "https://calendly.com/")
        .replace(/{questions}/g, match.questions ? match.questions.map(q => `- ${q}`).join("\n") : "");
      
      let menteeSubject = template.subject.replace(/{mentorOrMentee}/g, "mentor");
      
      await sendEmail(match.mentee.email, menteeSubject, menteeEmail);
      
      // Update match to indicate emails were sent
      const updatedMatch = await storage.updateMatch(id, { emailSent: true });
      
      res.json({ message: "Emails sent successfully", match: updatedMatch });
    } catch (error) {
      console.error("Error sending match emails:", error);
      res.status(500).json({ message: "Failed to send emails" });
    }
  });
  
  // Send connection reminder email endpoint
  app.post("/api/matches/:id/send-reminder", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid match ID" });
      }
      
      const match = await storage.getMatchWithDetails(id);
      if (!match) {
        return res.status(404).json({ message: "Match not found" });
      }
      
      const template = await storage.getEmailTemplateByName("meeting_reminder");
      if (!template) {
        return res.status(404).json({ message: "Email template not found" });
      }
      
      // Send reminder to mentor
      let mentorEmail = template.body
        .replace(/{name}/g, `${match.mentor.firstName} ${match.mentor.lastName}`)
        .replace(/{matchName}/g, `${match.mentee.firstName} ${match.mentee.lastName}`);
      
      await sendEmail(match.mentor.email, template.subject, mentorEmail);
      
      // Send reminder to mentee
      let menteeEmail = template.body
        .replace(/{name}/g, `${match.mentee.firstName} ${match.mentee.lastName}`)
        .replace(/{matchName}/g, `${match.mentor.firstName} ${match.mentor.lastName}`);
      
      await sendEmail(match.mentee.email, template.subject, menteeEmail);
      
      res.json({ message: "Reminder emails sent successfully" });
    } catch (error) {
      console.error("Error sending reminder emails:", error);
      res.status(500).json({ message: "Failed to send reminder emails" });
    }
  });
  
  // Questionnaire-based registration endpoint
  app.post('/api/register-with-questionnaire', async (req: Request, res: Response) => {
    try {
      // Simple validation for the questionnaire data
      const { email, password, firstName, lastName, ...questionnaire } = req.body;
      
      if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({ 
          message: "Missing required fields: email, password, firstName, lastName" 
        });
      }

      const questionnaireData = req.body;

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(questionnaireData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Determine role based on questionnaire responses
      const assignedRole = assignUserRole(questionnaireData);
      const assignmentReason = getRoleAssignmentReason(questionnaireData, assignedRole);

      // Create the user account
      const newUser = await storage.createUser({
        email: questionnaireData.email,
        password: questionnaireData.password,
        userType: assignedRole,
        firstName: questionnaireData.firstName,
        lastName: questionnaireData.lastName,
        isAdmin: false
      });

      // Create mentor or mentee profile based on assigned role
      let profileId: number;
      
      if (assignedRole === 'Mentor') {
        const mentorProfile = await storage.createMentor({
          firstName: questionnaireData.firstName,
          lastName: questionnaireData.lastName,
          email: questionnaireData.email,
          role: questionnaireData.currentRole || 'Professional',
          expertise: questionnaireData.areasOfExpertise ? [questionnaireData.areasOfExpertise] : ['General'],
          bio: `Experienced professional with ${questionnaireData.yearsOfExperience || 'several'} years of experience in ${questionnaireData.currentRole || 'their field'}.`,
          maxMentees: 3
        });
        profileId = mentorProfile.id;
        
        // Update user with mentor ID
        await storage.updateUser(newUser.id, { mentorId: profileId });
        
        // Send welcome email
        await sendMentorWelcomeEmail(mentorProfile);
      } else {
        const menteeProfile = await storage.createMentee({
          firstName: questionnaireData.firstName,
          lastName: questionnaireData.lastName,
          email: questionnaireData.email,
          role: questionnaireData.currentRole || 'Student/Professional',
          interests: questionnaireData.areasOfExpertise ? [questionnaireData.areasOfExpertise] : ['General'],
          goals: questionnaireData.learningGoals || 'Professional development and growth'
        });
        profileId = menteeProfile.id;
        
        // Update user with mentee ID
        await storage.updateUser(newUser.id, { menteeId: profileId });
        
        // Send welcome email
        await sendMenteeWelcomeEmail(menteeProfile);
      }

      // Get updated user with profile IDs
      const updatedUser = await storage.getUser(newUser.id);

      res.status(201).json({
        assignedRole,
        reason: assignmentReason,
        user: updatedUser
      });

    } catch (error) {
      console.error("Error in questionnaire registration:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  // TEMPORARY: Ensure admin user exists with proper password hashing
  app.get('/api/ensure-admin', async (req: Request, res: Response) => {
    try {
      // Check if admin exists
      let admin = await storage.getUserByEmail('admin@mentormatch.com');
      
      // If admin exists, update password to ensure it's correctly hashed
      if (admin) {
        admin = await storage.updateUser(admin.id, {
          password: 'admin123'
        });
        return res.status(200).json({ message: 'Admin password updated' });
      } else {
        // Create admin if it doesn't exist
        admin = await storage.createUser({
          email: 'admin@mentormatch.com',
          password: 'admin123',
          userType: 'Admin',
          isAdmin: true,
          mentorId: null,
          menteeId: null
        });
        return res.status(201).json({ message: 'Admin user created' });
      }
    } catch (error) {
      console.error('Error ensuring admin:', error);
      return res.status(500).json({ message: 'Failed to ensure admin user' });
    }
  });
  
  // Update admin password
  app.post('/api/update-admin-password', async (req: Request, res: Response) => {
    try {
      const { newPassword } = req.body;
      
      if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
      }
      
      const admin = await storage.getUserByEmail('admin@mentormatch.com');
      if (!admin) {
        return res.status(404).json({ message: 'Admin user not found' });
      }
      
      // Update admin password
      await storage.updateUser(admin.id, { password: newPassword });
      
      res.status(200).json({ message: 'Admin password updated successfully' });
    } catch (error) {
      console.error('Error updating admin password:', error);
      res.status(500).json({ message: 'Failed to update admin password' });
    }
  });
  
  // Create new admin user with custom password
  app.post('/api/create-admin', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password || typeof email !== 'string' || typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ message: 'Valid email and password (min 6 chars) required' });
      }
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ message: 'User with this email already exists' });
      }
      
      // Create new admin user
      const user = await storage.createUser({
        email,
        password,
        userType: 'Admin',
        isAdmin: true,
        mentorId: null,
        menteeId: null
      });
      
      res.status(201).json({ 
        message: 'New admin created successfully',
        admin: {
          id: user.id,
          email: user.email,
          userType: user.userType,
          isAdmin: user.isAdmin
        }
      });
    } catch (error) {
      console.error('Error creating admin user:', error);
      res.status(500).json({ message: 'Failed to create admin user' });
    }
  });

  // Authentication routes are handled in auth.ts
  
  // Test account creation route (for development only)
  app.get('/api/test-accounts', async (req: Request, res: Response) => {
    try {
      // Check if accounts already exist
      const existingMentor = await storage.getMentorByEmail("mentor@test.com");
      const existingMentee = await storage.getMenteeByEmail("mentee@test.com");

      // Return the existing accounts info
      res.json({
        message: "Test accounts information",
        accounts: {
          mentor: {
            email: "mentor@test.com",
            password: "password123"
          },
          mentee: {
            email: "mentee@test.com",
            password: "password123"
          }
        },
        status: {
          mentorExists: !!existingMentor,
          menteeExists: !!existingMentee
        }
      });
    } catch (error) {
      console.error("Error getting test accounts:", error);
      res.status(500).json({ message: "Failed to get test accounts information" });
    }
  });
  
  app.get('/api/me', isAuthenticated, async (req: Request, res: Response) => {
    const user = req.user as User;
    
    // Get full user profile with firstName and lastName
    let firstName = '';
    let lastName = '';
    
    // If user is a mentor, get mentor details
    if (user.userType === 'Mentor' && user.mentorId) {
      const mentor = await storage.getMentor(user.mentorId);
      if (mentor) {
        firstName = mentor.firstName;
        lastName = mentor.lastName;
      }
    } 
    // If user is a mentee, get mentee details
    else if (user.userType === 'Mentee' && user.menteeId) {
      const mentee = await storage.getMentee(user.menteeId);
      if (mentee) {
        firstName = mentee.firstName;
        lastName = mentee.lastName;
      }
    }
    
    res.json({
      id: user.id,
      email: user.email,
      userType: user.userType,
      isAdmin: user.isAdmin,
      mentorId: user.mentorId,
      menteeId: user.menteeId,
      firstName,
      lastName
    });
  });
  
  // User profile update endpoint
  app.put('/api/users/:id', isAuthenticated, async (req: Request, res: Response) => {
    const userId = parseInt(req.params.id);
    const currentAuthUser = req.user as User;
    
    // Make sure users can only update their own profile unless they're an admin
    if (currentAuthUser.id !== userId && !currentAuthUser.isAdmin) {
      return res.status(403).json({ message: 'You are not authorized to update this user profile' });
    }
    
    try {
      // Get the current user
      const currentUser = await storage.getUserById(userId);
      if (!currentUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Update user record - convert snake_case to camelCase for DB
      const { first_name, last_name, ...otherFields } = req.body;
      const updatedUser = await storage.updateUser(userId, {
        firstName: first_name,
        lastName: last_name,
        ...otherFields
      });
      
      if (updatedUser) {
        // Also update mentor/mentee profile if applicable
        if (updatedUser.userType === 'Mentor' && updatedUser.mentorId) {
          await storage.updateMentor(updatedUser.mentorId, {
            firstName: first_name,
            lastName: last_name
          });
        } else if (updatedUser.userType === 'Mentee' && updatedUser.menteeId) {
          await storage.updateMentee(updatedUser.menteeId, {
            firstName: first_name,
            lastName: last_name
          });
        }
      
        // If the user is updating their own profile, update the session
        if (currentAuthUser.id === userId) {
          req.login(updatedUser as Express.User, (err) => {
            if (err) {
              return res.status(500).json({ message: 'Session update failed' });
            }
            return res.json(updatedUser);
          });
        } else {
          return res.json(updatedUser);
        }
      } else {
        return res.status(404).json({ message: 'Failed to update user profile' });
      }
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({ message: 'Failed to update user profile' });
    }
  });
  
  // File upload endpoint for profile photos
  app.post('/api/upload-photo', isAuthenticated, upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }
      
      const user = req.user as User;
      const userType = user.userType as 'Mentor' | 'Mentee';
      
      if (userType !== 'Mentor' && userType !== 'Mentee') {
        return res.status(400).json({ message: 'Invalid user type for photo upload' });
      }
      
      const photoUrl = await storage.saveProfilePhoto(user.id, req.file.filename, userType);
      
      res.json({ photoUrl });
    } catch (error) {
      console.error('Error uploading photo:', error);
      res.status(500).json({ message: 'Failed to upload photo' });
    }
  });
  
  // Chat message routes
  app.get('/api/matches/:matchId/messages', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const matchId = parseInt(req.params.matchId);
      const user = req.user as User;
      
      // Try to get connection first (new system)
      const connection = await storage.getConnectionById(matchId);
      
      if (connection) {
        // Using connections system
        // Check if the user is part of this connection
        const requesterUserId = connection.requester.userId;
        const recipientUserId = connection.recipient.userId;
        
        if (requesterUserId !== user.id && recipientUserId !== user.id) {
          return res.status(403).json({ message: 'You do not have access to this connection' });
        }
        
        // Only allow messages if connection is accepted
        if (connection.status !== 'Connected') {
          return res.json([]); // Return empty array for pending connections
        }
        
        // Get messages directly from database
        console.log('📨 Fetching messages for connectionId:', matchId);
        const chatMessages = await db.select().from(messages).where(eq(messages.connectionId, matchId)).orderBy(asc(messages.createdAt));
        console.log('📬 Found messages:', chatMessages.length);
        
        // Mark messages from the other user as read
        await db.update(messages)
          .set({ isRead: true })
          .where(and(
            eq(messages.connectionId, matchId),
            eq(messages.senderId, requesterUserId === user.id ? recipientUserId : requesterUserId)
          ));
        
        res.json(chatMessages);
      } else {
        // Fallback to old matches system
        const match = await storage.getMatch(matchId);
        if (!match) {
          return res.status(404).json({ message: 'Match or connection not found' });
        }
        
        // Check if the user is either the mentor or mentee in this match
        const hasAccess = await verifyMatchAccess(user.id, match);
        if (!hasAccess) {
          return res.status(403).json({ message: 'You do not have access to this match' });
        }
        
        // Mark all messages from the other user as read
        await storage.markMessagesAsRead(matchId, user.id);
        
        // Get messages
        const messages = await storage.getChatMessagesByMatchId(matchId);
        res.json(messages);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      res.status(500).json({ message: 'Failed to fetch messages' });
    }
  });
  
  app.post('/api/matches/:matchId/messages', isAuthenticated, async (req: Request, res: Response) => {
    console.log('🚀 POST /api/matches/:matchId/messages route HIT!');
    try {
      const matchId = parseInt(req.params.matchId);
      const user = req.user as User;
      const { content, isSystemMessage = false } = req.body;
      console.log('📝 Message data:', { matchId, userId: user.id, content });
      
      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        return res.status(400).json({ message: 'Message content is required' });
      }
      
      // Try to get connection first (new system)
      console.log('🔍 POST: Looking for connection with ID:', matchId);
      const connection = await storage.getConnectionById(matchId);
      console.log('🔍 POST: Connection found?', !!connection, connection ? 'YES - using new system' : 'NO - falling back to old system');
      
      if (connection) {
        // Using connections system
        // Check if the user is part of this connection
        const requesterUserId = connection.requester.userId;
        const recipientUserId = connection.recipient.userId;
        
        if (requesterUserId !== user.id && recipientUserId !== user.id) {
          return res.status(403).json({ message: 'You do not have access to this connection' });
        }
        
        // Only allow messages if connection is accepted
        if (connection.status !== 'Connected') {
          return res.status(403).json({ message: 'Cannot send messages to pending connections' });
        }
        
        // Create the message directly (not using old storage function)
        console.log('💬 Creating message with:', { connectionId: matchId, senderId: user.id, content });
        const [message] = await db.insert(messages).values({
          connectionId: matchId,  // Use connectionId for the new schema
          senderId: user.id,
          content,
          isRead: false
        }).returning();
        
        console.log('✅ Message created:', message);
        res.status(201).json(message);
      } else {
        // Fallback to old matches system
        const match = await storage.getMatch(matchId);
        if (!match) {
          return res.status(404).json({ message: 'Match or connection not found' });
        }
        
        // Check if the user is either the mentor or mentee in this match
        const hasAccess = await verifyMatchAccess(user.id, match);
        if (!hasAccess) {
          return res.status(403).json({ message: 'You do not have access to this match' });
        }
        
        // Create the message
        const messageData: any = {
          matchId,
          content,
          isRead: false,
          isSystemMessage
        };
        
        // For system messages, don't include sender info
        if (!isSystemMessage) {
          messageData.senderId = user.id;
          messageData.senderType = user.userType;
        }
        
        const message = await storage.createChatMessage(messageData);
        
        res.status(201).json(message);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      res.status(500).json({ message: 'Failed to send message' });
    }
  });
  
  // Mark messages as read for a match
  app.post('/api/matches/:matchId/messages/read', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const matchId = parseInt(req.params.matchId);
      const user = req.user as User;
      
      // Verify that the user is part of this match
      const match = await storage.getMatch(matchId);
      if (!match) {
        return res.status(404).json({ message: 'Match not found' });
      }
      
      // Check if the user is either the mentor or mentee in this match
      const hasAccess = await verifyMatchAccess(user.id, match);
      if (!hasAccess) {
        return res.status(403).json({ message: 'You do not have access to this match' });
      }
      
      // Mark messages as read
      await storage.markMessagesAsRead(matchId, user.id);
      res.sendStatus(200);
    } catch (error) {
      console.error('Error marking messages as read:', error);
      res.status(500).json({ message: 'Failed to mark messages as read' });
    }
  });

  // Get unread message count for a user
  app.get('/api/messages/unread', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as User;
      const count = await storage.getUnreadMessageCount(user.id);
      res.json({ count });
    } catch (error) {
      console.error('Error getting unread message count:', error);
      res.status(500).json({ message: 'Failed to get unread message count' });
    }
  });

  // Calendly API integration endpoints
  app.get('/api/calendly/event-types', isAuthenticated, async (req: Request, res: Response) => {
    try {
      // Get user details to determine which Calendly account to use
      const user = req.user as User;
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // If the user is a mentor, use their Calendly link if available
      let calendlyUsername = '';
      if (user.mentorId) {
        const mentor = await storage.getMentor(user.mentorId);
        if (mentor?.personalCalendarLink) {
          // Extract username from Calendly link
          const matches = mentor.personalCalendarLink.match(/calendly\.com\/([^\/]+)/);
          if (matches && matches[1]) {
            calendlyUsername = matches[1];
          }
        }
      }
      
      // Use the environment variable if no specific user is available
      const userUri = process.env.CALENDLY_USER_URI || '';
      const apiKey = process.env.CALENDLY_API_KEY || '';
      
      if (!apiKey) {
        return res.status(500).json({ 
          message: 'Calendly API key not configured',
          eventTypes: []
        });
      }
      
      // Make request to Calendly API
      try {
        // The user parameter expects a fully qualified URI, not just a username
        // Ensure the CALENDLY_USER_URI is a full URI (https://api.calendly.com/users/XXXX)
        console.log('Using Calendly User URI:', userUri);
        
        const response = await axios.get('https://api.calendly.com/event_types', {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          params: {
            // Don't add any parameters that are empty
            ...(userUri ? { user: userUri } : {}),
            active: true
          }
        });
        
        // Map response to our format
        const eventTypes = response.data.collection.map((event: any) => ({
          uri: event.uri,
          name: event.name,
          slug: event.slug,
          active: event.active,
          scheduling_url: event.scheduling_url,
          duration: event.duration
        }));
        
        res.json(eventTypes);
      } catch (apiError: any) {
        console.error('Error fetching Calendly event types:', apiError.response?.data || apiError.message);
        res.status(apiError.response?.status || 500).json({ 
          message: 'Failed to fetch Calendly event types',
          error: apiError.response?.data || apiError.message,
          eventTypes: []
        });
      }
    } catch (error) {
      console.error('Error in Calendly event types endpoint:', error);
      res.status(500).json({ message: 'Internal server error', eventTypes: [] });
    }
  });

  app.get('/api/calendly/events', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const matchId = parseInt(req.query.matchId as string);
      if (isNaN(matchId)) {
        return res.status(400).json({ message: 'Invalid match ID' });
      }
      
      // Check if user has access to this match
      const user = req.user as User;
      const match = await storage.getMatch(matchId);
      
      if (!match) {
        return res.status(404).json({ message: 'Match not found' });
      }
      
      if (!await verifyMatchAccess(user.id, match)) {
        return res.status(403).json({ message: 'You do not have access to this match' });
      }
      
      // Use the Calendly API to fetch scheduled events
      const userUri = process.env.CALENDLY_USER_URI || '';
      const apiKey = process.env.CALENDLY_API_KEY || '';
      
      console.log('Calendly credentials for events endpoint:', { 
        hasApiKey: !!apiKey,
        hasUserUri: !!userUri 
      });
      
      if (!apiKey) {
        return res.status(200).json([]);
      }
      
      // For simplicity, we're checking if the match has a meeting date already
      if (match.meetingScheduled && match.meetingDate) {
        // Return the scheduled meeting from our database
        return res.json([{
          uri: `calendly-event-${matchId}`,
          name: 'Mentoring Session',
          status: 'active',
          start_time: match.meetingDate.toISOString(),
          end_time: new Date(match.meetingDate.getTime() + 60 * 60 * 1000).toISOString(), // Assume 1-hour meetings
          event_type: 'mentoring_session',
          invitees: []
        }]);
      }
      
      // If no meeting is scheduled yet, return empty array
      return res.json([]);
    } catch (error) {
      console.error('Error fetching Calendly events:', error);
      res.status(500).json({ message: 'Failed to fetch scheduled events' });
    }
  });

  app.post('/api/calendly/track-event', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { matchId, eventUri, eventTime } = req.body;
      
      if (!matchId || !eventUri || !eventTime) {
        return res.status(400).json({ message: 'Missing required fields' });
      }
      
      // Check if user has access to this match
      const user = req.user as User;
      const match = await storage.getMatch(matchId);
      
      if (!match) {
        return res.status(404).json({ message: 'Match not found' });
      }
      
      if (!await verifyMatchAccess(user.id, match)) {
        return res.status(403).json({ message: 'You do not have access to this match' });
      }
      
      // Update the match with meeting details
      const updatedMatch = await storage.updateMatch(matchId, {
        meetingScheduled: true,
        meetingDate: new Date(eventTime),
        status: 'Active' // Automatically change status to Active when a meeting is scheduled
      });
      
      // Return the updated match
      res.json(updatedMatch);
    } catch (error) {
      console.error('Error tracking Calendly event:', error);
      res.status(500).json({ message: 'Failed to track scheduled event' });
    }
  });

  // Add Calendly webhook endpoint for event notifications (for future implementation)
  app.post('/api/calendly/webhooks', async (req: Request, res: Response) => {
    try {
      const eventData = req.body;
      
      // Verify webhook signature (in a production environment)
      // const signature = req.headers['calendly-webhook-signature'];
      
      // Log the event for debugging
      console.log('Received Calendly webhook event:', JSON.stringify(eventData));
      
      // Process different event types
      const eventType = eventData?.event;
      
      if (eventType === 'invitee.created') {
        // A new event was scheduled
        // Implementation would parse the event to find match data and update the match
      } else if (eventType === 'invitee.canceled') {
        // An event was canceled
        // Implementation would update the match status
      }
      
      // Acknowledge receipt of webhook
      res.status(200).json({ received: true });
    } catch (error) {
      console.error('Error processing Calendly webhook:', error);
      // Always return 200 to Calendly to acknowledge receipt, even on error
      res.status(200).json({ received: true, error: 'Error processing webhook' });
    }
  });
  
  // Mentor Availability Routes
  app.get('/api/mentors/:mentorId/availability', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const mentorId = parseInt(req.params.mentorId);
      const user = req.user as User;
      
      // Check if the user is a mentee who has a match with this mentor
      let menteeHasMatchWithMentor = false;
      if (user.menteeId) {
        const matches = await storage.getMatches();
        menteeHasMatchWithMentor = matches.some(match => 
          match.menteeId === user.menteeId && 
          match.mentorId === mentorId && 
          match.status !== 'Cancelled'
        );
      }
      
      // Admin can view anyone's availability
      // Mentors can only view their own availability
      // Mentees can view availability of their matched mentors
      if (!user.isAdmin && (!user.mentorId || user.mentorId !== mentorId) && !menteeHasMatchWithMentor) {
        return res.status(403).json({ message: 'You do not have permission to view this availability' });
      }
      
      const availability = await storage.getMentorAvailability(mentorId);
      res.json(availability);
    } catch (error) {
      console.error('Error fetching mentor availability:', error);
      res.status(500).json({ message: 'Failed to fetch mentor availability' });
    }
  });
  
  app.post('/api/mentors/:mentorId/availability', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const mentorId = parseInt(req.params.mentorId);
      const user = req.user as User;
      
      // Only the mentor can create their availability slots
      if (!user.isAdmin && (!user.mentorId || user.mentorId !== mentorId)) {
        return res.status(403).json({ message: 'You do not have permission to create availability for this mentor' });
      }
      
      // Validate input data
      const data = {
        ...req.body,
        mentorId
      };
      
      const result = insertMentorAvailabilitySchema.safeParse(data);
      if (!result.success) {
        return res.status(400).json({ 
          message: 'Invalid availability data', 
          errors: result.error.format() 
        });
      }
      
      const newAvailability = await storage.createMentorAvailability(result.data);
      res.status(201).json(newAvailability);
    } catch (error) {
      console.error('Error creating mentor availability:', error);
      res.status(500).json({ message: 'Failed to create mentor availability' });
    }
  });
  
  app.delete('/api/mentors/availability/:id', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const availabilityId = parseInt(req.params.id);
      const user = req.user as User;
      
      // Get the availability to check if the user can delete it
      const mentorAvailabilities = await storage.getMentorAvailability(user.mentorId as number);
      const availability = mentorAvailabilities.find(a => a.id === availabilityId);
      
      if (!availability) {
        return res.status(404).json({ message: 'Availability slot not found' });
      }
      
      // Only admin or the mentor can delete their availability
      if (!user.isAdmin && (!user.mentorId || user.mentorId !== availability.mentorId)) {
        return res.status(403).json({ message: 'You do not have permission to delete this availability' });
      }
      
      const success = await storage.deleteMentorAvailability(availabilityId);
      if (success) {
        res.status(200).json({ message: 'Availability slot deleted successfully' });
      } else {
        res.status(404).json({ message: 'Availability slot not found' });
      }
    } catch (error) {
      console.error('Error deleting mentor availability:', error);
      res.status(500).json({ message: 'Failed to delete mentor availability' });
    }
  });
  
  // Scheduled Meetings Routes
  app.get('/api/meetings', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as User;
      
      // If admin, return all meetings
      if (user.isAdmin) {
        const meetings = await storage.getScheduledMeetings();
        return res.json(meetings);
      }
      
      // Otherwise, return meetings for this user's matches
      let meetings: any[] = [];
      
      if (user.mentorId) {
        // Get all matches for this mentor
        const mentorMatches = await storage.getMatchesByMentorId(user.mentorId);
        
        // Get meetings for each match
        for (const match of mentorMatches) {
          const meeting = await storage.getScheduledMeetingByMatchId(match.id);
          if (meeting) {
            meetings.push(meeting);
          }
        }
      }
      
      if (user.menteeId) {
        // Get all matches for this mentee
        const menteeMatches = await storage.getMatchesByMenteeId(user.menteeId);
        
        // Get meetings for each match
        for (const match of menteeMatches) {
          const meeting = await storage.getScheduledMeetingByMatchId(match.id);
          if (meeting) {
            meetings.push(meeting);
          }
        }
      }
      
      // Deduplicate meetings
      meetings = Array.from(new Map(meetings.map(meeting => [meeting.id, meeting])).values());
      
      res.json(meetings);
    } catch (error) {
      console.error('Error fetching scheduled meetings:', error);
      res.status(500).json({ message: 'Failed to fetch scheduled meetings' });
    }
  });
  
  app.get('/api/matches/:matchId/meeting', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const matchId = parseInt(req.params.matchId);
      const user = req.user as User;
      
      // Check if the match exists
      const match = await storage.getMatch(matchId);
      if (!match) {
        return res.status(404).json({ message: 'Match not found' });
      }
      
      // Check if the user has access to this match
      const hasAccess = await verifyMatchAccess(user.id, match);
      if (!hasAccess) {
        return res.status(403).json({ message: 'You do not have access to this match' });
      }
      
      // Get the meeting for this match
      const meeting = await storage.getScheduledMeetingByMatchId(matchId);
      if (!meeting) {
        return res.status(404).json({ message: 'No meeting scheduled for this match' });
      }
      
      res.json(meeting);
    } catch (error) {
      console.error('Error fetching meeting for match:', error);
      res.status(500).json({ message: 'Failed to fetch meeting' });
    }
  });
  
  app.post('/api/matches/:matchId/schedule', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const matchId = parseInt(req.params.matchId);
      const user = req.user as User;
      
      // Check if the match exists
      const match = await storage.getMatch(matchId);
      if (!match) {
        return res.status(404).json({ message: 'Match not found' });
      }
      
      // Check if the user has access to this match
      const hasAccess = await verifyMatchAccess(user.id, match);
      if (!hasAccess) {
        return res.status(403).json({ message: 'You do not have access to this match' });
      }
      
      // Check if there's already an active meeting scheduled for this match
      const existingMeeting = await storage.getScheduledMeetingByMatchId(matchId);
      if (existingMeeting && existingMeeting.status !== 'Completed' && existingMeeting.status !== 'Cancelled') {
        return res.status(409).json({ 
          message: 'A meeting is already scheduled for this match',
          meeting: existingMeeting
        });
      }
      
      // If there's a completed or cancelled meeting, we'll delete it to make room for the new one
      if (existingMeeting && (existingMeeting.status === 'Completed' || existingMeeting.status === 'Cancelled')) {
        console.log(`Removing previous ${existingMeeting.status} meeting to allow scheduling a new one`);
        await storage.deleteScheduledMeeting(existingMeeting.id);
      }
      
      // Validate meeting data
      const result = scheduleMeetingSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: 'Invalid meeting data', 
          errors: result.error.format() 
        });
      }
      
      // Convert date format if needed
      let meetingDate: string;
      if (result.data.meetingDate instanceof Date) {
        // Format as YYYY-MM-DD
        meetingDate = result.data.meetingDate.toISOString().split('T')[0];
      } else {
        meetingDate = result.data.meetingDate as unknown as string;
      }
      
      // Format the meeting data
      const meeting = {
        meetingDate,
        matchId,
        mentorId: match.mentorId,
        menteeId: match.menteeId,
        startTime: result.data.startTime,
        // Set end time to start time + 30 minutes (ensure 30-min slots)
        endTime: calculateEndTime(result.data.startTime),
        notes: result.data.notes,
        status: 'Pending'
      };
      
      // Create the scheduled meeting
      const newMeeting = await storage.createScheduledMeeting(meeting);
      
      // Send a notification email to both the mentor and mentee
      try {
        const mentor = await storage.getMentor(match.mentorId);
        const mentee = await storage.getMentee(match.menteeId);
        
        if (mentor && mentee) {
          // Get formatted date and time for email
          const dateObj = new Date(meetingDate + 'T' + result.data.startTime);
          const formattedDate = dateObj.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          });
          const formattedTime = dateObj.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
          });
          
          // Send email to mentor
          const mentorSubject = `Meeting Scheduled with ${mentee.firstName} ${mentee.lastName}`;
          const mentorHtml = `
            <h2>Your meeting has been scheduled!</h2>
            <p>Hello ${mentor.firstName},</p>
            <p>A meeting has been scheduled with your mentee ${mentee.firstName} ${mentee.lastName}.</p>
            <p><strong>Date:</strong> ${formattedDate}</p>
            <p><strong>Time:</strong> ${formattedTime}</p>
            <p><strong>Meeting Method:</strong> Video call through the Peasy platform</p>
            ${result.data.notes ? `<p><strong>Notes:</strong> ${result.data.notes}</p>` : ''}
            <p>Please be prepared for the video meeting at the scheduled time. You can start the call directly from your chat interface.</p>
            <p>Thank you for your participation in the mentorship program!</p>
          `;
          
          // Send email to mentee
          const menteeSubject = `Meeting Scheduled with ${mentor.firstName} ${mentor.lastName}`;
          const menteeHtml = `
            <h2>Your meeting has been scheduled!</h2>
            <p>Hello ${mentee.firstName},</p>
            <p>A meeting has been scheduled with your mentor ${mentor.firstName} ${mentor.lastName}.</p>
            <p><strong>Date:</strong> ${formattedDate}</p>
            <p><strong>Time:</strong> ${formattedTime}</p>
            <p><strong>Meeting Method:</strong> Video call through the Peasy platform</p>
            ${result.data.notes ? `<p><strong>Notes:</strong> ${result.data.notes}</p>` : ''}
            <p>Please be prepared for the video meeting at the scheduled time. You can start the call directly from your chat interface.</p>
            <p>Thank you for your participation in the mentorship program!</p>
          `;
          
          // Send the emails
          sendEmail(mentor.email, mentorSubject, mentorHtml);
          sendEmail(mentee.email, menteeSubject, menteeHtml);
        }
      } catch (emailError) {
        console.error('Error sending meeting notification emails:', emailError);
        // Continue without failing if email sending fails
      }
      
      res.status(201).json(newMeeting);
    } catch (error) {
      console.error('Error scheduling meeting:', error);
      res.status(500).json({ message: 'Failed to schedule meeting' });
    }
  });
  
  app.patch('/api/meetings/:meetingId', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const meetingId = parseInt(req.params.meetingId);
      const user = req.user as User;
      
      // Get the meeting
      const meeting = await storage.getScheduledMeetingById(meetingId);
      if (!meeting) {
        return res.status(404).json({ message: 'Meeting not found' });
      }
      
      // Check if the user has access to this meeting
      const match = await storage.getMatch(meeting.matchId);
      if (!match) {
        return res.status(404).json({ message: 'Associated match not found' });
      }
      
      const hasAccess = await verifyMatchAccess(user.id, match);
      if (!hasAccess) {
        return res.status(403).json({ message: 'You do not have access to this meeting' });
      }
      
      // If updating status, check if it's a valid status
      if (req.body.status && !['Pending', 'Confirmed', 'Completed', 'Cancelled'].includes(req.body.status)) {
        return res.status(400).json({ message: 'Invalid meeting status' });
      }
      
      // If the status is being changed to "Confirmed" or "Completed", send notification emails
      const statusChanged = req.body.status && req.body.status !== meeting.status;
      const notifyOnStatus = ['Confirmed', 'Completed'].includes(req.body.status as string);
      
      // Update the meeting
      const updatedMeeting = await storage.updateScheduledMeeting(meetingId, req.body);
      
      // Send notification emails for status changes if configured
      if (statusChanged && notifyOnStatus) {
        try {
          const mentor = await storage.getMentor(meeting.mentorId);
          const mentee = await storage.getMentee(meeting.menteeId);
          
          if (mentor && mentee) {
            // Get formatted date and time for email
            const dateObj = new Date(meeting.meetingDate + 'T' + meeting.startTime);
            const formattedDate = dateObj.toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            });
            const formattedTime = dateObj.toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit' 
            });
            
            // Message content based on new status
            let messageContent = '';
            let subjectSuffix = '';
            
            if (req.body.status === 'Confirmed') {
              subjectSuffix = 'Confirmed';
              messageContent = `<p>Your meeting has been confirmed.</p>
                <p>Please ensure you're available at the scheduled time.</p>`;
            } else if (req.body.status === 'Completed') {
              subjectSuffix = 'Completed';
              messageContent = `<p>Your meeting has been marked as completed.</p>
                <p>Thank you for participating in the mentorship program.</p>
                <p>If you would like to schedule another meeting, please do so from your dashboard.</p>`;
            }
            
            // Send email to mentor
            const mentorSubject = `Meeting ${subjectSuffix} with ${mentee.firstName} ${mentee.lastName}`;
            const mentorHtml = `
              <h2>Meeting ${subjectSuffix}</h2>
              <p>Hello ${mentor.firstName},</p>
              ${messageContent}
              <p><strong>Date:</strong> ${formattedDate}</p>
              <p><strong>Time:</strong> ${formattedTime}</p>
              <p><strong>Meeting Method:</strong> Video call through the Peasy platform</p>
              ${meeting.notes ? `<p><strong>Notes:</strong> ${meeting.notes}</p>` : ''}
              <p>Thank you for your participation in the mentorship program!</p>
            `;
            
            // Send email to mentee
            const menteeSubject = `Meeting ${subjectSuffix} with ${mentor.firstName} ${mentor.lastName}`;
            const menteeHtml = `
              <h2>Meeting ${subjectSuffix}</h2>
              <p>Hello ${mentee.firstName},</p>
              ${messageContent}
              <p><strong>Date:</strong> ${formattedDate}</p>
              <p><strong>Time:</strong> ${formattedTime}</p>
              <p><strong>Meeting Method:</strong> Video call through the Peasy platform</p>
              ${meeting.notes ? `<p><strong>Notes:</strong> ${meeting.notes}</p>` : ''}
              <p>Thank you for your participation in the mentorship program!</p>
            `;
            
            // Send the emails
            sendEmail(mentor.email, mentorSubject, mentorHtml);
            sendEmail(mentee.email, menteeSubject, menteeHtml);
          }
        } catch (emailError) {
          console.error('Error sending meeting status update emails:', emailError);
          // Continue without failing if email sending fails
        }
      }
      
      res.json(updatedMeeting);
    } catch (error) {
      console.error('Error updating meeting:', error);
      res.status(500).json({ message: 'Failed to update meeting' });
    }
  });
  
  app.delete('/api/meetings/:meetingId', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const meetingId = parseInt(req.params.meetingId);
      const user = req.user as User;
      
      // Get the meeting
      const meeting = await storage.getScheduledMeetingById(meetingId);
      if (!meeting) {
        return res.status(404).json({ message: 'Meeting not found' });
      }
      
      // Check if the user has access to this meeting
      const match = await storage.getMatch(meeting.matchId);
      if (!match) {
        return res.status(404).json({ message: 'Associated match not found' });
      }
      
      const hasAccess = await verifyMatchAccess(user.id, match);
      if (!hasAccess) {
        return res.status(403).json({ message: 'You do not have access to this meeting' });
      }
      
      // Delete the meeting
      const success = await storage.deleteScheduledMeeting(meetingId);
      
      if (success) {
        res.json({ message: 'Meeting deleted successfully' });
      } else {
        res.status(404).json({ message: 'Meeting not found' });
      }
    } catch (error) {
      console.error('Error deleting meeting:', error);
      res.status(500).json({ message: 'Failed to delete meeting' });
    }
  });

  // Reminder system endpoints
  app.get('/api/reminders/status', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const meetingsNeedingReminders = await getMeetingsNeedingReminders();
      res.json({
        pendingReminders: meetingsNeedingReminders.length,
        meetings: meetingsNeedingReminders.map(meeting => ({
          id: meeting.id,
          meetingDate: meeting.meetingDate,
          startTime: meeting.startTime,
          mentorName: `${meeting.mentor.firstName} ${meeting.mentor.lastName}`,
          menteeName: `${meeting.mentee.firstName} ${meeting.mentee.lastName}`,
          status: meeting.status,
          reminderSent: meeting.reminderSent
        }))
      });
    } catch (error) {
      console.error('Error getting reminder status:', error);
      res.status(500).json({ message: 'Failed to get reminder status' });
    }
  });

  app.post('/api/reminders/process', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as User;
      
      // Only allow admins to manually trigger reminder processing
      if (!user.isAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
      }
      
      await processReminders();
      res.json({ message: 'Reminder processing completed successfully' });
    } catch (error) {
      console.error('Error processing reminders:', error);
      res.status(500).json({ message: 'Failed to process reminders' });
    }
  });

  app.post('/api/reminders/test/:meetingId', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as User;
      const meetingId = parseInt(req.params.meetingId);
      
      // Only allow admins to send test reminders
      if (!user.isAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
      }
      
      if (isNaN(meetingId)) {
        return res.status(400).json({ message: 'Invalid meeting ID' });
      }
      
      const success = await sendTestReminder(meetingId);
      
      if (success) {
        res.json({ message: 'Test reminder sent successfully' });
      } else {
        res.status(404).json({ message: 'Meeting not found or reminder failed' });
      }
    } catch (error) {
      console.error('Error sending test reminder:', error);
      res.status(500).json({ message: 'Failed to send test reminder' });
    }
  });

  // Test email endpoint
  app.post('/api/send-test-email', isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as User;
      
      // Only allow admins to send test emails
      if (!user.isAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
      }
      
      const { to, subject, message } = req.body;
      
      if (!to || !subject || !message) {
        return res.status(400).json({ message: 'Missing required fields: to, subject, message' });
      }

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Test Email from MentorMatch Platform</h2>
          <p>${message}</p>
          <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 14px;">
            Sent from MentorMatch - Connecting Mentors and Mentees
          </p>
        </div>
      `;

      try {
        await sendEmail(to, subject, html);
        res.json({ message: 'Test email sent successfully', to, subject });
      } catch (emailError) {
        console.error('Email sending failed:', emailError);
        res.status(500).json({ 
          message: 'Failed to send email', 
          error: emailError instanceof Error ? emailError.message : 'Unknown error',
          to, 
          subject 
        });
      }
    } catch (error) {
      console.error('Error in test email endpoint:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });
  
  return httpServer;
}
