import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Mentor } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { deleteMentorFromSheets } from "@/lib/database";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, MoreHorizontal, Calendar, Trash, Edit } from "lucide-react";
import MentorForm from "../mentors/MentorForm";

const MentorList = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [editingMentor, setEditingMentor] = useState<Mentor | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [selectedMentorId, setSelectedMentorId] = useState<number | null>(null);

  const { data: mentors, isLoading } = useQuery<Mentor[]>({
    queryKey: ["/api/mentors"],
  });

  const deleteMentorMutation = useMutation({
    mutationFn: deleteMentorFromSheets,
    onSuccess: () => {
      toast({
        title: "Coach deleted",
        description: "The coach profile has been deleted successfully."
      });
      queryClient.invalidateQueries({ queryKey: ["/api/mentors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: (error) => {
      toast({
        title: "Error deleting coach",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    }
  });

  const filteredMentors = mentors?.filter((mentor) => {
    const fullName = `${mentor.firstName} ${mentor.lastName}`.toLowerCase();
    const searchLower = searchTerm.toLowerCase();
    
    return fullName.includes(searchLower) || 
           mentor.email.toLowerCase().includes(searchLower) ||
           mentor.role.toLowerCase().includes(searchLower);
  });

  const handleEditClick = (mentor: Mentor) => {
    setEditingMentor(mentor);
  };

  const handleDeleteClick = (id: number) => {
    setSelectedMentorId(id);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (selectedMentorId) {
      deleteMentorMutation.mutate(selectedMentorId);
      setDeleteConfirmOpen(false);
    }
  };

  const handleEditSuccess = () => {
    setEditingMentor(null);
    queryClient.invalidateQueries({ queryKey: ["/api/mentors"] });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6">
        <div className="relative w-full sm:max-w-xs mb-4 sm:mb-0">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <Input
            type="text"
            placeholder="Search coaches..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
        {isLoading ? (
          // Loading skeletons
          Array(6).fill(0).map((_, index) => (
            <Card key={`skeleton-${index}`} className="p-4">
              <div className="flex items-center mb-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="ml-4 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <div className="space-y-3">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-full" />
                <div className="flex flex-wrap gap-2 mt-3">
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              </div>
            </Card>
          ))
        ) : filteredMentors && filteredMentors.length > 0 ? (
          filteredMentors.map((mentor) => (
            <Card key={mentor.id} className="p-3 md:p-4 relative hover:shadow-md transition-shadow">
              <div className="absolute top-2 right-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <span className="sr-only">Open menu</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleEditClick(mentor)}>
                      <Edit className="mr-2 h-4 w-4" />
                      <span>Edit Profile</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDeleteClick(mentor.id)}>
                      <Trash className="mr-2 h-4 w-4" />
                      <span>Delete Profile</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex items-center mb-3 md:mb-4">
                <div className="h-10 w-10 md:h-12 md:w-12 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600 text-sm md:text-lg">
                  {mentor.firstName.charAt(0)}{mentor.lastName.charAt(0)}
                </div>
                <div className="ml-3 md:ml-4 min-w-0 flex-1">
                  <h3 className="font-semibold text-neutral-900 text-sm md:text-base truncate">{mentor.firstName} {mentor.lastName}</h3>
                  <p className="text-xs md:text-sm text-neutral-500 truncate">{mentor.role}</p>
                </div>
              </div>

              <div className="mb-3 space-y-1">
                <p className="text-xs md:text-sm text-neutral-600 truncate">{mentor.email}</p>
                <p className="text-xs md:text-sm text-neutral-700 font-medium">Max Learners: {mentor.maxMentees}</p>
                {mentor.personalCalendarLink && (
                  <a 
                    href={mentor.personalCalendarLink} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-xs md:text-sm text-primary hover:underline flex items-center"
                  >
                    <Calendar className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                    View Calendar
                  </a>
                )}
              </div>

              <div className="mt-3">
                <p className="text-xs md:text-sm font-medium text-neutral-700 mb-2">Areas of Expertise:</p>
                <div className="flex flex-wrap gap-1 md:gap-2">
                  {mentor.expertise.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-xs px-2 py-1">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>
          ))
        ) : (
          <div className="col-span-full text-center py-8 text-neutral-500">
            <p>No coaches found. Add coaches to get started.</p>
          </div>
        )}
      </div>

      {/* Edit Mentor Dialog */}
      <Dialog open={editingMentor !== null} onOpenChange={(open) => !open && setEditingMentor(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Edit Coach Profile</DialogTitle>
          </DialogHeader>
          {editingMentor && (
            <MentorForm 
              onSuccess={handleEditSuccess} 
              initialData={editingMentor} 
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this mentor profile. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MentorList;
