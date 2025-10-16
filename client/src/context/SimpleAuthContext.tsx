import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'wouter';

interface User {
  id: number;
  email: string;
  userType: string;
  firstName?: string;
  lastName?: string;
  isAdmin?: boolean;
  mentorId?: number | null;
  menteeId?: number | null;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  register: (email: string, password: string, userType: string) => Promise<User>;
  refreshUser: () => Promise<User | null>;
  updateUserProfile: (firstName: string, lastName: string) => Promise<void>;
  loginMutation: {
    mutateAsync: (credentials: { username: string; password: string }) => Promise<User>;
    isPending: boolean;
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [, setLocation] = useLocation();

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/me', {
        method: 'GET',
        credentials: 'include',
      });
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else if (response.status === 401) {
        // User is not authenticated, which is expected for first load
        setUser(null);
      } else {
        console.error('Unexpected auth response:', response.status);
        setUser(null);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<User> => {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username: email, password }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }
    
    const user = await response.json();
    setUser(user);
    return user;
  };

  const logout = async (): Promise<void> => {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    setUser(null);
    setLocation('/auth');
  };

  const register = async (email: string, password: string, userType: string): Promise<User> => {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password, userType }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Registration failed');
    }
    
    const user = await response.json();
    setUser(user);
    return user;
  };

  const refreshUser = async (): Promise<User | null> => {
    return await checkAuth();
  };

  const updateUserProfile = async (firstName: string, lastName: string): Promise<void> => {
    if (!user) return;
    
    const response = await fetch(`/api/users/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ firstName, lastName }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to update profile');
    }
    
    setUser({
      ...user,
      firstName,
      lastName
    });
  };

  const loginMutation = {
    mutateAsync: async (credentials: { username: string; password: string }) => {
      return await login(credentials.username, credentials.password);
    },
    isPending: false
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoading, 
      login, 
      logout, 
      register, 
      refreshUser,
      updateUserProfile,
      loginMutation
    }}>
      {children}
    </AuthContext.Provider>
  );
}