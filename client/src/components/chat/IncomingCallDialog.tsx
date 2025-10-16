
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Video, Phone, PhoneOff } from 'lucide-react';

interface IncomingCallDialogProps {
  isOpen: boolean;
  callerName: string;
  callerPhotoUrl?: string | null;
  onAccept: () => void;
  onReject: () => void;
}

export default function IncomingCallDialog({
  isOpen,
  callerName,
  callerPhotoUrl,
  onAccept,
  onReject
}: IncomingCallDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <DialogTitle className="flex items-center justify-center gap-2">
            <Video className="h-5 w-5" />
            Incoming Video Call
          </DialogTitle>
          <DialogDescription>
            {callerName} is calling you
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center gap-6 py-4">
          {/* Caller avatar */}
          <Avatar className="h-24 w-24">
            <AvatarImage src={callerPhotoUrl || undefined} />
            <AvatarFallback className="text-2xl">
              {callerName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="text-center">
            <h3 className="text-lg font-semibold">{callerName}</h3>
            <p className="text-sm text-muted-foreground">wants to start a video call</p>
          </div>
          
          {/* Call action buttons */}
          <div className="flex items-center gap-4">
            <Button
              variant="destructive"
              size="lg"
              onClick={onReject}
              className="rounded-full w-16 h-16 p-0"
            >
              <PhoneOff className="h-6 w-6" />
            </Button>
            
            <Button
              variant="default"
              size="lg"
              onClick={onAccept}
              className="rounded-full w-16 h-16 p-0 bg-green-600 hover:bg-green-700"
            >
              <Phone className="h-6 w-6" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
