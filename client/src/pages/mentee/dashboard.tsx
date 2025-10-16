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
import { UserCircle, Calendar, Users, ExternalLink, MessageSquare, MessagesSquare, CalendarDays, CalendarClock, Activity, Clock } from 'lucide-react';
import { MatchStatusActions } from '@/components/matches/MatchStatusActions';
import ChatBox from '@/components/chat/ChatBox';
import { Link } from 'wouter';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import AvailabilityManager from '@/components/scheduling/AvailabilityManager';
import MeetingsList from '@/components/scheduling/MeetingsList';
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
  mentor?: Mentor;
}

interface MatchWithDetails extends Match {
  mentor: Mentor;
}

export default function MenteeDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('matches');
  const queryClient = useQueryClient();

  // Get mentee profile
  const { data: menteeProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['mentee-profile'],
    queryFn: async () => {
      const mentees = await apiRequest<Mentee[]>('/api/mentees');
      return mentees.find(m => m.email === user?.email) || null;
    },
    enabled: !!user,
  });

  // Get mentee matches
  const { data: matches, isLoading: isLoadingMatches } = useQuery({
    queryKey: ['mentee-matches'],
    queryFn: async () => {
      if (!menteeProfile) return [];
      const allMatches = await apiRequest<Match[]>('/api/matches');
      const menteeMatches = allMatches.filter(m => m.menteeId === menteeProfile.id);

      // Get mentor details for each match
      const matchesWithDetails = await Promise.all(
        menteeMatches.map(async (match) => {
          const mentor = await apiRequest<Mentor>(`/api/mentors/${match.mentorId}`);
          return { ...match, mentor };
        })
      );

      return matchesWithDetails;
    },
    enabled: !!menteeProfile,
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
            // 1. No meeting is scheduled yet for an active match
            // 2. Meeting is in Pending status and needs confirmation
            if (!meeting) {
              pendingActions++;
            } else if (meeting.status === 'Pending') {
              pendingActions++;
            }
          }
        } catch (error) {
          console.error(`Error fetching meeting for match ${match.id}:`, error);
          meetingsData[match.id] = null;

          // If there was an error fetching but match is active, consider it a pending action
          if (match.status === 'Active') {
            pendingActions++;
          }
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

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Learner Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {menteeProfile?.firstName || user?.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3">
          <Tabs defaultValue="matches" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList>
              <TabsTrigger value="matches" className="flex items-center gap-2 data-[state=active]:high-contrast-text text-neutral-700 font-medium">
                <Users className="h-4 w-4" />
                <span>My Coaches</span>
              </TabsTrigger>
              <TabsTrigger value="chat" className="flex items-center gap-2 relative data-[state=active]:high-contrast-text text-neutral-700 font-medium">
                <MessagesSquare className="h-4 w-4" />
                <span>Chat</span>
                {unreadCount > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="ml-1 h-5 min-w-5 px-1 absolute -top-1 -right-1 flex items-center justify-center animate-pulse-subtle"
                  >
                    {unreadCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="schedule" className="flex items-center gap-2 relative data-[state=active]:high-contrast-text text-neutral-700 font-medium">
                <CalendarDays className="h-4 w-4" />
                <span>Meetings</span>
                {schedulingActionsNeeded > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="ml-1 h-5 min-w-5 px-1 absolute -top-1 -right-1 flex items-center justify-center animate-pulse-subtle bg-amber-500 text-white"
                  >
                    {schedulingActionsNeeded}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="profile" className="flex items-center gap-2 data-[state=active]:high-contrast-text text-neutral-700 font-medium">
                <UserCircle className="h-4 w-4" />
                <span>My Profile</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="matches" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>My Coaches</CardTitle>
                  <CardDescription>
                    View your coaching relationships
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
                                  {match.mentor.photoUrl ? (
                                    <img 
                                      src={match.mentor.photoUrl} 
                                      alt={`${match.mentor.firstName} ${match.mentor.lastName}`}
                                      className="h-12 w-12 rounded-full object-cover"
                                    />
                                  ) : (
                                    <UserCircle className="h-8 w-8 text-primary" />
                                  )}
                                </div>
                                <div>
                                  <h3 className="font-medium">
                                    {match.mentor.firstName} {match.mentor.lastName}
                                  </h3>
                                  <p className="text-sm text-muted-foreground">
                                    {match.mentor.role}
                                  </p>
                                </div>
                              </div>
                              <div className="mt-4">
                                <h4 className="text-sm font-medium">Bio</h4>
                                <p className="text-sm mt-1">{match.mentor.bio}</p>
                              </div>
                              <div className="mt-4">
                                <h4 className="text-sm font-medium">Areas of Expertise</h4>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {match.mentor.expertise.map(skill => (
                                    <span 
                                      key={skill} 
                                      className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-foreground"
                                    >
                                      {skill}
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
                                    <span>Use the <strong>Meetings</strong> tab for scheduling</span>
                                  </div>
                                  {match.status === 'Active' && (
                                    <div className="flex items-center gap-2 text-sm text-primary">
                                      <MessageSquare className="h-4 w-4" />
                                      <span>Use the <strong>Chat</strong> tab for messaging</span>
                                    </div>
                                  )}
                                </div>

                                <div className="mt-3 pt-3 border-t">
                                  <h4 className="text-sm font-medium mb-2">Manage Status</h4>
                                  <MatchStatusActions
                                    matchId={match.id}
                                    currentStatus={match.status as any}
                                    viewerType="Mentee"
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
                      <h3 className="text-lg font-medium">No Coaches Yet</h3>
                      <p className="text-muted-foreground mt-1 max-w-md">
                        You haven't been matched with any coaches yet. When matches are made, 
                        they will appear here.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>


            </TabsContent>

            <TabsContent value="chat" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Chat with Your Coaches</CardTitle>
                  <CardDescription>
                    Send and receive messages with your matched coaches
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
                                      {match.mentor.photoUrl ? (
                                        <img 
                                          src={match.mentor.photoUrl} 
                                          alt={match.mentor.firstName}
                                          className="h-8 w-8 rounded-full object-cover"
                                        />
                                      ) : (
                                        <UserCircle className="h-5 w-5 text-primary" />
                                      )}
                                    </div>
                                    <span className="truncate">{match.mentor.firstName} {match.mentor.lastName}</span>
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
                      <h3 className="text-lg font-medium">No Active Coaches</h3>
                      <p className="text-muted-foreground mt-1 max-w-md">
                        You don't have any active coaching relationships yet. Once you have active matches,
                        you'll be able to chat with them here.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="schedule" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Your Scheduled Meetings</CardTitle>
                  <CardDescription>
                    View and manage your upcoming coaching sessions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {menteeProfile ? (
                    <MeetingsList userType="mentee" userId={menteeProfile.id} />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium">Profile Not Found</h3>
                      <p className="text-muted-foreground mt-1 max-w-md">
                        We couldn't find your mentee profile. Please complete the onboarding process to view meetings.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Schedule a Meeting</CardTitle>
                  <CardDescription>
                    Book a time with one of your coaches
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {menteeProfile ? (
                    <AvailabilityManager userType="mentee" userId={menteeProfile.id} />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <CalendarClock className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium">Profile Not Found</h3>
                      <p className="text-muted-foreground mt-1 max-w-md">
                        We couldn't find your mentee profile. Please complete the onboarding process to schedule meetings.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="profile" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>My Profile</CardTitle>
                  <CardDescription>
                    View and update your mentee profile
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {menteeProfile ? (
                    <div className="space-y-6">
                      <div className="flex flex-col md:flex-row gap-6">
                        <div className="md:w-1/3">
                          <div className="aspect-square rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                            {menteeProfile.photoUrl ? (
                              <img 
                                src={menteeProfile.photoUrl} 
                                alt={`${menteeProfile.firstName} ${menteeProfile.lastName}`}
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
                              {menteeProfile.firstName} {menteeProfile.lastName}
                            </h3>
                            <p className="text-muted-foreground">{menteeProfile.role}</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium mb-2">Goals</h4>
                            <p className="text-sm">{menteeProfile.goals}</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium mb-2">Interests</h4>
                            <div className="flex flex-wrap gap-1">
                              {menteeProfile.interests.map(interest => (
                                <span 
                                  key={interest} 
                                  className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                  {interest}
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
                        We couldn't find your mentee profile. Please complete the onboarding process.
                      </p>
                      <Button className="mt-4" onClick={() => window.location.href = "/onboarding"}>
                        Complete Profile
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar with updates */}
        <div className="space-y-4">
          {/* Mentee Tips */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Learning Tips</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <div className="space-y-3">
                <p className="text-muted-foreground">
                  Make the most of your coaching:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>Come prepared with specific questions</li>
                  <li>Share your goals and challenges honestly</li>
                  <li>Be open to feedback and new perspectives</li>
                </ul>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full mt-2"
                  asChild
                >
                  <Link to="/resources">
                    <Calendar className="mr-2 h-4 w-4" />
                    Learning Resources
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