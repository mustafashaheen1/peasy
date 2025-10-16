import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Mentor, Mentee } from '@/types/UserTypes';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/queryClient';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BadgeInfo, UserCircle, Calendar, Users, ExternalLink, MessageSquare, MessagesSquare, CalendarClock, CalendarDays, BookOpen, Activity, Clock } from 'lucide-react';
import { MatchStatusActions } from '@/components/matches/MatchStatusActions';
import ChatBox from '@/components/chat/ChatBox';
import AvailabilityManager from '@/components/scheduling/AvailabilityManager';
import MeetingsList from '@/components/scheduling/MeetingsList';
import { Link } from 'wouter';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { getScheduledMeetingByMatchId } from '@/lib/scheduler';
import { ScheduledMeeting } from '@shared/schema';

interface Match {
  id: number;
  mentorId: number;
  menteeId: number;
  status: string;
  matchScore?: number;
  notes?: string;
  createdAt?: string;
  mentee?: Mentee;
}

interface MatchWithDetails extends Match {
  mentee: Mentee;
}

export default function MentorDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('matches');
  const queryClient = useQueryClient();

  // Get mentor profile
  const { data: mentorProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['mentor-profile'],
    queryFn: async () => {
      const mentors = await apiRequest<Mentor[]>('/api/mentors');
      return mentors.find(m => m.email === user?.email) || null;
    },
    enabled: !!user,
  });

  // Get mentor matches
  const { data: matches, isLoading: isLoadingMatches } = useQuery({
    queryKey: ['mentor-matches'],
    queryFn: async () => {
      if (!mentorProfile) return [];
      const allMatches = await apiRequest<Match[]>('/api/matches');
      const mentorMatches = allMatches.filter(m => m.mentorId === mentorProfile.id);
      
      // Get mentee details for each match
      const matchesWithDetails = await Promise.all(
        mentorMatches.map(async (match) => {
          const mentee = await apiRequest<Mentee>(`/api/mentees/${match.menteeId}`);
          return { ...match, mentee };
        })
      );
      
      return matchesWithDetails;
    },
    enabled: !!mentorProfile,
  });
  
  // Get unread message count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['/api/messages/unread'],
    queryFn: async () => {
      const res = await fetch('/api/messages/unread');
      if (!res.ok) throw new Error('Failed to fetch unread count');
      const data = await res.json();
      return data.count;
    },
    refetchInterval: 10000, // Poll for unread messages every 10 seconds
    enabled: !!user,
  });
  
  // Mark messages as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (matchId: number) => {
      return apiRequest(`/api/matches/${matchId}/messages/read`, {
        method: 'POST'
      });
    },
    onSuccess: () => {
      // Invalidate unread count query
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread'] });
    }
  });
  
  // When switching to the chat tab, mark messages as read for active matches
  useEffect(() => {
    if (activeTab === 'chat' && matches) {
      matches.forEach(match => {
        if (match.status === 'Active') {
          markAsReadMutation.mutate(match.id);
        }
      });
    }
  }, [activeTab, matches]);

  // Fetch meeting information for each active match
  const [meetingsByMatch, setMeetingsByMatch] = useState<Record<number, ScheduledMeeting | null>>({});
  const [schedulingActionsNeeded, setSchedulingActionsNeeded] = useState<number>(0);
  
  useEffect(() => {
    const fetchMeetingsForMatches = async () => {
      if (!matches) return;
      
      const meetingsData: Record<number, ScheduledMeeting | null> = {};
      let pendingActions = 0;
      
      for (const match of matches) {
        try {
          const meeting = await getScheduledMeetingByMatchId(match.id);
          meetingsData[match.id] = meeting;
          
          // Check if this match needs scheduling action
          if (match.status === 'Active') {
            // Count as pending action if:
            // 1. Meeting is in Pending status and needs confirmation
            // 2. Meeting request is waiting for mentor to confirm
            if (meeting && meeting.status === 'Pending') {
              pendingActions++;
            }
          }
        } catch (error) {
          console.error(`Error fetching meeting for match ${match.id}:`, error);
          meetingsData[match.id] = null;
        }
      }
      
      setMeetingsByMatch(meetingsData);
      setSchedulingActionsNeeded(pendingActions);
    };
    
    fetchMeetingsForMatches();
  }, [matches]);

  if (isLoadingProfile || isLoadingMatches) {
    return (
      <div className="flex items-center justify-center h-80">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const activeMatches = matches?.filter(m => m.status === 'Active') || [];
  const pendingMatches = matches?.filter(m => m.status === 'Pending') || [];
  const completedMatches = matches?.filter(m => m.status === 'Completed') || [];

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Coach Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {mentorProfile?.firstName || user?.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Learners</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeMatches.length}</div>
            <p className="text-xs text-muted-foreground">
              Currently coaching {activeMatches.length} learner{activeMatches.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Matches</CardTitle>
            <BadgeInfo className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingMatches.length}</div>
            <p className="text-xs text-muted-foreground">
              {pendingMatches.length} pending match{pendingMatches.length !== 1 ? 'es' : ''}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Coaching</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedMatches.length}</div>
            <p className="text-xs text-muted-foreground">
              {completedMatches.length} completed coaching session{completedMatches.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3">
          <Tabs defaultValue="matches" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 h-auto">
              <TabsTrigger value="matches" className="flex items-center gap-1 md:gap-2 data-[state=active]:high-contrast-text text-neutral-700 font-medium text-xs md:text-sm p-2 md:p-3">
                <Users className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden sm:inline">My Learners</span>
                <span className="sm:hidden">Learners</span>
              </TabsTrigger>
              <TabsTrigger value="scheduling" className="flex items-center gap-1 md:gap-2 relative data-[state=active]:high-contrast-text text-neutral-700 font-medium text-xs md:text-sm p-2 md:p-3">
                <CalendarClock className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden sm:inline">Scheduling</span>
                <span className="sm:hidden">Schedule</span>
                {schedulingActionsNeeded > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="ml-1 h-4 min-w-4 px-1 absolute -top-1 -right-1 flex items-center justify-center animate-pulse-subtle bg-amber-500 text-white text-xs"
                  >
                    {schedulingActionsNeeded}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="chat" className="flex items-center gap-1 md:gap-2 relative data-[state=active]:high-contrast-text text-neutral-700 font-medium text-xs md:text-sm p-2 md:p-3">
                <MessagesSquare className="h-3 w-3 md:h-4 md:w-4" />
                <span>Chat</span>
                {unreadCount > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="ml-1 h-4 min-w-4 px-1 absolute -top-1 -right-1 flex items-center justify-center animate-pulse-subtle text-xs"
                  >
                    {unreadCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="profile" className="flex items-center gap-1 md:gap-2 data-[state=active]:high-contrast-text text-neutral-700 font-medium text-xs md:text-sm p-2 md:p-3">
                <UserCircle className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden sm:inline">My Profile</span>
                <span className="sm:hidden">Profile</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="matches" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>My Learners</CardTitle>
                  <CardDescription>
                    View your current learner relationships
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {matches && matches.length > 0 ? (
                    <div className="space-y-4">
                      {matches.map((match: MatchWithDetails) => (
                        <Card key={match.id} className="overflow-hidden border">
                          <div className="flex flex-col md:flex-row">
                            <div className="p-6 flex-1">
                              <div className="flex items-center gap-4">
                                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                                  {match.mentee.photoUrl ? (
                                    <img 
                                      src={match.mentee.photoUrl} 
                                      alt={`${match.mentee.firstName} ${match.mentee.lastName}`}
                                      className="h-12 w-12 rounded-full object-cover"
                                    />
                                  ) : (
                                    <UserCircle className="h-8 w-8 text-primary" />
                                  )}
                                </div>
                                <div>
                                  <h3 className="font-medium">
                                    {match.mentee.firstName} {match.mentee.lastName}
                                  </h3>
                                  <p className="text-sm text-muted-foreground">
                                    {match.mentee.role}
                                  </p>
                                </div>
                              </div>
                              <div className="mt-4">
                                <h4 className="text-sm font-medium">Goals</h4>
                                <p className="text-sm mt-1">{match.mentee.goals}</p>
                              </div>
                              <div className="mt-4">
                                <h4 className="text-sm font-medium">Interests</h4>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {match.mentee.interests.map(interest => (
                                    <span 
                                      key={interest} 
                                      className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-foreground"
                                    >
                                      {interest}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <div className="p-6 md:w-64 flex flex-col justify-between border-l">
                              <div>
                                <div className="text-sm">
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className={`h-2 w-2 rounded-full ${
                                      match.status === 'Active' 
                                        ? 'bg-green-500' 
                                        : match.status === 'Pending' 
                                        ? 'bg-yellow-500' 
                                        : match.status === 'Completed' 
                                        ? 'bg-blue-500'
                                        : 'bg-red-500'
                                    }`}></div>
                                    <span className="font-medium">Status: {match.status}</span>
                                  </div>
                                  <div className="flex items-center gap-2 mb-4">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span>Matched: {match.createdAt ? format(new Date(match.createdAt.toString()), 'MM/dd/yyyy') : 'Not available'}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div className="flex flex-col space-y-2 mb-3">
                                  <div className="flex items-center gap-2 text-sm text-primary">
                                    <Calendar className="h-4 w-4" />
                                    <span>Use the <strong>Scheduling</strong> tab for scheduling</span>
                                  </div>
                                  {match.status === 'Active' && (
                                    <div className="flex items-center gap-2 text-sm text-primary">
                                      <MessageSquare className="h-4 w-4" />
                                      <span>Use the <strong>Chat</strong> tab for messaging</span>
                                    </div>
                                  )}
                                </div>
                                
                                <div className="flex flex-wrap gap-2">
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => setActiveTab('scheduling')}
                                  >
                                    {meetingsByMatch[match.id] ? 'View Schedule' : 'Set Availability'}
                                  </Button>
                                  {match.status === 'Active' && (
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => setActiveTab('chat')}
                                    >
                                      Message
                                    </Button>
                                  )}
                                </div>
                                
                                <div className="mt-3 pt-3 border-t">
                                  <h4 className="text-sm font-medium mb-2">Manage Status</h4>
                                  <MatchStatusActions
                                    matchId={match.id}
                                    currentStatus={match.status as any}
                                    viewerType="Mentor"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Users className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium">No Learners Yet</h3>
                      <p className="text-muted-foreground mt-1 max-w-md">
                        You haven't been matched with any learners yet. When matches are made, 
                        they will appear here.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>


            </TabsContent>

            <TabsContent value="scheduling" className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Your Scheduled Meetings</CardTitle>
                    <CardDescription>
                      View and manage your upcoming coaching sessions
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {mentorProfile ? (
                      <MeetingsList userType="mentor" userId={mentorProfile.id} />
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-medium">Profile Not Found</h3>
                        <p className="text-muted-foreground mt-1 max-w-md">
                          We couldn't find your mentor profile. Please complete the onboarding process to view meetings.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Manage Your Availability</CardTitle>
                    <CardDescription>
                      Set your available time slots for coaching sessions
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {mentorProfile ? (
                      <AvailabilityManager 
                        userType="mentor"
                        userId={mentorProfile.id}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <CalendarClock className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-medium">Profile Not Found</h3>
                        <p className="text-muted-foreground mt-1 max-w-md">
                          We couldn't find your mentor profile. Please complete the onboarding process
                          before setting your availability.
                        </p>
                        <Button className="mt-4" onClick={() => window.location.href = "/onboarding"}>
                          Complete Profile
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="profile" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>My Profile</CardTitle>
                  <CardDescription>
                    View and update your mentor profile
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {mentorProfile ? (
                    <div className="space-y-6">
                      <div className="flex flex-col md:flex-row gap-6">
                        <div className="md:w-1/3">
                          <div className="aspect-square rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                            {mentorProfile.photoUrl ? (
                              <img 
                                src={mentorProfile.photoUrl} 
                                alt={`${mentorProfile.firstName} ${mentorProfile.lastName}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <UserCircle className="h-24 w-24 text-muted-foreground" />
                            )}
                          </div>
                        </div>
                        <div className="md:w-2/3 space-y-4">
                          <div>
                            <h3 className="text-xl font-medium">
                              {mentorProfile.firstName} {mentorProfile.lastName}
                            </h3>
                            <p className="text-muted-foreground">{mentorProfile.role}</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium mb-2">Bio</h4>
                            <p className="text-sm">{mentorProfile.bio}</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium mb-2">Areas of Expertise</h4>
                            <div className="flex flex-wrap gap-1">
                              {mentorProfile.expertise.map(skill => (
                                <span 
                                  key={skill} 
                                  className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="pt-4">
                            <Button onClick={() => window.location.href = "/onboarding"}>
                              Edit Profile
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <UserCircle className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium">Profile Not Found</h3>
                      <p className="text-muted-foreground mt-1 max-w-md">
                        We couldn't find your mentor profile. Please complete the onboarding process.
                      </p>
                      <Button className="mt-4" onClick={() => window.location.href = "/onboarding"}>
                        Complete Profile
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="chat" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Chat with Your Learners</CardTitle>
                  <CardDescription>
                    Send and receive messages with your matched learners
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {activeMatches && activeMatches.length > 0 ? (
                    <Tabs defaultValue={activeMatches[0].id.toString()} className="w-full">
                      <div className="flex flex-col md:flex-row gap-4">
                          <div className="md:w-1/4">
                            <TabsList className="flex flex-col w-full justify-start h-auto p-0 space-y-1">
                              {activeMatches.map((match: MatchWithDetails) => (
                                <TabsTrigger 
                                  key={match.id} 
                                  value={match.id.toString()}
                                  className="flex items-center gap-2 py-2 justify-start w-full"
                                >
                                  <div className="flex items-center gap-2 max-w-full">
                                    <div className="h-8 w-8 rounded-full bg-primary/10 flex-shrink-0 flex items-center justify-center">
                                      {match.mentee.photoUrl ? (
                                        <img 
                                          src={match.mentee.photoUrl} 
                                          alt={match.mentee.firstName}
                                          className="h-8 w-8 rounded-full object-cover"
                                        />
                                      ) : (
                                        <UserCircle className="h-5 w-5 text-primary" />
                                      )}
                                    </div>
                                    <span className="truncate">{match.mentee.firstName} {match.mentee.lastName}</span>
                                  </div>
                                </TabsTrigger>
                              ))}
                            </TabsList>
                          </div>
                        
                          <div className="md:w-3/4 min-h-80">
                            {activeMatches.map((match: MatchWithDetails) => (
                              <TabsContent key={match.id} value={match.id.toString()} className="p-0 h-full">
                                <ChatBox matchId={match.id} />
                              </TabsContent>
                            ))}
                          </div>
                      </div>
                    </Tabs>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <div className="relative">
                        <MessagesSquare className="h-12 w-12 text-primary/60 animate-pulse mb-4" />
                        <div className="absolute -top-1 -right-1 h-3 w-3 bg-primary rounded-full animate-ping" />
                      </div>
                      <h3 className="text-lg font-medium">No Active Learners</h3>
                      <p className="text-muted-foreground mt-1 max-w-md">
                        You don't have any active learner relationships yet. Once you have active matches,
                        you'll be able to chat with them here.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
        
        {/* Sidebar with updates */}
        <div className="space-y-4">
          {/* Mentor Tips */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Coaching Tips</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <div className="space-y-3">
                <p className="text-muted-foreground">
                  Make the most of your coaching:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>Set clear expectations upfront</li>
                  <li>Listen more than you speak</li>
                  <li>Share specific experiences</li>
                  <li>Follow up after meetings</li>
                </ul>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full mt-2"
                  asChild
                >
                  <Link to="/resources">
                    <Calendar className="mr-2 h-4 w-4" />
                    Coaching Resources
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}