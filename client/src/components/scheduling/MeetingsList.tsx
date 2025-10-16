import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle, User, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Meeting {
  id: number;
  matchId: number;
  mentorId: number;
  menteeId: number;
  meetingDate: string;
  startTime: string;
  endTime: string;
  phoneNumber: string;
  notes: string;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
}

interface Mentor {
  id: number;
  firstName: string;
  lastName: string;
  role: string;
  photoUrl?: string;
}

interface Mentee {
  id: number;
  firstName: string;
  lastName: string;
  goals: string;
  photoUrl?: string;
}

interface MeetingsListProps {
  userType: 'mentor' | 'mentee' | 'admin';
  userId?: number;
}

export default function MeetingsList({ userType, userId }: MeetingsListProps) {
  const { toast } = useToast();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [mentors, setMentors] = useState<Record<number, Mentor>>({});
  const [mentees, setMentees] = useState<Record<number, Mentee>>({});

  // Fetch meetings
  const { data: meetingsData, isLoading, refetch } = useQuery({
    queryKey: ['/api/meetings'],
    queryFn: async () => {
      const response = await fetch('/api/meetings');
      if (!response.ok) {
        throw new Error('Failed to fetch meetings');
      }
      return await response.json() as Meeting[];
    },
    // Ensure we're refreshing the data frequently to catch new meetings
    refetchInterval: 10000, // Refresh every 10 seconds
    refetchOnWindowFocus: true, // Refresh when window regains focus
  });

  // Update meetings when data changes
  useEffect(() => {
    if (meetingsData) {
      setMeetings(meetingsData);

      // Extract unique mentor and mentee IDs
      const mentorIds = Array.from(new Set(meetingsData.map(m => m.mentorId)));
      const menteeIds = Array.from(new Set(meetingsData.map(m => m.menteeId)));

      // Fetch mentor details
      Promise.all(
        mentorIds.map(async id => {
          try {
            const response = await fetch(`/api/mentors/${id}`);
            if (!response.ok) throw new Error(`Failed to fetch mentor ${id}`);
            return await response.json() as Mentor;
          } catch (error) {
            console.error(`Error fetching mentor ${id}:`, error);
            return null;
          }
        })
      ).then(mentorData => {
        const mentorMap: Record<number, Mentor> = {};
        mentorData.filter(Boolean).forEach(mentor => {
          if (mentor) mentorMap[mentor.id] = mentor;
        });
        setMentors(mentorMap);
      });

      // Fetch mentee details
      Promise.all(
        menteeIds.map(async id => {
          try {
            const response = await fetch(`/api/mentees/${id}`);
            if (!response.ok) throw new Error(`Failed to fetch mentee ${id}`);
            return await response.json() as Mentee;
          } catch (error) {
            console.error(`Error fetching mentee ${id}:`, error);
            return null;
          }
        })
      ).then(menteeData => {
        const menteeMap: Record<number, Mentee> = {};
        menteeData.filter(Boolean).forEach(mentee => {
          if (mentee) menteeMap[mentee.id] = mentee;
        });
        setMentees(menteeMap);
      });
    }
  }, [meetingsData]);

  // Handle meeting status update
  const handleStatusUpdate = async (meetingId: number, newStatus: Meeting['status']) => {
    try {
      const response = await fetch(`/api/meetings/${meetingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update meeting status');
      }

      toast({
        title: 'Meeting status updated',
        description: `Meeting has been ${newStatus.toLowerCase()}`
      });

      // Refresh meetings list
      refetch();
    } catch (error: any) {
      console.error('Error updating meeting status:', error);
      toast({
        title: 'Failed to update status',
        description: error.message || 'Please try again later',
        variant: 'destructive'
      });
    }
  };

  // Get status badge color and text
  const getStatusBadge = (status: Meeting['status']) => {
    switch (status) {
      case 'Pending':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-600">Pending</Badge>;
      case 'Confirmed':
        return <Badge variant="outline" className="bg-blue-50 text-blue-600">Confirmed</Badge>;
      case 'Completed':
        return <Badge variant="outline" className="bg-green-50 text-green-600">Completed</Badge>;
      case 'Cancelled':
        return <Badge variant="outline" className="bg-red-50 text-red-600">Cancelled</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  // Format date for display
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (meetings.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed rounded-md">
        <div className="mb-2">
          <Calendar className="h-12 w-12 mx-auto text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium">No Scheduled Meetings</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
          {userType === 'mentor' 
            ? "You don't have any scheduled mentor sessions yet. Mentees can book a time based on your availability." 
            : "You haven't scheduled any meetings with your mentors yet. Visit the 'Schedule' tab to book a meeting."}
        </p>
      </div>
    );
  }

  // Sort meetings by status and date
  const sortedMeetings = [...meetings].sort((a, b) => {
    // Define status priority: Pending & Confirmed first, then others
    const getStatusPriority = (status: Meeting['status']) => {
      switch (status) {
        case 'Pending': return 0;
        case 'Confirmed': return 1; 
        case 'Completed': return 2;
        case 'Cancelled': return 3;
        default: return 4;
      }
    };
    
    // First sort by status priority
    const statusDiff = getStatusPriority(a.status) - getStatusPriority(b.status);
    if (statusDiff !== 0) return statusDiff;
    
    // Then sort by date (newest first)
    const dateA = new Date(`${a.meetingDate}T${a.startTime}`);
    const dateB = new Date(`${b.meetingDate}T${b.startTime}`);
    return dateB.getTime() - dateA.getTime();
  });

  // Group meetings by status and time
  const pendingMeetings = sortedMeetings.filter(m => m.status === 'Pending' || m.status === 'Confirmed');
  const pastMeetings = sortedMeetings.filter(m => m.status === 'Completed' || m.status === 'Cancelled');
  
  // Get the upcoming meeting (the next scheduled meeting)
  const upcomingMeeting = pendingMeetings.length > 0 ? 
    [...pendingMeetings].sort((a, b) => {
      const dateA = new Date(`${a.meetingDate}T${a.startTime}`);
      const dateB = new Date(`${b.meetingDate}T${b.startTime}`);
      return dateA.getTime() - dateB.getTime(); // Sort by closest date first
    })[0] 
    : null;

  // Function to render a meeting card
  const renderMeetingCard = (meeting: Meeting, isActive: boolean) => {
    const mentor = mentors[meeting.mentorId];
    const mentee = mentees[meeting.menteeId];
    
    return (
      <Card 
        key={meeting.id} 
        className={`overflow-hidden ${isActive ? 'border-primary border-2' : ''}`}
      >
        <CardContent className="p-0">
          <div className={`p-4 flex items-center justify-between ${isActive ? 'bg-primary/5' : 'bg-muted'}`}>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              <span className="font-medium">{formatDate(meeting.meetingDate)}</span>
              <span className="text-sm text-muted-foreground">at {meeting.startTime}</span>
            </div>
            {getStatusBadge(meeting.status)}
          </div>
          
          <div className="p-4 space-y-4">
            <div className="flex flex-col md:flex-row gap-4 justify-between">
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">
                  {userType === 'mentor' ? 'Meeting with:' : 'Mentor:'}
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <span>
                    {userType === 'mentor' 
                      ? `${mentee?.firstName || '...'} ${mentee?.lastName || '...'}` 
                      : `${mentor?.firstName || '...'} ${mentor?.lastName || '...'}`}
                  </span>
                </div>
              </div>
              
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Meeting Method</div>
                <div className="flex items-center gap-2 text-blue-600">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-medium">Video call through platform</span>
                </div>
              </div>
            </div>
            
            {meeting.notes && (
              <>
                <Separator />
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Notes</div>
                  <p className="text-sm">{meeting.notes}</p>
                </div>
              </>
            )}
            
            {/* Status buttons for mentors */}
            {userType === 'mentor' && meeting.status === 'Pending' && (
              <div className="flex flex-wrap gap-2 mt-4">
                <Button
                  variant="outline"
                  className="border-green-200 hover:bg-green-50 hover:text-green-700"
                  onClick={() => handleStatusUpdate(meeting.id, 'Confirmed')}
                >
                  <CheckCircle className="h-4 w-4 mr-2" /> Confirm Meeting
                </Button>
                <Button 
                  variant="outline"
                  className="border-red-200 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleStatusUpdate(meeting.id, 'Cancelled')}
                >
                  <XCircle className="h-4 w-4 mr-2" /> Cancel Meeting
                </Button>
              </div>
            )}
            
            {/* Video call and completion buttons for confirmed meetings */}
            {meeting.status === 'Confirmed' && (
              <div className="flex flex-wrap gap-2 mt-4">
                <Button 
                  variant="default"
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={() => {
                    // Navigate to chat interface for video call
                    const matchId = meeting.matchId;
                    window.location.href = `/matches/${matchId}/chat`;
                  }}
                >
                  <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Join Video Call
                </Button>
                {userType === 'mentor' && (
                  <Button 
                    variant="outline"
                    className="border-green-200 hover:bg-green-50 hover:text-green-700"
                    onClick={() => handleStatusUpdate(meeting.id, 'Completed')}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" /> Mark as Completed
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  // Helper function to determine if a meeting is upcoming (in the future)
  const isMeetingUpcoming = (meeting: Meeting) => {
    const meetingDate = new Date(`${meeting.meetingDate}T${meeting.startTime}`);
    const now = new Date();
    return meetingDate > now;
  };

  // Helper function to render a countdown
  const renderCountdown = (meeting: Meeting) => {
    const meetingDate = new Date(`${meeting.meetingDate}T${meeting.startTime}`);
    const now = new Date();
    const diffTime = Math.abs(meetingDate.getTime() - now.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      // Today
      return <span className="text-sm font-medium text-green-600">Today!</span>;
    } else if (diffDays === 1) {
      // Tomorrow
      return <span className="text-sm font-medium text-green-600">Tomorrow</span>;
    } else {
      // X days away
      return <span className="text-sm font-medium text-green-600">In {diffDays} days</span>;
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium">Your Scheduled Meetings</h3>
      
      {/* Upcoming meeting highlight section */}
      {upcomingMeeting && isMeetingUpcoming(upcomingMeeting) && (
        <div className="space-y-4 mb-6">
          <div className="flex items-center gap-2">
            <div className="text-sm font-medium text-primary">Upcoming Meeting</div>
            {renderCountdown(upcomingMeeting)}
          </div>
          <div className="bg-gradient-to-r from-primary/5 to-primary/10 p-1 rounded-lg">
            {renderMeetingCard(upcomingMeeting, true)}
          </div>
        </div>
      )}
      
      {/* Active meetings section */}
      {pendingMeetings.length > 0 && (
        <div className="space-y-4">
          <div className="text-sm font-medium text-primary">All Scheduled Meetings</div>
          {pendingMeetings
            .filter(meeting => meeting.id !== upcomingMeeting?.id)
            .map(meeting => renderMeetingCard(meeting, true))}
        </div>
      )}
      
      {/* Past meetings section */}
      {pastMeetings.length > 0 && (
        <div className="space-y-4">
          <div className="text-sm font-medium text-muted-foreground mt-6">Past Meetings</div>
          {pastMeetings.map(meeting => renderMeetingCard(meeting, false))}
        </div>
      )}
      
      {/* No meetings message */}
      {meetings.length === 0 && (
        <div className="text-center py-12 border border-dashed rounded-md">
          <div className="mb-2">
            <Calendar className="h-12 w-12 mx-auto text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">No Scheduled Meetings</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            {userType === 'mentor' 
              ? "You don't have any scheduled mentor sessions yet. Mentees can book a time based on your availability." 
              : "You haven't scheduled any meetings with your mentors yet. Use the scheduling options to book a meeting."}
          </p>
        </div>
      )}
    </div>
  );
}