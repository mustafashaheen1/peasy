import React, { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useLocation, Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import ChatBox from '@/components/chat/ChatBox';
import { Separator } from '@/components/ui/separator';
import { apiRequest } from '@/lib/queryClient';
import { formatDistanceToNow } from 'date-fns';
import { Match, Mentor, Mentee } from '@shared/schema';

export default function ChatPage() {
  const { matchId } = useParams();
  const [location, navigate] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const parsedMatchId = matchId ? parseInt(matchId) : 0;
  
  // Fetch match details
  const { data: match, isLoading: isLoadingMatch, error: matchError } = useQuery({
    queryKey: ['/api/matches', parsedMatchId],
    queryFn: async () => {
      const res = await fetch(`/api/matches/${parsedMatchId}`);
      if (!res.ok) throw new Error('Failed to fetch match details');
      return res.json() as Promise<Match>;
    },
  });
  
  // Determine if current user is mentor or mentee in this match
  const isUserMentor = user?.mentorId === match?.mentorId;
  const isUserMentee = user?.menteeId === match?.menteeId;
  
  // Fetch other party details (mentor or mentee)
  const { data: otherParty, isLoading: isLoadingOtherParty } = useQuery({
    queryKey: [isUserMentor ? '/api/mentees' : '/api/mentors', isUserMentor ? match?.menteeId : match?.mentorId],
    queryFn: async () => {
      if (!match) return null;
      
      const endpoint = isUserMentor 
        ? `/api/mentees/${match.menteeId}` 
        : `/api/mentors/${match.mentorId}`;
      
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error('Failed to fetch party details');
      return res.json() as Promise<Mentor | Mentee>;
    },
    enabled: !!match, // Only run this query if match data is available
  });
  
  // Mark messages as read when viewing the chat
  const markMessagesReadMutation = useMutation({
    mutationFn: async () => {
      if (!match) return null;
      return apiRequest(`/api/matches/${match.id}/messages/read`, {
        method: 'POST'
      });
    },
    onSuccess: () => {
      // Invalidate unread counts
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread'] });
    }
  });
  
  // Mark messages as read when viewing this chat
  useEffect(() => {
    if (match && (isUserMentor || isUserMentee)) {
      markMessagesReadMutation.mutate();
    }
  }, [match?.id]);
  
  // Redirect if user doesn't have access or match doesn't exist
  useEffect(() => {
    if (!isLoadingMatch && (!match || (!isUserMentor && !isUserMentee && !user?.isAdmin))) {
      navigate('/');
    }
  }, [isLoadingMatch, match, isUserMentor, isUserMentee, user?.isAdmin]);
  
  const isLoading = isLoadingMatch || isLoadingOtherParty;
  
  const getNameInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };
  
  if (isLoading) {
    return (
      <div className="container mx-auto py-10 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (matchError || !match || !otherParty) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>
              Could not load the chat. The match may not exist or you don't have access.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const otherPartyName = `${otherParty.firstName} ${otherParty.lastName}`;
  const matchDate = new Date(match.createdAt || new Date());
  
  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <Button asChild variant="outline">
          <Link to={isUserMentor ? "/" : "/"}>
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Chat section - takes up more space */}
        <div className="md:col-span-2">
          <ChatBox 
            matchId={match.id} 
            matchName={otherPartyName} 
            matchPhotoUrl={otherParty.photoUrl || null}
          />
        </div>
        
        {/* Match info card */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Match Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-4">
                <Avatar className="h-12 w-12">
                  {otherParty.photoUrl ? (
                    <AvatarImage src={otherParty.photoUrl} alt={otherPartyName} />
                  ) : (
                    <AvatarFallback>{getNameInitials(otherPartyName)}</AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <h3 className="font-medium">{otherPartyName}</h3>
                  <p className="text-sm text-muted-foreground">{isUserMentor ? 'Mentee' : 'Mentor'}</p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <p className="text-sm font-medium">Status</p>
                <Badge className="mt-1">
                  {match.status}
                </Badge>
              </div>
              
              <div>
                <p className="text-sm font-medium">Match Date</p>
                <p className="text-sm">
                  {matchDate.toLocaleDateString()} 
                  <span className="text-muted-foreground ml-2">
                    ({formatDistanceToNow(matchDate)})
                  </span>
                </p>
              </div>
              

              
              {match.questions && match.questions.length > 0 && (
                <div>
                  <p className="text-sm font-medium">Discussion Questions</p>
                  <ul className="list-disc pl-5 text-sm space-y-1 mt-1">
                    {match.questions.map((question, index) => (
                      <li key={index}>{question}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}