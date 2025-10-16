import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MentorList from "./MentorList";
import MenteeList from "./MenteeList";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import MentorForm from "@/components/mentors/MentorForm";
import MenteeForm from "@/components/mentees/MenteeForm";
import { useQueryClient } from "@tanstack/react-query";

const ProfilesPage = () => {
  const [activeTab, setActiveTab] = useState("mentors");
  const [showMentorForm, setShowMentorForm] = useState(false);
  const [showMenteeForm, setShowMenteeForm] = useState(false);
  const queryClient = useQueryClient();

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  const handleAddMentorSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/mentors"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    setShowMentorForm(false);
  };

  const handleAddMenteeSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/mentees"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    setShowMenteeForm(false);
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-5 sm:px-6 flex flex-col sm:flex-row justify-between items-start sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Profiles</h1>
          <p className="mt-1 text-sm text-neutral-500">Manage mentor and mentee profiles.</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Button 
            onClick={() => activeTab === "mentors" ? setShowMentorForm(true) : setShowMenteeForm(true)}
            className="flex items-center"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Add {activeTab === "mentors" ? "Mentor" : "Mentee"}
          </Button>
        </div>
      </div>

      <div className="px-4 sm:px-6">
        <Tabs defaultValue="mentors" onValueChange={handleTabChange}>
          <div className="border-b border-neutral-200">
            <TabsList className="h-10 bg-transparent">
              <TabsTrigger
                value="mentors"
                className="data-[state=active]:border-primary data-[state=active]:high-contrast-text h-10 border-b-2 border-transparent px-4 text-sm font-medium text-neutral-700"
              >
                Mentors
              </TabsTrigger>
              <TabsTrigger
                value="mentees"
                className="data-[state=active]:border-primary data-[state=active]:high-contrast-text h-10 border-b-2 border-transparent px-4 text-sm font-medium text-neutral-700"
              >
                Mentees
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="mentors" className="pt-4">
            <MentorList />
          </TabsContent>
          <TabsContent value="mentees" className="pt-4">
            <MenteeList />
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Mentor Dialog */}
      <Dialog open={showMentorForm} onOpenChange={setShowMentorForm}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Add New Mentor</DialogTitle>
          </DialogHeader>
          <MentorForm onSuccess={handleAddMentorSuccess} />
        </DialogContent>
      </Dialog>

      {/* Add Mentee Dialog */}
      <Dialog open={showMenteeForm} onOpenChange={setShowMenteeForm}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Add New Mentee</DialogTitle>
          </DialogHeader>
          <MenteeForm onSuccess={handleAddMenteeSuccess} />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProfilesPage;
