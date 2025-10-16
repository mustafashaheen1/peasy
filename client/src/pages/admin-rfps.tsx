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
import { Plus, Trash2, Edit, MapPin, Calendar, DollarSign } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AdminRFPs() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingRFP, setEditingRFP] = useState(null);
  const { toast } = useToast();

  // Fetch RFPs
  const { data: rfps = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/rfps'],
  });

  // Create RFP mutation
  const createRFPMutation = useMutation({
    mutationFn: async (rfpData) => {
      const response = await fetch('/api/rfps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rfpData),
      });
      if (!response.ok) throw new Error('Failed to create RFP');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rfps'] });
      setShowCreateForm(false);
      toast({ title: 'RFP created successfully!' });
    },
    onError: () => {
      toast({ title: 'Failed to create RFP', variant: 'destructive' });
    },
  });

  // Delete RFP mutation
  const deleteRFPMutation = useMutation({
    mutationFn: async (id) => {
      const response = await fetch(`/api/rfps/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete RFP');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rfps'] });
      toast({ title: 'RFP deleted successfully!' });
    },
    onError: () => {
      toast({ title: 'Failed to delete RFP', variant: 'destructive' });
    },
  });

  const handleCreateRFP = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const rfpData = {
      title: formData.get('title'),
      description: formData.get('description'),
      organization: formData.get('organization'),
      location: formData.get('location'),
      rfpType: formData.get('rfpType'),
      budget: formData.get('budget'),
      deadline: formData.get('deadline'),
      requirements: formData.get('requirements'),
      isRemote: formData.get('isRemote') === 'true',
      tags: (formData.get('tags') as string || '').split(',').map((tag: string) => tag.trim()).filter(Boolean),
    };
    createRFPMutation.mutate(rfpData as any);
  };

  if (isLoading) {
    return <div className="p-6 text-center">Loading RFPs...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">RFP Management</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage Request for Proposals on the platform
          </p>
        </div>
        <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add RFP
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New RFP</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateRFP} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">RFP Title</Label>
                  <Input name="title" required placeholder="e.g. Grant Writing Services" />
                </div>
                <div>
                  <Label htmlFor="organization">Organization</Label>
                  <Input name="organization" required placeholder="Posting organization" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rfpType">RFP Type</Label>
                  <Select name="rfpType" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Consulting">Consulting</SelectItem>
                      <SelectItem value="Grant Writing">Grant Writing</SelectItem>
                      <SelectItem value="Fundraising">Fundraising</SelectItem>
                      <SelectItem value="Program Development">Program Development</SelectItem>
                      <SelectItem value="Marketing">Marketing</SelectItem>
                      <SelectItem value="Technology">Technology</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="budget">Budget</Label>
                  <Input name="budget" placeholder="e.g. $10,000" />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input name="location" placeholder="City, State" />
                </div>
                <div>
                  <Label htmlFor="deadline">Deadline</Label>
                  <Input name="deadline" type="date" />
                </div>
              </div>

              <div>
                <Label htmlFor="isRemote">Remote Work</Label>
                <Select name="isRemote">
                  <SelectTrigger>
                    <SelectValue placeholder="Remote option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="false">On-site required</SelectItem>
                    <SelectItem value="true">Remote friendly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea name="description" required rows={4} placeholder="RFP description and scope..." />
              </div>

              <div>
                <Label htmlFor="requirements">Requirements</Label>
                <Textarea name="requirements" rows={3} placeholder="Proposal requirements..." />
              </div>

              <div>
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input name="tags" placeholder="e.g. nonprofit, grants, fundraising" />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createRFPMutation.isPending}>
                  {createRFPMutation.isPending ? 'Creating...' : 'Create RFP'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="px-4 sm:px-6">
        <div className="grid gap-4">
          {rfps.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-neutral-500">No RFPs posted yet</p>
              </CardContent>
            </Card>
          ) : (
            rfps.map((rfp: any) => (
              <Card key={rfp.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{rfp.title}</CardTitle>
                      <p className="text-sm text-neutral-600 font-medium">{rfp.organization}</p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-neutral-600">
                        {rfp.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {rfp.location}
                          </div>
                        )}
                        <Badge variant="outline">{rfp.rfpType}</Badge>
                        {rfp.budget && (
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4" />
                            {rfp.budget}
                          </div>
                        )}
                        {rfp.deadline && (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Due: {new Date(rfp.deadline).toLocaleDateString()}
                          </div>
                        )}
                        {rfp.isRemote && (
                          <Badge variant="secondary">Remote</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => deleteRFPMutation.mutate(rfp.id)}
                        disabled={deleteRFPMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-700 mb-3">{rfp.description}</p>
                  {rfp.requirements && (
                    <div className="mb-3">
                      <h4 className="font-medium text-neutral-900 mb-1">Requirements:</h4>
                      <p className="text-sm text-neutral-600">{rfp.requirements}</p>
                    </div>
                  )}
                  {rfp.tags && rfp.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {rfp.tags.map((tag: string, index: number) => (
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