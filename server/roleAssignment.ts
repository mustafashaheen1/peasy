/**
 * Algorithm to determine user role based on questionnaire responses
 * Default is Mentee unless they meet mentor criteria
 */
export function assignUserRole(data: any): "Mentor" | "Mentee" {
  let mentorScore = 0;
  const MENTOR_THRESHOLD = 3; // Minimum score needed to become a mentor

  // Parse years of experience from string format
  const experienceStr = data.experience || "";
  let yearsNum = 0;
  
  if (experienceStr.includes("10+ years")) {
    yearsNum = 10;
  } else if (experienceStr.includes("5-10 years")) {
    yearsNum = 7;
  } else if (experienceStr.includes("3-5 years")) {
    yearsNum = 4;
  } else if (experienceStr.includes("1-3 years")) {
    yearsNum = 2;
  } else if (experienceStr.includes("Less than 1 year")) {
    yearsNum = 0;
  }

  // Experience scoring (highest weight)
  if (yearsNum >= 10) {
    mentorScore += 3;
  } else if (yearsNum >= 5) {
    mentorScore += 2;
  } else if (yearsNum >= 3) {
    mentorScore += 1;
  }

  // Leadership experience
  if (data.leadership && data.leadership !== "No leadership experience") {
    mentorScore += 1;
  }
  
  // Teaching background
  if (data.teachingBackground && data.teachingBackground !== "No formal teaching") {
    mentorScore += 1;
  }
  
  // Willingness to mentor
  if (data.willingToMentor === "Yes") {
    mentorScore += 1;
  }

  // Areas of expertise indicates readiness to share knowledge
  if (data.mentorshipGoals && data.mentorshipGoals.trim().length > 20) {
    mentorScore += 1;
  }

  // Return role based on score
  return mentorScore >= MENTOR_THRESHOLD ? "Mentor" : "Mentee";
}

/**
 * Generate a brief explanation of why the role was assigned
 */
export function getRoleAssignmentReason(data: any, assignedRole: "Mentor" | "Mentee"): string {
  if (assignedRole === "Mentor") {
    const reasons = [];
    
    if (data.leadership && data.leadership !== "No leadership experience") {
      reasons.push("leadership experience");
    }
    if (data.teachingBackground && data.teachingBackground !== "No formal teaching") {
      reasons.push("teaching background");
    }
    if (data.willingToMentor === "Yes") {
      reasons.push("willingness to mentor others");
    }
    if (data.experience && data.experience.includes("10+ years")) {
      reasons.push("extensive professional experience");
    }

    if (reasons.length === 0) {
      return "You've been assigned as a Mentor based on your overall profile and readiness to guide others.";
    }

    return `Based on your ${reasons.join(", ")}, you've been assigned as a Mentor to help guide others in their professional journey.`;
  } else {
    return "You've been assigned as a Mentee to connect with experienced professionals who can guide your development.";
  }
}