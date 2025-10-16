import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Trash2, User, Building, Target } from "lucide-react";

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  currentRole: z.string().min(1, "Current role is required"),
  organization: z.string().optional(),
  yearsExperience: z.number().min(0, "Years of experience must be 0 or greater"),
  bio: z.string().optional().refine((val) => !val || val.split(/\s+/).filter(Boolean).length <= 150, {
    message: "Bio must be 150 words or less"
  }),
  location: z.string().optional(),
  linkedin: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
  skills: z.array(z.string()).min(1, "Please select at least one skill area"),
  interests: z.array(z.string()).optional(),
  isAvailableForCoaching: z.boolean().default(false),
  isSeekingMentorship: z.boolean().default(false),
  timeCommitment: z.string().min(1, "Please share your availability"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const skillOptions = [
  'Communications',
  'Policy',
  'Legal',
  'Finance',
  'Operations',
  'HR',
  'Organizing',
  'IT',
  'Fundraising',
  'Grant Writing',
  'Program Management',
  'Board Relations',
  'Volunteer Management',
  'Marketing',
  'Data Analysis',
  'Strategic Planning'
];

const interestOptions = [
  'Leadership Development',
  'Career Transition',
  'Skills Development',
  'Networking',
  'Work-Life Balance',
  'Nonprofit Management',
  'Social Impact',
  'Professional Growth'
];

export default function AccountSettings() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['/api/profile/me'],
    enabled: !!user,
  });

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      currentRole: (profile as any)?.currentRole || "",
      organization: (profile as any)?.organization || "",
      yearsExperience: (profile as any)?.yearsExperience || 0,
      location: (profile as any)?.location || "",
      bio: (profile as any)?.bio || "",
      linkedin: (profile as any)?.linkedin || "",
      skills: (profile as any)?.skills || [],
      interests: (profile as any)?.interests || [],
      isAvailableForCoaching: (profile as any)?.isAvailableForCoaching || false,
      isSeekingMentorship: (profile as any)?.isSeekingMentorship || false,
      timeCommitment: (profile as any)?.timeCommitment || "",
    },
    values: profile && user ? {
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      currentRole: (profile as any).currentRole || "",
      organization: (profile as any).organization || "",
      yearsExperience: (profile as any).yearsExperience || 0,
      location: (profile as any).location || "",
      bio: (profile as any).bio || "",
      linkedin: (profile as any).linkedin || "",
      skills: (profile as any).skills || [],
      interests: (profile as any).interests || [],
      isAvailableForCoaching: (profile as any).isAvailableForCoaching || false,
      isSeekingMentorship: (profile as any).isSeekingMentorship || false,
      timeCommitment: (profile as any).timeCommitment || "",
    } : undefined,
  });

  // Initialize selected skills and interests when profile loads
  useEffect(() => {
    if ((profile as any)?.skills) {
      setSelectedSkills((profile as any).skills);
    }
    if ((profile as any)?.interests) {
      setSelectedInterests((profile as any).interests);
    }
  }, [profile]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormValues) => {
      return apiRequest('/api/profile/me', {
        method: 'PUT',
        body: JSON.stringify({
          firstName: data.firstName,
          lastName: data.lastName,
          currentRole: data.currentRole,
          organization: data.organization,
          yearsExperience: data.yearsExperience,
          location: data.location,
          bio: data.bio,
          linkedin: data.linkedin,
          skills: data.skills,
          interests: data.interests,
          isAvailableForCoaching: data.isAvailableForCoaching,
          isSeekingMentorship: data.isSeekingMentorship,
          timeCommitment: data.timeCommitment,
        }),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/profile/me'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/profile/me', {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      toast({
        title: "Account deleted",
        description: "Your account has been permanently deleted.",
      });
      logout();
    },
    onError: (error: Error) => {
      toast({
        title: "Deletion failed",
        description: error.message || "Failed to delete account",
        variant: "destructive",
      });
    },
  });

  const handleSkillToggle = (skill: string) => {
    const newSkills = selectedSkills.includes(skill)
      ? selectedSkills.filter(s => s !== skill)
      : [...selectedSkills, skill];
    setSelectedSkills(newSkills);
    form.setValue('skills', newSkills);
  };

  const handleInterestToggle = (interest: string) => {
    const newInterests = selectedInterests.includes(interest)
      ? selectedInterests.filter(i => i !== interest)
      : [...selectedInterests, interest];
    setSelectedInterests(newInterests);
    form.setValue('interests', newInterests);
  };

  const onSubmit = (data: ProfileFormValues) => {
    updateProfileMutation.mutate({
      ...data,
      skills: selectedSkills,
      interests: selectedInterests,
    });
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deleteAccountMutation.mutateAsync();
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900">Account Settings</h1>
        <p className="text-neutral-600 mt-2">Manage your account and profile information</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="w-5 h-5 mr-2" />
              Personal Information
            </CardTitle>
            <CardDescription>Update your personal details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  {...form.register('firstName')}
                  className="mt-1"
                  data-testid="input-firstname"
                />
                {form.formState.errors.firstName && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.firstName.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  {...form.register('lastName')}
                  className="mt-1"
                  data-testid="input-lastname"
                />
                {form.formState.errors.lastName && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.lastName.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="location">Location (Optional)</Label>
              <Input
                id="location"
                placeholder="City, State or Remote"
                {...form.register('location')}
                className="mt-1"
                data-testid="input-location"
              />
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Building className="w-5 h-5 mr-2" />
              Professional Background
            </CardTitle>
            <CardDescription>Share your nonprofit experience</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="currentRole">Current Role</Label>
              <Input
                id="currentRole"
                placeholder="e.g., Program Director, Development Officer"
                {...form.register('currentRole')}
                className="mt-1"
                data-testid="input-role"
              />
              {form.formState.errors.currentRole && (
                <p className="text-sm text-red-600 mt-1">
                  {form.formState.errors.currentRole.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="organization">Organization (Optional)</Label>
              <Input
                id="organization"
                placeholder="e.g., Red Cross, Habitat for Humanity"
                {...form.register('organization')}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="yearsExperience">Years of Experience</Label>
              <Input
                id="yearsExperience"
                type="number"
                min="0"
                {...form.register('yearsExperience', { valueAsNumber: true })}
                className="mt-1"
              />
              {form.formState.errors.yearsExperience && (
                <p className="text-sm text-red-600 mt-1">
                  {form.formState.errors.yearsExperience.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="bio">Bio (Optional)</Label>
              <Textarea
                id="bio"
                placeholder="Tell us about your nonprofit journey and what drives your passion for social impact..."
                rows={4}
                {...form.register('bio')}
                className="mt-1"
                data-testid="textarea-bio"
              />
              <p className="text-xs text-gray-500 mt-1">Maximum 150 words</p>
              {form.formState.errors.bio && (
                <p className="text-sm text-red-600 mt-1">
                  {form.formState.errors.bio.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="linkedin">LinkedIn Profile (Optional)</Label>
              <Input
                id="linkedin"
                type="url"
                placeholder="https://linkedin.com/in/yourprofile"
                {...form.register('linkedin')}
                className="mt-1"
                data-testid="input-linkedin"
              />
              {form.formState.errors.linkedin && (
                <p className="text-sm text-red-600 mt-1">
                  {form.formState.errors.linkedin.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Skills & Interests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Target className="w-5 h-5 mr-2" />
              Skills & Interests
            </CardTitle>
            <CardDescription>Select your areas of expertise and interests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label>Skill Areas</Label>
              <p className="text-sm text-gray-600 mb-3">Select all that apply</p>
              <div className="flex flex-wrap gap-2">
                {skillOptions.map((skill) => (
                  <Badge
                    key={skill}
                    variant={selectedSkills.includes(skill) ? "default" : "outline"}
                    className={`cursor-pointer transition-all ${
                      selectedSkills.includes(skill)
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'hover:bg-gray-100 hover:text-gray-900'
                    }`}
                    onClick={() => handleSkillToggle(skill)}
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
              {form.formState.errors.skills && (
                <p className="text-sm text-red-600 mt-2">
                  {form.formState.errors.skills.message}
                </p>
              )}
            </div>

            <div>
              <Label>Areas of Interest (Optional)</Label>
              <p className="text-sm text-gray-600 mb-3">What topics interest you?</p>
              <div className="flex flex-wrap gap-2">
                {interestOptions.map((interest) => (
                  <Badge
                    key={interest}
                    variant={selectedInterests.includes(interest) ? "default" : "outline"}
                    className={`cursor-pointer transition-all ${
                      selectedInterests.includes(interest)
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'hover:bg-gray-100 hover:text-gray-900'
                    }`}
                    onClick={() => handleInterestToggle(interest)}
                  >
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Peer Mentoring Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Peer Mentoring Preferences</CardTitle>
            <CardDescription>Set your availability and mentoring goals</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isAvailableForCoaching"
                checked={form.watch('isAvailableForCoaching')}
                onCheckedChange={(checked) => {
                  form.setValue('isAvailableForCoaching', checked as boolean);
                }}
              />
              <Label htmlFor="isAvailableForCoaching" className="font-normal cursor-pointer">
                I'm available to mentor peers
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isSeekingMentorship"
                checked={form.watch('isSeekingMentorship')}
                onCheckedChange={(checked) => {
                  form.setValue('isSeekingMentorship', checked as boolean);
                }}
              />
              <Label htmlFor="isSeekingMentorship" className="font-normal cursor-pointer">
                I'm looking for peer mentoring
              </Label>
            </div>

            <div>
              <Label htmlFor="timeCommitment">Your Availability</Label>
              <Textarea
                id="timeCommitment"
                placeholder="E.g., Available for 1-2 hours per week, weekday evenings work best..."
                rows={3}
                {...form.register('timeCommitment')}
                className="mt-1"
              />
              {form.formState.errors.timeCommitment && (
                <p className="text-sm text-red-600 mt-1">
                  {form.formState.errors.timeCommitment.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Button 
          type="submit" 
          disabled={updateProfileMutation.isPending}
          data-testid="button-save-profile"
          className="w-full md:w-auto"
        >
          {updateProfileMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </form>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>Permanently delete your account and all associated data</CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" data-testid="button-delete-account">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete your account
                  and remove all your data from our servers.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                  className="bg-destructive hover:bg-destructive/90"
                  data-testid="button-confirm-delete"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete Account"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
