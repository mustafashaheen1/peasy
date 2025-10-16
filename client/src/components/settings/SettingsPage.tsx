import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader } from "@/components/ui/card";
import EmailTemplates from "./EmailTemplates";
import { UpdateAdminPassword } from "@/components/admin/UpdateAdminPassword";
import { CreateAdminUser } from "@/components/admin/CreateAdminUser";
import { useAuth } from "@/context/AuthContext";

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState("email-templates");
  const { user } = useAuth();
  const isAdmin = user?.isAdmin;

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-5 sm:px-6">
        <h1 className="text-2xl font-bold text-neutral-900">Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">Manage application settings and configurations.</p>
      </div>

      <div className="px-4 sm:px-6">
        <Card>
          <Tabs defaultValue="email-templates" onValueChange={setActiveTab} className="w-full">
            <CardHeader className="px-6 border-b border-neutral-200">
              <TabsList className="h-10 bg-transparent mb-0">
                <TabsTrigger
                  value="email-templates"
                  className="data-[state=active]:border-primary data-[state=active]:high-contrast-text h-10 border-b-2 border-transparent px-4 text-sm font-medium text-neutral-700"
                >
                  Email Templates
                </TabsTrigger>
                <TabsTrigger
                  value="scheduling"
                  className="data-[state=active]:border-primary data-[state=active]:high-contrast-text h-10 border-b-2 border-transparent px-4 text-sm font-medium text-neutral-700"
                >
                  Scheduling System
                </TabsTrigger>
                <TabsTrigger
                  value="database"
                  className="data-[state=active]:border-primary data-[state=active]:high-contrast-text h-10 border-b-2 border-transparent px-4 text-sm font-medium text-neutral-700"
                >
                  Database
                </TabsTrigger>
                {isAdmin && (
                  <TabsTrigger
                    value="admin-settings"
                    className="data-[state=active]:border-primary data-[state=active]:high-contrast-text h-10 border-b-2 border-transparent px-4 text-sm font-medium text-neutral-700"
                  >
                    Admin Settings
                  </TabsTrigger>
                )}
              </TabsList>
            </CardHeader>

            <TabsContent value="email-templates" className="p-6">
              <EmailTemplates />
            </TabsContent>
            
            <TabsContent value="scheduling" className="p-6">
              <div className="flex flex-col space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-neutral-900 mb-2">Custom Scheduling System</h3>
                  <p className="text-sm text-neutral-500">
                    Peasy uses a built-in scheduling system to coordinate meetings between coaching partners.
                    This system allows coaches to set their availability and learners to book appointments directly within the platform.
                  </p>
                </div>
                
                <div className="bg-blue-50 p-4 rounded-md">
                  <h4 className="text-sm font-medium text-blue-800 mb-2">Features of the Peasy Scheduling System:</h4>
                  <ul className="list-disc list-inside text-sm text-blue-700 space-y-2">
                    <li>Coaches can set recurring biweekly availability</li>
                    <li>Learners can view available time slots and book meetings</li>
                    <li>Automated email notifications for both parties</li>
                    <li>Meeting reminders sent automatically</li>
                    <li>Phone number exchange for easier communication</li>
                    <li>Ability to add meeting notes and discussion topics</li>
                  </ul>
                </div>
                
                <div className="bg-green-50 p-4 rounded-md">
                  <h4 className="text-sm font-medium text-green-800 mb-2">Benefits of our built-in scheduling:</h4>
                  <ul className="list-disc list-inside text-sm text-green-700 space-y-2">
                    <li>No third-party accounts required</li>
                    <li>Complete data privacy and security</li>
                    <li>Seamless integration with the matching system</li>
                    <li>Customized for natural growth relationships</li>
                    <li>Full control over the scheduling experience</li>
                  </ul>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="database" className="p-6">
              <div className="flex flex-col space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-neutral-900 mb-2">PostgreSQL Database</h3>
                  <p className="text-sm text-neutral-500">
                    Peasy uses a PostgreSQL database to securely store all application data.
                    This provides robust data management, security, and reliability.
                  </p>
                </div>
                
                <div className="bg-neutral-50 p-6 rounded-md">
                  <h4 className="text-base font-medium text-neutral-800 mb-4">Database Tables</h4>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-4 border border-neutral-200 rounded-md bg-white">
                      <div>
                        <p className="font-medium text-neutral-900">Users</p>
                        <p className="text-sm text-neutral-500">Authentication and user account data</p>
                      </div>
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                        Active
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-4 border border-neutral-200 rounded-md bg-white">
                      <div>
                        <p className="font-medium text-neutral-900">Coaches</p>
                        <p className="text-sm text-neutral-500">Coach profiles and availability</p>
                      </div>
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                        Active
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-4 border border-neutral-200 rounded-md bg-white">
                      <div>
                        <p className="font-medium text-neutral-900">Learners</p>
                        <p className="text-sm text-neutral-500">Learner profiles and preferences</p>
                      </div>
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                        Active
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-4 border border-neutral-200 rounded-md bg-white">
                      <div>
                        <p className="font-medium text-neutral-900">Matches</p>
                        <p className="text-sm text-neutral-500">Peer coaching partnership data</p>
                      </div>
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                        Active
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-4 border border-neutral-200 rounded-md bg-white">
                      <div>
                        <p className="font-medium text-neutral-900">Scheduled Meetings</p>
                        <p className="text-sm text-neutral-500">Meeting scheduling and availability</p>
                      </div>
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                        Active
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-4 border border-neutral-200 rounded-md bg-white">
                      <div>
                        <p className="font-medium text-neutral-900">Chat Messages</p>
                        <p className="text-sm text-neutral-500">Secure communication between coaching partners</p>
                      </div>
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                        Active
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            {isAdmin && (
              <TabsContent value="admin-settings" className="p-6">
                <div className="flex flex-col space-y-8">
                  <div>
                    <h3 className="text-lg font-medium text-neutral-900 mb-2">Admin Settings</h3>
                    <p className="text-sm text-neutral-500">
                      Manage administrator accounts and security settings.
                    </p>
                  </div>
                  
                  <div className="grid gap-8 md:grid-cols-2">
                    <UpdateAdminPassword />
                    <CreateAdminUser />
                  </div>
                </div>
              </TabsContent>
            )}
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default SettingsPage;
