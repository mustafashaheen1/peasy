import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MessageSquare, Heart, Leaf } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export default function Footer() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('General Feedback');
  const { toast } = useToast();

  const feedbackMutation = useMutation({
    mutationFn: async (data: { message: string; category: string }) => {
      return await apiRequest('/api/feedback', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: 'Thank you for your feedback!',
        description: 'Your input helps us grow Peasy into something amazing.',
      });
      setMessage('');
      setCategory('General Feedback');
      setOpen(false);
    },
    onError: () => {
      toast({
        title: 'Oops!',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      toast({
        title: 'Empty feedback',
        description: 'Please share your thoughts with us.',
        variant: 'destructive',
      });
      return;
    }
    feedbackMutation.mutate({ message, category });
  };

  return (
    <footer className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-gray-900 dark:to-gray-800 border-t border-emerald-200 dark:border-gray-700 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Left Section - Branding */}
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-br from-emerald-500 to-green-600 p-2 rounded-lg">
              <Leaf className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Peasy</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Where growth flows naturally</p>
            </div>
          </div>

          {/* Center Section - Prototype Notice */}
          <div className="flex-1 text-center max-w-xl">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-emerald-200 dark:border-gray-700">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <Heart className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  You're experiencing the first draft of Peasy
                </p>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Your feedback will help us nurture this platform into something truly special
              </p>
            </div>
          </div>

          {/* Right Section - Feedback Button */}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white shadow-lg"
                data-testid="button-feedback"
              >
                <MessageSquare className="mr-2 h-5 w-5" />
                Share Feedback
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="flex items-center space-x-2">
                  <MessageSquare className="h-5 w-5 text-emerald-600" />
                  <span>Help Peasy Grow</span>
                </DialogTitle>
                <DialogDescription>
                  This is our first draft, and your insights are invaluable. What would make your experience better?
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Feedback Type</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger data-testid="select-feedback-category">
                      <SelectValue placeholder="Select feedback type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="General Feedback">General Feedback</SelectItem>
                      <SelectItem value="Feature Request">Feature Request</SelectItem>
                      <SelectItem value="Bug Report">Bug Report</SelectItem>
                      <SelectItem value="User Experience">User Experience</SelectItem>
                      <SelectItem value="Connection Quality">Connection Quality</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="feedback-message">Your Feedback</Label>
                  <Textarea
                    id="feedback-message"
                    placeholder="Share your thoughts, suggestions, or concerns..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={5}
                    className="resize-none"
                    data-testid="textarea-feedback"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    data-testid="button-cancel-feedback"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={feedbackMutation.isPending}
                    className="bg-emerald-600 hover:bg-emerald-700"
                    data-testid="button-submit-feedback"
                  >
                    {feedbackMutation.isPending ? 'Sending...' : 'Send Feedback'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-6 pt-6 border-t border-emerald-200 dark:border-gray-700">
          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            © {new Date().getFullYear()} Peasy. Helping professionals grow together naturally.
          </p>
        </div>
      </div>
    </footer>
  );
}
