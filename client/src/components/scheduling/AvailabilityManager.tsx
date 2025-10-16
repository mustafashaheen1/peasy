import React, { useEffect, useState } from 'react';
import { useForm } from "react-hook-form";
import { useAuth } from '@/context/AuthContext';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, MessageSquare, Trash2, UserCircle } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface MentorAvailability {
  id: number;
  mentorId: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  isRecurring: boolean;
  contactMethod: string;
  phoneNumber: string | null;
  meetingLink: string | null;
}

interface AvailabilityManagerProps {
  userType: 'mentor' | 'mentee';
  userId: number;
}

export default function AvailabilityManager({ userType, userId }: AvailabilityManagerProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [availableTimeSlots, setAvailableTimeSlots] = useState<MentorAvailability[]>([]);
  
  // Setup the availability form
  const availabilityForm = useForm({
    defaultValues: {
      dayOfWeek: "",
      startTime: "",
      isRecurring: true,
      contactMethod: "phone", // "phone" or "video"
      phoneNumber: "",
      meetingLink: "",
    },
  });
  
  // Fetch mentor availability
  const { data: availability, isLoading, refetch } = useQuery({
    queryKey: [`${userType}-availability`, userId],
    queryFn: async () => {
      if (userType !== 'mentor') return [];
      const response = await fetch(`/api/mentors/${userId}/availability`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch availability');
      }
      
      return await response.json() as MentorAvailability[];
    },
    enabled: !!userId && userType === 'mentor',
  });
  
  // Update availability when data changes
  useEffect(() => {
    if (availability) {
      setAvailableTimeSlots(availability);
    }
  }, [availability]);
  
  // Create availability mutation
  const createAvailabilityMutation = useMutation({
    mutationFn: async (formData: { 
      dayOfWeek: string; 
      startTime: string; 
      endTime: string; 
      isRecurring: boolean;
      contactMethod: string;
      phoneNumber: string;
      meetingLink: string;
    }) => {
      const response = await fetch(`/api/mentors/${userId}/availability`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to add availability');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Availability added",
        description: "Your availability has been updated successfully.",
      });
      
      // Reset form and refetch data
      availabilityForm.reset({
        dayOfWeek: "",
        startTime: "",
        isRecurring: true,
        contactMethod: "phone",
        phoneNumber: "",
        meetingLink: "",
      });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add availability",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Delete availability mutation
  const deleteAvailabilityMutation = useMutation({
    mutationFn: async (availabilityId: number) => {
      const response = await fetch(`/api/mentors/availability/${availabilityId}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to remove availability');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Availability removed",
        description: "The time slot has been removed from your schedule.",
      });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to remove availability",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Function to calculate end time (30 minutes after start time)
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
  
  // Form submit handler
  const onSubmit = (data: { 
    dayOfWeek: string; 
    startTime: string; 
    isRecurring: boolean;
    contactMethod: string;
    phoneNumber: string;
    meetingLink: string;
  }) => {
    // Calculate end time (30 minutes after start time)
    const endTime = calculateEndTime(data.startTime);
    
    // Validate contact information
    if (data.contactMethod === "phone" && !data.phoneNumber) {
      toast({
        title: "Phone number required",
        description: "Please provide a phone number for phone meetings.",
        variant: "destructive",
      });
      return;
    }
    
    if (data.contactMethod === "video" && !data.meetingLink) {
      toast({
        title: "Meeting link required",
        description: "Please provide a meeting link for video meetings.",
        variant: "destructive",
      });
      return;
    }
    
    // Add the calculated end time and submit
    createAvailabilityMutation.mutate({
      ...data,
      endTime,
      phoneNumber: data.contactMethod === "phone" ? data.phoneNumber : "",
      meetingLink: data.contactMethod === "video" ? data.meetingLink : ""
    });
  };
  
  // Handle deletion of a time slot
  const handleDelete = (availabilityId: number) => {
    if (window.confirm("Are you sure you want to remove this time slot?")) {
      deleteAvailabilityMutation.mutate(availabilityId);
    }
  };
  
  // For mentees, fetch their mentors' availability
  const [selectedMentor, setSelectedMentor] = useState<number | null>(null);
  const [mentors, setMentors] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [scheduleForm, setScheduleForm] = useState({
    mentorId: 0,
    dayOfWeek: '',
    startTime: '',
    meetingDate: '',
    phoneNumber: '',
    notes: '',
    contactMethod: '',
    mentorPhone: null as string | null,
    meetingLink: null as string | null
  });
  const [scheduleStep, setScheduleStep] = useState<'select-mentor' | 'select-time' | 'confirm'>('select-mentor');

  // For mentees, fetch their matches and mentors
  useEffect(() => {
    if (userType === 'mentee') {
      const fetchMenteeData = async () => {
        try {
          // Fetch matches
          const matchesResponse = await fetch('/api/matches');
          if (!matchesResponse.ok) throw new Error('Failed to fetch matches');
          const matchesData = await matchesResponse.json();
          
          // Filter matches for current mentee
          const menteeMatches = matchesData.filter((match: any) => match.menteeId === userId);
          setMatches(menteeMatches);
          
          // Fetch mentor details for each match
          const mentorsData = await Promise.all(
            menteeMatches.map(async (match: any) => {
              const mentorResponse = await fetch(`/api/mentors/${match.mentorId}`);
              if (!mentorResponse.ok) throw new Error(`Failed to fetch mentor ${match.mentorId}`);
              const mentor = await mentorResponse.json();
              return { ...mentor, matchId: match.id };
            })
          );
          
          setMentors(mentorsData);
        } catch (error) {
          console.error('Error fetching mentee data:', error);
          toast({
            title: "Failed to load mentor data",
            description: "Please try again later.",
            variant: "destructive",
          });
        }
      };
      
      fetchMenteeData();
    }
  }, [userType, userId, toast]);
  
  // Handle mentor selection
  const handleMentorSelect = async (mentorId: number) => {
    setSelectedMentor(mentorId);
    setScheduleForm(prev => ({ ...prev, mentorId }));
    setScheduleStep('select-time');
    
    try {
      // Fetch mentor's availability
      const response = await fetch(`/api/mentors/${mentorId}/availability`);
      if (!response.ok) throw new Error('Failed to fetch mentor availability');
      const availability = await response.json();
      setAvailableTimeSlots(availability);
    } catch (error) {
      console.error('Error fetching mentor availability:', error);
      toast({
        title: "Failed to load availability",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };
  
  // Handle time slot selection
  const handleTimeSlotSelect = (slot: MentorAvailability) => {
    setScheduleForm(prev => ({
      ...prev,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
    }));
    
    // Calculate next occurrence of the day
    const today = new Date();
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayIndex = daysOfWeek.indexOf(slot.dayOfWeek);
    const todayIndex = today.getDay();
    
    let daysToAdd = dayIndex - todayIndex;
    if (daysToAdd <= 0) daysToAdd += 7; // If day has passed this week, get next week
    
    const meetingDate = new Date();
    meetingDate.setDate(today.getDate() + daysToAdd);
    
    // Set the date object directly
    setScheduleForm(prev => ({ 
      ...prev, 
      meetingDate: meetingDate.toISOString(),
      contactMethod: slot.contactMethod,
      mentorPhone: slot.contactMethod === "phone" ? slot.phoneNumber : null,
      meetingLink: slot.contactMethod === "video" ? slot.meetingLink : null
    }));
    
    setScheduleStep('confirm');
  };
  
  // Handle schedule submission
  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!scheduleForm.phoneNumber) {
      toast({
        title: "Phone number required",
        description: "Please provide a phone number for the meeting.",
        variant: "destructive",
      });
      return;
    }
    
    const match = matches.find(m => m.mentorId === selectedMentor);
    if (!match) {
      toast({
        title: "Match not found",
        description: "Please select a mentor first.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const response = await fetch(`/api/matches/${match.id}/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(scheduleForm),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to schedule meeting');
      }
      
      toast({
        title: "Meeting scheduled",
        description: "Your meeting has been scheduled successfully.",
      });
      
      // Reset form and state
      setScheduleForm({
        mentorId: 0,
        dayOfWeek: '',
        startTime: '',
        meetingDate: '',
        phoneNumber: '',
        notes: '',
        contactMethod: '',
        mentorPhone: null,
        meetingLink: null
      });
      setScheduleStep('select-mentor');
      setSelectedMentor(null);
      setAvailableTimeSlots([]);
      
    } catch (error: any) {
      console.error('Error scheduling meeting:', error);
      toast({
        title: "Failed to schedule meeting",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    }
  };
  
  // Handle returning to previous step
  const handleBack = () => {
    if (scheduleStep === 'select-time') {
      setScheduleStep('select-mentor');
      setSelectedMentor(null);
    } else if (scheduleStep === 'confirm') {
      setScheduleStep('select-time');
    }
  };
  
  // If user is a mentee, show mentor selection and scheduling interface
  if (userType === 'mentee') {
    return (
      <div className="space-y-6">
        {scheduleStep === 'select-mentor' && (
          <>
            <h3 className="text-base font-medium mb-4">Select a Coach to Schedule With</h3>
            {mentors.length === 0 ? (
              <div className="text-sm text-muted-foreground mb-4 py-4 border border-dashed rounded-md text-center">
                You don't have any active coaching partnerships yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mentors.map(mentor => (
                  <Card key={mentor.id} className={`cursor-pointer hover:border-primary transition-colors`} onClick={() => handleMentorSelect(mentor.id)}>
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        {mentor.photoUrl ? (
                          <img 
                            src={mentor.photoUrl} 
                            alt={`${mentor.firstName} ${mentor.lastName}`}
                            className="h-12 w-12 rounded-full object-cover"
                          />
                        ) : (
                          <UserCircle className="h-8 w-8 text-primary" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-medium">{mentor.firstName} {mentor.lastName}</h3>
                        <p className="text-sm text-muted-foreground">{mentor.role}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
        
        {scheduleStep === 'select-time' && selectedMentor && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-medium">Select an Available Time Slot</h3>
              <Button variant="ghost" size="sm" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
            </div>
            
            {availableTimeSlots.length === 0 ? (
              <div className="text-sm text-muted-foreground mb-4 py-8 border border-dashed rounded-md text-center space-y-3">
                <p>This mentor hasn't set any availability yet.</p>
                <Button variant="outline" onClick={() => {
                  // Get the mentor's match ID
                  const mentorMatch = matches.find(m => m.mentorId === selectedMentor);
                  if (mentorMatch) {
                    // Redirect to chat with this mentor
                    window.location.href = `/chat/${mentorMatch.id}`;
                  }
                }}>
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Message to coordinate a time
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {availableTimeSlots.map(slot => (
                  <Card 
                    key={slot.id} 
                    className="cursor-pointer hover:border-primary transition-colors"
                    onClick={() => handleTimeSlotSelect(slot)}
                  >
                    <CardContent className="p-4">
                      <div className="flex flex-col items-center text-center space-y-2">
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 font-normal">
                          {slot.dayOfWeek}
                        </Badge>
                        <p className="text-lg font-medium">{slot.startTime}</p>
                        <p className="text-xs text-muted-foreground">Recurring biweekly</p>
                        <Badge variant={slot.contactMethod === "phone" ? "outline" : "secondary"} className="mt-2">
                          {slot.contactMethod === "phone" ? "Phone Call" : "Video Call"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
        
        {scheduleStep === 'confirm' && selectedMentor && (
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-medium">Confirm Meeting Details</h3>
              <Button variant="ghost" size="sm" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
            </div>
            
            <form onSubmit={handleScheduleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-md space-y-2">
                  <h4 className="text-sm font-medium">Selected Mentor</h4>
                  <p>{mentors.find(m => m.id === selectedMentor)?.firstName} {mentors.find(m => m.id === selectedMentor)?.lastName}</p>
                </div>
                
                <div className="p-4 border rounded-md space-y-2">
                  <h4 className="text-sm font-medium">Meeting Time</h4>
                  <p>{scheduleForm.dayOfWeek}, {scheduleForm.startTime}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(scheduleForm.meetingDate).toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>

                <div className="p-4 border rounded-md space-y-2 col-span-2">
                  <h4 className="text-sm font-medium">Contact Method</h4>
                  <Badge className="mt-1">
                    {scheduleForm.contactMethod === "phone" ? "Phone Call" : "Video Call"}
                  </Badge>
                  {scheduleForm.contactMethod === "phone" && scheduleForm.mentorPhone && (
                    <div className="mt-2">
                      <p className="text-xs text-muted-foreground">Mentor's phone: {scheduleForm.mentorPhone}</p>
                    </div>
                  )}
                  {scheduleForm.contactMethod === "video" && scheduleForm.meetingLink && (
                    <div className="mt-2">
                      <p className="text-xs text-muted-foreground">Meeting link: {scheduleForm.meetingLink}</p>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Your Phone Number (required)</Label>
                  <Input 
                    id="phoneNumber" 
                    placeholder="Enter your phone number" 
                    value={scheduleForm.phoneNumber}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setScheduleForm(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    required
                  />
                  <p className="text-xs text-muted-foreground">This will be shared with your mentor for the call.</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea 
                    id="notes" 
                    placeholder="Any additional information for your mentor" 
                    value={scheduleForm.notes}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setScheduleForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              
              <Button type="submit" className="w-full">Schedule Meeting</Button>
            </form>
          </>
        )}
      </div>
    );
  }
  
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-medium mb-2">Your Current Availability</h3>
        {availableTimeSlots.length === 0 ? (
          <div className="text-sm text-muted-foreground mb-4 py-4 border border-dashed rounded-md text-center">
            You haven't set any availability yet. Add times when you're available for mentee meetings.
          </div>
        ) : (
          <div className="mb-4 grid grid-cols-1 gap-3">
            {availableTimeSlots.map(slot => (
              <div 
                key={slot.id} 
                className="flex justify-between items-center p-3 border rounded-md"
              >
                <div className="space-y-1">
                  <div>
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 font-normal">
                      {slot.dayOfWeek}
                    </Badge>
                    <span className="ml-3 text-sm">
                      {slot.startTime} - {slot.endTime}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground ml-1">
                    {slot.contactMethod === "phone" ? (
                      <span>Phone Call: {slot.phoneNumber}</span>
                    ) : (
                      <span>Video Call: {slot.meetingLink}</span>
                    )}
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleDelete(slot.id)}
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <Separator />
      
      <div>
        <h3 className="text-base font-medium mb-4">Add New Availability</h3>
        <Form {...availabilityForm}>
          <form onSubmit={availabilityForm.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={availabilityForm.control}
                name="dayOfWeek"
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
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time Slot (30 min)</FormLabel>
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
                    <p className="text-xs text-muted-foreground mt-1">Each meeting is scheduled for 30 minutes</p>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={availabilityForm.control}
                name="contactMethod"
                render={({ field }) => (
                  <FormItem className="col-span-1">
                    <FormLabel>Contact Method</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="phone">Phone Call</SelectItem>
                        <SelectItem value="video">Video Call</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {availabilityForm.watch("contactMethod") === "phone" && (
                <FormField
                  control={availabilityForm.control}
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your phone number" {...field} />
                      </FormControl>
                      <p className="text-xs text-muted-foreground mt-1">This will be shared with mentees who book this slot</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              
              {availabilityForm.watch("contactMethod") === "video" && (
                <FormField
                  control={availabilityForm.control}
                  name="meetingLink"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting Link</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your video call link" {...field} />
                      </FormControl>
                      <p className="text-xs text-muted-foreground mt-1">Use Zoom, Google Meet, or similar services</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
            
            <div className="flex justify-end">
              <Button 
                type="submit" 
                disabled={createAvailabilityMutation.isPending}
              >
                {createAvailabilityMutation.isPending ? "Adding..." : "Add Time Slot"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
      
      <div className="text-sm text-muted-foreground mt-4 p-4 bg-muted rounded-md">
        <p className="mb-2 font-medium">How availability works:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Set recurring biweekly time slots when you're available for mentee meetings</li>
          <li>Choose whether to connect via phone call or video conference</li>
          <li>Provide your phone number or meeting link for the selected contact method</li>
          <li>Mentees will only be able to book meetings during these times</li>
          <li>Each meeting is automatically scheduled for 30 minutes</li>
          <li>You'll receive a notification when a mentee requests a meeting</li>
        </ul>
      </div>
    </div>
  );
}