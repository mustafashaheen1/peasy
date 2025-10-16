
import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Phone, 
  PhoneOff,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { 
  getVideoCallState, 
  endVideoCall, 
  toggleAudio, 
  toggleVideo,
  addVideoCallListener,
  VideoCallEvent 
} from '@/lib/webrtc';

interface VideoCallDialogProps {
  isOpen: boolean;
  onClose: () => void;
  matchId: number;
  participantName: string;
}

export default function VideoCallDialog({ 
  isOpen, 
  onClose, 
  matchId, 
  participantName 
}: VideoCallDialogProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [callState, setCallState] = useState(getVideoCallState());
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Update video streams when they change
  useEffect(() => {
    const updateState = () => {
      const state = getVideoCallState();
      setCallState(state);

      // Update local video
      if (localVideoRef.current && state.localStream) {
        localVideoRef.current.srcObject = state.localStream;
      }

      // Update remote video
      if (remoteVideoRef.current && state.remoteStream) {
        remoteVideoRef.current.srcObject = state.remoteStream;
      }
    };

    // Listen for video call events
    const removeListener = addVideoCallListener((event: VideoCallEvent) => {
      updateState();
    });

    // Initial update
    updateState();

    return removeListener;
  }, []);

  // Handle ending the call
  const handleEndCall = async () => {
    await endVideoCall(matchId);
    onClose();
  };

  // Handle audio toggle
  const handleToggleAudio = () => {
    const enabled = toggleAudio();
    setIsAudioEnabled(enabled);
  };

  // Handle video toggle
  const handleToggleVideo = () => {
    const enabled = toggleVideo();
    setIsVideoEnabled(enabled);
  };

  // Handle fullscreen toggle
  const handleToggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  if (!callState.isInCall) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className={`p-0 border-0 ${isFullscreen ? 'w-screen h-screen max-w-none' : 'sm:max-w-4xl sm:max-h-[80vh]'}`}
      >
        {!isFullscreen && (
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle>Video Call with {participantName}</DialogTitle>
          </DialogHeader>
        )}
        
        <div className={`relative bg-black ${isFullscreen ? 'h-screen' : 'h-96 md:h-[500px]'} rounded-b-lg overflow-hidden`}>
          {/* Remote video (main view) */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }} // Mirror effect
          />
          
          {/* Local video (picture-in-picture) */}
          <div className="absolute top-4 right-4 w-32 h-24 md:w-40 md:h-32 bg-gray-800 rounded-lg overflow-hidden border-2 border-white/20">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted // Always mute local video to prevent feedback
              className="w-full h-full object-cover"
              style={{ transform: 'scaleX(-1)' }} // Mirror effect
            />
          </div>

          {/* Call controls */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
            <Card className="flex items-center gap-2 p-2 bg-black/50 backdrop-blur-sm border-white/20">
              {/* Audio toggle */}
              <Button
                variant={isAudioEnabled ? "secondary" : "destructive"}
                size="sm"
                onClick={handleToggleAudio}
                className="rounded-full w-10 h-10 p-0"
              >
                {isAudioEnabled ? (
                  <Mic className="h-4 w-4" />
                ) : (
                  <MicOff className="h-4 w-4" />
                )}
              </Button>

              {/* Video toggle */}
              <Button
                variant={isVideoEnabled ? "secondary" : "destructive"}
                size="sm"
                onClick={handleToggleVideo}
                className="rounded-full w-10 h-10 p-0"
              >
                {isVideoEnabled ? (
                  <Video className="h-4 w-4" />
                ) : (
                  <VideoOff className="h-4 w-4" />
                )}
              </Button>

              {/* Fullscreen toggle */}
              <Button
                variant="secondary"
                size="sm"
                onClick={handleToggleFullscreen}
                className="rounded-full w-10 h-10 p-0"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>

              {/* End call */}
              <Button
                variant="destructive"
                size="sm"
                onClick={handleEndCall}
                className="rounded-full w-10 h-10 p-0 ml-2"
              >
                <PhoneOff className="h-4 w-4" />
              </Button>
            </Card>
          </div>

          {/* Call status */}
          <div className="absolute top-4 left-4">
            <Card className="px-3 py-1 bg-black/50 backdrop-blur-sm border-white/20">
              <span className="text-white text-sm">
                {callState.remoteStream ? 'Connected' : 'Connecting...'}
              </span>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
