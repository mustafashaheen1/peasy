import React, { useEffect } from 'react';
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { LoadingSpinner } from "@/components/ui/loading";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Matches from "@/pages/matches";
import Profiles from "@/pages/profiles";
import Settings from "@/pages/settings";
import Navbar from "@/components/layout/Navbar";
import UserNavbar from "@/components/layout/UserNavbar";
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './lib/protected-route';
import AuthPage from '@/pages/simple-auth';
import QuestionnairePage from '@/pages/questionnaire';

// Create separate components for public pages
const Login = React.lazy(() => import('./pages/auth/login'));
const Register = React.lazy(() => import('./pages/auth/register'));
const RoleQuestionnaire = React.lazy(() => import('./pages/auth/role-questionnaire'));
const Onboarding = React.lazy(() => import('./pages/auth/onboarding-single-page'));
const PublicHome = React.lazy(() => import('./pages/public/home'));

// Test components
const TestCalendly = React.lazy(() => import('./pages/test-calendly'));

// Create separate components for user dashboards
const MentorDashboard = React.lazy(() => import('./pages/mentor/dashboard'));
const MenteeDashboard = React.lazy(() => import('./pages/mentee/dashboard'));
const Resources = React.lazy(() => import('./pages/resources'));
const ChatPage = React.lazy(() => import('./pages/chat-page'));
const Coaches = React.lazy(() => import('./pages/coaches'));

// Admin router with protected routes
function AdminRouter() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect to auth if not authenticated or not an admin
  useEffect(() => {
    if (!isLoading && (!user || !user.isAdmin)) {
      setLocation('/auth');
    }
  }, [user, isLoading, setLocation]);

  // Show loading state
  if (isLoading) {
    return <LoadingSpinner />;
  }

  // If no user or not an admin and not loading, don't render admin routes
  if (!user || !user.isAdmin) {
    return null;
  }

  return (
    <div className="flex flex-col h-screen">
      <Navbar />
      <main className="flex-1 overflow-y-auto bg-neutral-50">
        <React.Suspense fallback={<LoadingSpinner />}>
          <Switch>
            <Route path="/admin" component={Dashboard} />
            <Route path="/admin/matches/:id/view" component={Matches} />
            <Route path="/admin/matches/:id" component={Matches} />
            <Route path="/admin/matches" component={Matches} />
            <Route path="/admin/profiles" component={Profiles} />
            <Route path="/admin/settings" component={Settings} />
            <Route component={NotFound} />
          </Switch>
        </React.Suspense>
      </main>
    </div>
  );
}

// Mentor router with protected routes
function MentorRouter() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect to login if not authenticated or not a mentor
  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        setLocation('/login');
        return;
      }

      if (user.userType !== 'Mentor') {
        // Redirect to appropriate dashboard based on role
        if (user.isAdmin) {
          setLocation('/admin');
        } else if (user.userType === 'Mentee') {
          setLocation('/mentee');
        } else {
          setLocation('/login');
        }
        return;
      }

      // Check if profile is complete
      if (!user.firstName || !user.lastName) {
        setLocation('/onboarding');
      }
    }
  }, [user, isLoading, setLocation]);

  // Show loading state
  if (isLoading) {
    return <LoadingSpinner />;
  }

  // If no user or not a mentor and not loading, don't render mentor routes
  if (!user || user.userType !== 'Mentor') {
    return null;
  }

  return (
    <div className="flex flex-col h-screen">
      <UserNavbar />
      <main className="flex-1 overflow-y-auto bg-neutral-50">
        <React.Suspense fallback={<LoadingSpinner />}>
          <Switch>
            <Route path="/" component={MentorDashboard} />
            <Route path="/mentor" component={MentorDashboard} />
            <Route path="/matches/:id/view" component={Matches} />
            <Route path="/matches/:id" component={Matches} />
            <Route path="/matches" component={Matches} />
            <Route path="/resources" component={Resources} />
            <Route path="/chat/:matchId" component={ChatPage} />
            <Route component={NotFound} />
          </Switch>
        </React.Suspense>
      </main>
    </div>
  );
}

// Mentee router with protected routes
function MenteeRouter() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect to login if not authenticated or not a mentee
  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        setLocation('/login');
        return;
      }

      if (user.userType !== 'Mentee') {
        // Redirect to appropriate dashboard based on role
        if (user.isAdmin) {
          setLocation('/admin');
        } else if (user.userType === 'Mentor') {
          setLocation('/mentor');
        } else {
          setLocation('/login');
        }
        return;
      }

      // Check if profile is complete
      if (!user.firstName || !user.lastName) {
        setLocation('/onboarding');
      }
    }
  }, [user, isLoading, setLocation]);

  // Show loading state
  if (isLoading) {
    return <LoadingSpinner />;
  }

  // If no user or not a mentee and not loading, don't render mentee routes
  if (!user || user.userType !== 'Mentee') {
    return null;
  }

  return (
    <div className="flex flex-col h-screen">
      <UserNavbar />
      <main className="flex-1 overflow-y-auto bg-neutral-50">
        <React.Suspense fallback={<LoadingSpinner />}>
          <Switch>
            <Route path="/" component={MenteeDashboard} />
            <Route path="/mentee" component={MenteeDashboard} />
            <Route path="/matches/:id/view" component={Matches} />
            <Route path="/matches/:id" component={Matches} />
            <Route path="/matches" component={Matches} />
            <Route path="/resources" component={Resources} />
            <Route path="/chat/:matchId" component={ChatPage} />
            <Route component={NotFound} />
          </Switch>
        </React.Suspense>
      </main>
    </div>
  );
}

// Member router with protected routes
function MemberRouter() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect to login if not authenticated or not a member
  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        setLocation('/login');
        return;
      }

      if (user.userType !== 'Member') {
        // Redirect to appropriate dashboard based on role
        if (user.isAdmin) {
          setLocation('/admin');
        } else if (user.userType === 'Mentor') {
          setLocation('/mentor');
        } else if (user.userType === 'Mentee') {
          setLocation('/mentee');
        } else {
          setLocation('/login');
        }
        return;
      }

      // Check if profile is complete
      if (!user.firstName || !user.lastName) {
        setLocation('/onboarding');
      }
    }
  }, [user, isLoading, setLocation]);

  // Show loading state
  if (isLoading) {
    return <LoadingSpinner />;
  }

  // If no user or not a member and not loading, don't render member routes
  if (!user || user.userType !== 'Member') {
    return null;
  }

  return (
    <div className="flex flex-col h-screen">
      <UserNavbar />
      <main className="flex-1 overflow-y-auto bg-neutral-50">
        <React.Suspense fallback={<LoadingSpinner />}>
          <Switch>
            <Route path="/" component={Coaches} />
            <Route path="/coaches" component={Coaches} />
            <Route path="/matches/:id/view" component={Matches} />
            <Route path="/matches/:id" component={Matches} />
            <Route path="/matches" component={Matches} />
            <Route path="/resources" component={Resources} />
            <Route path="/chat/:matchId" component={ChatPage} />
            <Route component={NotFound} />
          </Switch>
        </React.Suspense>
      </main>
    </div>
  );
}

// Public router for unauthenticated users
function PublicRouter() {
  return (
    <React.Suspense fallback={<LoadingSpinner />}>
      <Switch>
        <Route path="/auth" component={AuthPage} />
        <Route path="/login" component={AuthPage} />
        <Route path="/register" component={AuthPage} />
        <Route path="/questionnaire" component={QuestionnairePage} />
        <Route path="/onboarding" component={Onboarding} />
        <Route path="/public" component={PublicHome} />
        <Route path="/" component={PublicHome} />
        <Route component={PublicHome} /> {/* Default route for public router */}
      </Switch>
    </React.Suspense>
  );
}

// Main router that decides which router to show
function Router() {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  // This useEffect handles routing logic after authentication state is known
  useEffect(() => {
    // Skip if still loading
    if (isLoading) return;
    
    // No longer using session storage for redirects
    
    // First, if user is authenticated and at root or on a login/register page, redirect to the appropriate dashboard
    if (user) {
      // UPDATED: Check if we're on the onboarding page AND user already has a complete profile
      // If so, force redirect to the appropriate dashboard to avoid onboarding loop
      if (location.startsWith('/onboarding') && user.firstName && user.lastName) {
        console.log("Detected completed user stuck in onboarding - redirecting to dashboard");
        
        if (user.isAdmin) {
          window.location.replace('/admin');
          return;
        }
        
        if (user.userType === 'Mentor') {
          window.location.replace('/mentor');
          return;
        }
        
        if (user.userType === 'Mentee') {
          window.location.replace('/mentee');
          return;
        }
        
        return;
      }
      
      // Normal case - don't redirect away from onboarding if user needs to complete it
      if (location.startsWith('/onboarding')) {
        return;
      }
      
      if (location === '/' || location === '/login' || location === '/register' || location === '/auth') {
        // For new users who haven't completed onboarding, send them to onboarding
        if ((!user.firstName || !user.lastName) && !user.isAdmin) {
          setLocation('/onboarding');
          return;
        }
        
        // Otherwise, direct to the appropriate dashboard
        if (user.isAdmin) {
          setLocation('/admin');
          return;
        }
        
        if (user.userType === 'Mentor') {
          setLocation('/mentor');
          return;
        }
        
        if (user.userType === 'Mentee') {
          setLocation('/mentee');
          return;
        }
        
        if (user.userType === 'Member') {
          setLocation('/coaches');
          return;
        }
      }
      
      // Let other authenticated user pages process normally
      return;
    }
    
    // Allow public routes for unauthenticated users
    if (location === '/' ||
        location.startsWith('/login') || 
        location.startsWith('/register') || 
        location.startsWith('/questionnaire') ||
        location.startsWith('/onboarding') || 
        location.startsWith('/auth') ||
        location.startsWith('/public')) {
      return;
    }
    
    // For all other routes, if not authenticated, redirect to landing page
    setLocation('/');
  }, [user, isLoading, location, setLocation]);

  // Show loading state
  if (isLoading) {
    return <LoadingSpinner />;
  }

  // Special testing route
  if (location.startsWith('/test-calendly')) {
    return (
      <React.Suspense fallback={<LoadingSpinner />}>
        <TestCalendly />
      </React.Suspense>
    );
  }

  // Public routes are accessible to everyone
  if (location.startsWith('/login') || 
      location.startsWith('/register') || 
      location.startsWith('/questionnaire') ||
      location.startsWith('/onboarding') || 
      location.startsWith('/auth') ||
      location.startsWith('/public')) {
    return <PublicRouter />;
  }
  
  // For non-public routes, user must be authenticated
  if (!user) {
    return <PublicRouter />; // Will redirect to public in the useEffect
  }

  // Once we know the user is authenticated, route based on user type
  if (user.isAdmin) {
    return <AdminRouter />;
  }
  
  if (user.userType === 'Mentor') {
    return <MentorRouter />;
  }
  
  if (user.userType === 'Mentee') {
    return <MenteeRouter />;
  }
  
  if (user.userType === 'Member') {
    return <MemberRouter />;
  }

  // Fallback for any unhandled cases
  return <PublicRouter />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
