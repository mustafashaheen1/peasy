import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { 
  roleQuestionnaireSchema, 
  type RoleQuestionnaireData,
  skillsEnum,
  experienceLevelEnum,
  primaryGoalEnum
} from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { UserCheck, Users, ArrowRight, CheckCircle } from "lucide-react";

interface RoleAssignmentResult {
  assignedRole: "Mentor" | "Mentee";
  reason: string;
  user: any;
}

export default function RoleQuestionnaire() {
  const [currentStep, setCurrentStep] = useState(1);
  const [assignmentResult, setAssignmentResult] = useState<RoleAssignmentResult | null>(null);
  const { toast } = useToast();
  const { loginMutation } = useAuth();

  // Get registration data from session storage
  const pendingRegistration = React.useMemo(() => {
    try {
      const stored = sessionStorage.getItem('pendingRegistration');
      return stored ? JSON.parse(stored) : { email: "", password: "" };
    } catch {
      return { email: "", password: "" };
    }
  }, []);

  const form = useForm<RoleQuestionnaireData>({
    resolver: zodResolver(roleQuestionnaireSchema),
    defaultValues: {
      email: pendingRegistration.email,
      password: pendingRegistration.password,
      firstName: "",
      lastName: "",
      currentRole: "",
      experienceLevel: "Entry Level (0-2 years)",
      yearsExperience: 0,
      primaryGoals: [],
      expertise: [],
      timeToCommit: "1-2 hours per month",
      motivations: [],
      hasManagementExperience: false,
      hasTeachingExperience: false,
      enjoysSharingKnowledge: false,
      prefersLearning: true
    }
  });

  const registrationMutation = useMutation({
    mutationFn: async (data: RoleQuestionnaireData) => {
      const response = await apiRequest<RoleAssignmentResult>("/api/register-with-questionnaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: (result) => {
      setAssignmentResult(result);
      toast({
        title: "Registration successful!",
        description: `You've been assigned as a ${result.assignedRole}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const onSubmit = (data: RoleQuestionnaireData) => {
    registrationMutation.mutate(data);
  };

  const handleContinueToApp = async () => {
    if (assignmentResult) {
      // Auto-login the user after successful registration
      await loginMutation.mutateAsync({
        username: form.getValues("email"),
        password: form.getValues("password")
      });
    }
  };

  // Show role assignment result
  if (assignmentResult) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              {assignmentResult.assignedRole === "Mentor" ? (
                <UserCheck className="h-16 w-16 text-blue-600" />
              ) : (
                <Users className="h-16 w-16 text-green-600" />
              )}
            </div>
            <CardTitle className="text-2xl">Welcome to MentorMatch!</CardTitle>
            <CardDescription className="text-lg">
              You've been assigned as a <span className="font-semibold text-primary">{assignmentResult.assignedRole}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted/50 p-4 rounded-lg">
              <h3 className="font-medium mb-2 flex items-center">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                Why this role?
              </h3>
              <p className="text-sm text-muted-foreground">{assignmentResult.reason}</p>
            </div>
            
            <div className="text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                {assignmentResult.assignedRole === "Mentor" 
                  ? "You can help guide mentees in their professional development and share your expertise."
                  : "You'll be matched with experienced mentors who can help guide your professional growth."
                }
              </p>
              <Button 
                onClick={handleContinueToApp}
                className="w-full"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "Setting up your account..." : "Continue to Dashboard"}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Join MentorMatch</CardTitle>
          <CardDescription className="text-center">
            Tell us about yourself so we can match you with the right role and people
          </CardDescription>
          <div className="flex justify-center mt-4">
            <div className="flex space-x-2">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`w-3 h-3 rounded-full ${
                    step <= currentStep ? "bg-primary" : "bg-muted"
                  }`}
                />
              ))}
            </div>
          </div>
        </CardHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-6">
              {/* Step 1: Basic Information */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Basic Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="currentRole"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Role/Position</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Program Director, Grant Writer, Volunteer Coordinator" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Step 2: Experience */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Your Experience</h3>
                  
                  <FormField
                    control={form.control}
                    name="experienceLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Experience Level</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {experienceLevelEnum.map((level) => (
                              <SelectItem key={level} value={level}>
                                {level}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="yearsExperience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Years of Professional Experience</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0" 
                            max="50" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="expertise"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Areas of Expertise</FormLabel>
                        <FormDescription>Select all that apply</FormDescription>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {skillsEnum.map((skill) => (
                            <div key={skill} className="flex items-center space-x-2">
                              <Checkbox
                                id={skill}
                                checked={field.value.includes(skill)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    field.onChange([...field.value, skill]);
                                  } else {
                                    field.onChange(field.value.filter((s) => s !== skill));
                                  }
                                }}
                              />
                              <label htmlFor={skill} className="text-sm font-medium">
                                {skill}
                              </label>
                            </div>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Step 3: Goals and Motivations */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Your Goals & Motivations</h3>
                  
                  <FormField
                    control={form.control}
                    name="primaryGoals"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Goals</FormLabel>
                        <FormDescription>What are you hoping to achieve? (Select all that apply)</FormDescription>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {primaryGoalEnum.map((goal) => (
                            <div key={goal} className="flex items-center space-x-2">
                              <Checkbox
                                id={goal}
                                checked={field.value.includes(goal)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    field.onChange([...field.value, goal]);
                                  } else {
                                    field.onChange(field.value.filter((g) => g !== goal));
                                  }
                                }}
                              />
                              <label htmlFor={goal} className="text-sm font-medium">
                                {goal}
                              </label>
                            </div>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="motivations"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>What motivates you?</FormLabel>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {([
                            "Personal growth",
                            "Career advancement", 
                            "Networking",
                            "Giving back",
                            "Learning new skills",
                            "Leadership development",
                            "Industry knowledge",
                            "Building confidence"
                          ] as const).map((motivation) => (
                            <div key={motivation} className="flex items-center space-x-2">
                              <Checkbox
                                id={motivation}
                                checked={field.value.includes(motivation)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    field.onChange([...field.value, motivation]);
                                  } else {
                                    field.onChange(field.value.filter((m) => m !== motivation));
                                  }
                                }}
                              />
                              <label htmlFor={motivation} className="text-sm font-medium">
                                {motivation}
                              </label>
                            </div>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="timeToCommit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Time you can commit to mentoring activities</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="1-2 hours per month">1-2 hours per month</SelectItem>
                            <SelectItem value="3-5 hours per month">3-5 hours per month</SelectItem>
                            <SelectItem value="6-10 hours per month">6-10 hours per month</SelectItem>
                            <SelectItem value="10+ hours per month">10+ hours per month</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {/* Step 4: Preferences */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Your Preferences & Experience</h3>
                  
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="hasManagementExperience"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              I have management or leadership experience
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="hasTeachingExperience"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              I have teaching, training, or coaching experience
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="enjoysSharingKnowledge"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              I enjoy sharing my knowledge and helping others learn
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="prefersLearning"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              I'm primarily looking to learn and be guided by others
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentStep === 1}
                >
                  Previous
                </Button>
                
                {currentStep < 4 ? (
                  <Button type="button" onClick={handleNext}>
                    Next
                  </Button>
                ) : (
                  <Button 
                    type="submit" 
                    disabled={registrationMutation.isPending}
                  >
                    {registrationMutation.isPending ? "Creating account..." : "Complete Registration"}
                  </Button>
                )}
              </div>
            </CardContent>
          </form>
        </Form>
      </Card>
    </div>
  );
}