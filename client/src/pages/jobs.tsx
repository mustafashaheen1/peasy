import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ExternalLink, MapPin, Clock, DollarSign, Building, Plus, Trash2, Edit } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface Job {
  id: number;
  title: string;
  organization: string;
  jobType: string;
  location: string;
  isRemote: boolean;
  salaryMin?: number;
  salaryMax?: number;
  summary: string;
  tags: string[];
  requirements?: string;
  benefits?: string;
  applicationUrl: string;
  applicationDeadline?: string;
  postedById: number;
  createdAt: string;
}

export default function Jobs() {
  const [isAddJobOpen, setIsAddJobOpen] = useState(false);
  const [jobPostingText, setJobPostingText] = useState('');
  const [moreInfoLink, setMoreInfoLink] = useState('');
  const [isParsingJob, setIsParsingJob] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [viewingJob, setViewingJob] = useState<Job | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: jobs, isLoading } = useQuery<Job[]>({
    queryKey: ['/api/jobs'],
  });

  // Update job mutation
  const updateJobMutation = useMutation({
    mutationFn: async ({ id, jobData }: { id: number; jobData: any }) => {
      const response = await fetch(`/api/jobs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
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

  const handleParseJob = async () => {
    if (!jobPostingText.trim()) return;
    
    setIsParsingJob(true);
    try {
      const response = await fetch('/api/jobs/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ 
          rawJobPosting: jobPostingText,
          applicationUrl: moreInfoLink
        }),
      });

      if (response.ok) {
        setJobPostingText('');
        setMoreInfoLink('');
        setIsAddJobOpen(false);
        window.location.reload();
        alert('Your opportunity has blossomed! AI nurtured all the key details. 🌼');
      } else {
        const error = await response.json();
        alert(`Error: ${error.message}`);
      }
    } catch (error) {
      console.error('Error adding job:', error);
      alert('Error posting job');
    } finally {
      setIsParsingJob(false);
    }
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
      applicationUrl: formData.get('applicationUrl'),
      isRemote: formData.get('isRemote') === 'true',
      tags: (formData.get('tags') as string || '').split(',').map((tag: string) => tag.trim()).filter(Boolean),
    };
    updateJobMutation.mutate({ id: editingJob.id, jobData });
  };

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return null;
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
    if (min) return `$${min.toLocaleString()}+`;
    return `Up to $${max?.toLocaleString()}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Loading job opportunities...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Where Careers Bloom</h1>
            <p className="text-gray-600 mt-2">Discover roles where your talents can grow naturally and flourish</p>
          </div>
          
          <Dialog open={isAddJobOpen} onOpenChange={setIsAddJobOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Job
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Job Opportunity</DialogTitle>
                <DialogDescription>
                  Plant your job posting here and watch it bloom into something beautiful! 🌸
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="jobPosting">Job Posting Text</Label>
                  <Textarea
                    id="jobPosting"
                    placeholder="Let your opportunity take root here. Paste the details and watch it grow..."
                    value={jobPostingText}
                    onChange={(e) => setJobPostingText(e.target.value)}
                    rows={8}
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="moreInfo">More Info Link (Optional)</Label>
                  <Input
                    id="moreInfo"
                    type="url"
                    placeholder="https://example.com/job-details"
                    value={moreInfoLink}
                    onChange={(e) => setMoreInfoLink(e.target.value)}
                    className="mt-1"
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsAddJobOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleParseJob} 
                    disabled={!jobPostingText.trim() || isParsingJob}
                  >
                    {isParsingJob ? 'Cultivating details...' : 'Let It Bloom!'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Job Listings */}
        <div className="space-y-6">
          {jobs?.map((job) => (
            <Card key={job.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">{job.title}</CardTitle>
                    <CardDescription className="flex items-center mt-1">
                      <Building className="w-4 h-4 mr-1" />
                      {job.organization}
                    </CardDescription>
                  </div>
                  <Badge variant={job.jobType === 'Full-time' ? 'default' : 'secondary'}>
                    {job.jobType}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent>
                <p className="text-gray-700 mb-4">{job.summary}</p>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {job.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
                
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 mr-1" />
                    {job.location || 'Location not specified'}
                    {job.isRemote && <Badge variant="secondary" className="ml-2">Remote</Badge>}
                  </div>
                  
                  {formatSalary(job.salaryMin, job.salaryMax) && (
                    <div className="flex items-center">
                      <DollarSign className="w-4 h-4 mr-1" />
                      {formatSalary(job.salaryMin, job.salaryMax)}
                    </div>
                  )}
                  
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    Posted {new Date(job.createdAt).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setViewingJob(job)}
                    data-testid={`button-view-details-${job.id}`}
                  >
                    View Details
                  </Button>
                  <div className="flex items-center space-x-2">
                    <Button asChild>
                      <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer">
                        Apply Now
                        <ExternalLink className="w-4 h-4 ml-2" />
                      </a>
                    </Button>
                    
                    {/* Show edit/delete for admin or post owner */}
                    {(user?.id === job.postedById || user?.isAdmin) && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-blue-600 hover:text-blue-700"
                          onClick={() => setEditingJob(job)}
                          data-testid={`button-edit-job-${job.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-red-600 hover:text-red-700"
                          onClick={async () => {
                            if (confirm('Are you sure you want to delete this job?')) {
                              try {
                                const response = await fetch(`/api/jobs/${job.id}`, {
                                  method: 'DELETE',
                                  credentials: 'include',
                                });
                                if (response.ok) {
                                  alert('Job deleted successfully!');
                                  window.location.reload();
                                } else {
                                  alert('Failed to delete job');
                                }
                              } catch (error) {
                                console.error('Error deleting job:', error);
                                alert('Error deleting job');
                              }
                            }
                          }}
                          data-testid={`button-delete-job-${job.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {jobs?.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-500 text-lg">No opportunities here yet, but you could change that! 🚀</div>
              <p className="text-gray-400 mt-2">Be the trendsetter and drop the first amazing opportunity!</p>
            </div>
          )}
        </div>
      </div>

      {/* Job Details Dialog */}
      <Dialog open={!!viewingJob} onOpenChange={() => setViewingJob(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{viewingJob?.title}</DialogTitle>
            <DialogDescription className="text-lg">{viewingJob?.organization}</DialogDescription>
          </DialogHeader>
          
          {viewingJob && (
            <div className="space-y-6 mt-4">
              {/* Job Info */}
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center">
                  <MapPin className="w-4 h-4 mr-1" />
                  {viewingJob.location || 'Location not specified'}
                  {viewingJob.isRemote && <Badge variant="secondary" className="ml-2">Remote</Badge>}
                </div>
                
                {formatSalary(viewingJob.salaryMin, viewingJob.salaryMax) && (
                  <div className="flex items-center">
                    <DollarSign className="w-4 h-4 mr-1" />
                    {formatSalary(viewingJob.salaryMin, viewingJob.salaryMax)}
                  </div>
                )}
                
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  {viewingJob.jobType}
                </div>
                
                <div className="flex items-center text-gray-500">
                  Posted {new Date(viewingJob.createdAt).toLocaleDateString()}
                </div>
              </div>

              {/* Tags */}
              {viewingJob.tags && viewingJob.tags.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {viewingJob.tags.map((tag: string, index: number) => (
                      <Badge key={index} variant="outline">{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-gray-700 whitespace-pre-wrap">{viewingJob.summary}</p>
              </div>

              {/* Requirements */}
              {viewingJob.requirements && (
                <div>
                  <h3 className="font-semibold mb-2">Requirements</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{viewingJob.requirements}</p>
                </div>
              )}

              {/* Benefits */}
              {viewingJob.benefits && (
                <div>
                  <h3 className="font-semibold mb-2">Benefits</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{viewingJob.benefits}</p>
                </div>
              )}

              {/* Application Deadline */}
              {viewingJob.applicationDeadline && (
                <div>
                  <h3 className="font-semibold mb-2">Application Deadline</h3>
                  <p className="text-gray-700">{new Date(viewingJob.applicationDeadline).toLocaleDateString()}</p>
                </div>
              )}

              {/* Apply Button */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setViewingJob(null)}>
                  Close
                </Button>
                <Button asChild>
                  <a href={viewingJob.applicationUrl} target="_blank" rel="noopener noreferrer">
                    Apply Now
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </a>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
                  defaultValue={editingJob?.title || ''} 
                  placeholder="e.g. Program Director" 
                />
              </div>
              <div>
                <Label htmlFor="edit-jobType">Job Type</Label>
                <Select name="jobType" required defaultValue={editingJob?.jobType || ''}>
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
                  defaultValue={editingJob?.location || ''} 
                  placeholder="City, State" 
                />
              </div>
              <div>
                <Label htmlFor="edit-salaryRange">Salary Range</Label>
                <Input 
                  name="salaryRange" 
                  defaultValue={formatSalary(editingJob?.salaryMin, editingJob?.salaryMax) || ''} 
                  placeholder="e.g. $50k - $70k" 
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-isRemote">Remote Work</Label>
              <Select name="isRemote" defaultValue={editingJob?.isRemote ? 'true' : 'false'}>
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
                defaultValue={editingJob?.summary || ''} 
                placeholder="Job description..." 
              />
            </div>

            <div>
              <Label htmlFor="edit-requirements">Requirements</Label>
              <Textarea 
                name="requirements" 
                rows={3} 
                defaultValue={editingJob?.requirements || ''} 
                placeholder="Job requirements..." 
              />
            </div>

            <div>
              <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
              <Input 
                name="tags" 
                defaultValue={editingJob?.tags?.join(', ') || ''} 
                placeholder="e.g. nonprofit, fundraising, leadership" 
              />
            </div>

            <div>
              <Label htmlFor="edit-applicationUrl">More Info Link</Label>
              <Input 
                name="applicationUrl" 
                type="url"
                defaultValue={editingJob?.applicationUrl || ''} 
                placeholder="https://example.com/apply" 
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
    </div>
  );
}