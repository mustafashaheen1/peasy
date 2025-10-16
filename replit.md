# Peasy - Where Growth Flows Naturally

## Overview
Peasy is a nature-inspired professional growth platform designed to foster organic connections between professionals. It intelligently matches users to create meaningful relationships, helping individuals flourish in their unique career paths. The platform supports a peer-to-peer coaching model, enabling users to learn and lead together. Key capabilities include intelligent matching, a comprehensive connection and chat system, integrated video calls, and a robust scheduling system. The platform has undergone a complete rebrand to emphasize a nurturing, growth-focused user experience with a "Learn and Lead Together" philosophy.

## User Preferences
- Mac-inspired visual theme with vibrant colors
- Fun typography and engaging design
- Automatic thank you emails for new signups
- Photo upload support for user profiles

## System Architecture
**UI/UX Decisions:**
- Nature-inspired green theme with emerald greens and organic growth metaphors.
- Consistent "Peasy" branding across the platform.
- Mobile-optimized responsive design for all components.
- Intuitive user experience with guidance messaging for interactions.

**Technical Implementations:**
- **Frontend:** React with Wouter for routing, TypeScript for robust development, Shadcn/ui for consistent styling, React Query for efficient data fetching.
- **Backend:** Express.js, TypeScript.
- **Database:** PostgreSQL with Drizzle ORM.
- **Authentication:** Passport.js with a local strategy and PostgreSQL session store for persistent sessions. Features a unified profile-based registration, account settings with profile editing, and an admin dashboard. **Blocked User Security:** Blocked users cannot login (rejected with "This account has been blocked" message) and active sessions are automatically terminated on next request through session deserialization checks.
- **Role Assignment:** Questionnaire-based system automatically assigns roles (Mentor/Mentee) based on experience and leadership criteria (e.g., 10+ years experience AND leadership/management roles for Mentors).
- **Messaging & Notifications:** Integrated chat for connections, in-app notifications, and a comprehensive automated reminder system for scheduled meetings supporting email (Gmail) and potentially SMS.
- **Video Calling:** Integrated WebRTC-based video call functionality with animated buttons, status indicators, 30-second timeout, audio chimes, and call duration tracking.
- **Admin Features:** Comprehensive dashboard for platform management, user management (block/unblock, password reset), report management, and reminder monitoring.

**Feature Specifications:**
- **Connection System:** Peer-to-peer connection requests with pending/accepted/declined workflow, dedicated Connections page, chat interface for accepted connections, and unmatch feature.
- **Scheduling:** Flexible scheduling supporting integrated video calls.
- **User Profiles:** Support for LinkedIn profiles and a 150-word bio limit.
- **Feedback System:** Comprehensive feedback submission with category selection.
- **Content Management:** Admin and owner permissions for content editing and deletion.

## External Dependencies
- **PostgreSQL:** Primary database.
- **Passport.js:** Authentication middleware.
- **Gmail:** For automated email reminders and notifications (requires `GMAIL_USER` and `GMAIL_APP_PASSWORD`).
- **Twilio, TextMagic, or AWS SNS:** (Optional) For SMS text messages.