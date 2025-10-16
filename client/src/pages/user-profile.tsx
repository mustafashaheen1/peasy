import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { 
  MapPin, 
  Mail, 
  ExternalLink, 
  Briefcase, 
  Calendar, 
  Target, 
  Users,
  ArrowLeft,
  Clock
} from 'lucide-react';
import { Loader2 } from 'lucide-react';

interface Profile {
  id: number;
  currentRole: string;
  organization?: string;
  organizationType?: string;
  experienceLevel?: string;
  yearsExperience?: number;
  bio?: string;
  skills: string[];
  interests: string[];
  location?: string;
  linkedin?: string;
  website?: string;
  photoUrl?: string;
  isAvailableForCoaching: boolean;
  isSeekingMentorship: boolean;
  timeCommitment?: string;
  user: {
    id: number;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export default function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();

  const { data: profile, isLoading, error } = useQuery<Profile>({
    queryKey: [`/api/profiles/${id}`],
    enabled: !!id,
  });

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?';
  };

  const formatUrl = (url: string) => {
    if (!url) return url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return `https://${url}`;
    }
    return url;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">Profile not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => setLocation('/coaches')}
          className="mb-6"
          data-testid="btn-back-to-coaches"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Coaches
        </Button>

        {/* Profile Header */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile.photoUrl} />
                <AvatarFallback className="bg-emerald-500 text-white text-2xl">
                  {getInitials(profile.user.firstName, profile.user.lastName)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900" data-testid="profile-name">
                  {profile.user.firstName} {profile.user.lastName}
                </h1>
                <p className="text-xl text-gray-600 mt-1" data-testid="profile-role">
                  {profile.currentRole}
                </p>
                {profile.organization && (
                  <p className="text-gray-500 mt-1" data-testid="profile-organization">
                    {profile.organization}
                  </p>
                )}
                
                <div className="flex flex-wrap gap-2 mt-4">
                  {profile.isAvailableForCoaching && (
                    <Badge variant="default" data-testid="badge-coaching">
                      <Users className="w-3 h-3 mr-1" />
                      Available for Coaching
                    </Badge>
                  )}
                  {profile.isSeekingMentorship && (
                    <Badge variant="outline" data-testid="badge-mentorship">
                      Seeking Mentorship
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-col space-y-2">
                {profile.linkedin && (
                  <Button variant="outline" size="sm" asChild data-testid="btn-linkedin">
                    <a href={formatUrl(profile.linkedin)} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      LinkedIn
                    </a>
                  </Button>
                )}
                <Button variant="outline" size="sm" asChild data-testid="btn-email">
                  <a href={`mailto:${profile.user.email}`}>
                    <Mail className="w-4 h-4 mr-2" />
                    Email
                  </a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bio Section */}
        {profile.bio && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 whitespace-pre-wrap" data-testid="profile-bio">
                {profile.bio}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Experience & Details */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Professional Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {profile.experienceLevel && (
                <div className="flex items-start space-x-3">
                  <Briefcase className="w-5 h-5 text-gray-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Experience Level</p>
                    <p className="text-gray-900" data-testid="profile-experience">
                      {profile.experienceLevel}
                    </p>
                  </div>
                </div>
              )}

              {profile.yearsExperience !== undefined && (
                <div className="flex items-start space-x-3">
                  <Calendar className="w-5 h-5 text-gray-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Years of Experience</p>
                    <p className="text-gray-900" data-testid="profile-years">
                      {profile.yearsExperience}+ years
                    </p>
                  </div>
                </div>
              )}

              {profile.location && (
                <div className="flex items-start space-x-3">
                  <MapPin className="w-5 h-5 text-gray-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Location</p>
                    <p className="text-gray-900" data-testid="profile-location">
                      {profile.location}
                    </p>
                  </div>
                </div>
              )}

              {profile.timeCommitment && (
                <div className="flex items-start space-x-3">
                  <Clock className="w-5 h-5 text-gray-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Availability</p>
                    <p className="text-gray-900" data-testid="profile-availability">
                      {profile.timeCommitment}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Skills Section */}
        {profile.skills.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Skills & Expertise</CardTitle>
              <CardDescription>Areas where they excel</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2" data-testid="profile-skills">
                {profile.skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="text-sm">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Interests Section */}
        {profile.interests.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Interests</CardTitle>
              <CardDescription>Topics they're passionate about</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2" data-testid="profile-interests">
                {profile.interests.map((interest) => (
                  <Badge key={interest} variant="outline" className="text-sm">
                    <Target className="w-3 h-3 mr-1" />
                    {interest}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
