import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MapPin, Mail, ExternalLink, Users, Briefcase, Search, Check, Clock } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/context/AuthContext';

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

export default function Coaches() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');
  const { toast } = useToast();
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: profiles, isLoading } = useQuery<Profile[]>({
    queryKey: ['/api/profiles'],
  });

  const { data: connections } = useQuery<any[]>({
    queryKey: ['/api/connections'],
    enabled: !!user,
  });

  // Filter profiles based on search and skill
  const filteredProfiles = profiles?.filter(profile => {
    // Don't show the current user's own profile
    if (user && profile.user.id === user.id) {
      return false;
    }
    
    const matchesSearch = !searchTerm || 
      profile.currentRole.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.organization?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.user.lastName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSkill = !selectedSkill || profile.skills.includes(selectedSkill);
    
    return matchesSearch && matchesSkill;
  });

  // Get unique skills for filter
  const allSkills = Array.from(new Set(profiles?.flatMap(p => p.skills) || []));

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?';
  };

  const getConnectionStatus = (profileUserId: number) => {
    if (!user || !connections) return null;
    
    const connection = connections.find((conn: any) => 
      (conn.requesterId === user.id && conn.recipientId === profileUserId) ||
      (conn.recipientId === user.id && conn.requesterId === profileUserId)
    );
    
    return connection?.status || null;
  };

  const connectMutation = useMutation({
    mutationFn: async (recipientProfileId: number) => {
      // Get the user ID from the profile
      const profile = profiles?.find(p => p.id === recipientProfileId);
      if (!profile) throw new Error('Profile not found');
      
      return apiRequest('/api/connections', {
        method: 'POST',
        body: JSON.stringify({
          recipientId: profile.user.id,
          message: `Hi! I'd love to connect and grow together! 🌱`
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/connections'] });
      toast({
        title: "Connection request sent! 🎉",
        description: "They'll be notified and can accept your request to start growing together!",
      });
    },
    onError: () => {
      toast({
        title: "Oops!",
        description: "Couldn't send the connection request. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleConnect = (profileId: number) => {
    if (!user) {
      toast({
        title: "Please sign in",
        description: "Redirecting to sign in...",
      });
      setTimeout(() => setLocation('/auth'), 1000);
      return;
    }
    connectMutation.mutate(profileId);
  };

  const formatUrl = (url: string) => {
    if (!url) return url;
    // Add https:// if the URL doesn't have a protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return `https://${url}`;
    }
    return url;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Finding your perfect growth partners... ✨</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Meet Your Growth Partners</h1>
          <p className="text-gray-600 mt-2">Find pros who work the way you do and want to grow alongside you 🚀</p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Find someone awesome..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Expertise</label>
              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="">All Expertise Areas</option>
                {allSkills.map(skill => (
                  <option key={skill} value={skill}>{skill}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Coach Profiles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProfiles?.map((profile) => (
            <Card 
              key={profile.id} 
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => setLocation(`/profile/${profile.id}`)}
              data-testid={`card-profile-${profile.id}`}
            >
              <CardHeader className="pb-4">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={profile.photoUrl} />
                    <AvatarFallback className="bg-blue-500 text-white">
                      {getInitials(profile.user.firstName, profile.user.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">
                      {profile.user.firstName} {profile.user.lastName}
                    </CardTitle>
                    <CardDescription>{profile.currentRole}</CardDescription>
                    {profile.organization && (
                      <p className="text-sm text-gray-600">{profile.organization}</p>
                    )}
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {/* Bio */}
                  {profile.bio && (
                    <p className="text-sm text-gray-700 line-clamp-3">{profile.bio}</p>
                  )}
                  
                  {/* Experience & Location */}
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center">
                      <Briefcase className="w-4 h-4 mr-1" />
                      {profile.experienceLevel || `${profile.yearsExperience}+ years`}
                    </div>
                    {profile.location && (
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-1" />
                        {profile.location}
                      </div>
                    )}
                  </div>
                  
                  {/* Skills */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">What They're Great At</h4>
                    <div className="flex flex-wrap gap-1">
                      {profile.skills.slice(0, 4).map((skill) => (
                        <Badge key={skill} variant="secondary" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                      {profile.skills.length > 4 && (
                        <Badge variant="outline" className="text-xs">
                          +{profile.skills.length - 4} more
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Availability */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {profile.isAvailableForCoaching && (
                        <Badge variant="default" className="text-xs">
                          <Users className="w-3 h-3 mr-1" />
                          Ready to Share Knowledge
                        </Badge>
                      )}
                      {profile.isSeekingMentorship && (
                        <Badge variant="outline" className="text-xs">
                          Looking to Grow
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Time Commitment */}
                  {profile.timeCommitment && (
                    <p className="text-xs text-gray-600">
                      Available for: {profile.timeCommitment}
                    </p>
                  )}
                  
                  {/* Actions */}
                  <div className="flex justify-between items-center pt-4 border-t">
                    <div className="flex space-x-2" onClick={(e) => e.stopPropagation()}>
                      {profile.linkedin && (
                        <Button variant="outline" size="sm" asChild>
                          <a href={formatUrl(profile.linkedin)} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </Button>
                      )}
                      <Button variant="outline" size="sm" asChild>
                        <a href={`mailto:${profile.user.email}`}>
                          <Mail className="w-4 h-4" />
                        </a>
                      </Button>
                    </div>
                    
                    <div onClick={(e) => e.stopPropagation()}>
                      {(() => {
                        const status = getConnectionStatus(profile.user.id);
                        
                        if (status === 'Connected') {
                          return (
                            <Button size="sm" variant="outline" disabled data-testid={`btn-connected-${profile.id}`}>
                              <Check className="w-4 h-4 mr-1" />
                              Connected
                            </Button>
                          );
                        }
                        
                        if (status === 'Pending') {
                          return (
                            <Button size="sm" variant="outline" disabled data-testid={`btn-pending-${profile.id}`}>
                              <Clock className="w-4 h-4 mr-1" />
                              Pending
                            </Button>
                          );
                        }
                        
                        return (
                          <Button size="sm" onClick={() => handleConnect(profile.id)} data-testid={`btn-connect-${profile.id}`}>
                            Let's Connect!
                          </Button>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {filteredProfiles?.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg">No matches yet, but don't give up! 🔍</div>
            <p className="text-gray-400 mt-2">Try tweaking your search - your perfect growth partner might be just a click away!</p>
          </div>
        )}
      </div>
    </div>
  );
}