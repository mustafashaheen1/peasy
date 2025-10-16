import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { EmailTemplate } from "@shared/schema";
import { updateEmailTemplate, getEmailTemplateWithPlaceholders, EmailTemplateWithPlaceholders } from "@/lib/email";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Edit, Save, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const EmailTemplates = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplateWithPlaceholders | null>(null);
  const [editedSubject, setEditedSubject] = useState("");
  const [editedBody, setEditedBody] = useState("");
  
  const { data: templates, isLoading } = useQuery<EmailTemplate[]>({
    queryKey: ["/api/email-templates"],
  });
  
  const updateTemplateMutation = useMutation({
    mutationFn: (template: {id: number, subject: string, body: string}) => 
      updateEmailTemplate(template.id, {subject: template.subject, body: template.body}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-templates"] });
      toast({
        title: "Template updated",
        description: "The email template has been updated successfully."
      });
      setEditingTemplate(null);
    },
    onError: (error) => {
      toast({
        title: "Error updating template",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    }
  });
  
  const handleEditClick = (template: EmailTemplate) => {
    const templateWithPlaceholders = getEmailTemplateWithPlaceholders(template);
    setEditingTemplate(templateWithPlaceholders);
    setEditedSubject(template.subject);
    setEditedBody(template.body);
  };
  
  const handleSave = () => {
    if (editingTemplate) {
      updateTemplateMutation.mutate({
        id: editingTemplate.id,
        subject: editedSubject,
        body: editedBody
      });
    }
  };
  
  const templatesWithPlaceholders = templates?.map(getEmailTemplateWithPlaceholders);
  
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-neutral-900 mb-2">Email Templates</h3>
        <p className="text-sm text-neutral-500">
          Customize the email templates sent to mentors and mentees. Use placeholders to automatically
          insert personalized information into emails.
        </p>
      </div>
      
      {isLoading ? (
        <div className="space-y-6">
          {Array(2).fill(0).map((_, index) => (
            <Card key={`skeleton-${index}`}>
              <CardHeader>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64 mt-1" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full mt-2" />
                <Skeleton className="h-4 w-full mt-2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : templatesWithPlaceholders && templatesWithPlaceholders.length > 0 ? (
        <div className="space-y-6">
          {templatesWithPlaceholders.map((template) => (
            <Card key={template.id}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle>{template.name.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</CardTitle>
                  <CardDescription>Used for: {template.name === 'match_notification' ? 'Notifying new matches' : 'Reminding about upcoming meetings'}</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => handleEditClick(template)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Template
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-neutral-700 mb-1">Subject:</p>
                    <p className="text-sm bg-neutral-50 p-2 rounded">{template.subject}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-neutral-700 mb-1">Body:</p>
                    <pre className="text-sm bg-neutral-50 p-3 rounded whitespace-pre-wrap font-sans">
                      {template.body}
                    </pre>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-neutral-700 mb-2">Available Placeholders:</p>
                    <div className="flex flex-wrap gap-2">
                      {template.placeholders.map((placeholder) => (
                        <Badge key={placeholder} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          {`{${placeholder}}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-center py-6 text-neutral-500">No email templates found.</p>
      )}
      
      {/* Edit Template Dialog */}
      <Dialog open={editingTemplate !== null} onOpenChange={(open) => !open && setEditingTemplate(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Edit Email Template</DialogTitle>
          </DialogHeader>
          
          {editingTemplate && (
            <div className="space-y-4 py-4">
              <div>
                <label htmlFor="template-subject" className="block text-sm font-medium text-neutral-700 mb-1">
                  Subject Line
                </label>
                <Input
                  id="template-subject"
                  value={editedSubject}
                  onChange={(e) => setEditedSubject(e.target.value)}
                  className="w-full"
                />
              </div>
              
              <div>
                <label htmlFor="template-body" className="block text-sm font-medium text-neutral-700 mb-1">
                  Email Body
                </label>
                <Textarea
                  id="template-body"
                  value={editedBody}
                  onChange={(e) => setEditedBody(e.target.value)}
                  rows={15}
                  className="w-full font-mono text-sm"
                />
              </div>
              
              <div>
                <p className="text-sm font-medium text-neutral-700 mb-2">Available Placeholders:</p>
                <div className="flex flex-wrap gap-2">
                  {editingTemplate.placeholders.map((placeholder) => (
                    <Badge 
                      key={placeholder} 
                      variant="outline" 
                      className="bg-blue-50 text-blue-700 border-blue-200 cursor-pointer hover:bg-blue-100"
                      onClick={() => {
                        // Insert placeholder at cursor position in textarea
                        const textArea = document.getElementById('template-body') as HTMLTextAreaElement;
                        if (textArea) {
                          const cursorPos = textArea.selectionStart;
                          const placeholderText = `{${placeholder}}`;
                          const newValue = editedBody.substring(0, cursorPos) + 
                                          placeholderText + 
                                          editedBody.substring(cursorPos);
                          setEditedBody(newValue);
                          // Set focus back to textarea
                          setTimeout(() => {
                            textArea.focus();
                            textArea.setSelectionRange(cursorPos + placeholderText.length, cursorPos + placeholderText.length);
                          }, 0);
                        }
                      }}
                    >
                      {`{${placeholder}}`}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-neutral-500 mt-2">
                  Click a placeholder to insert it at the cursor position
                </p>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setEditingTemplate(null)}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button 
              onClick={handleSave}
              disabled={updateTemplateMutation.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmailTemplates;
