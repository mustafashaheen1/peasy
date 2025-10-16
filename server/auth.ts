import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import { User as SelectUser } from "@shared/schema";
import { storage } from "./storage";
import { loginSchema, registerSchema } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || 'my-secret-key',
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: false, // Force to false for development
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax'
    },
    name: 'mentormatch.sid'
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(
      { usernameField: 'email' },
      async (email, password, done) => {
        try {
          const user = await storage.validateUser(email, password);
          if (!user) {
            return done(null, false, { message: 'Invalid email or password' });
          }
          if (user.isBlocked) {
            return done(null, false, { message: 'This account has been blocked. Please contact support.' });
          }
          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    // Ensure we're serializing a valid user with an id
    if (user && typeof user.id === 'number') {
      done(null, user.id);
    } else {
      console.error("Failed to serialize user:", user);
      done(new Error("Failed to serialize user"));
    }
  });
  
  passport.deserializeUser(async (id: number, done) => {
    try {
      console.log("📝 Deserializing user with id:", id);
      const user = await storage.getUserById(id);
      if (!user) {
        console.error("❌ User not found for id:", id);
        return done(null, false);
      }
      if (user.isBlocked) {
        console.log("🚫 User is blocked, terminating session:", user.email);
        return done(null, false);
      }
      console.log("✅ User deserialized successfully:", user.email);
      return done(null, user);
    } catch (error) {
      console.error("❌ Error deserializing user:", error);
      return done(error);
    }
  });

  // Authentication middleware
  const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: 'Unauthorized' });
  };

  const isAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated() && req.user && (req.user as SelectUser).isAdmin) {
      return next();
    }
    res.status(403).json({ message: 'Forbidden' });
  };

  // Login route
  app.post("/api/auth/login", (req: Request, res: Response, next: NextFunction) => {
    // Validate request body
    console.log('Login request headers:', req.headers);
    console.log('Login request content-type:', req.get('content-type'));
    console.log('Login request body:', JSON.stringify(req.body, null, 2));
    console.log('Login request raw body length:', req.get('content-length'));
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      console.log('Login validation failed:', result.error.format());
      return res.status(400).json({ message: "Invalid login data", errors: result.error.format() });
    }
    
    passport.authenticate('local', async (err: any, user: SelectUser | false, info: { message: string }) => {
      if (err) {
        return next(err);
      }
      if (!user) {
        return res.status(401).json({ message: info.message || 'Invalid email or password' });
      }
      
      req.login(user, async (err) => {
        if (err) {
          console.error("❌ Error during req.login:", err);
          return next(err);
        }
        
        console.log("✅ req.login successful for user:", user.id);
        console.log("✅ Session ID after login:", req.session?.id);
        console.log("✅ Session passport data:", (req.session as any)?.passport);
        
        return res.json({
          id: user.id,
          email: user.email,
          userType: user.userType,
          isAdmin: user.isAdmin,
          firstName: user.firstName || '',
          lastName: user.lastName || ''
        });
      });
    })(req, res, next);
  });

  // Logout route
  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: 'Failed to logout' });
      }
      req.session?.destroy((err) => {
        if (err) {
          return res.status(500).json({ message: 'Failed to destroy session' });
        }
        res.clearCookie('mentormatch.sid');
        res.json({ message: 'Logged out successfully' });
      });
    });
  });

  // Register route - New profile-based system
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
        skills: skills || [],
        interests: interests || [],
        location: location || null,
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

  // Logout route
  app.post('/api/logout', (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      req.session.destroy((err) => {
        if (err) {
          console.error("Session destruction error:", err);
          return res.status(500).json({ message: "Session destruction failed" });
        }
        // Clear the cookie with the same name we set in sessionSettings
        res.clearCookie('mentormatch.sid');
        res.json({ message: "Logged out successfully" });
      });
    });
  });

  // User data routes
  app.get('/api/user', (req: Request, res: Response) => {
    console.log("🔍 GET /api/user - isAuthenticated():", req.isAuthenticated?.());
    console.log("🔍 GET /api/user - req.user:", req.user);
    console.log("🔍 GET /api/user - req.session?.id:", req.session?.id);
    console.log("🔍 GET /api/user - req.session?.passport:", (req.session as any)?.passport);
    console.log("🔍 GET /api/user - req.session contents:", JSON.stringify(req.session));
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Not authenticated" });
    res.json(req.user);
  });

  app.get('/api/me', async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    
    try {
      const user = req.user as SelectUser;
      
      res.json({
        id: user.id,
        email: user.email,
        userType: user.userType,
        isAdmin: user.isAdmin,
        firstName: user.firstName || '',
        lastName: user.lastName || ''
      });
    } catch (error) {
      console.error("Error fetching user data:", error);
      res.status(500).json({ message: "Failed to fetch user data" });
    }
  });

  return { isAuthenticated, isAdmin };
}