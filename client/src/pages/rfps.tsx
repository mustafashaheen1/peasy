import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ExternalLink, MapPin, Calendar, DollarSign, Building, Plus, Clock, Trash2, Edit } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface RFP {
  id: number;
  title: string;
  organization: string;
  rfpType: string;
  location?: string;
  isRemote: boolean;
  budget?: number;
  summary: string;
  tags: string[];
  requirements?: string;
  proposalDeadline?: string;
  projectStartDate?: string;
  projectEndDate?: string;
  contactEmail?: string;
  submissionUrl?: string;
  postedById: number;
  createdAt: string;
}

export default function RFPs() {
  const [isAddRFPOpen, setIsAddRFPOpen] = useState(false);
  const [rfpPostingText, setRFPPostingText] = useState('');
  const [moreInfoLink, setMoreInfoLink] = useState('');
  const [editingRFP, setEditingRFP] = useState<RFP | null>(null);
  const [viewingRFP, setViewingRFP] = useState<RFP | null>(null);
  const [isParsingRFP, setIsParsingRFP] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  

  const { data: rfps, isLoading } = useQuery<RFP[]>({
    queryKey: ['/api/rfps'],
  });

  // Fetch current user data specifically for this page
  const { data: currentUser } = useQuery({
    queryKey: ['/api/user'],
    retry: false,
    enabled: true
  });

  const updateRFPMutation = useMutation({
    mutationFn: async ({ id, rfpData }: { id: number; rfpData: any }) => {
      const response = await fetch(`/api/rfps/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(rfpData),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update RFP');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rfps'] });
      setEditingRFP(null);
      toast({ title: 'RFP updated successfully!' });
    },
    onError: (error: any) => {
      toast({ title: error.message || 'Failed to update RFP', variant: 'destructive' });
    },
  });

  const handleEditRFP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRFP) return;
    
    const formData = new FormData(e.target as HTMLFormElement);
    const rfpData = {
      title: formData.get('title'),
      organization: formData.get('organization'),
      rfpType: formData.get('rfpType'),
      location: formData.get('location'),
      budget: formData.get('budget') ? parseInt(formData.get('budget') as string) : null,
      summary: formData.get('summary'),
      requirements: formData.get('requirements'),
      submissionUrl: formData.get('submissionUrl'),
      contactEmail: formData.get('contactEmail'),
      isRemote: formData.get('isRemote') === 'true',
      tags: (formData.get('tags') as string || '').split(',').map((tag: string) => tag.trim()).filter(Boolean),
    };
    updateRFPMutation.mutate({ id: editingRFP.id, rfpData });
  };

  const formatBudget = (budget?: number) => {
    if (!budget) return 'Budget not specified';
    return `$${budget.toLocaleString()}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Loading RFP opportunities...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Project Ecosystems</h1>
            <p className="text-gray-600 mt-2">Discover opportunities where your expertise can take root and flourish</p>
          </div>
          
          <Dialog open={isAddRFPOpen} onOpenChange={setIsAddRFPOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add RFP
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New RFP Opportunity</DialogTitle>
                <DialogDescription>
                  Plant a seed of opportunity! Share projects where others can grow and thrive. 🌱
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="rfpPosting">RFP Details</Label>
                  <Textarea
                    id="rfpPosting"
                    placeholder="Let this opportunity bloom on the page. Share all the nurturing details..."              
                    value={rfpPostingText}
                    onChange={(e) => setRFPPostingText(e.target.value)}
                    rows={8}
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="moreInfo">More Info Link (Optional)</Label>
                  <Input
                    id="moreInfo"
                    type="url"
                    placeholder="https://example.com/more-details"
                    value={moreInfoLink}
                    onChange={(e) => setMoreInfoLink(e.target.value)}
                    className="mt-1"
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsAddRFPOpen(false)} disabled={isParsingRFP}>
                    Cancel
                  </Button>
                  <Button 
                    disabled={!rfpPostingText.trim() || isParsingRFP}
                    onClick={async () => {
                      try {
                        setIsParsingRFP(true);
                        const response = await fetch('/api/rfps/parse', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          credentials: 'include',
                          body: JSON.stringify({ 
                            rawRfpPosting: rfpPostingText,
                            moreInfoUrl: moreInfoLink || null
                          }),
                        });
                        if (response.ok) {
                          setRFPPostingText('');
                          setMoreInfoLink('');
                          setIsAddRFPOpen(false);
                          queryClient.invalidateQueries({ queryKey: ['/api/rfps'] });
                          toast({ title: 'Your opportunity has been planted! AI has cultivated the key details. 🌱' });
                        } else {
                          const error = await response.json();
                          toast({ title: `Error: ${error.message}`, variant: 'destructive' });
                        }
                      } catch (error) {
                        console.error('Error adding RFP:', error);
                        toast({ title: 'Error posting RFP', variant: 'destructive' });
                      } finally {
                        setIsParsingRFP(false);
                      }
                    }}
                  >
                    {isParsingRFP ? 'Processing...' : 'Add RFP'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* RFP Listings */}
        <div className="space-y-6">
          {rfps?.map((rfp) => (
            <Card key={rfp.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">{rfp.title}</CardTitle>
                    <CardDescription className="flex items-center mt-1">
                      <Building className="w-4 h-4 mr-1" />
                      {rfp.organization}
                    </CardDescription>
                  </div>
                  <Badge variant={rfp.rfpType === 'Grant' ? 'default' : 'secondary'}>
                    {rfp.rfpType}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent>
                <p className="text-gray-700 mb-4">{rfp.summary}</p>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {rfp.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
                
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
                  {rfp.location && (
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      {rfp.location}
                      {rfp.isRemote && <Badge variant="secondary" className="ml-2">Remote OK</Badge>}
                    </div>
                  )}
                  
                  <div className="flex items-center">
                    <DollarSign className="w-4 h-4 mr-1" />
                    {formatBudget(rfp.budget)}
                  </div>
                  
                  {rfp.proposalDeadline && (
                    <div className="flex items-center text-red-600">
                      <Calendar className="w-4 h-4 mr-1" />
                      Deadline: {formatDate(rfp.proposalDeadline)}
                    </div>
                  )}
                  
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    Posted {new Date(rfp.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {(rfp.projectStartDate || rfp.projectEndDate) && (
                  <div className="bg-gray-50 p-3 rounded-lg mb-4">
                    <h4 className="font-medium text-sm text-gray-700 mb-1">Project Timeline</h4>
                    <div className="text-sm text-gray-600">
                      {rfp.projectStartDate && (
                        <span>Starts: {formatDate(rfp.projectStartDate)}</span>
                      )}
                      {rfp.projectStartDate && rfp.projectEndDate && <span className="mx-2">•</span>}
                      {rfp.projectEndDate && (
                        <span>Ends: {formatDate(rfp.projectEndDate)}</span>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="flex justify-between items-center">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setViewingRFP(rfp)}
                    data-testid={`button-view-details-${rfp.id}`}
                  >
                    View Details
                  </Button>
                  <div className="flex items-center space-x-2">
                    {rfp.contactEmail && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={`mailto:${rfp.contactEmail}`}>
                          Contact
                        </a>
                      </Button>
                    )}
                    
                    {/* Show edit/delete for admin or post owner */}
                    {(user?.id === rfp.postedById || user?.isAdmin) && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-blue-600 hover:text-blue-700"
                          onClick={() => setEditingRFP(rfp)}
                          data-testid={`button-edit-rfp-${rfp.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-red-600 hover:text-red-700"
                          onClick={async () => {
                            if (confirm('Are you sure you want to delete this RFP?')) {
                              try {
                                const response = await fetch(`/api/rfps/${rfp.id}`, {
                                  method: 'DELETE',
                                  credentials: 'include',
                                });
                                if (response.ok) {
                                  alert('RFP deleted successfully!');
                                  window.location.reload();
                                } else {
                                  alert('Failed to delete RFP');
                                }
                              } catch (error) {
                                console.error('Error deleting RFP:', error);
                                alert('Error deleting RFP');
                              }
                            }
                          }}
                          data-testid={`button-delete-rfp-${rfp.id}`}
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
          
          {rfps?.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-500 text-lg">No project adventures here yet! 🎨</div>
              <p className="text-gray-400 mt-2">Be the first to share something amazing!</p>
            </div>
          )}
        </div>
      </div>

      {/* RFP Details Dialog */}
      <Dialog open={!!viewingRFP} onOpenChange={() => setViewingRFP(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{viewingRFP?.title}</DialogTitle>
            <DialogDescription className="text-lg">{viewingRFP?.organization}</DialogDescription>
          </DialogHeader>
          
          {viewingRFP && (
            <div className="space-y-6 mt-4">
              {/* RFP Info */}
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center">
                  <MapPin className="w-4 h-4 mr-1" />
                  {viewingRFP.location || 'Location not specified'}
                  {viewingRFP.isRemote && <Badge variant="secondary" className="ml-2">Remote OK</Badge>}
                </div>
                
                {viewingRFP.budget && (
                  <div className="flex items-center">
                    <DollarSign className="w-4 h-4 mr-1" />
                    {formatBudget(viewingRFP.budget)}
                  </div>
                )}
                
                <div className="flex items-center">
                  <Building className="w-4 h-4 mr-1" />
                  {viewingRFP.rfpType}
                </div>
                
                <div className="flex items-center text-gray-500">
                  Posted {new Date(viewingRFP.createdAt).toLocaleDateString()}
                </div>
              </div>

              {/* Tags */}
              {viewingRFP.tags && viewingRFP.tags.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {viewingRFP.tags.map((tag: string, index: number) => (
                      <Badge key={index} variant="outline">{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-gray-700 whitespace-pre-wrap">{viewingRFP.summary}</p>
              </div>

              {/* Requirements */}
              {viewingRFP.requirements && (
                <div>
                  <h3 className="font-semibold mb-2">Requirements</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{viewingRFP.requirements}</p>
                </div>
              )}

              {/* Project Timeline */}
              {(viewingRFP.projectStartDate || viewingRFP.projectEndDate) && (
                <div>
                  <h3 className="font-semibold mb-2">Project Timeline</h3>
                  <div className="text-gray-700">
                    {viewingRFP.projectStartDate && (
                      <p>Start Date: {formatDate(viewingRFP.projectStartDate)}</p>
                    )}
                    {viewingRFP.projectEndDate && (
                      <p>End Date: {formatDate(viewingRFP.projectEndDate)}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Proposal Deadline */}
              {viewingRFP.proposalDeadline && (
                <div>
                  <h3 className="font-semibold mb-2">Proposal Deadline</h3>
                  <p className="text-red-600 font-medium">{formatDate(viewingRFP.proposalDeadline)}</p>
                </div>
              )}

              {/* Contact Information */}
              {viewingRFP.contactEmail && (
                <div>
                  <h3 className="font-semibold mb-2">Contact</h3>
                  <p className="text-gray-700">{viewingRFP.contactEmail}</p>
                </div>
              )}

              {/* More Info Link */}
              {viewingRFP.submissionUrl && (
                <div>
                  <h3 className="font-semibold mb-2">More Info Link</h3>
                  <a 
                    href={viewingRFP.submissionUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline flex items-center gap-1"
                  >
                    {viewingRFP.submissionUrl}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setViewingRFP(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit RFP Dialog */}
      <Dialog open={!!editingRFP} onOpenChange={() => setEditingRFP(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit RFP</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditRFP} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-title">RFP Title</Label>
                <Input 
                  name="title" 
                  required 
                  defaultValue={editingRFP?.title || ''} 
                  placeholder="e.g. Program Development Consultant" 
                />
              </div>
              <div>
                <Label htmlFor="edit-organization">Organization</Label>
                <Input 
                  name="organization" 
                  required 
                  defaultValue={editingRFP?.organization || ''} 
                  placeholder="Organization name" 
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-rfpType">RFP Type</Label>
                <Input 
                  name="rfpType" 
                  required 
                  defaultValue={editingRFP?.rfpType || ''} 
                  placeholder="e.g. Grant, Contract" 
                />
              </div>
              <div>
                <Label htmlFor="edit-budget">Budget</Label>
                <Input 
                  name="budget" 
                  type="number"
                  defaultValue={editingRFP?.budget || ''} 
                  placeholder="e.g. 50000" 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-location">Location</Label>
                <Input 
                  name="location" 
                  defaultValue={editingRFP?.location || ''} 
                  placeholder="City, State" 
                />
              </div>
              <div>
                <Label htmlFor="edit-isRemote">Remote Work</Label>
                <select 
                  name="isRemote" 
                  defaultValue={editingRFP?.isRemote ? 'true' : 'false'}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="false">On-site only</option>
                  <option value="true">Remote OK</option>
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="edit-summary">Summary</Label>
              <Textarea 
                name="summary" 
                required 
                rows={4} 
                defaultValue={editingRFP?.summary || ''} 
                placeholder="RFP summary..." 
              />
            </div>

            <div>
              <Label htmlFor="edit-requirements">Requirements</Label>
              <Textarea 
                name="requirements" 
                rows={3} 
                defaultValue={editingRFP?.requirements || ''} 
                placeholder="Requirements..." 
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-contactEmail">Contact Email</Label>
                <Input 
                  name="contactEmail" 
                  type="email"
                  defaultValue={editingRFP?.contactEmail || ''} 
                  placeholder="contact@example.com" 
                />
              </div>
              <div>
                <Label htmlFor="edit-submissionUrl">More Info Link</Label>
                <Input 
                  name="submissionUrl" 
                  type="url"
                  defaultValue={editingRFP?.submissionUrl || ''} 
                  placeholder="https://example.com/more-details" 
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
              <Input 
                name="tags" 
                defaultValue={editingRFP?.tags?.join(', ') || ''} 
                placeholder="e.g. nonprofit, grant writing, consulting" 
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingRFP(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateRFPMutation.isPending} data-testid="button-update-rfp">
                {updateRFPMutation.isPending ? 'Updating...' : 'Update RFP'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}