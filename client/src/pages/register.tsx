import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Link, useLocation } from 'wouter';
import { ArrowRight, User, Building, Target } from 'lucide-react';

const registrationSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
  currentRole: z.string().min(1, 'Current role is required'),
  organization: z.string().optional(),
  yearsExperience: z.number().min(0, 'Years of experience must be 0 or greater'),
  bio: z.string().optional().refine((val) => !val || val.split(/\s+/).filter(Boolean).length <= 150, {
    message: "Bio must be 150 words or less"
  }),
  location: z.string().optional(),
  linkedin: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
  skills: z.array(z.string()).min(1, 'Please select at least one skill area'),
  interests: z.array(z.string()).optional(),
  isAvailableForCoaching: z.boolean().default(false),
  isSeekingMentorship: z.boolean().default(false),
  timeCommitment: z.string().min(1, "Please share your availability"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegistrationForm = z.infer<typeof registrationSchema>;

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

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const form = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      skills: [],
      interests: [],
      isAvailableForCoaching: false,
      isSeekingMentorship: false,
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegistrationForm) => {
      return apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: 'Registration successful!',
        description: 'Welcome to Peasy. You can now explore the platform.',
      });
      // Reload to /coaches to trigger auth check
      window.location.href = '/coaches';
    },
    onError: (error: any) => {
      toast({
        title: 'Registration failed',
        description: error.message || 'Please try again later.',
        variant: 'destructive',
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

  const onSubmit = (data: RegistrationForm) => {
    registerMutation.mutate({
      ...data,
      skills: selectedSkills,
      interests: selectedInterests,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="text-3xl font-bold text-blue-600">
            Peasy
          </Link>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Join our community
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Connect with nonprofit professionals and advance your career
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                Personal Information
              </CardTitle>
              <CardDescription>
                Tell us about yourself
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    {...form.register('firstName')}
                    className="mt-1"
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
                  />
                  {form.formState.errors.lastName && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.lastName.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  {...form.register('email')}
                  className="mt-1"
                />
                {form.formState.errors.email && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    {...form.register('password')}
                    className="mt-1"
                  />
                  {form.formState.errors.password && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.password.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    {...form.register('confirmPassword')}
                    className="mt-1"
                  />
                  {form.formState.errors.confirmPassword && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.confirmPassword.message}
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
              <CardDescription>
                Share your nonprofit experience
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="currentRole">Current Role</Label>
                <Input
                  id="currentRole"
                  placeholder="e.g., Program Director, Development Officer"
                  {...form.register('currentRole')}
                  className="mt-1"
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
                  placeholder="Your current organization"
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
                  placeholder="Tell us about your background and what you're passionate about..."
                  {...form.register('bio')}
                  className="mt-1"
                  rows={3}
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
                />
                {form.formState.errors.linkedin && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.linkedin.message}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Skills and Interests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Target className="w-5 h-5 mr-2" />
                Skills & Interests
              </CardTitle>
              <CardDescription>
                Select your areas of expertise and interests
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-base font-medium">Skills & Expertise</Label>
                <p className="text-sm text-gray-600 mb-3">Choose areas where you have experience</p>
                <div className="flex flex-wrap gap-2">
                  {skillOptions.map((skill) => (
                    <Badge
                      key={skill}
                      variant={selectedSkills.includes(skill) ? "default" : "outline"}
                      className={`cursor-pointer transition-all ${
                        selectedSkills.includes(skill)
                          ? 'bg-primary text-white hover:bg-primary/90'
                          : 'hover:bg-primary/10 hover:border-primary/50'
                      }`}
                      onClick={() => handleSkillToggle(skill)}
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
                {form.formState.errors.skills && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.skills.message}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-base font-medium">Areas of Interest</Label>
                <p className="text-sm text-gray-600 mb-3">What would you like to learn more about?</p>
                <div className="flex flex-wrap gap-2">
                  {interestOptions.map((interest) => (
                    <Badge
                      key={interest}
                      variant={selectedInterests.includes(interest) ? "default" : "outline"}
                      className={`cursor-pointer transition-all ${
                        selectedInterests.includes(interest)
                          ? 'bg-primary text-white hover:bg-primary/90'
                          : 'hover:bg-primary/10 hover:border-primary/50'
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
              <CardDescription>
                How would you like to participate in our community?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isAvailableForCoaching"
                  checked={form.watch('isAvailableForCoaching')}
                  onCheckedChange={(checked) => 
                    form.setValue('isAvailableForCoaching', !!checked)
                  }
                />
                <Label htmlFor="isAvailableForCoaching" className="font-normal">
                  I'm available to mentor peers and share my expertise
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isSeekingMentorship"
                  checked={form.watch('isSeekingMentorship')}
                  onCheckedChange={(checked) => 
                    form.setValue('isSeekingMentorship', !!checked)
                  }
                />
                <Label htmlFor="isSeekingMentorship" className="font-normal">
                  I'm looking for peer mentoring and guidance from experienced professionals
                </Label>
              </div>

              <div>
                <Label htmlFor="timeCommitment">Your Availability</Label>
                <Input
                  id="timeCommitment"
                  placeholder="e.g., 1 hour per week, Monthly check-ins"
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

          {/* Submit */}
          <div className="flex justify-between items-center">
            <Link href="/">
              <Button variant="outline">
                Back to Home
              </Button>
            </Link>
            
            <Button 
              type="submit" 
              disabled={registerMutation.isPending}
              className="flex items-center"
            >
              {registerMutation.isPending ? 'Creating Account...' : 'Create Account'}
              {!registerMutation.isPending && <ArrowRight className="w-4 h-4 ml-2" />}
            </Button>
          </div>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link href="/login" className="text-blue-600 hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}