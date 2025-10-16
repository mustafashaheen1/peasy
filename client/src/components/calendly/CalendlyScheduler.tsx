import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarIcon, Loader2, RefreshCw } from "lucide-react";
import { getCalendlyEventTypes, type CalendlyEventType } from "@/lib/calendly";
import { toast } from "@/hooks/use-toast";

interface CalendlySchedulerProps {
  matchId?: number;
  onEventScheduled?: (eventUri: string, eventTime: string) => void;
  title?: string;
  description?: string;
}

export default function CalendlyScheduler({
  matchId,
  onEventScheduled,
  title = "Schedule a Session",
  description = "Choose from available meeting types below"
}: CalendlySchedulerProps) {
  const [eventTypes, setEventTypes] = useState<CalendlyEventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEventType, setSelectedEventType] = useState<CalendlyEventType | null>(null);

  // Message handler for Calendly iframe communication
  const handleCalendlyMessage = (e: MessageEvent) => {
    if (e.data.event && e.data.event.indexOf('calendly') === 0) {
      console.log("Calendly event:", e.data.event);
      
      // Handle scheduled event
      if (e.data.event === 'calendly.event_scheduled') {
        const eventDetails = e.data.payload;
        console.log("Event scheduled:", eventDetails);
        
        // Call the callback with event details
        if (onEventScheduled && eventDetails?.event?.uri && eventDetails?.invitee?.start_time) {
          onEventScheduled(eventDetails.event.uri, eventDetails.invitee.start_time);
          
          // Show success message
          toast({
            title: "Meeting Scheduled",
            description: "Your mentoring session has been scheduled successfully.",
          });
          
          // Reset selected event type to close the iframe
          setSelectedEventType(null);
        }
      }
    }
  };

  // Load Calendly event types
  const loadEventTypes = () => {
    setLoading(true);
    setError(null);
    
    getCalendlyEventTypes()
      .then((types) => {
        setEventTypes(types);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching Calendly event types:", err);
        setError("Unable to load calendar events. Please check API keys.");
        setLoading(false);
      });
  };

  // Add event listener for Calendly iframe communication
  useEffect(() => {
    window.addEventListener('message', handleCalendlyMessage);
    loadEventTypes();
    
    return () => {
      window.removeEventListener('message', handleCalendlyMessage);
    };
  }, []);

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {!loading && !selectedEventType && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={loadEventTypes}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="bg-red-50 p-4 rounded-md text-red-800">
            <p>{error}</p>
          </div>
        ) : selectedEventType ? (
          <div className="calendly-embed">
            <iframe
              src={`${selectedEventType.scheduling_url}?hide_event_type_details=1&hide_gdpr_banner=1&background_color=ffffff&primary_color=7c3aed`}
              width="100%"
              height="630"
              frameBorder="0"
              title="Schedule a meeting"
            ></iframe>
            <Button 
              variant="outline" 
              className="mt-4" 
              onClick={() => setSelectedEventType(null)}
            >
              Back to Event Types
            </Button>
          </div>
        ) : eventTypes.length > 0 ? (
          <Tabs defaultValue="list">
            <TabsList className="mb-4">
              <TabsTrigger value="list">List View</TabsTrigger>
              <TabsTrigger value="grid">Grid View</TabsTrigger>
            </TabsList>
            <TabsContent value="list">
              <div className="space-y-4">
                {eventTypes.map((type) => (
                  <div 
                    key={type.uri} 
                    className="border p-4 rounded-md hover:border-primary hover:bg-primary/5 cursor-pointer transition-colors"
                    onClick={() => setSelectedEventType(type)}
                  >
                    <h4 className="font-medium">{type.name}</h4>
                    <div className="flex items-center text-sm text-gray-500 mt-2">
                      <CalendarIcon className="h-4 w-4 mr-1" />
                      <span>{type.duration} minutes</span>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="grid">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {eventTypes.map((type) => (
                  <div 
                    key={type.uri} 
                    className="border p-4 rounded-md hover:border-primary hover:bg-primary/5 cursor-pointer transition-colors flex flex-col"
                    onClick={() => setSelectedEventType(type)}
                  >
                    <h4 className="font-medium">{type.name}</h4>
                    <div className="flex items-center text-sm text-gray-500 mt-2">
                      <CalendarIcon className="h-4 w-4 mr-1" />
                      <span>{type.duration} minutes</span>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-auto self-start mt-2"
                    >
                      Select
                    </Button>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="bg-amber-50 p-4 rounded-md text-amber-800">
            <p>No event types found. Make sure your Calendly account has event types configured.</p>
          </div>
        )}
      </CardContent>
      <CardFooter className="text-xs text-gray-500">
        Powered by Calendly. All times will be displayed in your local timezone.
      </CardFooter>
    </Card>
  );
}