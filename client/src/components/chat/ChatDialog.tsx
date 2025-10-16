import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import ChatBox from './ChatBox';
import { Match, Mentor, Mentee, ChatMessage } from '@shared/schema';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui/badge';

interface ChatDialogProps {
  match: Match;
  buttonVariant?: 
    | "default" 
    | "destructive" 
    | "outline" 
    | "secondary" 
    | "ghost" 
    | "link";
  buttonSize?: "default" | "sm" | "lg" | "icon";
  showIcon?: boolean;
  buttonText?: string;
}

export default function ChatDialog({ 
  match, 
  buttonVariant = "outline",
  buttonSize = "default",
  showIcon = true,
  buttonText = "Chat"
}: ChatDialogProps) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  
  // Determine if the current user is the mentor or mentee
  const isUserMentor = user?.mentorId === match.mentorId;
  const isUserMentee = user?.menteeId === match.menteeId;
  
  // Fetch the other party's details
  const { data: otherParty, isLoading: isLoadingOtherParty } = useQuery({
    queryKey: [isUserMentor ? '/api/mentees' : '/api/mentors', isUserMentor ? match.menteeId : match.mentorId],
    queryFn: async () => {
      const endpoint = isUserMentor 
        ? `/api/mentees/${match.menteeId}` 
        : `/api/mentors/${match.mentorId}`;
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error('Failed to fetch match details');
      return res.json() as Promise<Mentor | Mentee>;
    },
  });
  
  // Fetch chat messages to check for unread ones
  const { data: messages } = useQuery<ChatMessage[]>({
    queryKey: ['/api/matches', match.id, 'messages'],
    queryFn: async () => {
      const res = await fetch(`/api/matches/${match.id}/messages`);
      if (!res.ok) throw new Error('Failed to fetch messages');
      return res.json();
    },
    refetchInterval: 10000, // Poll every 10 seconds
  });
  
  // Mark messages as read
  const markAsReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/matches/${match.id}/messages/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      if (!res.ok) throw new Error('Failed to mark messages as read');
      return res.json();
    },
    onSuccess: () => {
      // Invalidate the messages query to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/matches', match.id, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread'] });
    }
  });
  
  if (!otherParty && !isLoadingOtherParty) {
    return null; // Don't render if we can't load the other party
  }
  
  const otherPartyName = otherParty
    ? `${otherParty.firstName} ${otherParty.lastName}`
    : 'Loading...';
  
  const photoUrl = otherParty?.photoUrl || null;
  
  // Calculate unread messages
  const unreadMessages = messages?.filter((msg: ChatMessage) => 
    msg.senderId !== user?.id && !msg.isRead
  ).length || 0;
  
  // Handler for when dialog opens/closes
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && unreadMessages > 0) {
      markAsReadMutation.mutate();
    }
  };
  
  return (
    <Dialog onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button 
          variant={buttonVariant} 
          size={buttonSize}
          className="gap-2 relative"
        >
          {showIcon && <MessageSquare className="h-4 w-4" />}
          {buttonText}
          {unreadMessages > 0 && (
            <Badge 
              className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground h-5 min-w-5 flex items-center justify-center rounded-full text-xs px-1 animate-pulse-subtle"
            >
              {unreadMessages > 99 ? '99+' : unreadMessages}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] md:max-w-[700px] p-0">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>Chat with {otherPartyName}</DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-6">
          <ChatBox 
            matchId={match.id} 
            matchName={otherPartyName}
            matchPhotoUrl={photoUrl}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}