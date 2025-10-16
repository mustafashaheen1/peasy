import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useLocation, useSearch } from "wouter";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";

// Define the login schema - import this from shared schema if possible
// However, we're defining it here directly for simplicity
const loginSchema = z.object({
  email: z.string().min(3, { message: "Email is required" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

// Define the login form type
type LoginForm = {
  email: string;
  password: string;
};

export default function Login() {
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const { login } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const isAdminLogin = searchParams.includes('admin=true');

  // Pre-fill admin email if coming from admin link
  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: isAdminLogin ? "admin@learnandlead.com" : "",
      password: "",
    },
  });
  
  // Add a hint if it's an admin login
  useEffect(() => {
    if (isAdminLogin) {
      toast({
        title: "Admin Login",
        description: "Use admin credentials to access the admin dashboard",
      });
    }
  }, [isAdminLogin, toast]);

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    
    try {
      const user = await login(data.email, data.password);
      toast({
        title: "Login successful",
        description: "Welcome back to MentorMatch!",
      });
      
      // Redirect user based on their role
      if (user.isAdmin) {
        setLocation("/admin");
      } else if (user.userType === "Mentor") {
        setLocation("/mentor");
      } else if (user.userType === "Mentee") {
        setLocation("/mentee");
      } else {
        setLocation("/");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: error instanceof Error ? error.message : "Invalid email or password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <svg className="h-12 w-12 text-primary" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 14L8.5 17.5M12 14L15.5 17.5M12 14V21M18 9.5L21 12M18 9.5L15 12M18 9.5V3M6 9.5L3 12M6 9.5L9 12M6 9.5V3M12 3L18 9.5L12 14L6 9.5L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <CardTitle className="text-2xl text-center font-bold">Welcome back</CardTitle>
          <CardDescription className="text-center">
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="your.email@example.com" 
                        {...field} 
                        autoComplete="email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="••••••••" 
                        {...field} 
                        autoComplete="current-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                className="w-full mt-4" 
                disabled={isLoading}
              >
                {isLoading ? "Logging in..." : "Login"}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-2">
          <div className="text-sm text-center text-gray-500">
            Don't have an account?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Sign up
            </Link>
          </div>
          <div className="text-sm text-center">
            <Link href="/public" className="font-medium text-gray-500 hover:text-gray-900">
              Back to home
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}