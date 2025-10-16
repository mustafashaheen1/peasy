import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { /* mentorFormSchema, */ skillsEnum, InsertMentor, Mentor } from "@shared/schema";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { addMentorToSheets, updateMentorInSheets } from "@/lib/database";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";

interface MentorFormProps {
  onSuccess?: () => void;
  initialData?: Mentor;
}

const MentorForm = ({ onSuccess, initialData }: MentorFormProps) => {
  const { toast } = useToast();
  const [expertise, setExpertise] = useState<string[]>(initialData?.expertise || []);
  const isEditMode = !!initialData;
  
  const form = useForm<InsertMentor>({
    // resolver: zodResolver(mentorFormSchema),
    defaultValues: {
      firstName: initialData?.firstName || "",
      lastName: initialData?.lastName || "",
      email: initialData?.email || "",
      role: initialData?.role || "",
      expertise: initialData?.expertise || [],
      bio: initialData?.bio || "",
      personalCalendarLink: initialData?.personalCalendarLink || "",
      maxMentees: initialData?.maxMentees || 3
    }
  });
  
  useEffect(() => {
    if (initialData) {
      // Convert non-string or nullable values to proper types
      const formData = {
        firstName: initialData.firstName,
        lastName: initialData.lastName,
        email: initialData.email,
        role: initialData.role,
        expertise: initialData.expertise,
        bio: initialData.bio,
        personalCalendarLink: initialData.personalCalendarLink || "",
        maxMentees: initialData.maxMentees || 3
      };
      form.reset(formData);
      setExpertise(initialData.expertise);
    }
  }, [initialData, form]);
  
  const addMentorMutation = useMutation({
    mutationFn: addMentorToSheets,
    onSuccess: () => {
      toast({
        title: "Mentor added",
        description: "The mentor profile has been created successfully."
      });
      form.reset();
      setExpertise([]);
      if (onSuccess) onSuccess();
    },
    onError: (error) => {
      toast({
        title: "Error adding mentor",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    }
  });
  
  const updateMentorMutation = useMutation({
    mutationFn: (data: { id: number, mentor: Partial<Mentor> }) => 
      updateMentorInSheets(data.id, data.mentor),
    onSuccess: () => {
      toast({
        title: "Mentor updated",
        description: "The mentor profile has been updated successfully."
      });
      if (onSuccess) onSuccess();
    },
    onError: (error) => {
      toast({
        title: "Error updating mentor",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    }
  });
  
  const onSubmit = (data: InsertMentor) => {
    // Note: We no longer need to validate Calendly links as we use our internal scheduling system
    
    // Create a new object with proper types to avoid type errors
    const formattedData = {
      ...data,
      // Create a new array to avoid mutation issues
      expertise: [...data.expertise],
      // Ensure personalCalendarLink is properly typed as string | null, not undefined
      personalCalendarLink: data.personalCalendarLink || null,
      // Ensure maxMentees is properly typed
      maxMentees: data.maxMentees || null,
      // Ensure photoUrl is properly typed as string | null, not undefined
      photoUrl: initialData?.photoUrl || null
    };
    
    if (isEditMode && initialData) {
      updateMentorMutation.mutate({ id: initialData.id, mentor: formattedData });
    } else {
      addMentorMutation.mutate(formattedData);
    }
  };
  
  const handleExpertiseChange = (values: string[]) => {
    setExpertise(values);
    form.setValue("expertise", values, { shouldValidate: true });
  };
  
  return (
    <Card className="bg-white shadow rounded-lg overflow-hidden">
      <CardHeader className="px-4 py-5 sm:px-6 bg-primary-light">
        <h3 className="text-lg font-medium leading-6 text-neutral-900">
          {isEditMode ? 'Edit Mentor Profile' : 'Add New Mentor'}
        </h3>
        <p className="mt-1 text-sm text-neutral-500">
          {isEditMode 
            ? 'Update the details for this mentor profile.' 
            : 'Create a profile for a new mentor to join the program.'}
        </p>
      </CardHeader>
      <CardContent className="border-t border-neutral-200 px-4 py-5 sm:p-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email address</FormLabel>
                  <FormControl>
                    <Input placeholder="email@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem className="sm:col-span-3">
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem className="sm:col-span-3">
                    <FormLabel>Last name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role/Title</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="expertise"
              render={() => (
                <FormItem>
                  <FormLabel>Areas of Expertise</FormLabel>
                  <FormControl>
                    <MultiSelect
                      selected={expertise}
                      options={skillsEnum.map(skill => ({ label: skill, value: skill }))}
                      onChange={handleExpertiseChange}
                      placeholder="Select expertise areas"
                    />
                  </FormControl>
                  <FormDescription>
                    Select all areas in which you can mentor others
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bio</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Brief professional bio and mentoring interests"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="personalCalendarLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Personal Calendar Link (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="https://your-calendar-url.com/share"
                      value={field.value || ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    />
                  </FormControl>
                  <FormDescription>
                    You can add a personal calendar link, but our built-in scheduling system will be used for initial mentoring sessions
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="maxMentees"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Maximum Number of Mentees</FormLabel>
                  <Select 
                    onValueChange={(value) => field.onChange(parseInt(value))}
                    defaultValue={(field.value || 3).toString()}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select maximum mentees" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <SelectItem key={num} value={num.toString()}>
                          {num}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    How many mentees you can mentor simultaneously
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => form.reset()}
                className="mr-3"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={isEditMode ? updateMentorMutation.isPending : addMentorMutation.isPending}
              >
                Save
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default MentorForm;
