import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { /* menteeFormSchema, */ skillsEnum, InsertMentee, Mentee } from "@shared/schema";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { addMenteeToSheets, updateMenteeInSheets } from "@/lib/database";
import { MultiSelect } from "@/components/ui/multi-select";

interface MenteeFormProps {
  onSuccess?: () => void;
  initialData?: Mentee;
}

const MenteeForm = ({ onSuccess, initialData }: MenteeFormProps) => {
  const { toast } = useToast();
  const [interests, setInterests] = useState<string[]>(initialData?.interests || []);
  const isEditMode = !!initialData;
  
  const form = useForm<InsertMentee>({
    // resolver: zodResolver(menteeFormSchema),
    defaultValues: {
      firstName: initialData?.firstName || "",
      lastName: initialData?.lastName || "",
      email: initialData?.email || "",
      role: initialData?.role || "",
      interests: initialData?.interests || [],
      goals: initialData?.goals || ""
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
        interests: initialData.interests,
        goals: initialData.goals || ""
      };
      form.reset(formData);
      setInterests(initialData.interests);
    }
  }, [initialData, form]);
  
  const addMenteeMutation = useMutation({
    mutationFn: addMenteeToSheets,
    onSuccess: () => {
      toast({
        title: "Mentee added",
        description: "The mentee profile has been created successfully."
      });
      form.reset();
      setInterests([]);
      if (onSuccess) onSuccess();
    },
    onError: (error) => {
      toast({
        title: "Error adding mentee",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    }
  });
  
  const updateMenteeMutation = useMutation({
    mutationFn: (data: { id: number, mentee: Partial<Mentee> }) => 
      updateMenteeInSheets(data.id, data.mentee),
    onSuccess: () => {
      toast({
        title: "Mentee updated",
        description: "The mentee profile has been updated successfully."
      });
      if (onSuccess) onSuccess();
    },
    onError: (error) => {
      toast({
        title: "Error updating mentee",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    }
  });
  
  const onSubmit = (data: InsertMentee) => {
    // Create a new object with proper types to avoid type errors
    const formattedData = {
      ...data,
      // Create a new array to avoid mutation issues
      interests: [...data.interests],
      // Ensure goals is a string
      goals: data.goals || "",
      // Ensure photoUrl is properly typed as string | null, not undefined
      photoUrl: initialData?.photoUrl || null
    };
    
    if (isEditMode && initialData) {
      updateMenteeMutation.mutate({ id: initialData.id, mentee: formattedData });
    } else {
      addMenteeMutation.mutate(formattedData);
    }
  };
  
  const handleInterestsChange = (values: string[]) => {
    setInterests(values);
    form.setValue("interests", values, { shouldValidate: true });
  };
  
  return (
    <Card className="bg-white shadow rounded-lg overflow-hidden">
      <CardHeader className="px-4 py-5 sm:px-6 bg-primary-light">
        <h3 className="text-lg font-medium leading-6 text-neutral-900">
          {isEditMode ? 'Edit Mentee Profile' : 'Add New Mentee'}
        </h3>
        <p className="mt-1 text-sm text-neutral-500">
          {isEditMode 
            ? 'Update the details for this mentee profile.' 
            : 'Create a profile for a new mentee to join the program.'}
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
              name="interests"
              render={() => (
                <FormItem>
                  <FormLabel>Development Interests</FormLabel>
                  <FormControl>
                    <MultiSelect
                      selected={interests}
                      options={skillsEnum.map(skill => ({ label: skill, value: skill }))}
                      onChange={handleInterestsChange}
                      placeholder="Select development interests"
                    />
                  </FormControl>
                  <FormDescription>
                    Select areas you're interested in developing through mentorship
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="goals"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Development Goals</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="What do you hope to achieve through mentorship?"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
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
                disabled={isEditMode ? updateMenteeMutation.isPending : addMenteeMutation.isPending}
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

export default MenteeForm;
