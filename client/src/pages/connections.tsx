import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Users, 
  MessageCircle, 
  Check, 
  X, 
  UserMinus, 
  Lightbulb,
  Clock,
  CheckCircle2,
  XCircle,
  Flag
} from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/context/AuthContext';
import ChatBox from '@/components/chat/ChatBox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ConnectionWithProfiles {
  id: number;
  requesterId: number;
  recipientId: number;
  status: 'Pending' | 'Connected' | 'Declined';
  message?: string;
  createdAt: string;
  requester: {
    id: number;
    userId: number;
    currentRole: string;
    organization?: string;
    photoUrl?: string;
    user: {
      id: number;
      firstName?: string;
      lastName?: string;
      email: string;
    };
  };
  recipient: {
    id: number;
    userId: number;
    currentRole: string;
    organization?: string;
    photoUrl?: string;
    user: {
      id: number;
      firstName?: string;
      lastName?: string;
      email: string;
    };
  };
}

export default function Connections() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedConnection, setSelectedConnection] = useState<number | null>(null);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  const { data: connections, isLoading } = useQuery<ConnectionWithProfiles[]>({
    queryKey: ['/api/connections'],
    enabled: !!user,
  });

  const updateConnectionMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: 'Connected' | 'Declined' }) => {
      return apiRequest(`/api/connections/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/connections'] });
    }
  });

  const unmatchMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/connections/${id}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/connections'] });
      setSelectedConnection(null);
      toast({
        title: "Connection removed",
        description: "You've successfully unmatched from this growth partner.",
      });
    }
  });

  const reportMutation = useMutation({
    mutationFn: async ({ connectionId, reportedUserId, reason, details }: { 
      connectionId: number; 
      reportedUserId: number; 
      reason: string; 
      details: string; 
    }) => {
      return apiRequest('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ connectionId, reportedUserId, reason, details })
      });
    },
    onSuccess: () => {
      setReportDialogOpen(false);
      setReportReason('');
      setReportDetails('');
      toast({
        title: "Report submitted",
        description: "Thank you for helping keep our community safe. We'll review your report.",
      });
    }
  });

  const handleAccept = (id: number) => {
    updateConnectionMutation.mutate({ id, status: 'Connected' });
    toast({
      title: "Connection accepted! 🎉",
      description: "You can now start chatting and growing together!",
    });
  };

  const handleDecline = (id: number) => {
    updateConnectionMutation.mutate({ id, status: 'Declined' });
    toast({
      title: "Request declined",
      description: "The connection request has been declined.",
    });
  };

  const handleUnmatch = (id: number) => {
    unmatchMutation.mutate(id);
  };

  const handleReport = (connection: ConnectionWithProfiles) => {
    if (!user) return;
    
    const reportedUserId = connection.requesterId === user.id 
      ? connection.recipientId 
      : connection.requesterId;
    
    reportMutation.mutate({
      connectionId: connection.id,
      reportedUserId,
      reason: reportReason,
      details: reportDetails
    });
  };

  const getOtherProfile = (connection: ConnectionWithProfiles) => {
    return connection.requesterId === user?.id 
      ? connection.recipient 
      : connection.requester;
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?';
  };

  const pendingConnections = connections?.filter(c => 
    c.status === 'Pending' && c.recipientId === user?.id
  ) || [];

  const sentRequests = connections?.filter(c => 
    c.status === 'Pending' && c.requesterId === user?.id
  ) || [];

  const activeConnections = connections?.filter(c => 
    c.status === 'Connected'
  ) || [];

  // Total pending includes both received and sent requests
  const totalPending = pendingConnections.length + sentRequests.length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Loading your connections... 🌿</div>
      </div>
    );
  }

  const selectedConn = activeConnections.find(c => c.id === selectedConnection);
  const selectedProfile = selectedConn ? getOtherProfile(selectedConn) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Your Growth Connections</h1>
          <p className="text-gray-600 mt-2">Nurture your professional relationships and grow together 🌱</p>
        </div>

        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active">
              Active ({activeConnections.length})
            </TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({totalPending})
            </TabsTrigger>
            <TabsTrigger value="guidance">
              Peer Mentoring Tips
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-6">
            {selectedConnection ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={selectedProfile?.photoUrl || undefined} />
                      <AvatarFallback className="bg-emerald-500 text-white">
                        {getInitials(selectedProfile?.user.firstName, selectedProfile?.user.lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold">
                        {selectedProfile?.user.firstName} {selectedProfile?.user.lastName}
                      </h3>
                      <p className="text-sm text-gray-600">{selectedProfile?.currentRole}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Flag className="w-4 h-4 mr-2" />
                          Report
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Report Connection</DialogTitle>
                          <DialogDescription>
                            If this connection violates our community guidelines, please let us know.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="reason">Reason for report</Label>
                            <Textarea
                              id="reason"
                              placeholder="Please select a reason..."
                              value={reportReason}
                              onChange={(e) => setReportReason(e.target.value)}
                              className="mt-2"
                            />
                          </div>
                          <div>
                            <Label htmlFor="details">Additional details (optional)</Label>
                            <Textarea
                              id="details"
                              placeholder="Provide more context about this report..."
                              value={reportDetails}
                              onChange={(e) => setReportDetails(e.target.value)}
                              className="mt-2"
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button 
                            onClick={() => {
                              const connection = connections?.find(c => c.id === selectedConnection);
                              if (connection) handleReport(connection);
                            }}
                            disabled={!reportReason.trim()}
                          >
                            Submit Report
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <UserMinus className="w-4 h-4 mr-2" />
                          Unmatch
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove this connection?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will end your growth partnership with {selectedProfile?.user.firstName}. 
                            You can always reconnect later if you wish.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleUnmatch(selectedConnection)}>
                            Yes, unmatch
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <Button variant="outline" size="sm" onClick={() => setSelectedConnection(null)}>
                      Back to Connections
                    </Button>
                  </div>
                </div>
                <ChatBox 
                  matchId={selectedConnection} 
                  matchName={`${selectedProfile?.user.firstName} ${selectedProfile?.user.lastName}`}
                  matchPhotoUrl={selectedProfile?.photoUrl}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeConnections.map((connection) => {
                  const profile = getOtherProfile(connection);
                  return (
                    <Card key={connection.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-center space-x-4">
                          <Avatar className="h-14 w-14">
                            <AvatarImage src={profile.photoUrl || undefined} />
                            <AvatarFallback className="bg-emerald-500 text-white">
                              {getInitials(profile.user.firstName, profile.user.lastName)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <CardTitle className="text-lg">
                              {profile.user.firstName} {profile.user.lastName}
                            </CardTitle>
                            <CardDescription>{profile.currentRole}</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <Button 
                          onClick={() => setSelectedConnection(connection.id)}
                          className="w-full"
                          data-testid={`chat-button-${connection.id}`}
                        >
                          <MessageCircle className="w-4 h-4 mr-2" />
                          Open Chat
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
                {activeConnections.length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <Users className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No active connections yet</h3>
                    <p className="text-gray-500">Accept pending requests or find new growth partners to get started!</p>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="pending" className="space-y-6">
            {pendingConnections.length > 0 && (
              <div>
                <h3 className="font-semibold text-lg mb-4">Requests for You</h3>
                <div className="grid grid-cols-1 gap-4">
                  {pendingConnections.map((connection) => {
                    const profile = getOtherProfile(connection);
                    return (
                      <Card key={connection.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-4">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={profile.photoUrl || undefined} />
                                <AvatarFallback className="bg-blue-500 text-white">
                                  {getInitials(profile.user.firstName, profile.user.lastName)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="font-semibold">
                                  {profile.user.firstName} {profile.user.lastName}
                                </h4>
                                <p className="text-sm text-gray-600">{profile.currentRole}</p>
                                {profile.organization && (
                                  <p className="text-sm text-gray-500">{profile.organization}</p>
                                )}
                                {connection.message && (
                                  <p className="text-sm text-gray-700 mt-2 italic">"{connection.message}"</p>
                                )}
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <Button 
                                onClick={() => handleAccept(connection.id)}
                                size="sm"
                                data-testid={`accept-connection-${connection.id}`}
                              >
                                <Check className="w-4 h-4 mr-1" />
                                Accept
                              </Button>
                              <Button 
                                onClick={() => handleDecline(connection.id)}
                                variant="outline"
                                size="sm"
                                data-testid={`decline-connection-${connection.id}`}
                              >
                                <X className="w-4 h-4 mr-1" />
                                Decline
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {sentRequests.length > 0 && (
              <div>
                <h3 className="font-semibold text-lg mb-4">Requests You Sent</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sentRequests.map((connection) => {
                    const profile = getOtherProfile(connection);
                    return (
                      <Card key={connection.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-center space-x-4">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={profile.photoUrl || undefined} />
                              <AvatarFallback className="bg-gray-400 text-white">
                                {getInitials(profile.user.firstName, profile.user.lastName)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <h4 className="font-medium">
                                {profile.user.firstName} {profile.user.lastName}
                              </h4>
                              <p className="text-sm text-gray-600">{profile.currentRole}</p>
                            </div>
                            <Badge variant="outline">
                              <Clock className="w-3 h-3 mr-1" />
                              Pending
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {pendingConnections.length === 0 && sentRequests.length === 0 && (
              <div className="text-center py-12">
                <CheckCircle2 className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">All caught up!</h3>
                <p className="text-gray-500">No pending connection requests right now.</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="guidance" className="space-y-4">
            <Alert className="border-emerald-200 bg-emerald-50">
              <Lightbulb className="h-5 w-5 text-emerald-600" />
              <AlertTitle className="text-emerald-900">Peer Mentoring: A Two-Way Street</AlertTitle>
              <AlertDescription className="text-emerald-800">
                The best growth partnerships are collaborative! Both people bring unique experiences and perspectives to share.
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Tips for Meaningful Conversations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold text-emerald-700 mb-2">🌱 Start with Getting to Know Each Other</h4>
                  <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                    <li>Share your current role and what excites you about your work</li>
                    <li>Talk about your professional goals and what you hope to learn</li>
                    <li>Discuss areas where you feel confident and where you'd like to grow</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold text-emerald-700 mb-2">💡 Share Knowledge & Experiences</h4>
                  <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                    <li>Talk about challenges you've overcome and lessons learned</li>
                    <li>Share resources, articles, or tools that have helped you</li>
                    <li>Be open about mistakes and what they taught you</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold text-emerald-700 mb-2">🎯 Set Goals Together</h4>
                  <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                    <li>Decide on a regular check-in schedule that works for both of you</li>
                    <li>Define what success looks like for your partnership</li>
                    <li>Celebrate wins and progress, no matter how small</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold text-emerald-700 mb-2">🤝 Build Trust & Support</h4>
                  <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                    <li>Listen actively and ask thoughtful questions</li>
                    <li>Respect confidentiality and create a safe space</li>
                    <li>Be honest and constructive with feedback</li>
                    <li>Show up consistently and honor your commitments</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold text-emerald-700 mb-2">🔄 When It's Time to Move On</h4>
                  <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                    <li>It's okay if the connection has run its course - growth partnerships can be seasonal!</li>
                    <li>Use the unmatch feature respectfully when you've both benefited and are ready to move on</li>
                    <li>Part ways with gratitude for what you've learned together</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Alert>
              <MessageCircle className="h-5 w-5" />
              <AlertTitle>Need Help Getting Started?</AlertTitle>
              <AlertDescription>
                Try this opening: "Hi! I'm excited to connect. I'd love to hear about your journey in [their role] 
                and share what I've been working on in [your area]. What's been your biggest win lately?"
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
