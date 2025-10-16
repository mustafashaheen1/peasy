import { useQuery } from "@tanstack/react-query";
import { MatchWithDetails } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { formatMatchScore } from "@/lib/matching";
import { format } from "date-fns";

const RecentMatches = () => {
  const { data: matches, isLoading } = useQuery<MatchWithDetails[]>({
    queryKey: ["/api/matches"],
  });
  
  // Get most recent matches (up to 5)
  const recentMatches = matches
    ? [...matches].sort((a, b) => {
        // Sort by creation date (newest first)
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date();
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date();
        return dateB.getTime() - dateA.getTime();
      }).slice(0, 5)
    : [];
  
  return (
    <div>
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h2 className="text-lg font-medium text-neutral-900">Recent Matches</h2>
          <p className="mt-1 text-sm text-neutral-500">View and manage recently created mentor-mentee pairs.</p>
        </div>
        <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <Button variant="default">
            Export matches
          </Button>
        </div>
      </div>
      <div className="mt-4 flex flex-col">
        <div className="-my-2 -mx-4 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table className="min-w-full divide-y divide-neutral-300">
                <thead className="bg-neutral-50">
                  <tr>
                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-neutral-900 sm:pl-6">Mentor</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Mentee</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Match Score</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Status</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Created</th>
                    <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {isLoading ? (
                    // Loading skeleton
                    Array(3).fill(0).map((_, index) => (
                      <tr key={`skeleton-${index}`}>
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                          <div className="flex items-center">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="ml-4">
                              <Skeleton className="h-4 w-24" />
                              <Skeleton className="h-4 w-32 mt-1" />
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <div className="flex items-center">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="ml-4">
                              <Skeleton className="h-4 w-24" />
                              <Skeleton className="h-4 w-32 mt-1" />
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <Skeleton className="h-4 w-16" />
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <Skeleton className="h-4 w-24" />
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-right">
                          <Skeleton className="h-4 w-16 ml-auto" />
                        </td>
                      </tr>
                    ))
                  ) : recentMatches.length > 0 ? (
                    recentMatches.map((match) => (
                      <tr key={match.id}>
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                          <div className="flex items-center">
                            <div className="h-10 w-10 flex-shrink-0 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600">
                              {match.mentor.firstName.charAt(0)}{match.mentor.lastName.charAt(0)}
                            </div>
                            <div className="ml-4">
                              <div className="font-medium text-neutral-900">
                                {match.mentor.firstName} {match.mentor.lastName}
                              </div>
                              <div className="text-neutral-500">{match.mentor.role}</div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-500">
                          <div className="flex items-center">
                            <div className="h-10 w-10 flex-shrink-0 bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600">
                              {match.mentee.firstName.charAt(0)}{match.mentee.lastName.charAt(0)}
                            </div>
                            <div className="ml-4">
                              <div className="font-medium text-neutral-900">
                                {match.mentee.firstName} {match.mentee.lastName}
                              </div>
                              <div className="text-neutral-500">{match.mentee.role}</div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <div className="flex items-center">
                            <div className="w-16 bg-neutral-200 rounded-full h-2.5">
                              <div 
                                className="bg-primary h-2.5 rounded-full" 
                                style={{ width: `${match.matchScore}%` }}
                              ></div>
                            </div>
                            <span className="ml-2 text-neutral-900 font-medium">
                              {formatMatchScore(match.matchScore)}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <span 
                            className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                              match.status === 'Active' 
                                ? 'bg-green-100 text-green-800' 
                                : match.status === 'Pending' 
                                ? 'bg-yellow-100 text-yellow-800' 
                                : 'bg-neutral-100 text-neutral-800'
                            }`}
                          >
                            {match.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-500">
                          {match.createdAt ? format(new Date(match.createdAt), 'MMM d, yyyy') : 'N/A'}
                        </td>
                        <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                          <Link href={`/admin/matches/${match.id}`} className="text-primary hover:text-primary-hover mr-4">
                            Edit
                          </Link>
                          <Link href={`/admin/matches/${match.id}/view`} className="text-neutral-500 hover:text-neutral-800">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-neutral-500">
                        No matches found. Generate new matches to get started.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecentMatches;
