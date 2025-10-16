import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  // scheduleMeetingSchema, 
  type ScheduleMeetingFormValues, 
  type Match,
  type MentorAvailability,
  type ScheduledMeeting
} from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  CalendarIcon, 
  PhoneIcon, 
  CheckCircle, 
  XCircle, 
  Clock, 
  CalendarPlus, 
  PlusCircle,
  MessageCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";
import { scheduleMeeting, getScheduledMeetingByMatchId, updateMeeting, getMentorAvailability, createMentorAvailability } from "@/lib/scheduler";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { queryClient } from "@/lib/queryClient";

interface MeetingSchedulerProps {
  matchId: number;
  match?: Match;
  onMeetingScheduled?: () => void;
}

export default function MeetingScheduler({ 
  matchId, 
  match, 
  onMeetingScheduled 
}: MeetingSchedulerProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [existingMeeting, setExistingMeeting] = useState<ScheduledMeeting | null>(null);
  const [availableTimeSlots, setAvailableTimeSlots] = useState<MentorAvailability[]>([]);
  const [filteredSlots, setFilteredSlots] = useState<{time: string, dayOfWeek: string}[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [isMentor, setIsMentor] = useState<boolean>(false);
  
  // Setup the scheduling form
  const scheduleForm = useForm<ScheduleMeetingFormValues>({
    // resolver: zodResolver(scheduleMeetingSchema),
    defaultValues: {
      meetingDate: undefined,
      startTime: "",
      notes: "",
    },
  });
  
  // Setup the availability form
  const availabilityForm = useForm({
    defaultValues: {
      dayOfWeek: "",
      startTime: "",
      endTime: "",
      isRecurring: true,
    },
  });
  
  // Schedule meeting mutation
  const scheduleMutation = useMutation({
    mutationFn: async (formData: ScheduleMeetingFormValues) => {
      // Convert date to string format if needed
      const meetingDate = typeof formData.meetingDate === 'object' 
        ? format(formData.meetingDate, 'yyyy-MM-dd') 
        : formData.meetingDate;
      
      // Calculate end time (30 min after start time)
      const calculateEndTime = (startTime: string): string => {
        const [hours, minutes] = startTime.split(':').map(Number);
        let endHour = hours;
        let endMinute = minutes + 30;
        
        if (endMinute >= 60) {
          endHour += 1;
          endMinute -= 60;
        }
        
        if (endHour >= 24) {
          endHour -= 24;
        }
        
        return `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`;
      };
        
      return await scheduleMeeting(matchId, {
        ...formData,
        meetingDate,
        endTime: calculateEndTime(formData.startTime),
      });
    },
    onSuccess: () => {
      toast({
        title: "Meeting scheduled successfully",
        description: "The other party will be notified to confirm the meeting.",
      });
      
      // Refetch the meeting
      fetchExistingMeeting();
      
      // Call the callback if provided
      if (onMeetingScheduled) {
        onMeetingScheduled();
      }
    },
    onError: (error) => {
      toast({
        title: "Failed to schedule meeting",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Create mentor availability mutation
  const createAvailabilityMutation = useMutation({
    mutationFn: async (formData: { dayOfWeek: string; startTime: string; endTime: string; isRecurring: boolean }) => {
      if (!match) throw new Error("No match data available");
      
      return await createMentorAvailability(match.mentorId, {
        dayOfWeek: formData.dayOfWeek,
        startTime: formData.startTime,
        endTime: formData.endTime,
        isRecurring: formData.isRecurring,
      });
    },
    onSuccess: () => {
      toast({
        title: "Availability added",
        description: "Your availability has been updated.",
      });
      
      // Reset form
      availabilityForm.reset();
      
      // Refetch availability data
      fetchMentorAvailability();
    },
    onError: (error) => {
      toast({
        title: "Failed to add availability",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Update meeting mutation
  const updateMutation = useMutation({
    mutationFn: async (data: { meetingId: number; status: string }) => {
      return await updateMeeting(data.meetingId, { status: data.status });
    },
    onSuccess: () => {
      toast({
        title: "Meeting status updated",
        description: "The meeting status has been updated.",
      });
      
      // Invalidate all meetings queries to ensure the list is refreshed
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      
      // Refetch data
      fetchExistingMeeting();
    },
    onError: (error) => {
      toast({
        title: "Failed to update meeting",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Function to fetch mentor's availability
  const fetchMentorAvailability = async () => {
    if (!match) return;
    
    try {
      const availability = await getMentorAvailability(match.mentorId);
      setAvailableTimeSlots(availability || []);
    } catch (error) {
      console.error("Error fetching mentor availability:", error);
      setAvailableTimeSlots([]);
    }
  };
  
  // Function to fetch existing meeting if any
  const fetchExistingMeeting = async () => {
    setIsLoading(true);
    try {
      const meeting = await getScheduledMeetingByMatchId(matchId);
      setExistingMeeting(meeting);
    } catch (error) {
      console.error("Error fetching meeting for match:", error);
      setExistingMeeting(null);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Get current user from auth context
  const { user } = useAuth();
  
  // Check if current user is the mentor
  useEffect(() => {
    if (user && match) {
      // Check if the user is associated with this mentor ID
      setIsMentor(match.mentorId === user.mentorId);
    }
  }, [user, match]);
  
  // Fetch data on component mount
  useEffect(() => {
    fetchExistingMeeting();
    
    if (match) {
      fetchMentorAvailability();
    }
  }, [matchId, match]);
  
  // Filter available time slots based on selected date
  useEffect(() => {
    if (!selectedDate || availableTimeSlots.length === 0) {
      setFilteredSlots([]);
      return;
    }
    
    const dayName = format(selectedDate, 'EEEE') as 
      "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
    
    // Filter slots for the selected day
    const daySlots = availableTimeSlots.filter(slot => slot.dayOfWeek === dayName);
    
    // Generate available times
    const times: {time: string, dayOfWeek: string}[] = [];
    daySlots.forEach(slot => {
      // Parse start and end times to generate 30-minute slots
      const [startHour, startMinute] = slot.startTime.split(':').map(Number);
      const [endHour, endMinute] = slot.endTime.split(':').map(Number);
      
      const startDate = new Date();
      startDate.setHours(startHour, startMinute, 0);
      
      const endDate = new Date();
      endDate.setHours(endHour, endMinute, 0);
      
      // Generate 30-minute slots
      let currentTime = new Date(startDate);
      let safetyCounter = 0; // Prevent infinite loops
      
      // Keep generating slots until we reach the end time or hit our safety limit
      while (currentTime < endDate && safetyCounter < 48) { // 48 slots = 24 hours
        times.push({
          time: format(currentTime, 'HH:mm'),
          dayOfWeek: slot.dayOfWeek
        });
        
        // Add 30 minutes
        const newTime = new Date(currentTime);
        newTime.setMinutes(newTime.getMinutes() + 30);
        currentTime = newTime;
        
        safetyCounter++;
      }
    });
    
    setFilteredSlots(times);
  }, [selectedDate, availableTimeSlots]);
  
  // Handler for date selection
  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    
    if (date) {
      scheduleForm.setValue('meetingDate', date);
    } else {
      // Use null for React Hook Form instead of undefined for date field
      scheduleForm.setValue('meetingDate', null as any);
    }
    
    // Clear selected time when date changes
    scheduleForm.setValue('startTime', '');
  };
  
  // Form submit handler for scheduling
  const onScheduleSubmit = (data: ScheduleMeetingFormValues) => {
    scheduleMutation.mutate(data);
  };
  
  // Form submit handler for availability
  const onAvailabilitySubmit = (data: { dayOfWeek: string; startTime: string; endTime: string; isRecurring: boolean }) => {
    createAvailabilityMutation.mutate(data);
  };
  
  // Function to handle meeting status changes
  const handleStatusChange = (status: string) => {
    if (!existingMeeting) return;
    
    updateMutation.mutate({
      meetingId: existingMeeting.id,
      status,
    });
  };
  
  if (isLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg">Loading scheduling information...</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center items-center min-h-[200px]">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </CardContent>
      </Card>
    );
  }
  
  // If there's already a meeting scheduled, show meeting details
  if (existingMeeting) {
    const meetingDate = new Date(existingMeeting.meetingDate);
    
    // Determine status badge
    const getStatusBadge = () => {
      switch (existingMeeting.status) {
        case 'Pending':
          return <div className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-md inline-flex items-center"><Clock className="h-4 w-4 mr-1" /> Proposed</div>;
        case 'Confirmed':
          return <div className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md inline-flex items-center"><CheckCircle className="h-4 w-4 mr-1" /> Confirmed</div>;
        case 'Completed':
          return <div className="bg-green-100 text-green-800 px-2 py-1 rounded-md inline-flex items-center"><CheckCircle className="h-4 w-4 mr-1" /> Completed</div>;
        case 'Cancelled':
          return <div className="bg-red-100 text-red-800 px-2 py-1 rounded-md inline-flex items-center"><XCircle className="h-4 w-4 mr-1" /> Cancelled</div>;
        default:
          return null;
      }
    };
    
    // Determine if current user is the meeting creator
    // In a real app, you'd compare with current user ID
    const isMeetingCreator = isMentor;
    
    return (
      <Card className="w-full">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg">Scheduled Meeting</CardTitle>
            {getStatusBadge()}
          </div>
          <CardDescription>
            Your 30-minute introductory meeting details
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Date</p>
              <p className="text-base">{format(meetingDate, 'EEEE, MMMM d, yyyy')}</p>
            </div>
            
            <div>
              <p className="text-sm font-medium text-muted-foreground">Time</p>
              <p className="text-base">{existingMeeting.startTime} - {existingMeeting.endTime}</p>
            </div>
            
            <div className="col-span-1 md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Meeting Method</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-center gap-2 text-blue-600">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-medium">Video call through Learn and Lead platform</span>
                </div>
              </div>
              {existingMeeting.status === 'Confirmed' && (
                <div className="mt-2 p-3 bg-green-50 rounded-md">
                  <p className="text-sm text-green-700">
                    Video call will be available in your chat interface at the scheduled time. 
                    You can start the call directly from your conversation.
                  </p>
                </div>
              )}
              {existingMeeting.status === 'Pending' && (
                <div className="mt-2 p-3 bg-amber-50 rounded-md">
                  <p className="text-sm text-amber-700">
                    Once confirmed, you'll be able to start the video call from your chat interface.
                  </p>
                </div>
              )}
            </div>
            
            {existingMeeting.notes && (
              <div className="col-span-1 md:col-span-2">
                <p className="text-sm font-medium text-muted-foreground">Meeting Notes</p>
                <p className="text-base whitespace-pre-wrap">{existingMeeting.notes}</p>
              </div>
            )}
          </div>
        </CardContent>
        
        <CardFooter className="border-t pt-4 flex flex-wrap gap-2">
          {/* Show appropriate buttons based on meeting status and user role */}
          {existingMeeting.status === 'Pending' && !isMeetingCreator && (
            <>
              <Button 
                variant="default" 
                onClick={() => handleStatusChange('Confirmed')}
                disabled={updateMutation.isPending}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Confirm Meeting
              </Button>
              <Button 
                variant="outline" 
                onClick={() => handleStatusChange('Cancelled')}
                disabled={updateMutation.isPending}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Decline Time
              </Button>
            </>
          )}
          
          {existingMeeting.status === 'Pending' && isMeetingCreator && (
            <>
              <div className="w-full text-center text-sm text-muted-foreground">
                Waiting for {isMentor ? 'mentee' : 'mentor'} to confirm this meeting time
              </div>
              <Button 
                variant="outline" 
                onClick={() => handleStatusChange('Cancelled')}
                disabled={updateMutation.isPending}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Cancel Proposal
              </Button>
            </>
          )}
          
          {existingMeeting.status === 'Confirmed' && (
            <>
              <Link href={`/matches/${matchId}/chat`}>
                <Button 
                  variant="default" 
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Join Video Call
                </Button>
              </Link>
              <Button 
                variant="outline" 
                onClick={() => handleStatusChange('Completed')}
                disabled={updateMutation.isPending}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark as Completed
              </Button>
              <Button 
                variant="destructive" 
                onClick={() => handleStatusChange('Cancelled')}
                disabled={updateMutation.isPending}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Cancel Meeting
              </Button>
            </>
          )}
          
          {(existingMeeting.status === 'Cancelled' || existingMeeting.status === 'Completed') && (
            <div className="w-full space-y-4">
              <div className="flex justify-center space-x-3">
                <Button 
                  variant="default" 
                  onClick={() => setExistingMeeting(null)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <CalendarPlus className="h-4 w-4 mr-2" />
                  Schedule Follow-up Meeting
                </Button>
                <Link href={`/matches/${matchId}/chat`}>
                  <Button variant="outline">
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Chat About Next Steps
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </CardFooter>
      </Card>
    );
  }
  
  // Otherwise, show the scheduling/availability tabs
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-lg">Schedule a Meeting</CardTitle>
        <CardDescription>
          Find a time that works for both mentor and mentee
        </CardDescription>
      </CardHeader>
      
      <Tabs defaultValue={isMentor ? "availability" : "schedule"} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="schedule">
            <CalendarPlus className="h-4 w-4 mr-2" />
            Schedule Meeting
          </TabsTrigger>
          {isMentor && (
            <TabsTrigger value="availability">
              <Clock className="h-4 w-4 mr-2" />
              Set Availability
            </TabsTrigger>
          )}
          {!isMentor && (
            <TabsTrigger value="chat">
              <MessageCircle className="h-4 w-4 mr-2" />
              Request Other Time
            </TabsTrigger>
          )}
        </TabsList>
        
        <TabsContent value="schedule" className="pt-2">
          <CardContent>
            {availableTimeSlots.length === 0 ? (
              <div className="text-center p-6 space-y-4">
                <div className="text-amber-600 bg-amber-50 p-4 rounded-md">
                  <h3 className="font-medium">No Available Time Slots</h3>
                  <p className="text-sm mt-2">
                    The mentor hasn't set their availability yet. You can chat with them to request specific times.
                  </p>
                </div>
                
                <Link href={`/matches/${matchId}/chat`}>
                  <Button variant="outline">
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Chat with {isMentor ? 'Mentee' : 'Mentor'}
                  </Button>
                </Link>
              </div>
            ) : (
              <Form {...scheduleForm}>
                <form onSubmit={scheduleForm.handleSubmit(onScheduleSubmit)} className="space-y-6">
                  <FormField
                    control={scheduleForm.control}
                    name="meetingDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Meeting Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(field.value as Date, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value as Date}
                              onSelect={handleDateSelect}
                              disabled={(date) => {
                                // Disable past days and days outside mentor's availability
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                
                                // Disable days of the week where the mentor has no availability
                                const dayName = format(date, 'EEEE') as 
                                  "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
                                  
                                const hasDayAvailability = availableTimeSlots.some(
                                  slot => slot.dayOfWeek === dayName
                                );
                                
                                return date < today || !hasDayAvailability;
                              }}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={scheduleForm.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Time Slot</FormLabel>
                        <Select
                          disabled={!selectedDate || filteredSlots.length === 0}
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a time" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {filteredSlots.map((slot, index) => (
                              <SelectItem key={index} value={slot.time}>
                                {slot.time}
                              </SelectItem>
                            ))}
                            
                            {filteredSlots.length === 0 && selectedDate && (
                              <div className="p-2 text-sm text-muted-foreground">
                                No available times for this date
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={scheduleForm.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Meeting Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Topics to discuss, meeting link, or other information" 
                            className="min-h-[100px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    disabled={scheduleMutation.isPending || !scheduleForm.formState.isValid}
                    className="w-full"
                  >
                    {scheduleMutation.isPending ? (
                      <>
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                        Proposing Meeting...
                      </>
                    ) : (
                      <>Propose Meeting Time</>
                    )}
                  </Button>
                </form>
              </Form>
            )}
          </CardContent>
        </TabsContent>
        
        {isMentor && (
          <TabsContent value="availability" className="pt-2">
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-medium mb-2">Your Current Availability</h3>
                  {availableTimeSlots.length === 0 ? (
                    <div className="text-sm text-muted-foreground mb-4">
                      You haven't set any availability yet. Add times when you're available for meetings.
                    </div>
                  ) : (
                    <div className="mb-4 grid grid-cols-1 gap-3">
                      {availableTimeSlots.map(slot => (
                        <div 
                          key={slot.id} 
                          className="flex justify-between items-center p-3 border rounded-md"
                        >
                          <div>
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 font-normal">
                              {slot.dayOfWeek}
                            </Badge>
                            <span className="ml-3 text-sm">
                              {slot.startTime} - {slot.endTime}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                <Separator />
                
                <div>
                  <h3 className="text-base font-medium mb-4">Add New Availability</h3>
                  <Form {...availabilityForm}>
                    <form onSubmit={availabilityForm.handleSubmit(onAvailabilitySubmit)} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField
                          control={availabilityForm.control}
                          name="dayOfWeek"
                          rules={{ required: "Day is required" }}
                          render={({ field }) => (
                            <FormItem className="col-span-1">
                              <FormLabel>Day of Week</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                value={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select day" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="Monday">Monday</SelectItem>
                                  <SelectItem value="Tuesday">Tuesday</SelectItem>
                                  <SelectItem value="Wednesday">Wednesday</SelectItem>
                                  <SelectItem value="Thursday">Thursday</SelectItem>
                                  <SelectItem value="Friday">Friday</SelectItem>
                                  <SelectItem value="Saturday">Saturday</SelectItem>
                                  <SelectItem value="Sunday">Sunday</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={availabilityForm.control}
                          name="startTime"
                          rules={{ required: "Start time is required" }}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Start Time</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                value={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select time" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {Array.from({ length: 24 }).map((_, hour) => (
                                    [0, 30].map(minute => {
                                      const timeValue = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                                      return (
                                        <SelectItem key={timeValue} value={timeValue}>
                                          {timeValue}
                                        </SelectItem>
                                      );
                                    })
                                  )).flat()}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={availabilityForm.control}
                          name="endTime"
                          rules={{ required: "End time is required" }}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>End Time</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                value={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select time" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {Array.from({ length: 24 }).map((_, hour) => (
                                    [0, 30].map(minute => {
                                      const timeValue = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                                      return (
                                        <SelectItem key={timeValue} value={timeValue}>
                                          {timeValue}
                                        </SelectItem>
                                      );
                                    })
                                  )).flat()}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <Button 
                        type="submit" 
                        variant="outline"
                        disabled={createAvailabilityMutation.isPending}
                      >
                        {createAvailabilityMutation.isPending ? (
                          <>
                            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                            Adding...
                          </>
                        ) : (
                          <>
                            <PlusCircle className="h-4 w-4 mr-2" />
                            Add Availability
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                </div>
                
                <div className="mt-4 bg-blue-50 p-3 rounded-md">
                  <p className="text-sm text-blue-700">
                    Setting your availability helps mentees find times that work for both of you.
                    Your availability will be shown as 30-minute slots.
                  </p>
                </div>
              </div>
            </CardContent>
          </TabsContent>
        )}
        
        {!isMentor && (
          <TabsContent value="chat" className="pt-2">
            <CardContent>
              <div className="text-center p-6 space-y-4">
                <p className="text-muted-foreground">
                  If none of the available time slots work for you, you can chat with your mentor to find a time that works for both of you.
                </p>
                
                <Link href={`/matches/${matchId}/chat`}>
                  <Button>
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Chat with your Mentor
                  </Button>
                </Link>
              </div>
            </CardContent>
          </TabsContent>
        )}
      </Tabs>
    </Card>
  );
}