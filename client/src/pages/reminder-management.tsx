import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { RefreshCw, Send, Clock, CheckCircle, AlertCircle, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface MeetingReminder {
  id: number;
  meetingDate: string;
  startTime: string;
  mentorName: string;
  menteeName: string;
  status: string;
  reminderSent: boolean;
}

interface ReminderStatus {
  pendingReminders: number;
  meetings: MeetingReminder[];
}

export default function ReminderManagementPage() {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch reminder status
  const { data: reminderStatus, isLoading, refetch } = useQuery<ReminderStatus>({
    queryKey: ["/api/reminders/status"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Process reminders mutation
  const processRemindersMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/reminders/process", {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Reminder processing completed successfully",
      });
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to process reminders",
        variant: "destructive",
      });
    },
  });

  // Send test reminder mutation
  const sendTestReminderMutation = useMutation({
    mutationFn: async (meetingId: number) => {
      return await apiRequest(`/api/reminders/test/${meetingId}`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Test reminder sent successfully",
      });
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send test reminder",
        variant: "destructive",
      });
    },
  });

  const handleProcessReminders = () => {
    setIsProcessing(true);
    processRemindersMutation.mutate();
    setTimeout(() => setIsProcessing(false), 2000);
  };

  const handleSendTestReminder = (meetingId: number) => {
    sendTestReminderMutation.mutate(meetingId);
  };

  const formatDateTime = (date: string, time: string) => {
    const meetingDateTime = new Date(`${date}T${time}`);
    return {
      date: meetingDateTime.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      time: meetingDateTime.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    };
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'Confirmed': return 'default';
      case 'Pending': return 'secondary';
      case 'Completed': return 'outline';
      case 'Cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  const getTimeUntilMeeting = (date: string, time: string) => {
    const meetingDateTime = new Date(`${date}T${time}`);
    const now = new Date();
    const diffInHours = Math.round((meetingDateTime.getTime() - now.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 0) return "Past";
    if (diffInHours < 1) return "< 1 hour";
    if (diffInHours === 1) return "1 hour";
    return `${diffInHours} hours`;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center min-h-64">
          <RefreshCw className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reminder Management</h1>
          <p className="text-muted-foreground mt-2">
            Monitor and manage automated meeting reminders
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={handleProcessReminders}
            disabled={isProcessing || processRemindersMutation.isPending}
          >
            <Send className={`h-4 w-4 mr-2 ${isProcessing ? 'animate-pulse' : ''}`} />
            Process Reminders
          </Button>
        </div>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Reminders</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reminderStatus?.pendingReminders || 0}</div>
            <p className="text-xs text-muted-foreground">
              Meetings needing reminders in next 24h
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Active</div>
            <p className="text-xs text-muted-foreground">
              Checking every hour for reminders
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Check</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Date(Date.now() + 60 * 60 * 1000).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Automatic reminder processing
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Meetings List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Upcoming Meetings
          </CardTitle>
          <CardDescription>
            Meetings that will receive or have received reminder notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          {reminderStatus?.meetings && reminderStatus.meetings.length > 0 ? (
            <div className="space-y-4">
              {reminderStatus.meetings.map((meeting) => {
                const { date, time } = formatDateTime(meeting.meetingDate, meeting.startTime);
                const timeUntil = getTimeUntilMeeting(meeting.meetingDate, meeting.startTime);
                
                return (
                  <div key={meeting.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="font-medium">
                          {meeting.mentorName} ↔ {meeting.menteeName}
                        </div>
                        <Badge variant={getStatusBadgeVariant(meeting.status)}>
                          {meeting.status}
                        </Badge>
                        <Badge variant={meeting.reminderSent ? "default" : "secondary"}>
                          {meeting.reminderSent ? "Reminder Sent" : "Pending"}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <div>{date}</div>
                        <div>{time} • {timeUntil} away</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!meeting.reminderSent && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSendTestReminder(meeting.id)}
                          disabled={sendTestReminderMutation.isPending}
                        >
                          <Send className="h-4 w-4 mr-1" />
                          Send Test
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No meetings requiring reminders at this time</p>
              <p className="text-sm mt-1">
                Meetings within 24 hours with confirmed status will appear here
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* How It Works */}
      <Card>
        <CardHeader>
          <CardTitle>How Automated Reminders Work</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-2">Automatic Processing</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• System checks every hour for meetings needing reminders</li>
                <li>• Reminders sent 24 hours before confirmed meetings</li>
                <li>• Both mentor and mentee receive notification emails</li>
                <li>• Each meeting only gets one reminder to avoid spam</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Manual Controls</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Process Reminders: Manually trigger reminder check</li>
                <li>• Send Test: Send test reminder for specific meeting</li>
                <li>• Refresh: Update the current reminder status</li>
                <li>• Admin access required for all manual operations</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}