import { db } from "../server/db";
import { users, mentors, mentees } from "../shared/schema";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import { eq } from "drizzle-orm";

const scryptAsync = promisify(scrypt);

// Function to hash a password
async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// Test users data
const testMentors = [
  {
    firstName: "Sarah",
    lastName: "Johnson",
    email: "sarah.johnson@example.com",
    role: "Senior Software Engineer",
    expertise: ["Technical Growth", "Engineering", "Leadership"],
    bio: "I have 10+ years of experience in software development with a focus on scalable web applications. I love mentoring junior engineers to help them grow in their career.",
    maxMentees: 2,
  },
  {
    firstName: "Michael",
    lastName: "Chen",
    email: "michael.chen@example.com",
    role: "Product Manager",
    expertise: ["Product Management", "Career Planning", "Team Management"],
    bio: "Product manager with experience at both startups and enterprise companies. I can help with career transitions, product strategy, and leadership development.",
    maxMentees: 3,
  },
  {
    firstName: "Priya",
    lastName: "Patel",
    email: "priya.patel@example.com",
    role: "UX Designer",
    expertise: ["Design", "Presentation Skills", "Career Planning"],
    bio: "Senior UX designer with a background in both agency and in-house roles. I specialize in helping designers improve their communication skills and design processes.",
    maxMentees: 2,
  }
];

const testMentees = [
  {
    firstName: "Jordan",
    lastName: "Taylor",
    email: "jordan.taylor@example.com",
    role: "Junior Developer",
    interests: ["Technical Growth", "Engineering", "Work-Life Balance"],
    goals: "I want to improve my technical skills in full-stack development and learn how to advance to a more senior role in the next two years."
  },
  {
    firstName: "Alex",
    lastName: "Rodriguez",
    email: "alex.rodriguez@example.com",
    role: "Product Associate",
    interests: ["Product Management", "Leadership", "Career Planning"],
    goals: "I'm looking to transition from a supporting role to a full product manager position and would appreciate guidance on skill development and career strategy."
  },
  {
    firstName: "Nina",
    lastName: "Williams",
    email: "nina.williams@example.com",
    role: "Design Intern",
    interests: ["Design", "Presentation Skills", "Technical Growth"],
    goals: "I'm currently an intern looking to secure a full-time position. I want to build my portfolio and improve my design skills with industry feedback."
  }
];

// Main function to create test profiles
async function createTestProfiles() {
  console.log("Creating test mentor and mentee profiles...");
  
  try {
    // Create mentor profiles and user accounts
    for (const mentorData of testMentors) {
      // Create user account
      const password = await hashPassword("test123");
      
      // Check if user already exists
      const [existingUser] = await db.select()
        .from(users)
        .where(eq(users.email, mentorData.email));
      
      if (existingUser) {
        console.log(`User ${mentorData.email} already exists, skipping...`);
        continue;
      }
      
      // Insert user
      const [userInsert] = await db.insert(users).values({
        email: mentorData.email,
        password,
        userType: "Mentor",
        isAdmin: false
      }).returning();
      
      // Insert mentor profile
      const [mentorInsert] = await db.insert(mentors).values({
        firstName: mentorData.firstName,
        lastName: mentorData.lastName,
        email: mentorData.email,
        role: mentorData.role,
        expertise: mentorData.expertise,
        bio: mentorData.bio,
        maxMentees: mentorData.maxMentees
      }).returning();
      
      // Update user with mentor ID
      await db.update(users)
        .set({ mentorId: mentorInsert.id })
        .where(eq(users.id, userInsert.id));
      
      console.log(`Created mentor profile for ${mentorData.firstName} ${mentorData.lastName}`);
    }
    
    // Create mentee profiles and user accounts
    for (const menteeData of testMentees) {
      // Create user account
      const password = await hashPassword("test123");
      
      // Check if user already exists
      const [existingUser] = await db.select()
        .from(users)
        .where(eq(users.email, menteeData.email));
      
      if (existingUser) {
        console.log(`User ${menteeData.email} already exists, skipping...`);
        continue;
      }
      
      // Insert user
      const [userInsert] = await db.insert(users).values({
        email: menteeData.email,
        password,
        userType: "Mentee",
        isAdmin: false
      }).returning();
      
      // Insert mentee profile
      const [menteeInsert] = await db.insert(mentees).values({
        firstName: menteeData.firstName,
        lastName: menteeData.lastName,
        email: menteeData.email,
        role: menteeData.role,
        interests: menteeData.interests,
        goals: menteeData.goals
      }).returning();
      
      // Update user with mentee ID
      await db.update(users)
        .set({ menteeId: menteeInsert.id })
        .where(eq(users.id, userInsert.id));
      
      console.log(`Created mentee profile for ${menteeData.firstName} ${menteeData.lastName}`);
    }
    
    console.log("Test profile creation completed successfully!");
  } catch (error) {
    console.error("Error creating test profiles:", error);
  } finally {
    process.exit(0);
  }
}

// Run the script
createTestProfiles();