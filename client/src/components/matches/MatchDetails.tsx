import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MatchWithDetails } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { updateMatchInSheets } from "@/lib/database";
import { sendMatchEmail } from "@/lib/email";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatMatchScore } from "@/lib/matching";
import { format } from "date-fns";
import { Mail, ArrowLeft, Calendar, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import MeetingScheduler from "@/components/scheduling/MeetingScheduler";

interface MatchDetailsProps {
  matchId: number;
  viewOnly?: boolean;
}

const MatchDetails = ({ matchId, viewOnly = false }: MatchDetailsProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(true);

  const { data: match, isLoading, error } = useQuery<MatchWithDetails>({
    queryKey: [`/api/matches/${matchId}`],
  });

  const sendEmailMutation = useMutation({
    mutationFn: sendMatchEmail,
    onSuccess: () => {
      toast({
        title: "Email sent successfully",
        description: "Notification emails have been sent to both parties.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/matches/${matchId}`] });
    },
    onError: (error) => {
      toast({
        title: "Failed to send email",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: "Pending" | "Active" | "Completed" | "Cancelled") => {
      return updateMatchInSheets(matchId, { status });
    },
    onSuccess: () => {
      toast({
        title: "Status updated",
        description: "The match status has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/matches/${matchId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to update status",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (!isLoading) {
      setLoading(false);
    }
  }, [isLoading]);

  // No need to fetch Calendly events as we're using our custom scheduler

  const handleSendEmail = () => {
    sendEmailMutation.mutate(matchId);
  };

  const handleStatusChange = (status: "Pending" | "Active" | "Completed" | "Cancelled") => {
    updateStatusMutation.mutate(status);
  };
  
  if (error) {
    return (
      <div className="max-w-3xl mx-auto py-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8 text-red-500">
              <p>Error loading match details. The match may have been deleted or does not exist.</p>
              <Link href="/matches">
                <Button variant="outline" className="mt-4">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Matches
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-6">
      <div className="mb-4">
        <Link href="/matches">
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Matches
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <CardTitle className="text-xl font-bold">Match Details</CardTitle>
              <CardDescription>
                {loading ? (
                  <Skeleton className="h-4 w-48 mt-1" />
                ) : (
                  <>Created on {format(new Date(match?.createdAt || new Date()), 'MMMM d, yyyy')}</>
                )}
              </CardDescription>
            </div>
            <div className="space-x-2">
              <Badge className={`text-sm font-medium ${
                match?.status === 'Active' 
                  ? 'bg-green-100 text-green-800 hover:bg-green-100' 
                  : match?.status === 'Pending' 
                  ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100' 
                  : match?.status === 'Completed'
                  ? 'bg-blue-100 text-blue-800 hover:bg-blue-100'
                  : 'bg-red-100 text-red-800 hover:bg-red-100'
              }`}>
                {loading ? <Skeleton className="h-4 w-16" /> : match?.status}
              </Badge>
              {!loading && match?.emailSent && (
                <Badge variant="outline" className="bg-green-50 border-green-200 text-green-700">
                  Email Sent
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {loading ? (
            <div className="space-y-6">
              <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <div className="flex items-center space-x-4">
                  <Skeleton className="h-16 w-16 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              </div>
              <Separator />
              <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <div className="flex items-center space-x-4">
                  <Skeleton className="h-16 w-16 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              </div>
            </div>
          ) : match ? (
            <>
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Match Score</h3>
                <div className="flex items-center">
                  <div className="w-24 bg-neutral-200 rounded-full h-2.5 mr-2">
                    <div 
                      className="bg-primary h-2.5 rounded-full" 
                      style={{ width: `${match.matchScore}%` }}
                    ></div>
                  </div>
                  <span className="text-neutral-900 font-medium">
                    {formatMatchScore(match.matchScore)}
                  </span>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-medium mb-4">Mentor</h3>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="h-16 w-16 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600 text-xl">
                    {match.mentor.firstName.charAt(0)}{match.mentor.lastName.charAt(0)}
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xl font-semibold">{match.mentor.firstName} {match.mentor.lastName}</h4>
                    <p className="text-neutral-500">{match.mentor.role}</p>
                    <p className="text-sm text-neutral-500">{match.mentor.email}</p>
                  </div>
                </div>
                <div className="mt-4">
                  <h5 className="text-sm font-medium text-neutral-700">Areas of Expertise</h5>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {match.mentor.expertise.map((skill, index) => (
                      <Badge key={index} variant="secondary">{skill}</Badge>
                    ))}
                  </div>
                </div>
                <div className="mt-4">
                  <h5 className="text-sm font-medium text-neutral-700">Bio</h5>
                  <p className="mt-1 text-sm text-neutral-600">{match.mentor.bio}</p>
                </div>
                {/* Use MeetingScheduler instead of external Calendly Link */}
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-medium mb-4">Mentee</h3>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="h-16 w-16 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600 text-xl">
                    {match.mentee.firstName.charAt(0)}{match.mentee.lastName.charAt(0)}
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xl font-semibold">{match.mentee.firstName} {match.mentee.lastName}</h4>
                    <p className="text-neutral-500">{match.mentee.role}</p>
                    <p className="text-sm text-neutral-500">{match.mentee.email}</p>
                  </div>
                </div>
                <div className="mt-4">
                  <h5 className="text-sm font-medium text-neutral-700">Development Interests</h5>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {match.mentee.interests.map((interest, index) => (
                      <Badge key={index} variant="secondary">{interest}</Badge>
                    ))}
                  </div>
                </div>
                <div className="mt-4">
                  <h5 className="text-sm font-medium text-neutral-700">Development Goals</h5>
                  <p className="mt-1 text-sm text-neutral-600">{match.mentee.goals}</p>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-medium mb-4">Suggested Discussion Questions</h3>
                <ul className="list-disc pl-5 space-y-2">
                  {match.questions && match.questions.length > 0 ? (
                    match.questions.map((question, index) => (
                      <li key={index} className="text-sm text-neutral-700">{question}</li>
                    ))
                  ) : (
                    <li className="text-sm text-neutral-500">No suggested questions available.</li>
                  )}
                </ul>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-medium mb-4">Schedule a Mentoring Session</h3>
                <MeetingScheduler 
                  matchId={matchId}
                  match={match}
                  onMeetingScheduled={() => {
                    // Refresh the match data to update the status
                    queryClient.invalidateQueries({ queryKey: [`/api/matches/${matchId}`] });
                    
                    // Update match status to Active if it's currently Pending
                    if (match.status === "Pending") {
                      handleStatusChange("Active");
                    }
                  }}
                />
              </div>
            </>
          ) : null}
        </CardContent>

        {!viewOnly && (
          <CardFooter className="flex flex-col sm:flex-row gap-3 justify-end bg-gray-50 py-4">
            {!loading && (
              <>
                {!match?.emailSent && (
                  <Button 
                    variant="secondary" 
                    onClick={handleSendEmail}
                    disabled={sendEmailMutation.isPending}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    Send Notification Email
                  </Button>
                )}
                
                {match?.status === "Pending" && (
                  <Button 
                    onClick={() => handleStatusChange("Active")}
                    disabled={updateStatusMutation.isPending}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Mark as Active
                  </Button>
                )}
                
                {match?.status === "Active" && (
                  <Button 
                    onClick={() => handleStatusChange("Completed")}
                    disabled={updateStatusMutation.isPending}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Mark as Completed
                  </Button>
                )}
              </>
            )}
          </CardFooter>
        )}
      </Card>
    </div>
  );
};

export default MatchDetails;
