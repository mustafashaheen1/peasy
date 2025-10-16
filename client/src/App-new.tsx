import React, { useState } from 'react';
import { Switch, Route, Link, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { Button } from "@/components/ui/button";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Landing from "@/pages/landing";
import Jobs from "@/pages/jobs";
import RFPs from "@/pages/rfps";
import Coaches from "@/pages/coaches";
import Connections from "@/pages/connections";
import Register from "@/pages/register";
import Login from "@/pages/login";
import Profiles from "@/pages/profiles";
import Matches from "@/pages/matches";
import Settings from "@/pages/settings";
import AdminJobs from "@/pages/admin-jobs";
import AdminRFPs from "@/pages/admin-rfps";
import SimpleAuth from "@/pages/simple-auth";
import AccountSettings from "@/pages/account-settings";
import AdminDashboard from "@/pages/admin-dashboard";
import UserProfile from "@/pages/user-profile";
import NotFound from "@/pages/not-found";
import Footer from "@/components/Footer";
import { Users, Briefcase, FileText, Home, Menu, X, MessageSquare, Settings2, Shield, LogOut } from 'lucide-react';

function Navigation() {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  
  const baseNavItems = [
    { path: '/coaches', label: 'Growth Partners', icon: Users },
    { path: '/connections', label: 'Connections', icon: MessageSquare },
    { path: '/jobs', label: 'Jobs', icon: Briefcase },
    { path: '/rfps', label: 'RFPs', icon: FileText },
  ];
  
  const isAdmin = user && (user.isAdmin === true || user.email === 'admin@learnandlead.com');
  
  const userNavItems = user ? [
    { path: '/coaches', label: 'Home', icon: Home },
    ...baseNavItems.slice(1), // Skip Growth Partners since Home goes there
    ...(isAdmin ? [{ path: '/admin/dashboard', label: 'Admin', icon: Shield }] : []),
    { path: '/account-settings', label: 'Account', icon: Settings2 },
  ] : [
    { path: '/', label: 'Home', icon: Home },
    ...baseNavItems,
  ];

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-xl sm:text-2xl font-bold text-blue-600">
              Peasy
            </Link>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            {userNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.path;
              
              return (
                <Link key={item.path} href={item.path}>
                  <Button
                    variant={isActive ? "default" : "ghost"}
                    className="flex items-center space-x-2"
                    size="sm"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden lg:inline">{item.label}</span>
                  </Button>
                </Link>
              );
            })}
            {user && (
              <Button
                variant="ghost"
                className="flex items-center space-x-2"
                size="sm"
                onClick={() => logout()}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden lg:inline">Logout</span>
              </Button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-white border-t">
              {userNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.path;
                
                return (
                  <Link key={item.path} href={item.path}>
                    <Button
                      variant={isActive ? "default" : "ghost"}
                      className="w-full justify-start flex items-center space-x-2"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Button>
                  </Link>
                );
              })}
              {user && (
                <Button
                  variant="ghost"
                  className="w-full justify-start flex items-center space-x-2"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    logout();
                  }}
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}

function AppContent() {
  const [location, setLocation] = useLocation();
  const { user, isLoading } = useAuth();
  
  // Show loading while auth is being checked
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }
  
  // Protected routes that require authentication
  const protectedRoutes = ['/coaches', '/connections', '/jobs', '/rfps', '/account-settings', '/profile', '/admin'];
  const isProtectedRoute = protectedRoutes.some(route => location.startsWith(route));
  
  // Redirect to home if trying to access protected route without authentication
  if (isProtectedRoute && !user) {
    setLocation('/');
    return null;
  }
  
  // Public routes that don't require navigation
  const hideNavigation = ['/', '/auth', '/questionnaire', '/register', '/login'].includes(location);
  
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Show modern navigation for all routes except specific public ones */}
      {!hideNavigation && <Navigation />}
      
      <div className="flex-1">
        <Switch>
          {/* Public Routes */}
          <Route path="/" component={Landing} />
          <Route path="/register" component={Register} />
          <Route path="/login" component={Login} />
          <Route path="/auth" component={SimpleAuth} />
          
          {/* Protected Routes - Require Authentication */}
          <Route path="/coaches">
            {user ? <Coaches /> : <Landing />}
          </Route>
          <Route path="/connections">
            {user ? <Connections /> : <Landing />}
          </Route>
          <Route path="/jobs">
            {user ? <Jobs /> : <Landing />}
          </Route>
          <Route path="/rfps">
            {user ? <RFPs /> : <Landing />}
          </Route>
          <Route path="/account-settings">
            {user ? <AccountSettings /> : <Landing />}
          </Route>
          <Route path="/profile/:id">
            {user ? <UserProfile /> : <Landing />}
          </Route>
          
          {/* Admin Routes - Protected */}
          <Route path="/admin/dashboard">
            {user?.isAdmin || user?.email === 'admin@learnandlead.com' ? <AdminDashboard /> : <div>Access Denied</div>}
          </Route>
          <Route path="/admin/profiles">
            {user?.isAdmin ? <Profiles /> : <div>Access Denied</div>}
          </Route>
          <Route path="/admin/matches">
            {user?.isAdmin ? <Matches /> : <div>Access Denied</div>}
          </Route>
          <Route path="/admin/jobs">
            {user?.isAdmin ? <AdminJobs /> : <div>Access Denied</div>}
          </Route>
          <Route path="/admin/rfps">
            {user?.isAdmin ? <AdminRFPs /> : <div>Access Denied</div>}
          </Route>
          <Route path="/admin/settings">
            {user?.isAdmin ? <Settings /> : <div>Access Denied</div>}
          </Route>
          
          <Route component={NotFound} />
        </Switch>
      </div>
      
      {/* Show footer only for authenticated users */}
      {user && !hideNavigation && <Footer />}
      
      <Toaster />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;