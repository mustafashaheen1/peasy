/**
 * Script to create test mentor and mentee profiles for testing
 */
import axios from 'axios';

// The server is running on port 5000 according to the logs
const API_URL = 'http://localhost:5000';

// Test mentors to create
const mentors = [
  {
    firstName: "Sarah",
    lastName: "Johnson",
    email: "sarah.johnson.test@mentormatch.com",
    role: "Executive Director",
    expertise: ["Leadership", "Nonprofit Management", "Strategic Planning"],
    bio: "20+ years of experience leading nonprofit organizations focused on community development. Passionate about helping others grow their impact in the nonprofit sector.",
    maxMentees: 3,
    password: "password123"
  },
  {
    firstName: "Michael",
    lastName: "Chen",
    email: "michael.chen.test@mentormatch.com",
    role: "Development Director",
    expertise: ["Fundraising", "Grant Writing", "Donor Relations"],
    bio: "Development director with extensive experience in major gift fundraising. I help professionals build successful fundraising strategies and improve their donor engagement.",
    maxMentees: 2,
    password: "password123"
  },
  {
    firstName: "Priya",
    lastName: "Patel",
    email: "priya.patel.test@mentormatch.com",
    role: "Program Manager",
    expertise: ["Program Development", "Community Outreach", "Volunteer Management"],
    bio: "Program manager specializing in community-based initiatives. Former social worker with a passion for mentoring emerging nonprofit professionals.",
    maxMentees: 2,
    password: "password123"
  }
];

// Test mentees to create
const mentees = [
  {
    firstName: "Jordan",
    lastName: "Taylor",
    email: "jordan.taylor.test@mentormatch.com",
    role: "Program Coordinator",
    interests: ["Program Development", "Community Outreach", "Career Planning"],
    goals: "Looking to advance my program management skills and plan my career growth path in the nonprofit sector over the next 5 years.",
    password: "password123"
  },
  {
    firstName: "Alex",
    lastName: "Rodriguez",
    email: "alex.rodriguez.test@mentormatch.com",
    role: "Development Associate",
    interests: ["Fundraising", "Grant Writing", "Leadership"],
    goals: "I want to improve my fundraising abilities and learn how to better present donor proposals to foundation stakeholders.",
    password: "password123"
  },
  {
    firstName: "Nina",
    lastName: "Williams",
    email: "nina.williams.test@mentormatch.com",
    role: "Communications Specialist",
    interests: ["Communications", "Volunteer Management", "Work-Life Balance"],
    goals: "Looking to grow my nonprofit communications skills while maintaining a healthy work-life balance in the social impact sector.",
    password: "password123"
  }
];

async function createProfiles() {
  try {
    console.log("Creating test profiles...");
    console.log(`Using API URL: ${API_URL}`);

    // Register and create mentor profiles
    for (const mentor of mentors) {
      try {
        console.log(`Creating mentor: ${mentor.firstName} ${mentor.lastName}`);
        
        // Register the user account
        try {
          const registerResponse = await axios.post(`${API_URL}/api/register`, {
            email: mentor.email,
            password: mentor.password,
            confirmPassword: mentor.password,
            userType: "Mentor"
          });
          console.log(`Registered mentor user: ${mentor.email}`);
        } catch (error) {
          console.log(`Error registering mentor user: ${error.response?.data?.message || error.message}`);
          // Continue to next mentor if we can't register this one
          continue;
        }
        
        // Create the mentor profile
        try {
          const mentorData = {
            firstName: mentor.firstName,
            lastName: mentor.lastName,
            email: mentor.email,
            role: mentor.role,
            expertise: mentor.expertise,
            bio: mentor.bio,
            maxMentees: mentor.maxMentees
          };
          
          const mentorResponse = await axios.post(`${API_URL}/api/mentors`, mentorData);
          console.log(`Created mentor profile: ${mentor.firstName} ${mentor.lastName}`);
        } catch (error) {
          console.log(`Error creating mentor profile: ${error.response?.data?.message || error.message}`);
        }
      } catch (error) {
        console.log(`Failed to process mentor ${mentor.firstName} ${mentor.lastName}: ${error.message}`);
      }
    }

    // Register and create mentee profiles
    for (const mentee of mentees) {
      try {
        console.log(`Creating mentee: ${mentee.firstName} ${mentee.lastName}`);
        
        // Register the user account
        try {
          const registerResponse = await axios.post(`${API_URL}/api/register`, {
            email: mentee.email,
            password: mentee.password,
            confirmPassword: mentee.password,
            userType: "Mentee"
          });
          
          console.log(`Registered mentee user: ${mentee.email}`);
        } catch (error) {
          console.log(`Error registering mentee user: ${error.response?.data?.message || error.message}`);
          // Continue to next mentee if we can't register this one
          continue;
        }
        
        // Create the mentee profile
        try {
          const menteeData = {
            firstName: mentee.firstName,
            lastName: mentee.lastName,
            email: mentee.email,
            role: mentee.role,
            interests: mentee.interests,
            goals: mentee.goals
          };
          
          const menteeResponse = await axios.post(`${API_URL}/api/mentees`, menteeData);
          console.log(`Created mentee profile: ${mentee.firstName} ${mentee.lastName}`);
        } catch (error) {
          console.log(`Error creating mentee profile: ${error.response?.data?.message || error.message}`);
        }
      } catch (error) {
        console.log(`Failed to process mentee ${mentee.firstName} ${mentee.lastName}: ${error.message}`);
      }
    }

    console.log("\n--- CREATED TEST PROFILES ---");
    console.log("MENTORS:");
    mentors.forEach(mentor => {
      console.log(`- ${mentor.firstName} ${mentor.lastName} (${mentor.email}) - Password: ${mentor.password}`);
    });
    
    console.log("\nMENTEES:");
    mentees.forEach(mentee => {
      console.log(`- ${mentee.firstName} ${mentee.lastName} (${mentee.email}) - Password: ${mentee.password}`);
    });
    
    console.log("\nAll test profiles created successfully!");
  } catch (error) {
    console.error("Error creating test profiles:", error.response?.data || error.message);
  }
}

// Call the main function
createProfiles();

// For ES modules
export default createProfiles;