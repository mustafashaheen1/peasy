import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { scheduleMeeting } from "@/lib/scheduler";
import { toast } from "@/hooks/use-toast";
import MeetingScheduler from "@/components/scheduling/MeetingScheduler";

export default function TestSchedulingPage() {
  const [testMatchId] = useState(1); // Using a test match ID for demonstration
  const [scheduledEvents, setScheduledEvents] = useState<{meetingId: number, scheduledTime: string}[]>([]);

  // Handle scheduled events
  const handleEventScheduled = (meetingId: number, scheduledTime: string) => {
    setScheduledEvents((prev) => [...prev, { meetingId, scheduledTime }]);
    
    toast({
      title: "Meeting scheduled",
      description: "Your meeting has been successfully scheduled.",
    });
  };

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4">
        <Link href="/">
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </Link>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Meeting Scheduler Test</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="scheduler">
            <TabsList className="mb-4">
              <TabsTrigger value="scheduler">Meeting Scheduler</TabsTrigger>
              <TabsTrigger value="events">Scheduled Meetings ({scheduledEvents.length})</TabsTrigger>
            </TabsList>
            
            <TabsContent value="scheduler">
              <MeetingScheduler 
                matchId={testMatchId}
                onMeetingScheduled={() => {
                  // For demonstration purposes, create a mock meeting ID
                  const mockMeetingId = Math.floor(Math.random() * 1000) + 1;
                  const scheduledTime = new Date().toISOString();
                  handleEventScheduled(mockMeetingId, scheduledTime);
                }}
              />
            </TabsContent>
            
            <TabsContent value="events">
              {scheduledEvents.length === 0 ? (
                <div className="bg-gray-50 p-6 rounded-md text-center">
                  <p className="text-gray-500">No meetings have been scheduled yet.</p>
                  <p className="text-sm mt-2">Use the Meeting Scheduler tab to schedule a meeting.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {scheduledEvents.map((event, index) => (
                    <div key={index} className="border p-4 rounded-md">
                      <div className="flex justify-between">
                        <div>
                          <h4 className="font-medium">Scheduled Meeting {index + 1}</h4>
                          <p className="text-sm text-gray-500">
                            Time: {new Date(event.scheduledTime).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-green-500 text-sm font-medium">
                          Confirmed
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        Meeting ID: {event.meetingId}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}