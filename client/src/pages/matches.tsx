import { useParams, useLocation } from "wouter";
import MatchesPage from "@/components/matches/MatchesPage";
import MatchDetails from "@/components/matches/MatchDetails";

export default function Matches() {
  const params = useParams();
  const [location] = useLocation();
  const matchId = params.id ? parseInt(params.id) : undefined;

  // Check if this is a view or edit route
  const isViewRoute = location.includes('/view');
  
  if (matchId) {
    return <MatchDetails matchId={matchId} viewOnly={isViewRoute} />;
  }

  return <MatchesPage />;
}
