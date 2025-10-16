import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogTitle, DialogDescription, DialogHeader, DialogFooter, DialogContent, Dialog } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { algorithmOptions, priorityOptions, generateMatches, GenerateMatchesResponse } from "@/lib/matching";
// import { matchingPreferencesSchema, MatchingPreferences } from "@shared/schema";

interface MatchingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  matchesGenerated: number;
}

const MatchingDialog = ({ isOpen, onClose, matchesGenerated }: MatchingDialogProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {matchesGenerated > 0 ? "Matches Created Successfully" : "No Matches Created"}
          </DialogTitle>
          <DialogDescription>
            {matchesGenerated > 0 
              ? `${matchesGenerated} match${matchesGenerated > 1 ? 'es' : ''} have been created. ${
                  matchesGenerated > 1 ? 'Emails have' : 'An email has'
                } been sent to both mentors and mentees with instructions for their first meeting.`
              : "No new matches could be generated at this time. This could be because all mentees are already matched, all mentors have reached their mentee limit, or there are no suitable mentor-mentee pairs. Try adjusting your matching preferences or adding more profiles."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface MatchingSectionProps {
  onMatchesGenerated: () => void;
}

const MatchingSection = ({ onMatchesGenerated }: MatchingSectionProps) => {
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [matchesCount, setMatchesCount] = useState(0);
  
  const form = useForm<any>({
    // resolver: zodResolver(matchingPreferencesSchema),
    defaultValues: {
      algorithm: "Skill-based",
      priority: "Balanced",
      mentorLimit: 3,
      sendEmails: true
    }
  });
  
  const generateMatchesMutation = useMutation({
    mutationFn: generateMatches,
    onSuccess: (data) => {
      // Always show the dialog with the appropriate message
      setMatchesCount(data.matches?.length || 0);
      setShowDialog(true);
      
      // Always call onMatchesGenerated to refresh the stats and matches displays
      onMatchesGenerated();
      
      // Show a toast notification only for non-empty matches
      if (data.matches && data.matches.length > 0) {
        toast({
          title: "Matches generated successfully",
          description: `Created ${data.matches.length} new mentor-mentee matches.`,
          variant: "default"
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Error generating matches",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    }
  });
  
  const onSubmit = (data: any) => {
    generateMatchesMutation.mutate(data);
  };
  
  return (
    <>
      <Card className="bg-white shadow rounded-lg overflow-hidden">
        <CardHeader className="px-4 py-5 sm:px-6 flex flex-col sm:flex-row sm:justify-between sm:items-center">
          <div>
            <CardTitle className="text-lg font-medium text-neutral-900">Create New Matches</CardTitle>
            <CardDescription className="mt-1 text-sm text-neutral-500">
              Run the matching algorithm to pair mentors with mentees.
            </CardDescription>
          </div>
          <Button 
            type="button" 
            onClick={form.handleSubmit(onSubmit)}
            disabled={generateMatchesMutation.isPending}
            className="mt-3 sm:mt-0"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Generate Matches
          </Button>
        </CardHeader>
        <CardContent className="border-t border-neutral-200 px-4 py-5 sm:p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                <FormField
                  control={form.control}
                  name="algorithm"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-3">
                      <FormLabel htmlFor="matching-algorithm">Matching Algorithm</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select algorithm" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {algorithmOptions.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-3">
                      <FormLabel htmlFor="priority">Priority</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {priorityOptions.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="mentorLimit"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-3">
                      <FormLabel htmlFor="mentor-limit">Mentees per Mentor (max)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1" 
                          max="5" 
                          {...field}
                          onChange={e => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="sendEmails"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-3 flex flex-row items-start space-x-3 space-y-0 rounded-md">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Send match emails automatically</FormLabel>
                        <FormDescription>
                          Sends email notifications to both mentors and mentees.
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      <MatchingDialog 
        isOpen={showDialog} 
        onClose={() => setShowDialog(false)} 
        matchesGenerated={matchesCount}
      />
    </>
  );
};

export default MatchingSection;
