import { useState } from "react";
import { MatchWithDetails } from "@shared/schema";
import { formatMatchScore } from "@/lib/matching";
// import { sendMatchEmail } from "@/lib/email";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { updateMatchInSheets } from "@/lib/database";
import { format } from "date-fns";
import { MoreHorizontal, Mail, Calendar, CheckCircle, XCircle, Send } from "lucide-react";
import { MatchStatusActions } from "@/components/matches/MatchStatusActions";
import { apiRequest } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface MatchTableProps {
  matches: MatchWithDetails[];
  isLoading: boolean;
  error?: string;
}

const MatchTable = ({ matches, isLoading, error }: MatchTableProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [showReminderDialog, setShowReminderDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [newStatus, setNewStatus] = useState<"Active" | "Completed" | "Cancelled" | null>(null);

  // Send match email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async (matchId: number) => {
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
        title: "Email sent successfully",
        description: "Notification emails have been sent to both parties.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to send email",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  // Send connection reminder mutation
  const sendReminderMutation = useMutation({
    mutationFn: async (matchId: number) => {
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
        title: "Connection reminder sent",
        description: "Reminder emails have been sent to both parties.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to send reminder",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  // Update match status mutation
  const updateMatchStatusMutation = useMutation({
    mutationFn: ({id, status}: {id: number, status: "Pending" | "Active" | "Completed" | "Cancelled"}) => {
      return updateMatchInSheets(id, { status: status as any });
    },
    onSuccess: () => {
      toast({
        title: "Match status updated",
        description: `The match status has been updated to ${newStatus}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      // Also invalidate the specific match data if its ID changes
      if (selectedMatchId) {
        queryClient.invalidateQueries({ queryKey: [`/api/matches/${selectedMatchId}`] });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to update match status",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  const handleSendEmail = () => {
    if (selectedMatchId) {
      sendEmailMutation.mutate(selectedMatchId);
      setShowEmailDialog(false);
    }
  };

  const handleSendReminder = () => {
    if (selectedMatchId) {
      sendReminderMutation.mutate(selectedMatchId);
      setShowReminderDialog(false);
    }
  };

  const handleStatusChange = () => {
    if (selectedMatchId && newStatus) {
      updateMatchStatusMutation.mutate({
        id: selectedMatchId,
        status: newStatus,
      });
      setShowStatusDialog(false);
      setNewStatus(null);
    }
  };

  if (error) {
    return (
      <div className="text-center py-8 text-red-500">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-neutral-200">
          <thead className="bg-neutral-50">
            <tr>
              <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-neutral-900 sm:pl-6">Mentor</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Mentee</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Match Score</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Status</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Email Sent</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Created</th>
              <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {isLoading ? (
              // Loading skeleton
              Array(5).fill(0).map((_, index) => (
                <tr key={`skeleton-${index}`}>
                  <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                    <div className="flex items-center">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="ml-4">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-32 mt-1" />
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    <div className="flex items-center">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="ml-4">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-32 mt-1" />
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    <Skeleton className="h-4 w-16" />
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    <Skeleton className="h-5 w-5 rounded-full" />
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    <Skeleton className="h-4 w-24" />
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-right">
                    <Skeleton className="h-4 w-16 ml-auto" />
                  </td>
                </tr>
              ))
            ) : matches.length > 0 ? (
              matches.map((match) => (
                <tr key={match.id}>
                  <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600">
                        {match.mentor.firstName.charAt(0)}{match.mentor.lastName.charAt(0)}
                      </div>
                      <div className="ml-4">
                        <div className="font-medium text-neutral-900">
                          {match.mentor.firstName} {match.mentor.lastName}
                        </div>
                        <div className="text-neutral-500">{match.mentor.role}</div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-500">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600">
                        {match.mentee.firstName.charAt(0)}{match.mentee.lastName.charAt(0)}
                      </div>
                      <div className="ml-4">
                        <div className="font-medium text-neutral-900">
                          {match.mentee.firstName} {match.mentee.lastName}
                        </div>
                        <div className="text-neutral-500">{match.mentee.role}</div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    <div className="flex items-center">
                      <div className="w-16 bg-neutral-200 rounded-full h-2.5">
                        <div 
                          className="bg-primary h-2.5 rounded-full" 
                          style={{ width: `${match.matchScore}%` }}
                        ></div>
                      </div>
                      <span className="ml-2 text-neutral-900 font-medium">
                        {formatMatchScore(match.matchScore)}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    <span 
                      className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                        match.status === 'Active' 
                          ? 'bg-green-100 text-green-800' 
                          : match.status === 'Pending' 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : match.status === 'Completed'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-neutral-100 text-neutral-800'
                      }`}
                    >
                      {match.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm">
                    {match.emailSent ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-500">
                    {match.createdAt ? format(new Date(match.createdAt), 'MMM d, yyyy') : 'N/A'}
                  </td>
                  <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <Link href={`/matches/${match.id}`}>
                          <DropdownMenuItem>
                            <Calendar className="mr-2 h-4 w-4" />
                            <span>View Details</span>
                          </DropdownMenuItem>
                        </Link>
                        
                        <DropdownMenuSeparator />
                        <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                          Email Actions
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMatchId(match.id);
                            setShowEmailDialog(true);
                          }}
                        >
                          <Mail className="mr-2 h-4 w-4" />
                          <span>Send Match Email</span>
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMatchId(match.id);
                            setShowReminderDialog(true);
                          }}
                        >
                          <Send className="mr-2 h-4 w-4" />
                          <span>Send Connection Reminder</span>
                        </DropdownMenuItem>
                        
                        <DropdownMenuSeparator />
                        <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                          Status Actions
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMatchId(match.id);
                            setNewStatus("Active");
                            setShowStatusDialog(true);
                          }}
                        >
                          <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                          <span>Mark as Active</span>
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMatchId(match.id);
                            setNewStatus("Completed");
                            setShowStatusDialog(true);
                          }}
                        >
                          <CheckCircle className="mr-2 h-4 w-4 text-blue-500" />
                          <span>Mark as Completed</span>
                        </DropdownMenuItem>
                        
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMatchId(match.id);
                            setNewStatus("Cancelled");
                            setShowStatusDialog(true);
                          }}
                        >
                          <XCircle className="mr-2 h-4 w-4 text-red-500" />
                          <span>Mark as Cancelled</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-sm text-neutral-500">
                  No matches found. Create new matches on the dashboard.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Send Match Email Confirmation Dialog */}
      <AlertDialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send Match Notification Email</AlertDialogTitle>
            <AlertDialogDescription>
              This will send email notifications to both mentor and mentee with instructions
              and suggested questions for their first meeting. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSendEmail}>
              Send Email
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Send Connection Reminder Confirmation Dialog */}
      <AlertDialog open={showReminderDialog} onOpenChange={setShowReminderDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send Connection Reminder</AlertDialogTitle>
            <AlertDialogDescription>
              This will send a reminder to both mentor and mentee encouraging them to connect 
              if they haven't already. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSendReminder}>
              Send Reminder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Status Change Confirmation Dialog */}
      <AlertDialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Update Match Status</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to change the status of this match to "{newStatus}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleStatusChange}>
              Update Status
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default MatchTable;
