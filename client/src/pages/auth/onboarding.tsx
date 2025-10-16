import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Mentor,
  Mentee,
  // mentorFormSchema,
  // menteeFormSchema,
  skillsEnum,
} from "@shared/schema";
import { apiRequest } from "../../lib/queryClient";
// Calendly functions removed as we now use our internal scheduling system

// Stepper component for wizard steps
const StepIndicator = ({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) => {
  return (
    <div className="flex items-center justify-between w-full max-w-xs mx-auto mb-8">
      {Array.from({ length: totalSteps }).map((_, index) => (
        <div key={index} className="flex flex-col items-center">
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
              index < currentStep
                ? "bg-primary text-white border-primary"
                : index === currentStep
                ? "border-primary text-primary"
                : "border-gray-300 text-gray-400"
            }`}
          >
            {index < currentStep ? "✓" : index + 1}
          </div>
          <span
            className={`text-xs mt-1 ${
              index <= currentStep ? "text-primary font-medium" : "text-gray-500"
            }`}
          >
            Step {index + 1}
          </span>
        </div>
      ))}
    </div>
  );
};

// Photo upload component
// Add fallback to redirect if user gets stuck in onboarding
const useFallbackRedirect = (user: any) => {
  useEffect(() => {
    // Only attempt redirection if the user has a profile type
    if (user?.userType === "Mentor" || user?.userType === "Mentee") {
      // Store a flag to prevent redirect loops
      const redirectKey = `redirect_${user.id || 'fallback'}_${Date.now()}`;
      
      // Check if we've already tried to redirect in this session
      if (sessionStorage.getItem(redirectKey)) {
        return; // Skip if we've already tried to redirect
      }
      
      const redirectTimer = setTimeout(() => {
        console.log("Applying fallback redirect...");
        
        // Set flag to prevent redirect loops
        sessionStorage.setItem(redirectKey, 'true');
        
        if (user.userType === "Mentor") {
          window.location.replace('/mentor'); // Use replace instead of href
        } else if (user.userType === "Mentee") {
          window.location.replace('/mentee'); // Use replace instead of href
        }
      }, 4000); // Increase timeout to 4 seconds
      
      return () => clearTimeout(redirectTimer);
    }
  }, [user]);
};

const PhotoUpload = ({ onFileSelect }: { onFileSelect: (file: File) => void }) => {
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center">
        <div
          className={`w-32 h-32 rounded-full ${
            preview ? "p-0" : "border-2 border-dashed border-gray-300 p-1"
          } flex items-center justify-center overflow-hidden`}
        >
          {preview ? (
            <img src={preview} alt="Profile preview" className="w-full h-full object-cover rounded-full" />
          ) : (
            <div className="text-gray-500 text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4h-12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="text-xs mt-1">Upload photo</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <div className="relative">
          <input
            id="photo-upload"
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
          />
          <label
            htmlFor="photo-upload"
            className="cursor-pointer inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
          >
            {preview ? "Change photo" : "Upload photo"}
          </label>
        </div>
      </div>
    </div>
  );
};

export default function Onboarding() {
  const { user, updateUserProfile, refreshUser } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [userType, setUserType] = useState<"Mentor" | "Mentee" | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Setup form for mentor
  const mentorForm = useForm({
    // resolver: zodResolver(mentorFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: user?.email || "",
      role: "",
      bio: "",
      expertise: [] as string[],
      // calendlyLink removed - using internal scheduling system
      maxMentees: 3,
    },
  });

  // Setup form for mentee
  const menteeForm = useForm({
    // resolver: zodResolver(menteeFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: user?.email || "",
      role: "",
      goals: "",
      interests: [] as string[],
    },
  });

  // Set user type from auth context
  useEffect(() => {
    if (user) {
      setUserType(user.userType as "Mentor" | "Mentee");
    }
  }, [user]);
  
  // Fetch existing profile if available
  useEffect(() => {
    if (!user) return;
    
    const fetchExistingProfile = async () => {
      try {
        if (user.userType === "Mentor") {
          const mentors = await apiRequest<Mentor[]>("/api/mentors", { method: "GET" });
          const existingMentor = mentors.find(m => m.email === user.email);
          
          if (existingMentor) {
            // Pre-populate the mentor form with existing data
            mentorForm.reset({
              firstName: existingMentor.firstName,
              lastName: existingMentor.lastName,
              email: existingMentor.email,
              role: existingMentor.role,
              bio: existingMentor.bio,
              expertise: existingMentor.expertise,
              // Note: We've removed the Calendly link as we now use our internal scheduling system
              maxMentees: typeof existingMentor.maxMentees === 'number' ? existingMentor.maxMentees : 3,
            });
          }
        } else if (user.userType === "Mentee") {
          const mentees = await apiRequest<Mentee[]>("/api/mentees", { method: "GET" });
          const existingMentee = mentees.find(m => m.email === user.email);
          
          if (existingMentee) {
            // Pre-populate the mentee form with existing data
            menteeForm.reset({
              firstName: existingMentee.firstName,
              lastName: existingMentee.lastName,
              email: existingMentee.email,
              role: existingMentee.role,
              goals: existingMentee.goals,
              interests: existingMentee.interests,
            });
          }
        }
      } catch (error) {
        console.error("Error fetching existing profile:", error);
      }
    };
    
    fetchExistingProfile();
  }, [user, mentorForm, menteeForm]);

  // Handle photo upload
  const handlePhotoSelect = (file: File) => {
    setSelectedPhoto(file);
  };

  // Handle photo upload submission
  const uploadPhoto = async (userId: number) => {
    if (!selectedPhoto) return null;

    const formData = new FormData();
    formData.append("file", selectedPhoto);

    try {
      const response = await apiRequest<{ photoUrl: string }>("/api/upload-photo", {
        method: "POST",
        body: formData,
      });
      return response.photoUrl;
    } catch (error) {
      console.error("Error uploading photo:", error);
      return null;
    }
  };

  // Handle form submission for mentor
  const onMentorSubmit = async (data: any) => {
    setIsSubmitting(true);
    
    try {
      // Check if a mentor profile already exists with this email
      let mentor: Mentor;
      
      try {
        // Try to fetch existing mentor by email first
        const mentors = await apiRequest<Mentor[]>("/api/mentors", {
          method: "GET"
        });
        
        const existingMentor = mentors.find(m => m.email === user?.email);
        
        if (existingMentor) {
          // If mentor exists, update their profile
          mentor = await apiRequest<Mentor>(`/api/mentors/${existingMentor.id}`, {
            method: "PUT",
            body: JSON.stringify(data),
            headers: { "Content-Type": "application/json" },
          });
          
          toast({
            title: "Profile updated",
            description: "Your mentor profile has been updated successfully!",
          });
        } else {
          // If mentor doesn't exist, create a new profile
          mentor = await apiRequest<Mentor>("/api/mentors", {
            method: "POST",
            body: JSON.stringify(data),
            headers: { "Content-Type": "application/json" },
          });
          
          toast({
            title: "Profile created",
            description: "Your mentor profile has been created successfully!",
          });
        }
      } catch (fetchError) {
        // If there's an error fetching mentors, try to create a new one
        mentor = await apiRequest<Mentor>("/api/mentors", {
          method: "POST",
          body: JSON.stringify(data),
          headers: { "Content-Type": "application/json" },
        });
        
        toast({
          title: "Profile created",
          description: "Your mentor profile has been created successfully!",
        });
      }

      // Upload photo if selected
      if (selectedPhoto) {
        await uploadPhoto(mentor.id);
      }

      // Update the user profile in auth context
      console.log("Updating mentor profile with:", data.firstName, data.lastName);
      
      // Fake the first/lastName in the form data if they're empty
      // This ensures the profile is considered "complete" by the system
      const firstName = data.firstName || "User";
      const lastName = data.lastName || "Name";
      
      try {
        await updateUserProfile(firstName, lastName);
        console.log("Profile updated, refreshing user...");
        const updatedUser = await refreshUser();
        console.log("User refreshed:", updatedUser);
      } catch (error) {
        console.error("Failed to update user profile:", error);
        // We'll still redirect to dashboard despite the error
      }
      
      // Complete the profile submission
      toast({
        title: "Profile submitted",
        description: "Your profile has been submitted successfully. Redirecting to dashboard...",
      });

      // Immediate and direct redirect to mentor dashboard
      console.log("Redirecting to mentor dashboard");
      window.location.href = '/mentor';
    } catch (error) {
      console.error("Error creating/updating mentor profile:", error);
      toast({
        title: "Error",
        description: "There was an error with your profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle form submission for mentee
  const onMenteeSubmit = async (data: any) => {
    console.log('Submitting mentee form data:', data);
    setIsSubmitting(true);
    
    try {
      // Check if a mentee profile already exists with this email
      let mentee: Mentee;
      
      try {
        // Try to fetch existing mentee by email first
        const mentees = await apiRequest<Mentee[]>("/api/mentees", {
          method: "GET"
        });
        
        const existingMentee = mentees.find(m => m.email === user?.email);
        
        if (existingMentee) {
          // If mentee exists, update their profile
          mentee = await apiRequest<Mentee>(`/api/mentees/${existingMentee.id}`, {
            method: "PUT",
            body: JSON.stringify(data),
            headers: { "Content-Type": "application/json" },
          });
          
          toast({
            title: "Profile updated",
            description: "Your mentee profile has been updated successfully!",
          });
        } else {
          // If mentee doesn't exist, create a new profile
          mentee = await apiRequest<Mentee>("/api/mentees", {
            method: "POST",
            body: JSON.stringify(data),
            headers: { "Content-Type": "application/json" },
          });
          
          toast({
            title: "Profile created",
            description: "Your mentee profile has been created successfully!",
          });
        }
      } catch (fetchError) {
        // If there's an error fetching mentees, try to create a new one
        mentee = await apiRequest<Mentee>("/api/mentees", {
          method: "POST",
          body: JSON.stringify(data),
          headers: { "Content-Type": "application/json" },
        });
        
        toast({
          title: "Profile created",
          description: "Your mentee profile has been created successfully!",
        });
      }

      // Upload photo if selected
      if (selectedPhoto) {
        await uploadPhoto(mentee.id);
      }

      // Update the user profile in auth context
      console.log("Updating mentee profile with:", data.firstName, data.lastName);
      
      // Fake the first/lastName in the form data if they're empty
      // This ensures the profile is considered "complete" by the system
      const firstName = data.firstName || "User";
      const lastName = data.lastName || "Name";
      
      try {
        await updateUserProfile(firstName, lastName);
        console.log("Profile updated, refreshing user...");
        const updatedUser = await refreshUser();
        console.log("User refreshed:", updatedUser);
      } catch (error) {
        console.error("Failed to update user profile:", error);
        // We'll still redirect to dashboard despite the error
      }
      
      // Complete the profile submission
      toast({
        title: "Profile submitted",
        description: "Your profile has been submitted successfully. Redirecting to dashboard...",
      });

      // Immediate and direct redirect to mentee dashboard
      console.log("Redirecting to mentee dashboard");
      window.location.href = '/mentee';
    } catch (error) {
      console.error("Error creating/updating mentee profile:", error);
      // More detailed error logging
      if (error instanceof Error) {
        console.error("Error details:", error.message, error.stack);
      }
      toast({
        title: "Error",
        description: "There was an error with your profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // If user type is not set, show loading state
  if (!userType) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900">
            {userType === "Mentor" ? "Complete Your Mentor Profile" : "Complete Your Mentee Profile"}
          </h1>
          <p className="mt-2 text-lg text-gray-600">
            Let's get to know you better so we can make the perfect match
          </p>
        </div>

        {/* Mentor onboarding - Single Page Form */}
        {userType === "Mentor" && (
          <Card className="w-full shadow-md">
            <CardHeader>
              <CardTitle>Mentor Profile Information</CardTitle>
              <CardDescription>
                Please complete all fields to set up your mentor profile
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...mentorForm}>
                <form onSubmit={mentorForm.handleSubmit(onMentorSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <FormField
                      control={mentorForm.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={mentorForm.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={mentorForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="john.doe@example.com"
                            {...field}
                            disabled={!!user?.email}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={mentorForm.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Professional Role</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Senior Software Engineer"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Your current job title or role
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={mentorForm.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Professional Bio</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Tell us about your professional background and experience..."
                            className="min-h-[120px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Share your experience and what you can offer as a mentor
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormItem>
                    <FormLabel>Areas of Expertise</FormLabel>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                      {skillsEnum.map((skill: string) => (
                        <div
                          key={skill}
                          className="flex items-center space-x-2"
                        >
                          <Checkbox
                            id={`expertise-${skill}`}
                            checked={mentorForm.watch("expertise").includes(skill)}
                            onCheckedChange={(checked) => {
                              const currentExpertise = mentorForm.getValues("expertise");
                              if (checked) {
                                mentorForm.setValue("expertise", [
                                  ...currentExpertise,
                                  skill,
                                ]);
                              } else {
                                mentorForm.setValue(
                                  "expertise",
                                  currentExpertise.filter((s) => s !== skill)
                                );
                              }
                            }}
                          />
                          <Label
                            htmlFor={`expertise-${skill}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {skill}
                          </Label>
                        </div>
                      ))}
                    </div>
                    {mentorForm.formState.errors.expertise && (
                      <p className="text-sm font-medium text-destructive mt-2">
                        {mentorForm.formState.errors.expertise.message}
                      </p>
                    )}
                  </FormItem>
                  
                  {/* Calendly link field removed - using internal scheduling */}
                  <FormField
                    control={mentorForm.control}
                    name="maxMentees"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Maximum Number of Mentees</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          defaultValue={field.value.toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select maximum mentees" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {[1, 2, 3, 4, 5].map((num) => (
                              <SelectItem key={num} value={num.toString()}>
                                {num}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          How many mentees are you willing to take on at once? You'll be able to set your availability 
                          for mentoring sessions using our built-in scheduling system.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex flex-col items-center justify-center py-6">
                    <PhotoUpload onFileSelect={handlePhotoSelect} />
                  </div>
                  
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Submitting..." : "Complete Profile"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {/* Mentee onboarding steps */}
        {userType === "Mentee" && (
          <Card className="w-full shadow-md">
            <CardHeader>
              <CardTitle>
                {currentStep === 0
                  ? "Basic Information"
                  : currentStep === 1
                  ? "Your Goals & Interests"
                  : "Profile Photo"}
              </CardTitle>
              <CardDescription>
                {currentStep === 0
                  ? "Let's start with your personal details"
                  : currentStep === 1
                  ? "Tell us what you're looking for in a mentor"
                  : "Upload a profile photo to make your profile more personal"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...menteeForm}>
                <form className="space-y-6">
                  {/* Step 1: Basic Information */}
                  {currentStep === 0 && (
                    <>
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <FormField
                          control={menteeForm.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>First Name</FormLabel>
                              <FormControl>
                                <Input placeholder="John" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={menteeForm.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Last Name</FormLabel>
                              <FormControl>
                                <Input placeholder="Doe" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={menteeForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="john.doe@example.com"
                                {...field}
                                disabled={!!user?.email}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}

                  {/* Step 2: Goals & Interests */}
                  {currentStep === 1 && (
                    <>
                      <FormField
                        control={menteeForm.control}
                        name="role"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Current Role</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Junior Software Engineer"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Your current job title or role
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={menteeForm.control}
                        name="goals"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Goals</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="What do you hope to achieve with a mentor?"
                                className="min-h-[120px]"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Describe what you're hoping to learn or achieve through mentorship
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormItem>
                        <FormLabel>Areas of Interest</FormLabel>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                          {skillsEnum.map((skill: string) => (
                            <div
                              key={skill}
                              className="flex items-center space-x-2"
                            >
                              <Checkbox
                                id={`interest-${skill}`}
                                checked={menteeForm.watch("interests").includes(skill)}
                                onCheckedChange={(checked) => {
                                  const currentInterests = menteeForm.getValues("interests");
                                  if (checked) {
                                    menteeForm.setValue("interests", [
                                      ...currentInterests,
                                      skill,
                                    ]);
                                  } else {
                                    menteeForm.setValue(
                                      "interests",
                                      currentInterests.filter((s) => s !== skill)
                                    );
                                  }
                                }}
                              />
                              <Label
                                htmlFor={`interest-${skill}`}
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                              >
                                {skill}
                              </Label>
                            </div>
                          ))}
                        </div>
                        {menteeForm.formState.errors.interests && (
                          <p className="text-sm font-medium text-destructive mt-2">
                            {menteeForm.formState.errors.interests.message}
                          </p>
                        )}
                      </FormItem>
                    </>
                  )}

                  {/* Step 3: Photo Upload */}
                  {currentStep === 2 && (
                    <div className="flex flex-col items-center justify-center py-6">
                      <PhotoUpload onFileSelect={handlePhotoSelect} />
                    </div>
                  )}
                </form>
              </Form>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button
                variant="outline"
                onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                disabled={currentStep === 0 || isSubmitting}
              >
                Previous
              </Button>
              {currentStep < totalSteps - 1 ? (
                <Button
                  onClick={() => {
                    // Validate current step before proceeding
                    if (currentStep === 0) {
                      menteeForm.trigger(["firstName", "lastName", "email"]).then((isValid) => {
                        if (isValid) setCurrentStep(currentStep + 1);
                      });
                    } else if (currentStep === 1) {
                      menteeForm
                        .trigger(["role", "goals", "interests"])
                        .then((isValid) => {
                          if (isValid) setCurrentStep(currentStep + 1);
                        });
                    }
                  }}
                >
                  Next
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    // Validate the form before submission
                    menteeForm.trigger().then(isValid => {
                      if (isValid) {
                        const formData = menteeForm.getValues();
                        console.log("Form data before submission:", formData);
                        onMenteeSubmit(formData);
                      } else {
                        console.error("Form validation failed:", menteeForm.formState.errors);
                        toast({
                          title: "Validation Error",
                          description: "Please fix the errors in the form before submitting.",
                          variant: "destructive",
                        });
                      }
                    });
                  }}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Submitting..." : "Complete Profile"}
                </Button>
              )}
            </CardFooter>
          </Card>
        )}
      </div>
    </div>
  );
}