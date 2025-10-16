import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Edit, MapPin, Clock, DollarSign } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AdminJobs() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const { toast } = useToast();

  // Fetch jobs
  const { data: jobs = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/jobs'],
  });

  // Create job mutation
  const createJobMutation = useMutation({
    mutationFn: async (jobData) => {
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData),
      });
      if (!response.ok) throw new Error('Failed to create job');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/jobs'] });
      setShowCreateForm(false);
      toast({ title: 'Job created successfully!' });
    },
    onError: () => {
      toast({ title: 'Failed to create job', variant: 'destructive' });
    },
  });

  // Update job mutation
  const updateJobMutation = useMutation({
    mutationFn: async ({ id, jobData }: { id: number; jobData: any }) => {
      const response = await fetch(`/api/jobs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update job');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/jobs'] });
      setEditingJob(null);
      toast({ title: 'Job updated successfully!' });
    },
    onError: (error: any) => {
      toast({ title: error.message || 'Failed to update job', variant: 'destructive' });
    },
  });

  // Delete job mutation
  const deleteJobMutation = useMutation({
    mutationFn: async (id) => {
      const response = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete job');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/jobs'] });
      toast({ title: 'Job deleted successfully!' });
    },
    onError: (error: any) => {
      toast({ title: error.message || 'Failed to delete job', variant: 'destructive' });
    },
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const jobData = {
      title: formData.get('title'),
      description: formData.get('description'),
      location: formData.get('location'),
      jobType: formData.get('jobType'),
      salaryRange: formData.get('salaryRange'),
      requirements: formData.get('requirements'),
      isRemote: formData.get('isRemote') === 'true',
      tags: (formData.get('tags') as string || '').split(',').map((tag: string) => tag.trim()).filter(Boolean),
    };
    createJobMutation.mutate(jobData as any);
  };

  const handleEditJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;
    
    const formData = new FormData(e.target as HTMLFormElement);
    const jobData = {
      title: formData.get('title'),
      description: formData.get('description'),
      location: formData.get('location'),
      jobType: formData.get('jobType'),
      salaryRange: formData.get('salaryRange'),
      requirements: formData.get('requirements'),
      isRemote: formData.get('isRemote') === 'true',
      tags: (formData.get('tags') as string || '').split(',').map((tag: string) => tag.trim()).filter(Boolean),
    };
    updateJobMutation.mutate({ id: (editingJob as any).id, jobData });
  };

  if (isLoading) {
    return <div className="p-6 text-center">Loading jobs...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Job Management</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage job postings on the platform
          </p>
        </div>
        <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Job
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Job</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Job Title</Label>
                  <Input name="title" required placeholder="e.g. Program Director" />
                </div>
                <div>
                  <Label htmlFor="jobType">Job Type</Label>
                  <Select name="jobType" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full-time">Full-time</SelectItem>
                      <SelectItem value="Part-time">Part-time</SelectItem>
                      <SelectItem value="Contract">Contract</SelectItem>
                      <SelectItem value="Volunteer">Volunteer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input name="location" placeholder="City, State" />
                </div>
                <div>
                  <Label htmlFor="salaryRange">Salary Range</Label>
                  <Input name="salaryRange" placeholder="e.g. $50k - $70k" />
                </div>
              </div>

              <div>
                <Label htmlFor="isRemote">Remote Work</Label>
                <Select name="isRemote">
                  <SelectTrigger>
                    <SelectValue placeholder="Remote option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="false">On-site only</SelectItem>
                    <SelectItem value="true">Remote friendly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea name="description" required rows={4} placeholder="Job description..." />
              </div>

              <div>
                <Label htmlFor="requirements">Requirements</Label>
                <Textarea name="requirements" rows={3} placeholder="Job requirements..." />
              </div>

              <div>
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input name="tags" placeholder="e.g. nonprofit, fundraising, leadership" />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createJobMutation.isPending}>
                  {createJobMutation.isPending ? 'Creating...' : 'Create Job'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Job Dialog */}
      <Dialog open={!!editingJob} onOpenChange={() => setEditingJob(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Job</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditJob} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-title">Job Title</Label>
                <Input 
                  name="title" 
                  required 
                  defaultValue={(editingJob as any)?.title || ''} 
                  placeholder="e.g. Program Director" 
                />
              </div>
              <div>
                <Label htmlFor="edit-jobType">Job Type</Label>
                <Select name="jobType" required defaultValue={(editingJob as any)?.jobType || ''}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Full-time">Full-time</SelectItem>
                    <SelectItem value="Part-time">Part-time</SelectItem>
                    <SelectItem value="Contract">Contract</SelectItem>
                    <SelectItem value="Volunteer">Volunteer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-location">Location</Label>
                <Input 
                  name="location" 
                  defaultValue={(editingJob as any)?.location || ''} 
                  placeholder="City, State" 
                />
              </div>
              <div>
                <Label htmlFor="edit-salaryRange">Salary Range</Label>
                <Input 
                  name="salaryRange" 
                  defaultValue={(editingJob as any)?.salaryRange || ''} 
                  placeholder="e.g. $50k - $70k" 
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-isRemote">Remote Work</Label>
              <Select name="isRemote" defaultValue={(editingJob as any)?.isRemote ? 'true' : 'false'}>
                <SelectTrigger>
                  <SelectValue placeholder="Remote option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="false">On-site only</SelectItem>
                  <SelectItem value="true">Remote friendly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea 
                name="description" 
                required 
                rows={4} 
                defaultValue={(editingJob as any)?.description || ''} 
                placeholder="Job description..." 
              />
            </div>

            <div>
              <Label htmlFor="edit-requirements">Requirements</Label>
              <Textarea 
                name="requirements" 
                rows={3} 
                defaultValue={(editingJob as any)?.requirements || ''} 
                placeholder="Job requirements..." 
              />
            </div>

            <div>
              <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
              <Input 
                name="tags" 
                defaultValue={(editingJob as any)?.tags?.join(', ') || ''} 
                placeholder="e.g. nonprofit, fundraising, leadership" 
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingJob(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateJobMutation.isPending} data-testid="button-update-job">
                {updateJobMutation.isPending ? 'Updating...' : 'Update Job'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <div className="px-4 sm:px-6">
        <div className="grid gap-4">
          {jobs.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-neutral-500">No jobs posted yet</p>
              </CardContent>
            </Card>
          ) : (
            jobs.map((job: any) => (
              <Card key={job.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{job.title}</CardTitle>
                      <div className="flex items-center gap-4 mt-2 text-sm text-neutral-600">
                        {job.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {job.location}
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {job.jobType}
                        </div>
                        {job.salaryRange && (
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4" />
                            {job.salaryRange}
                          </div>
                        )}
                        {job.isRemote && (
                          <Badge variant="secondary">Remote</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => setEditingJob(job)}
                        data-testid={`button-edit-job-${job.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => deleteJobMutation.mutate(job.id)}
                        disabled={deleteJobMutation.isPending}
                        data-testid={`button-delete-job-${job.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-700 mb-3">{job.description}</p>
                  {job.tags && job.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {job.tags.map((tag: string, index: number) => (
                        <Badge key={index} variant="outline">{tag}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}