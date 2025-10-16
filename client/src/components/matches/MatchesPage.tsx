import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MatchWithDetails } from "@shared/schema";
import MatchTable from "./MatchTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Download } from "lucide-react";

const MatchesPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const { data: matches, isLoading, error } = useQuery<MatchWithDetails[]>({
    queryKey: ["/api/matches"],
  });

  // Apply filters
  const filteredMatches = matches?.filter((match) => {
    const matchesSearch = 
      searchTerm === "" ||
      match.mentor.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      match.mentor.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      match.mentee.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      match.mentee.lastName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "All" || match.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-5 sm:px-6">
        <h1 className="text-2xl font-bold text-neutral-900">Mentor-Mentee Matches</h1>
        <p className="mt-1 text-sm text-neutral-500">View and manage all mentor-mentee pairings.</p>
      </div>

      <div className="px-4 sm:px-6">
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-4 py-5 sm:p-6">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 sm:space-x-4 mb-5">
              <div className="relative flex-1 max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  type="text"
                  placeholder="Search matches..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex items-center space-x-4">
                <div className="w-40">
                  <Select
                    value={statusFilter}
                    onValueChange={setStatusFilter}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Statuses</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button variant="outline" className="flex items-center">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>

            {/* Match Table */}
            <MatchTable 
              matches={filteredMatches || []}
              isLoading={isLoading}
              error={error ? "Failed to load matches" : undefined}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MatchesPage;
