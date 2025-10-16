import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Check, X, Clock, RefreshCw, Mail, Send } from 'lucide-react';
import { updateMatchInSheets } from '@/lib/database';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { matchStatusEnum } from '@shared/schema';

// Define the status type from schema
type MatchStatus = (typeof matchStatusEnum)[number];

// Type guard to ensure we're using valid status values
const isValidStatus = (status: string): status is MatchStatus => {
  return matchStatusEnum.includes(status as any);
};

interface MatchStatusActionsProps {
  matchId: number;
  currentStatus: MatchStatus;
  viewerType: 'Mentor' | 'Mentee';
  canAdminEmails?: boolean;
}

export function MatchStatusActions({ 
  matchId, 
  currentStatus,
  viewerType,
  canAdminEmails = false // Default to false for non-admin users
}: MatchStatusActionsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: MatchStatus) => {
      return await updateMatchInSheets(matchId, { status: newStatus });
    },
    onSuccess: () => {
      // Invalidate queries for both mentors and mentees
      queryClient.invalidateQueries({ queryKey: ['mentor-matches'] });
      queryClient.invalidateQueries({ queryKey: ['mentee-matches'] });
      queryClient.invalidateQueries({ queryKey: ['/api/matches'] });
      
      toast({
        title: "Status updated",
        description: "The match status has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating status",
        description: error.message || "There was an error updating the match status.",
        variant: "destructive",
      });
    },
  });

  // Send match email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest<any>(`/api/matches/${matchId}/send-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      return res;
    },
    onSuccess: () => {
      toast({
        title: "Emails sent",
        description: "Match notification emails have been sent to both parties.",
      });
      // Refresh match data
      queryClient.invalidateQueries({ queryKey: ['/api/matches'] });
    },
    onError: (error) => {
      toast({
        title: "Error sending emails",
        description: error instanceof Error ? error.message : "There was an error sending match emails.",
        variant: "destructive",
      });
    },
  });

  // Send connection reminder mutation
  const sendReminderMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest<any>(`/api/matches/${matchId}/send-reminder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      return res;
    },
    onSuccess: () => {
      toast({
        title: "Reminders sent",
        description: "Connection reminder emails have been sent to both parties.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error sending reminders",
        description: error instanceof Error ? error.message : "There was an error sending reminder emails.",
        variant: "destructive",
      });
    },
  });

  const handleStatusChange = (newStatus: MatchStatus) => {
    updateStatusMutation.mutate(newStatus);
  };

  // Determine available actions based on current status and viewer type
  const getAvailableActions = () => {
    // Email buttons for admin use
    const emailButtons = canAdminEmails && (
      <div className="flex space-x-2 mb-2">
        <Button 
          variant="outline" 
          size="sm"
          className="bg-blue-50 text-blue-600 hover:bg-blue-100 border-blue-200"
          onClick={() => sendEmailMutation.mutate()}
          disabled={sendEmailMutation.isPending}
        >
          <Mail className="mr-2 h-4 w-4" />
          Send Match Email
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          className="bg-amber-50 text-amber-600 hover:bg-amber-100 border-amber-200"
          onClick={() => sendReminderMutation.mutate()}
          disabled={sendReminderMutation.isPending}
        >
          <Send className="mr-2 h-4 w-4" />
          Send Reminder
        </Button>
      </div>
    );

    // Status buttons
    const statusButtons = () => {
      switch (currentStatus) {
        case 'Pending':
          return (
            <>
              <Button 
                variant="outline" 
                size="sm"
                className="bg-green-50 text-green-600 hover:bg-green-100 border-green-200"
                onClick={() => handleStatusChange('Active' as MatchStatus)}
                disabled={updateStatusMutation.isPending}
              >
                <Check className="mr-2 h-4 w-4" />
                Confirm Match
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                className="bg-red-50 text-red-600 hover:bg-red-100 border-red-200 ml-2"
                onClick={() => handleStatusChange('Cancelled' as MatchStatus)}
                disabled={updateStatusMutation.isPending}
              >
                <X className="mr-2 h-4 w-4" />
                Decline
              </Button>
            </>
          );
        
        case 'Active':
          return (
            <Button 
              variant="outline" 
              size="sm"
              className="bg-blue-50 text-blue-600 hover:bg-blue-100 border-blue-200"
              onClick={() => handleStatusChange('Completed' as MatchStatus)}
              disabled={updateStatusMutation.isPending}
            >
              <Check className="mr-2 h-4 w-4" />
              Mark Completed
            </Button>
          );
        
        case 'Completed':
          return (
            <Button 
              variant="outline" 
              size="sm"
              className="bg-purple-50 text-purple-600 hover:bg-purple-100 border-purple-200"
              onClick={() => handleStatusChange('Active' as MatchStatus)}
              disabled={updateStatusMutation.isPending}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Reactivate
            </Button>
          );
        
        case 'Cancelled':
          return (
            <Button 
              variant="outline" 
              size="sm"
              className="bg-yellow-50 text-yellow-600 hover:bg-yellow-100 border-yellow-200"
              onClick={() => handleStatusChange('Pending' as MatchStatus)}
              disabled={updateStatusMutation.isPending}
            >
              <Clock className="mr-2 h-4 w-4" />
              Reconsider
            </Button>
          );
        
        default:
          return null;
      }
    };

    return (
      <div className="flex flex-col items-end w-full">
        {emailButtons}
        <div className="flex items-center justify-end w-full">
          {statusButtons()}
        </div>
      </div>
    );
  };

  // Enhanced dropdown version for mobile or space-constrained UIs
  const getStatusDropdown = () => {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            Actions
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {/* Change Status Section */}
          <DropdownMenuItem disabled className="text-xs text-muted-foreground">
            Change Status
          </DropdownMenuItem>
          
          {currentStatus !== 'Active' && (
            <DropdownMenuItem onClick={() => handleStatusChange('Active' as MatchStatus)}>
              <Check className="mr-2 h-4 w-4 text-green-500" />
              <span>Confirm Match</span>
            </DropdownMenuItem>
          )}
          
          {currentStatus !== 'Completed' && currentStatus === 'Active' && (
            <DropdownMenuItem onClick={() => handleStatusChange('Completed' as MatchStatus)}>
              <Check className="mr-2 h-4 w-4 text-blue-500" />
              <span>Mark Completed</span>
            </DropdownMenuItem>
          )}
          
          {currentStatus !== 'Cancelled' && currentStatus !== 'Completed' && (
            <DropdownMenuItem onClick={() => handleStatusChange('Cancelled' as MatchStatus)}>
              <X className="mr-2 h-4 w-4 text-red-500" />
              <span>Cancel Match</span>
            </DropdownMenuItem>
          )}
          
          {currentStatus === 'Cancelled' && (
            <DropdownMenuItem onClick={() => handleStatusChange('Pending' as MatchStatus)}>
              <Clock className="mr-2 h-4 w-4 text-yellow-500" />
              <span>Reconsider</span>
            </DropdownMenuItem>
          )}
          
          {currentStatus === 'Completed' && (
            <DropdownMenuItem onClick={() => handleStatusChange('Active' as MatchStatus)}>
              <RefreshCw className="mr-2 h-4 w-4 text-purple-500" />
              <span>Reactivate</span>
            </DropdownMenuItem>
          )}
          
          {/* Email actions for admin */}
          {canAdminEmails && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                Email Actions
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => sendEmailMutation.mutate()}>
                <Mail className="mr-2 h-4 w-4 text-blue-500" />
                <span>Send Match Email</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => sendReminderMutation.mutate()}>
                <Send className="mr-2 h-4 w-4 text-amber-500" />
                <span>Send Connection Reminder</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return (
    <div className="flex items-center justify-end w-full">
      <div className="hidden md:block w-full">
        {getAvailableActions()}
      </div>
      <div className="block md:hidden w-full">
        {getStatusDropdown()}
      </div>
    </div>
  );
}