import { Stats } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, UserCircle, Calendar, AlertCircle } from "lucide-react";
import { Link } from "wouter";

interface StatCardsProps {
  stats?: Stats;
  isLoading: boolean;
}

const StatCards = ({ stats, isLoading }: StatCardsProps) => {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {/* Total Mentors */}
      <Card className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-primary-light rounded-md p-3">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-neutral-500 truncate">Total Mentors</dt>
                <dd className="text-2xl font-bold text-neutral-900">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : stats?.totalMentors || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-neutral-50 px-4 py-4 sm:px-6">
          <div className="text-sm">
            <Link href="/admin/profiles?tab=mentors" className="font-medium text-primary hover:text-primary-hover">
              View all mentors <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </Card>

      {/* Total Mentees */}
      <Card className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-secondary-light rounded-md p-3">
              <UserCircle className="h-6 w-6 text-secondary" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-neutral-500 truncate">Total Mentees</dt>
                <dd className="text-2xl font-bold text-neutral-900">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : stats?.totalMentees || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-neutral-50 px-4 py-4 sm:px-6">
          <div className="text-sm">
            <Link href="/admin/profiles?tab=mentees" className="font-medium text-primary hover:text-primary-hover">
              View all mentees <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </Card>

      {/* Active Matches */}
      <Card className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-purple-100 rounded-md p-3">
              <Calendar className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-neutral-500 truncate">Active Matches</dt>
                <dd className="text-2xl font-bold text-neutral-900">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : stats?.activeMatches || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-neutral-50 px-4 py-4 sm:px-6">
          <div className="text-sm">
            <Link href="/admin/matches" className="font-medium text-primary hover:text-primary-hover">
              View all matches <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </Card>

      {/* Pending Matches */}
      <Card className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-amber-100 rounded-md p-3">
              <AlertCircle className="h-6 w-6 text-amber-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-neutral-500 truncate">Pending Matches</dt>
                <dd className="text-2xl font-bold text-neutral-900">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : stats?.pendingMatches || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-neutral-50 px-4 py-4 sm:px-6">
          <div className="text-sm">
            <Link href="/admin/matches?status=Pending" className="font-medium text-primary hover:text-primary-hover">
              Process pending <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default StatCards;
