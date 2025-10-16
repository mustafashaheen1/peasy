import express, { type Express, type Request, type Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { 
  loginSchema,
  registerSchema,
  insertJobSchema,
  insertRfpSchema,
  insertProfileSchema,
  insertReportSchema,
  insertFeedbackSchema,
  jobParsingSchema,
  messages,
  type User,
  type Job,
  type RFP
} from "@shared/schema";
import { setupAuth } from "./auth";
import OpenAI from "openai";
import { db } from "./db";
import { eq, and, asc } from "drizzle-orm";
import { WebSocketServer, WebSocket } from "ws";

// Initialize OpenAI for job parsing
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Profile routes
  app.get('/api/profiles', async (req, res) => {
    try {
      const profiles = await storage.searchProfiles({});
      res.json(profiles);
    } catch (error) {
      console.error('Error fetching profiles:', error);
      res.status(500).json({ message: 'Failed to fetch profiles' });
    }
  });

  // Get a specific profile by ID
  app.get('/api/profiles/:id', async (req, res) => {
    try {
      const profileId = parseInt(req.params.id);
      if (isNaN(profileId)) {
        return res.status(400).json({ message: 'Invalid profile ID' });
      }

      const profile = await storage.getProfileById(profileId);
      if (!profile) {
        return res.status(404).json({ message: 'Profile not found' });
      }

      res.json(profile);
    } catch (error) {
      console.error('Error fetching profile:', error);
      res.status(500).json({ message: 'Failed to fetch profile' });
    }
  });

  // Get current user's profile
  app.get('/api/profile/me', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const profile = await storage.getProfileWithUser(req.user.id);
      res.json(profile);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      res.status(500).json({ message: 'Failed to fetch profile' });
    }
  });

  // Update current user's profile
  app.put('/api/profile/me', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const { firstName, lastName, ...profileData } = req.body;

      // Update user's first and last name if provided
      if (firstName || lastName) {
        await storage.updateUser(req.user.id, {
          ...(firstName && { firstName }),
          ...(lastName && { lastName }),
        });
      }

      // Update profile data if provided
      if (Object.keys(profileData).length > 0) {
        const validatedData = insertProfileSchema.partial().parse(profileData);
        await storage.updateProfile(req.user.id, validatedData);
      }

      // Return updated profile with user data
      const profile = await storage.getProfileWithUser(req.user.id);
      res.json(profile);
    } catch (error) {
      console.error('Error updating profile:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update profile' });
    }
  });

  // Delete current user's account
  app.delete('/api/profile/me', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      // Delete user's related data (cascade)
      // Note: Connections, messages, jobs, and RFPs will be handled by database CASCADE constraints
      // or can be explicitly deleted here if needed
      
      // Delete user's profile first
      await storage.deleteProfile(req.user.id);
      
      // Delete user account (this will cascade to related entities if DB constraints are set)
      await storage.deleteUser(req.user.id);
      
      // Logout the user
      req.logout((err: any) => {
        if (err) {
          console.error("Logout error after account deletion:", err);
        }
        req.session?.destroy((err: any) => {
          if (err) {
            console.error("Session destruction error:", err);
          }
          res.clearCookie('mentormatch.sid');
          res.json({ message: 'Account deleted successfully' });
        });
      });
    } catch (error) {
      console.error('Error deleting account:', error);
      res.status(500).json({ message: 'Failed to delete account' });
    }
  });

  // Job routes
  app.get('/api/jobs', async (req, res) => {
    try {
      const jobs = await storage.getAllJobs();
      res.json(jobs);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      res.status(500).json({ message: 'Failed to fetch jobs' });
    }
  });

  app.post('/api/jobs', async (req: any, res) => {
    try {
      console.log('Job creation request - req.user:', req.user);
      console.log('Job creation request - req.isAuthenticated():', req.isAuthenticated ? req.isAuthenticated() : 'undefined');
      console.log('Job creation request - req.session:', req.session?.id);
      
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const jobData = insertJobSchema.parse(req.body);
      const job = await storage.createJob({
        ...jobData,
        postedById: req.user.id
      });
      
      res.json(job);
    } catch (error) {
      console.error('Error creating job:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create job' });
    }
  });

  // AI job parsing endpoint
  app.post('/api/jobs/parse', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const { rawJobPosting, applicationUrl } = jobParsingSchema.parse(req.body);
      console.log('📋 Job parsing request - applicationUrl from form:', applicationUrl);
      console.log('📋 Job parsing request - raw body:', req.body);

      const response = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are an AI assistant that extracts structured job information from raw job postings. Extract the following information from the job posting and respond with JSON in this exact format:
            {
              "title": "Job title",
              "organization": "Organization name",
              "jobType": "Full-time|Part-time|Contract|Internship|Fellowship|Volunteer",
              "location": "Location or Remote",
              "isRemote": true/false,
              "salaryMin": number or null,
              "salaryMax": number or null,
              "summary": "Brief 1-2 sentence summary",
              "tags": ["tag1", "tag2"],
              "requirements": "Requirements text",
              "benefits": "Benefits text or null",
              "applicationUrl": "Application URL or null"
            }
            
            Focus on nonprofit-relevant tags like: Communications, Policy, Legal, Finance, Operations, HR, Organizing, IT, Fundraising, Grant Writing, Program Development, etc.`
          },
          {
            role: "user",
            content: `Please extract job information from this posting:\n\n${rawJobPosting}`
          }
        ],
        response_format: { type: "json_object" },
      });

      const parsedData = JSON.parse(response.choices[0].message.content || '{}');
      
      // Create the job with parsed data - prioritize user-provided URL over AI-extracted URL
      const job = await storage.createJob({
        ...parsedData,
        applicationUrl: applicationUrl || parsedData.applicationUrl || 'https://example.com/apply',
        originalJobPosting: rawJobPosting,
        postedById: req.user.id
      });
      
      res.json(job);
    } catch (error) {
      console.error('Error parsing job:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to parse job posting' });
    }
  });

  // Job delete route
  app.delete('/api/jobs/:id', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const jobId = parseInt(req.params.id);
      if (isNaN(jobId)) {
        return res.status(400).json({ message: 'Invalid job ID' });
      }

      // Get the job to check ownership
      const job = await storage.getJobById(jobId);
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      // Only allow deletion if user is the poster or an admin
      if (job.postedById !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({ message: 'Not authorized to delete this job' });
      }

      const success = await storage.deleteJob(jobId);
      if (success) {
        res.json({ message: 'Job deleted successfully' });
      } else {
        res.status(404).json({ message: 'Job not found' });
      }
    } catch (error) {
      console.error('Error deleting job:', error);
      res.status(500).json({ message: 'Failed to delete job' });
    }
  });

  // Job update route
  app.put('/api/jobs/:id', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const jobId = parseInt(req.params.id);
      if (isNaN(jobId)) {
        return res.status(400).json({ message: 'Invalid job ID' });
      }

      // Get the job to check ownership
      const job = await storage.getJobById(jobId);
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      // Only allow update if user is the poster or an admin
      if (job.postedById !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({ message: 'Not authorized to edit this job' });
      }

      // Update the job
      const updatedJob = await storage.updateJob(jobId, req.body);
      if (updatedJob) {
        res.json(updatedJob);
      } else {
        res.status(404).json({ message: 'Job not found' });
      }
    } catch (error) {
      console.error('Error updating job:', error);
      res.status(500).json({ message: 'Failed to update job' });
    }
  });

  // RFP routes
  app.get('/api/rfps', async (req, res) => {
    try {
      const rfps = await storage.getAllRFPs();
      res.json(rfps);
    } catch (error) {
      console.error('Error fetching RFPs:', error);
      res.status(500).json({ message: 'Failed to fetch RFPs' });
    }
  });

  // AI RFP parsing endpoint
  app.post('/api/rfps/parse', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const { rawRfpPosting, moreInfoUrl } = req.body;
      if (!rawRfpPosting || rawRfpPosting.trim().length < 10) {
        return res.status(400).json({ message: 'RFP text is required' });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are an AI assistant that extracts structured RFP information from raw text. Extract the following information and respond with JSON in this exact format:
            {
              "title": "RFP title or project name",
              "organization": "Organization name",
              "rfpType": "Consulting|Grant|Service|Product|Research|Other",
              "budget": number or null,
              "location": "Location or Remote",
              "isRemote": true/false,
              "summary": "Brief project summary (2-3 sentences)",
              "requirements": "Key requirements and qualifications",
              "proposalDeadline": "YYYY-MM-DD" or null,
              "projectStartDate": "YYYY-MM-DD" or null,
              "projectEndDate": "YYYY-MM-DD" or null,
              "contactEmail": "email@example.com" or null,
              "tags": ["relevant", "keywords", "array"],
              "submissionUrl": "URL for submission or more details or null"
            }
            
            Guidelines:
            - Extract budget as a number (remove $ and commas)
            - Use today's date context for relative dates
            - Infer RFP type from content
            - Create relevant tags (3-5 words)
            - Keep summary concise but informative
            - Extract all contact information
            `
          },
          {
            role: "user",
            content: rawRfpPosting
          }
        ],
        response_format: { type: "json_object" },
      });

      const content = response.choices[0].message.content;
      if (!content) {
        return res.status(500).json({ message: 'Failed to parse RFP - no content returned' });
      }
      const parsedData = JSON.parse(content);
      
      // Priority: User-provided link > AI-extracted link > null
      const finalSubmissionUrl = moreInfoUrl || parsedData.submissionUrl || null;
      
      // Create the RFP with parsed data
      const rfp = await storage.createRFP({
        ...parsedData,
        submissionUrl: finalSubmissionUrl,
        originalRfpPosting: rawRfpPosting,
        postedById: req.user.id
      });
      
      res.json(rfp);
    } catch (error) {
      console.error('Error parsing RFP:', error);
      res.status(500).json({ message: 'Failed to parse RFP' });
    }
  });

  app.post('/api/rfps', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const rfpData = insertRfpSchema.parse(req.body);
      const rfp = await storage.createRFP({
        ...rfpData,
        postedById: req.user.id
      });
      
      res.json(rfp);
    } catch (error) {
      console.error('Error creating RFP:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create RFP' });
    }
  });

  // RFP update route
  app.put('/api/rfps/:id', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const rfpId = parseInt(req.params.id);
      if (isNaN(rfpId)) {
        return res.status(400).json({ message: 'Invalid RFP ID' });
      }

      // Get the RFP to check ownership
      const existingRFP = await storage.getRFPById(rfpId);
      if (!existingRFP) {
        return res.status(404).json({ message: 'RFP not found' });
      }

      // Check if user is the owner or admin
      if (existingRFP.postedById !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({ message: 'You can only edit your own RFPs' });
      }

      const rfp = await storage.updateRFP(rfpId, req.body);
      res.json(rfp);
    } catch (error) {
      console.error('Error updating RFP:', error);
      res.status(500).json({ message: 'Failed to update RFP' });
    }
  });

  // RFP delete route
  app.delete('/api/rfps/:id', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const rfpId = parseInt(req.params.id);
      if (isNaN(rfpId)) {
        return res.status(400).json({ message: 'Invalid RFP ID' });
      }

      // Get the RFP to check ownership
      const rfp = await storage.getRFPById(rfpId);
      if (!rfp) {
        return res.status(404).json({ message: 'RFP not found' });
      }

      // Check if user is the owner or admin
      if (rfp.postedById !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({ message: 'You can only delete your own RFPs' });
      }

      const success = await storage.deleteRFP(rfpId);
      if (success) {
        res.json({ message: 'RFP deleted successfully' });
      } else {
        res.status(404).json({ message: 'RFP not found' });
      }
    } catch (error) {
      console.error('Error deleting RFP:', error);
      res.status(500).json({ message: 'Failed to delete RFP' });
    }
  });

  // Connection routes
  app.get('/api/connections', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const connections = await storage.getConnectionsByUserId(req.user.id);
      res.json(connections);
    } catch (error) {
      console.error('Error fetching connections:', error);
      res.status(500).json({ message: 'Failed to fetch connections' });
    }
  });

  // Create a connection request
  app.post('/api/connections', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const { recipientId, message } = req.body;
      
      // Prevent users from connecting to themselves
      if (recipientId === req.user.id) {
        return res.status(400).json({ message: 'Cannot connect to yourself' });
      }

      // Check if active or pending connection already exists
      const existingConnections = await storage.getConnectionsByUserId(req.user.id);
      const alreadyConnected = existingConnections.some(conn => 
        (conn.status === 'Pending' || conn.status === 'Connected') &&
        ((conn.requesterId === req.user.id && conn.recipientId === recipientId) ||
        (conn.recipientId === req.user.id && conn.requesterId === recipientId))
      );

      if (alreadyConnected) {
        return res.status(400).json({ message: 'Connection already exists or is pending' });
      }

      // Limit to 3 active peer mentoring relationships
      const activeConnections = existingConnections.filter(conn => conn.status === 'Connected');
      if (activeConnections.length >= 3) {
        return res.status(400).json({ 
          message: 'You have reached the maximum of 3 active connections. To prevent over-extending, please end an existing connection before creating a new one.' 
        });
      }
      
      const connection = await storage.createConnection({
        requesterId: req.user.id,
        recipientId,
        message: message || '',
        status: 'Pending'
      });

      res.json(connection);
    } catch (error) {
      console.error('Error creating connection:', error);
      res.status(500).json({ message: 'Failed to create connection' });
    }
  });

  // Update connection status (accept/decline)
  app.patch('/api/connections/:id', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const connectionId = parseInt(req.params.id);
      const { status } = req.body;

      if (!['Connected', 'Declined'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }

      // Verify connection exists and get current state
      const existingConnection = await storage.getConnectionById(connectionId);
      if (!existingConnection) {
        return res.status(404).json({ message: 'Connection not found' });
      }

      // Only the recipient can accept/decline a pending connection
      if (existingConnection.recipientId !== req.user.id) {
        return res.status(403).json({ message: 'Only the recipient can accept or decline this connection request' });
      }

      // Only allow status changes on pending connections
      if (existingConnection.status !== 'Pending') {
        return res.status(400).json({ message: 'Connection request is no longer pending' });
      }

      const connection = await storage.updateConnectionStatus(connectionId, status);
      res.json(connection);
    } catch (error) {
      console.error('Error updating connection:', error);
      res.status(500).json({ message: 'Failed to update connection' });
    }
  });

  // Delete/unmatch a connection
  app.delete('/api/connections/:id', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const connectionId = parseInt(req.params.id);
      
      // Verify user is part of this connection
      const existingConnection = await storage.getConnectionById(connectionId);
      if (!existingConnection) {
        return res.status(404).json({ message: 'Connection not found' });
      }

      // Only participants can delete the connection
      if (existingConnection.recipientId !== req.user.id && existingConnection.requesterId !== req.user.id) {
        return res.status(403).json({ message: 'Not authorized to delete this connection' });
      }

      const success = await storage.deleteConnection(connectionId);
      
      if (success) {
        res.json({ message: 'Connection removed successfully' });
      } else {
        res.status(404).json({ message: 'Connection not found' });
      }
    } catch (error) {
      console.error('Error deleting connection:', error);
      res.status(500).json({ message: 'Failed to delete connection' });
    }
  });

  // Chat message routes
  // Get messages for a connection
  app.get('/api/matches/:matchId/messages', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const connectionId = parseInt(req.params.matchId);
      
      // Verify user has access to this connection
      const connection = await storage.getConnectionById(connectionId);
      if (!connection) {
        return res.status(404).json({ message: 'Connection not found' });
      }

      // Check if user is part of this connection
      if (connection.requesterId !== req.user.id && connection.recipientId !== req.user.id) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Get messages for this connection
      const chatMessages = await db.select()
        .from(messages)
        .where(eq(messages.connectionId, connectionId))
        .orderBy(asc(messages.createdAt));

      // Mark messages from the other user as read
      const otherUserId = connection.requesterId === req.user.id 
        ? connection.recipientId 
        : connection.requesterId;

      await db.update(messages)
        .set({ isRead: true })
        .where(and(
          eq(messages.connectionId, connectionId),
          eq(messages.senderId, otherUserId)
        ));

      res.json(chatMessages);
    } catch (error) {
      console.error('Error fetching messages:', error);
      res.status(500).json({ message: 'Failed to fetch messages' });
    }
  });

  // Send a message
  app.post('/api/matches/:matchId/messages', async (req: any, res) => {
    console.log('💬 POST /api/matches/:matchId/messages - START');
    try {
      if (!req.user) {
        console.log('❌ Not authenticated');
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const connectionId = parseInt(req.params.matchId);
      const { content } = req.body;
      console.log('📝 Message data:', { connectionId, userId: req.user.id, content });

      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        console.log('❌ Empty content');
        return res.status(400).json({ message: 'Message content is required' });
      }

      // Verify user has access to this connection
      const connection = await storage.getConnectionById(connectionId);
      console.log('🔍 Connection found:', !!connection);
      if (!connection) {
        return res.status(404).json({ message: 'Connection not found' });
      }

      // Check if user is part of this connection
      if (connection.requesterId !== req.user.id && connection.recipientId !== req.user.id) {
        console.log('❌ Access denied');
        return res.status(403).json({ message: 'Access denied' });
      }

      // Only allow messages if connection is accepted
      if (connection.status !== 'Connected') {
        console.log('❌ Connection not accepted');
        return res.status(403).json({ message: 'Cannot send messages to pending connections' });
      }

      // Create the message
      console.log('💾 Inserting message into database...');
      const [message] = await db.insert(messages).values({
        connectionId,
        senderId: req.user.id,
        content: content.trim(),
        isRead: false
      }).returning();

      console.log('✅ Message created:', message);
      res.status(201).json(message);
    } catch (error) {
      console.error('❌ Error sending message:', error);
      res.status(500).json({ message: 'Failed to send message' });
    }
  });

  // Mark messages as read
  app.post('/api/matches/:matchId/messages/read', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const connectionId = parseInt(req.params.matchId);

      // Verify user has access to this connection
      const connection = await storage.getConnectionById(connectionId);
      if (!connection) {
        return res.status(404).json({ message: 'Connection not found' });
      }

      // Check if user is part of this connection
      if (connection.requesterId !== req.user.id && connection.recipientId !== req.user.id) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Mark messages from the other user as read
      const otherUserId = connection.requesterId === req.user.id 
        ? connection.recipientId 
        : connection.requesterId;

      await db.update(messages)
        .set({ isRead: true })
        .where(and(
          eq(messages.connectionId, connectionId),
          eq(messages.senderId, otherUserId)
        ));

      res.sendStatus(200);
    } catch (error) {
      console.error('Error marking messages as read:', error);
      res.status(500).json({ message: 'Failed to mark messages as read' });
    }
  });

  // Report routes
  app.post('/api/reports', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const validatedData = insertReportSchema.parse({
        ...req.body,
        reporterId: req.user.id,
        status: 'Open'
      });

      const report = await storage.createReport(validatedData);
      res.json(report);
    } catch (error) {
      console.error('Error creating report:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create report' });
    }
  });

  // Feedback routes
  app.post('/api/feedback', async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const validatedData = insertFeedbackSchema.parse({
        userId: req.user.id,
        message: req.body.message,
        category: req.body.category || 'General Feedback'
      });

      const feedbackItem = await storage.createFeedback(validatedData);
      res.json(feedbackItem);
    } catch (error) {
      console.error('Error creating feedback:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create feedback' });
    }
  });

  // Admin routes - require admin authentication
  const isAdmin = (req: any) => {
    return req.user && (req.user.isAdmin || req.user.email === 'admin@learnandlead.com');
  };

  // Get all reports (admin only)
  app.get('/api/admin/reports', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const reports = await storage.getAllReports();
      res.json(reports);
    } catch (error) {
      console.error('Error fetching reports:', error);
      res.status(500).json({ message: 'Failed to fetch reports' });
    }
  });

  // Update report status (admin only)
  app.put('/api/admin/reports/:id', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const reportId = parseInt(req.params.id);
      const { status, adminNotes } = req.body;

      const report = await storage.updateReportStatus(reportId, status, adminNotes, req.user.id);
      res.json(report);
    } catch (error) {
      console.error('Error updating report:', error);
      res.status(500).json({ message: 'Failed to update report' });
    }
  });

  // Get all feedback (admin only)
  app.get('/api/admin/feedback', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const feedbackList = await storage.getAllFeedback();
      res.json(feedbackList);
    } catch (error) {
      console.error('Error fetching feedback:', error);
      res.status(500).json({ message: 'Failed to fetch feedback' });
    }
  });

  // Get all users (admin only)
  app.get('/api/admin/users', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ message: 'Failed to fetch users' });
    }
  });

  // Get all connections (admin only)
  app.get('/api/admin/connections', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const connections = await storage.getAllConnections();
      res.json(connections);
    } catch (error) {
      console.error('Error fetching connections:', error);
      res.status(500).json({ message: 'Failed to fetch connections' });
    }
  });

  // Block user (admin only)
  app.post('/api/admin/users/:id/block', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const userId = parseInt(req.params.id);
      const user = await storage.blockUser(userId);
      res.json(user);
    } catch (error) {
      console.error('Error blocking user:', error);
      res.status(500).json({ message: 'Failed to block user' });
    }
  });

  // Unblock user (admin only)
  app.post('/api/admin/users/:id/unblock', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const userId = parseInt(req.params.id);
      const user = await storage.unblockUser(userId);
      res.json(user);
    } catch (error) {
      console.error('Error unblocking user:', error);
      res.status(500).json({ message: 'Failed to unblock user' });
    }
  });

  // Reset user password (admin only)
  app.post('/api/admin/users/:id/reset-password', async (req: any, res) => {
    try {
      if (!isAdmin(req)) {
        return res.status(403).json({ message: 'Admin access required' });
      }

      const userId = parseInt(req.params.id);
      const { newPassword } = req.body;

      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }

      const user = await storage.resetUserPassword(userId, newPassword);
      res.json({ message: 'Password reset successfully' });
    } catch (error) {
      console.error('Error resetting password:', error);
      res.status(500).json({ message: 'Failed to reset password' });
    }
  });

  // Registration endpoint (profile-based system)
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const {
        email,
        password,
        firstName,
        lastName,
        currentRole,
        organization,
        yearsExperience,
        bio,
        location,
        linkedin,
        skills,
        interests,
        isAvailableForCoaching,
        isSeekingMentorship,
        timeCommitment
      } = req.body;

      // Validate required fields
      if (!email || !password || !firstName || !lastName || !currentRole) {
        return res.status(400).json({ 
          message: 'Missing required fields: email, password, firstName, lastName, currentRole' 
        });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ message: 'A user with this email already exists' });
      }

      // Create user account
      const user = await storage.createUser({
        email,
        password,
        userType: 'Member',
        firstName,
        lastName,
        isAdmin: false
      });

      // Create user profile
      const profile = await storage.createProfile({
        userId: user.id,
        currentRole,
        organization: organization || null,
        yearsExperience: yearsExperience || null,
        bio: bio || null,
        location: location || null,
        linkedin: linkedin || null,
        skills: skills || [],
        interests: interests || [],
        isAvailableForCoaching: isAvailableForCoaching || false,
        isSeekingMentorship: isSeekingMentorship || false,
        timeCommitment: timeCommitment || null
      });

      // Log the user in
      req.login(user, (err) => {
        if (err) {
          console.error('Login error after registration:', err);
          return res.status(500).json({ message: 'Registration successful but login failed' });
        }

        // Return user info
        res.status(201).json({
          id: user.id,
          email: user.email,
          userType: user.userType,
          firstName: user.firstName,
          lastName: user.lastName,
          isAdmin: user.isAdmin
        });
      });
    } catch (error) {
      console.error('Error registering user:', error);
      res.status(500).json({ message: 'Failed to register user' });
    }
  });

  const httpServer = createServer(app);

  // Setup WebSocket server for real-time chat and video calling
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Client connection map for WebSocket: Map<userId, WebSocket>
  const clients = new Map<number, WebSocket>();

  // Handle WebSocket connections
  wss.on('connection', (ws) => {
    console.log('New WebSocket connection established');
    let userId: number | null = null;

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());

        // Handle authentication
        if (data.type === 'auth') {
          userId = data.userId;
          if (userId) {
            clients.set(userId, ws);
            console.log(`User ${userId} authenticated with WebSocket`);
          }
          return;
        }

        // Only process messages if authenticated
        if (!userId) {
          ws.send(JSON.stringify({ 
            type: 'error', 
            message: 'Not authenticated' 
          }));
          return;
        }

        // Handle chat messages
        if (data.type === 'chat_message') {
          const { matchId, content } = data;

          // Check if this is a video call signal (special format)
          if (content.startsWith('__VIDEO_CALL_SIGNAL__')) {
            // Extract the signal and forward to recipient
            const connection = await storage.getConnectionById(matchId);
            if (connection) {
              const recipientId = connection.requesterId === userId 
                ? connection.recipientId 
                : connection.requesterId;

              const recipientWs = clients.get(recipientId);
              if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
                // Forward the video call signal to the recipient
                recipientWs.send(JSON.stringify({
                  type: 'video_call_signal',
                  senderId: userId,
                  signal: content.replace('__VIDEO_CALL_SIGNAL__', '')
                }));
              }
            }
            // Don't save video call signals as regular messages
            return;
          }

          // Save regular message to database
          const result = await db.insert(messages).values({
            connectionId: matchId,
            senderId: userId,
            content,
            isRead: false
          }).returning();
          const newMessage = result[0];

          // Broadcast to both users in the connection
          const connection = await storage.getConnectionById(matchId);
          if (connection) {
            const recipientId = connection.requesterId === userId 
              ? connection.recipientId 
              : connection.requesterId;

            // Find the recipient's WebSocket connection and send the message
            const recipientWs = clients.get(recipientId);
            if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
              recipientWs.send(JSON.stringify({
                type: 'new_message',
                message: newMessage
              }));
            }
          }

          // Send confirmation to sender
          ws.send(JSON.stringify({
            type: 'message_sent',
            message: newMessage
          }));
        }

        // Handle mark as read
        if (data.type === 'mark_read') {
          const { matchId } = data;
          
          // Update database
          await db.update(messages)
            .set({ isRead: true })
            .where(and(
              eq(messages.connectionId, matchId),
              eq(messages.isRead, false)
            ));

          // Notify both users
          ws.send(JSON.stringify({
            type: 'messages_marked_read',
            matchId
          }));
        }

        // Handle video call signaling
        if (data.type === 'video_call_signal') {
          const { recipientId, signal } = data;
          const recipientWs = clients.get(recipientId);
          
          if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
            recipientWs.send(JSON.stringify({
              type: 'video_call_signal',
              senderId: userId,
              signal
            }));
          }
        }

      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (userId) {
        clients.delete(userId);
        console.log(`User ${userId} disconnected from WebSocket`);
      }
    });
  });

  return httpServer;
}