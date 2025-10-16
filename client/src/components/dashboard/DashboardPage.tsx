import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Stats } from "@shared/schema";
import StatCards from "./StatCards";
import MatchingSection from "./MatchingSection";
import RecentMatches from "./RecentMatches";
import MentorForm from "@/components/mentors/MentorForm";
import MenteeForm from "@/components/mentees/MenteeForm";
import { useToast } from "@/hooks/use-toast";

const DashboardPage = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: stats, isLoading, error } = useQuery<Stats>({
    queryKey: ["/api/stats"],
  });

  useEffect(() => {
    if (error) {
      toast({
        variant: "destructive",
        title: "Error fetching stats",
        description: "There was a problem loading the dashboard statistics."
      });
    }
  }, [error, toast]);

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="px-4 py-5 sm:px-6">
        <h1 className="text-2xl font-bold text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-500">Overview of your peer coaching program.</p>
      </div>

      {/* Stat Cards */}
      <div className="mt-2">
        <StatCards isLoading={isLoading} stats={stats} />
      </div>

      {/* Matching Section */}
      <div className="mt-8 px-4 sm:px-6">
        <MatchingSection 
          onMatchesGenerated={() => {
            // Refetch statistics and matches when new matches are generated
            queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
            queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
          }}
        />
      </div>

      {/* Recent Matches */}
      <div className="mt-8 px-4 sm:px-6">
        <RecentMatches />
      </div>

      {/* Profile Creation Section */}
      <div className="mt-8 px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <MentorForm 
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
              queryClient.invalidateQueries({ queryKey: ["/api/mentors"] });
            }}
          />
          <MenteeForm 
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
              queryClient.invalidateQueries({ queryKey: ["/api/mentees"] });
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
