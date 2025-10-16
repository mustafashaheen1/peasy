import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shield, Users, MessageSquare, Flag, Ban, Key, MessageCircle } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import type { FeedbackWithUser } from '@shared/schema';

interface User {
  id: number;
  email: string;
  firstName?: string;
  lastName?: string;
  isAdmin: boolean;
  isBlocked: boolean;
  createdAt: string;
}

interface Report {
  id: number;
  connectionId: number;
  reporterId: number;
  reportedUserId: number;
  reason: string;
  details?: string;
  status: string;
  adminNotes?: string;
  createdAt: string;
}

interface Connection {
  id: number;
  requesterId: number;
  recipientId: number;
  status: string;
  createdAt: string;
  requester?: {
    user: {
      id: number;
      firstName?: string;
      lastName?: string;
      email: string;
    };
  };
  recipient?: {
    user: {
      id: number;
      firstName?: string;
      lastName?: string;
      email: string;
    };
  };
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackWithUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [reportStatus, setReportStatus] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const { data: users } = useQuery<User[]>({
    queryKey: ['/api/admin/users'],
    enabled: !!user,
  });

  const { data: connections } = useQuery<Connection[]>({
    queryKey: ['/api/admin/connections'],
    enabled: !!user,
  });

  const { data: reports } = useQuery<Report[]>({
    queryKey: ['/api/admin/reports'],
    enabled: !!user,
  });

  const { data: feedbackList } = useQuery<FeedbackWithUser[]>({
    queryKey: ['/api/admin/feedback'],
    enabled: !!user,
  });

  const blockUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      return apiRequest(`/api/admin/users/${userId}/block`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({ title: "User blocked successfully" });
    }
  });

  const unblockUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      return apiRequest(`/api/admin/users/${userId}/unblock`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({ title: "User unblocked successfully" });
    }
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ userId, password }: { userId: number; password: string }) => {
      return apiRequest(`/api/admin/users/${userId}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword: password })
      });
    },
    onSuccess: () => {
      setPasswordDialogOpen(false);
      setNewPassword('');
      toast({ title: "Password reset successfully" });
    }
  });

  const updateReportMutation = useMutation({
    mutationFn: async ({ reportId, status, notes }: { reportId: number; status: string; notes: string }) => {
      return apiRequest(`/api/admin/reports/${reportId}`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminNotes: notes })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/reports'] });
      setReportDialogOpen(false);
      setSelectedReport(null);
      toast({ title: "Report updated successfully" });
    }
  });

  const handleResetPassword = () => {
    if (selectedUserId && newPassword) {
      resetPasswordMutation.mutate({ userId: selectedUserId, password: newPassword });
    }
  };

  const handleUpdateReport = () => {
    if (selectedReport && reportStatus) {
      updateReportMutation.mutate({
        reportId: selectedReport.id,
        status: reportStatus,
        notes: adminNotes
      });
    }
  };

  const getUserName = (userData?: { firstName?: string | null; lastName?: string | null; email: string }) => {
    if (!userData) return 'Unknown';
    if (userData.firstName && userData.lastName) {
      return `${userData.firstName} ${userData.lastName}`;
    }
    return userData.email;
  };

  if (!user?.isAdmin && user?.email !== 'admin@learnandlead.com') {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">You don't have permission to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-2">
          <Shield className="w-8 h-8 text-emerald-600" />
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        </div>
        <p className="text-gray-600">Manage users, connections, and reports</p>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="users">
            <Users className="w-4 h-4 mr-2" />
            Users ({users?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="connections">
            <MessageSquare className="w-4 h-4 mr-2" />
            Connections ({connections?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="reports">
            <Flag className="w-4 h-4 mr-2" />
            Reports ({reports?.filter(r => r.status === 'Open').length || 0})
          </TabsTrigger>
          <TabsTrigger value="feedback">
            <MessageCircle className="w-4 h-4 mr-2" />
            Feedback ({feedbackList?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>All Users</CardTitle>
              <CardDescription>Manage user accounts, block users, and reset passwords</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        {u.firstName && u.lastName ? `${u.firstName} ${u.lastName}` : 'N/A'}
                      </TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        {u.isBlocked ? (
                          <Badge variant="destructive">Blocked</Badge>
                        ) : (
                          <Badge variant="outline">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {u.isAdmin ? <Badge>Admin</Badge> : <Badge variant="secondary">Member</Badge>}
                      </TableCell>
                      <TableCell>{format(new Date(u.createdAt), 'MMM d, yyyy')}</TableCell>
                      <TableCell className="space-x-2">
                        {u.isBlocked ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => unblockUserMutation.mutate(u.id)}
                          >
                            Unblock
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => blockUserMutation.mutate(u.id)}
                            disabled={u.isAdmin}
                          >
                            <Ban className="w-4 h-4 mr-1" />
                            Block
                          </Button>
                        )}
                        <Dialog open={passwordDialogOpen && selectedUserId === u.id} onOpenChange={(open) => {
                          setPasswordDialogOpen(open);
                          if (!open) setSelectedUserId(null);
                        }}>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedUserId(u.id)}
                            >
                              <Key className="w-4 h-4 mr-1" />
                              Reset Password
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Reset Password</DialogTitle>
                              <DialogDescription>
                                Set a new password for {u.email}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="password">New Password</Label>
                                <Input
                                  id="password"
                                  type="password"
                                  value={newPassword}
                                  onChange={(e) => setNewPassword(e.target.value)}
                                  placeholder="Enter new password (min 6 characters)"
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => {
                                setPasswordDialogOpen(false);
                                setNewPassword('');
                              }}>
                                Cancel
                              </Button>
                              <Button
                                onClick={handleResetPassword}
                                disabled={newPassword.length < 6}
                              >
                                Reset Password
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="connections">
          <Card>
            <CardHeader>
              <CardTitle>All Connections</CardTitle>
              <CardDescription>View connection history across the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Connection ID</TableHead>
                    <TableHead>Requester ID</TableHead>
                    <TableHead>Recipient ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {connections?.map((conn) => (
                    <TableRow key={conn.id}>
                      <TableCell>#{conn.id}</TableCell>
                      <TableCell>{getUserName(conn.requester?.user)}</TableCell>
                      <TableCell>{getUserName(conn.recipient?.user)}</TableCell>
                      <TableCell>
                        <Badge variant={conn.status === 'Connected' ? 'default' : 'secondary'}>
                          {conn.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(conn.createdAt), 'MMM d, yyyy')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle>User Reports</CardTitle>
              <CardDescription>Review and manage reported connections</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report ID</TableHead>
                    <TableHead>Reporter</TableHead>
                    <TableHead>Reported User</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports?.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell>#{report.id}</TableCell>
                      <TableCell>User #{report.reporterId}</TableCell>
                      <TableCell>User #{report.reportedUserId}</TableCell>
                      <TableCell className="max-w-xs truncate">{report.reason}</TableCell>
                      <TableCell>
                        <Badge variant={report.status === 'Open' ? 'destructive' : 'secondary'}>
                          {report.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(report.createdAt), 'MMM d, yyyy')}</TableCell>
                      <TableCell>
                        <Dialog open={reportDialogOpen && selectedReport?.id === report.id} onOpenChange={(open) => {
                          setReportDialogOpen(open);
                          if (!open) {
                            setSelectedReport(null);
                            setReportStatus('');
                            setAdminNotes('');
                          }
                        }}>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedReport(report);
                                setReportStatus(report.status);
                                setAdminNotes(report.adminNotes || '');
                              }}
                            >
                              Review
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Review Report #{report.id}</DialogTitle>
                              <DialogDescription>
                                Connection #{report.connectionId}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label>Reason</Label>
                                <p className="text-sm text-gray-700 mt-1">{report.reason}</p>
                              </div>
                              {report.details && (
                                <div>
                                  <Label>Details</Label>
                                  <p className="text-sm text-gray-700 mt-1">{report.details}</p>
                                </div>
                              )}
                              <div>
                                <Label htmlFor="status">Status</Label>
                                <Select value={reportStatus} onValueChange={setReportStatus}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select status" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Open">Open</SelectItem>
                                    <SelectItem value="Under Review">Under Review</SelectItem>
                                    <SelectItem value="Resolved">Resolved</SelectItem>
                                    <SelectItem value="Dismissed">Dismissed</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label htmlFor="notes">Admin Notes</Label>
                                <Textarea
                                  id="notes"
                                  value={adminNotes}
                                  onChange={(e) => setAdminNotes(e.target.value)}
                                  placeholder="Add notes about this report..."
                                  rows={3}
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
                                Cancel
                              </Button>
                              <Button onClick={handleUpdateReport}>
                                Update Report
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {reports?.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No reports to review
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="feedback">
          <Card>
            <CardHeader>
              <CardTitle>User Feedback</CardTitle>
              <CardDescription>Review feedback submitted by users about the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {feedbackList?.map((fb) => (
                    <TableRow 
                      key={fb.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => setSelectedFeedback(fb)}
                      data-testid={`feedback-row-${fb.id}`}
                    >
                      <TableCell>
                        {fb.user ? getUserName(fb.user) : 'Anonymous'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{fb.category || 'General'}</Badge>
                      </TableCell>
                      <TableCell className="max-w-md">
                        <p className="text-sm text-gray-700 line-clamp-2">{fb.message}</p>
                      </TableCell>
                      <TableCell>
                        {fb.createdAt ? format(new Date(fb.createdAt), 'MMM d, yyyy h:mm a') : 'N/A'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {feedbackList?.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No feedback submitted yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Feedback Detail Dialog */}
      <Dialog open={!!selectedFeedback} onOpenChange={(open) => !open && setSelectedFeedback(null)}>
        <DialogContent className="max-w-2xl" data-testid="feedback-detail-dialog">
          <DialogHeader>
            <DialogTitle>Feedback Details</DialogTitle>
          </DialogHeader>
          {selectedFeedback && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">User</p>
                  <p className="text-sm mt-1" data-testid="feedback-detail-user">
                    {selectedFeedback.user ? getUserName(selectedFeedback.user) : 'Anonymous'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Category</p>
                  <div className="mt-1">
                    <Badge variant="outline" data-testid="feedback-detail-category">
                      {selectedFeedback.category || 'General'}
                    </Badge>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Date</p>
                  <p className="text-sm mt-1" data-testid="feedback-detail-date">
                    {selectedFeedback.createdAt ? format(new Date(selectedFeedback.createdAt), 'MMM d, yyyy h:mm a') : 'N/A'}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Message</p>
                <div className="mt-2 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap" data-testid="feedback-detail-message">
                    {selectedFeedback.message}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
