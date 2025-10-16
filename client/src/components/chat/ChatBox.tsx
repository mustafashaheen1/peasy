import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/context/AuthContext';
import { Send, Loader2 } from 'lucide-react';
import { ChatMessage } from '@shared/schema';
import { formatDistanceToNow } from 'date-fns';
import { initWebSocket, addWebSocketListener, sendChatMessage, markMessagesAsRead } from '@/lib/websocket';
import { Video } from 'lucide-react'; // Import Video icon
import { initiateVideoCall, answerVideoCall, rejectVideoCall, addVideoCallListener, resetVideoCallState, endVideoCall } from '@/lib/webrtc';
import VideoCallDialog from '@/components/chat/VideoCallDialog';
import IncomingCallDialog from '@/components/chat/IncomingCallDialog';

interface ChatBoxProps {
  matchId: number;
  matchName?: string;
  matchPhotoUrl?: string | null;
}

export default function ChatBox({ matchId, matchName = 'Match', matchPhotoUrl }: ChatBoxProps) {
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Store previous messages count to detect new messages
  const [prevMessagesCount, setPrevMessagesCount] = useState<number>(0);
  const [prevMessages, setPrevMessages] = useState<ChatMessage[]>([]);

  // Video call state
  const [isVideoCallDialogOpen, setIsVideoCallDialogOpen] = useState(false);
  const [isIncomingCallDialogOpen, setIsIncomingCallDialogOpen] = useState(false);
  const [incomingCallOffer, setIncomingCallOffer] = useState<RTCSessionDescriptionInit | null>(null);
  const [callStatus, setCallStatus] = useState<'idle' | 'calling' | 'connected' | 'ended'>('idle');
  const [callTimeoutId, setCallTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const [callStartTime, setCallStartTime] = useState<Date | null>(null);
  const [ringTone, setRingTone] = useState<HTMLAudioElement | null>(null);

  // Fetch chat messages
  const { data: allMessages, isLoading, refetch } = useQuery({
    queryKey: ['/api/matches', matchId, 'messages'],
    queryFn: async () => {
      const res = await fetch(`/api/matches/${matchId}/messages`);
      if (!res.ok) throw new Error('Failed to fetch messages');
      return res.json() as Promise<ChatMessage[]>;
    },
    // Still poll occasionally in case WebSocket misses messages
    refetchInterval: 10000, 
  });

  // Filter out video call signaling messages from display  
  const messages = useMemo(() => {
    return allMessages?.filter(msg => 
      !msg.content.startsWith('__VIDEO_CALL_SIGNAL__')
    ) || [];
  }, [allMessages]);

  // Process video call signals from message history
  useEffect(() => {
    if (!allMessages) return;
    
    const videoCallSignals = allMessages.filter(msg => 
      msg.content.startsWith('__VIDEO_CALL_SIGNAL__') && 
      msg.senderId !== user?.id
    );
    
    videoCallSignals.forEach(msg => {
      try {
        const signalData = JSON.parse(msg.content.replace('__VIDEO_CALL_SIGNAL__', ''));
        handleVideoCallSignal(signalData);
      } catch (error) {
        console.error('Error processing video call signal from history:', error);
      }
    });
  }, [allMessages, user?.id]);

  // Initialize ring tone audio with proper phone ring pattern
  useEffect(() => {
    let audioContext: AudioContext | null = null;
    let ringToneBuffer: AudioBuffer | null = null;
    
    const createPhoneRingTone = async () => {
      try {
        audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const sampleRate = audioContext.sampleRate;
        const duration = 4; // 4 seconds: 2 rings + 2 pauses
        const buffer = audioContext.createBuffer(1, sampleRate * duration, sampleRate);
        const data = buffer.getChannelData(0);
        
        // Create classic phone ring pattern: ring-ring-pause-ring-ring-pause
        for (let i = 0; i < data.length; i++) {
          const time = i / sampleRate;
          let amplitude = 0;
          
          // Ring pattern timing
          if ((time < 0.4) || (time >= 0.6 && time < 1.0) || (time >= 2.0 && time < 2.4) || (time >= 2.6 && time < 3.0)) {
            // Create dual-tone ring (440Hz + 480Hz like old phones)
            const tone1 = Math.sin(2 * Math.PI * 440 * time);
            const tone2 = Math.sin(2 * Math.PI * 480 * time);
            amplitude = (tone1 + tone2) * 0.3;
            
            // Add ring envelope for realistic sound
            const ringEnvelope = Math.sin(2 * Math.PI * 20 * time) * 0.3 + 0.7;
            amplitude *= ringEnvelope;
          }
          
          data[i] = amplitude;
        }
        
        ringToneBuffer = buffer;
        
        // Create HTML audio element for easier control
        const audio = new Audio();
        const blob = await bufferToWav(buffer);
        audio.src = URL.createObjectURL(blob);
        audio.loop = true;
        audio.volume = 0.4;
        setRingTone(audio);
        
      } catch (error) {
        console.warn('Could not create custom ring tone, using fallback');
        // Fallback to simple audio
        const audio = new Audio();
        audio.src = 'data:audio/wav;base64,UklGRlwGAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YTgGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmUZBDOPzvLXeSYFJoLM8N2QOwkSXq/s5Z9OFAhGq9f2zn4rBjuHzfPfkD0IElme1/LQdyIF';
        audio.loop = true;
        audio.volume = 0.4;
        setRingTone(audio);
      }
    };
    
    // Helper function to convert AudioBuffer to WAV blob
    const bufferToWav = async (buffer: AudioBuffer): Promise<Blob> => {
      const length = buffer.length;
      const arrayBuffer = new ArrayBuffer(44 + length * 2);
      const view = new DataView(arrayBuffer);
      const data = buffer.getChannelData(0);
      
      // WAV header
      const writeString = (offset: number, string: string) => {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      };
      
      writeString(0, 'RIFF');
      view.setUint32(4, 36 + length * 2, true);
      writeString(8, 'WAVE');
      writeString(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, buffer.sampleRate, true);
      view.setUint32(28, buffer.sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeString(36, 'data');
      view.setUint32(40, length * 2, true);
      
      // Convert float samples to 16-bit PCM
      let offset = 44;
      for (let i = 0; i < length; i++) {
        const sample = Math.max(-1, Math.min(1, data[i]));
        view.setInt16(offset, sample * 0x7FFF, true);
        offset += 2;
      }
      
      return new Blob([arrayBuffer], { type: 'audio/wav' });
    };
    
    createPhoneRingTone();
    
    return () => {
      if (audioContext) {
        audioContext.close();
      }
    };
  }, []);

  // Check for new messages and show notification
  useEffect(() => {
    if (!messages) return;

    // If this is not the first load and we have new messages
    if (prevMessagesCount > 0 && messages.length > prevMessagesCount) {
      const newMessages = messages.filter(msg => 
        msg.senderId !== user?.id && 
        !prevMessages.some((prevMsg: ChatMessage) => prevMsg.id === msg.id)
      );

      // If there are new messages from the other person, show a notification
      if (newMessages.length > 0) {
        toast({
          title: `New message from ${matchName}`,
          description: newMessages[0].content.length > 50 
            ? newMessages[0].content.substring(0, 50) + '...' 
            : newMessages[0].content,
        });
      }
    }

    // Update previous state for next comparison
    setPrevMessagesCount(messages.length);
    setPrevMessages(messages);
  }, [messages, user?.id, matchName, prevMessagesCount, prevMessages, toast]);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest(`/api/matches/${matchId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content })
      });
    },
    onSuccess: () => {
      // Clear the input field
      setMessage('');

      // Invalidate the query to refresh messages
      queryClient.invalidateQueries({ queryKey: ['/api/matches', matchId, 'messages'] });

      // Also invalidate unread count query
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to send message',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize WebSocket when component mounts
  useEffect(() => {
    if (!user?.id) return;

    // Initialize WebSocket connection
    initWebSocket(user.id);

    // Add WebSocket event listener
    const removeListener = addWebSocketListener((event) => {
      // Handle video call signals
      if (event.type === 'video_call_signal') {
        try {
          const signalData = JSON.parse(event.signal);
          handleVideoCallSignal(signalData);
        } catch (error) {
          console.error('Error parsing video call signal:', error);
        }
        return;
      }

      // Handle regular chat messages
      if (event.type === 'new_message' && event.message.matchId === matchId) {
        // Check if this is a video call signal (for backward compatibility)
        if (event.message.content.startsWith('__VIDEO_CALL_SIGNAL__')) {
          // Handle video call signal
          try {
            const signalData = JSON.parse(event.message.content.replace('__VIDEO_CALL_SIGNAL__', ''));
            handleVideoCallSignal(signalData);
          } catch (error) {
            console.error('Error parsing video call signal:', error);
          }
          return; // Don't show notifications for video call signals
        }

        // Refetch messages when we receive a new message for this match
        refetch();

        // Show notification for messages from the other person (but not for video call signals)
        if (event.message.senderId !== user.id) {
          toast({
            title: `New message from ${matchName}`,
            description: event.message.content.length > 50 
              ? event.message.content.substring(0, 50) + '...' 
              : event.message.content,
          });
        }
      }
    });

    // Cleanup function
    return () => {
      removeListener();
    };
  }, [user?.id, matchId, refetch, toast, matchName]);

  // Mark messages as read when the component mounts
  useEffect(() => {
    const markAsRead = async () => {
      try {
        // Try to mark messages as read via WebSocket first
        markMessagesAsRead(matchId);

        // Fallback to HTTP
        await fetch(`/api/matches/${matchId}/messages/read`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        // Invalidate unread count
        queryClient.invalidateQueries({ queryKey: ['/api/messages/unread'] });
      } catch (error) {
        console.error('Failed to mark messages as read:', error);
      }
    };

    if (matchId) {
      markAsRead();
    }
  }, [matchId, queryClient]);

  // Cleanup video call on component unmount
  useEffect(() => {
    return () => {
      // Clear any pending timeouts
      if (callTimeoutId) {
        clearTimeout(callTimeoutId);
      }
      // End any active video calls
      if (matchId) {
        endVideoCall(matchId);
      }
    };
  }, []);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      const messageToSend = message.trim();
      // Clear input immediately for better UX
      setMessage('');
      
      // Try to send via WebSocket first
      try {
        sendChatMessage(matchId, messageToSend);
        // Also send via HTTP to ensure message is saved
        sendMessageMutation.mutate(messageToSend);
      } catch (error) {
        // Fallback to HTTP if WebSocket fails
        console.error('WebSocket send failed, falling back to HTTP:', error);
        sendMessageMutation.mutate(messageToSend);
      }
    }
  };

  const getNameInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Helper functions for ring tone management
  const startRinging = () => {
    if (ringTone) {
      ringTone.currentTime = 0;
      ringTone.play().catch(console.error);
    }
  };

  const stopRinging = () => {
    if (ringTone) {
      ringTone.pause();
      ringTone.currentTime = 0;
    }
  };

  // Helper function to send call notification to chat
  const sendCallNotification = async (type: 'missed' | 'completed' | 'rejected', duration?: number) => {
    if (!matchId) return;

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let message = '';
    
    switch (type) {
      case 'missed':
        message = `📞 Missed video call at ${timestamp}`;
        break;
      case 'completed':
        const durationText = duration ? ` (${Math.floor(duration / 60)}m ${duration % 60}s)` : '';
        message = `📞 Video call completed at ${timestamp}${durationText}`;
        break;
      case 'rejected':
        message = `📞 Video call declined at ${timestamp}`;
        break;
    }

    try {
      // Send call notification as a system message
      await fetch(`/api/matches/${matchId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: message,
          isSystemMessage: true
        })
      });

      // Invalidate queries to refresh the chat
      queryClient.invalidateQueries({ queryKey: [`/api/matches/${matchId}/messages`] });
    } catch (error) {
      console.error('Failed to send call notification:', error);
    }
  };

  const handleVideoCallSignal = (signal: any) => { // Updated type for signal
    switch (signal.type) {
      case 'call_initiated':
        setIncomingCallOffer(signal.offer);
        setIsIncomingCallDialogOpen(true);
        startRinging(); // Start ringing when incoming call
        break;
      case 'call_answered':
        setCallStatus('connected');
        setCallStartTime(new Date()); // Track call start time
        setIsVideoCallDialogOpen(true);
        stopRinging(); // Stop ringing when call is answered
        // Clear timeout when call is answered
        if (callTimeoutId) {
          clearTimeout(callTimeoutId);
          setCallTimeoutId(null);
        }
        break;
      case 'ice_candidate':
        // handleIceCandidate(signal.candidate);  // Removed since handleIceCandidate is not defined here and is handled in VideoCallDialog
        break;
      case 'call_ended':
      case 'call_rejected':
        setCallStatus('ended');
        setIsVideoCallDialogOpen(false);
        setIsIncomingCallDialogOpen(false);
        setIncomingCallOffer(null);
        stopRinging(); // Stop ringing when call ends or is rejected
        
        // Send call completion notification if call was connected
        if (callStartTime && signal.type === 'call_ended') {
          const callDuration = Math.floor((new Date().getTime() - callStartTime.getTime()) / 1000);
          sendCallNotification('completed', callDuration);
        }
        
        // Clear call tracking
        setCallStartTime(null);
        
        // Clear timeout
        if (callTimeoutId) {
          clearTimeout(callTimeoutId);
          setCallTimeoutId(null);
        }
        // Reset status after a brief delay
        setTimeout(() => setCallStatus('idle'), 2000);
        break;
    }
  };

  const handleStartVideoCall = async () => {
    if (!matchId) return;

    try {
      // Reset any stuck video call state first
      resetVideoCallState();
      setCallStatus('calling');
      
      const success = await initiateVideoCall(matchId);
      if (success) {
        // Start ringing sound for outgoing call
        startRinging();
        
        // Set timeout for call (30 seconds)
        const timeoutId = setTimeout(() => {
          setCallStatus('ended');
          stopRinging(); // Stop ringing on timeout
          resetVideoCallState();
          // Send missed call notification to chat
          sendCallNotification('missed');
          toast({
            title: "Call timeout",
            description: `${matchName} didn't answer the call`,
            variant: "destructive",
          });
          // Reset status after showing message
          setTimeout(() => setCallStatus('idle'), 3000);
        }, 15000);
        
        setCallTimeoutId(timeoutId);
        
        toast({
          title: "Video call initiated",
          description: "Waiting for the other person to answer...",
        });
      } else {
        setCallStatus('idle');
        toast({
          title: "Camera/microphone access required",
          description: "Please allow camera and microphone permissions in your browser settings and try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error starting video call:', error);
      setCallStatus('idle');
      toast({
        title: "Video call failed",
        description: "Unable to access camera/microphone. Check your browser permissions.",
        variant: "destructive",
      });
    }
  };

  const handleAcceptCall = async () => {
    if (!matchId || !incomingCallOffer) return;

    stopRinging(); // Stop ringing when call is accepted
    const success = await answerVideoCall(matchId, incomingCallOffer);
    if (success) {
      setIsIncomingCallDialogOpen(false);
      setIsVideoCallDialogOpen(true);
      setIncomingCallOffer(null);
    } else {
      toast({
        title: "Failed to answer call",
        description: "Please check your camera and microphone permissions.",
        variant: "destructive",
      });
      setIsIncomingCallDialogOpen(false);
      setIncomingCallOffer(null);
    }
  };

  const handleRejectCall = () => {
    if (!matchId) return;

    stopRinging(); // Stop ringing when call is rejected
    rejectVideoCall(matchId);
    // Send rejected call notification to chat
    sendCallNotification('rejected');
    setIsIncomingCallDialogOpen(false);
    setIncomingCallOffer(null);
  };

    // Dummy participant name and photo for video call dialogs
    const participantName = matchName;
    const participantPhotoUrl = matchPhotoUrl;

  return (
    <>
    <Card className="flex flex-col h-[600px] shadow-md">
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : messages && messages.length > 0 ? (
          <>
            {messages.map((msg) => {
              // Check if this is a system message (call notifications)
              if (msg.isSystemMessage) {
                return (
                  <div key={msg.id} className="flex justify-center my-2">
                    <div className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full border">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              // Regular user messages
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2 ${
                    msg.senderId === user?.id ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.senderId !== user?.id && (
                    <Avatar className="h-8 w-8">
                      {matchPhotoUrl ? (
                        <AvatarImage src={matchPhotoUrl} alt={matchName} />
                      ) : (
                        <AvatarFallback>{getNameInitials(matchName)}</AvatarFallback>
                      )}
                    </Avatar>
                  )}
                  <div
                    className={`max-w-[80%] ${
                      msg.senderId === user?.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary'
                    } rounded-lg p-3`}
                  >
                    <div className="text-sm">{msg.content}</div>
                    <div className="text-xs opacity-70 mt-1">
                      {formatDistanceToNow(new Date(msg.createdAt))}
                    </div>
                  </div>
                  {msg.senderId === user?.id && (
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>
                        {user.firstName && user.lastName
                          ? getNameInitials(`${user.firstName} ${user.lastName}`)
                          : 'You'}
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <p className="mb-2">No messages yet</p>
            <p className="text-sm">Start the conversation with {matchName}!</p>
          </div>
        )}
      </CardContent>
       <CardFooter className="p-4 border-t">
        <div className="flex flex-col gap-2 w-full">
          <div className="flex gap-2">
            <Button
              onClick={handleStartVideoCall}
              variant={callStatus === 'calling' ? 'default' : 'outline'}
              size="sm"
              disabled={callStatus === 'calling'}
              className={`flex items-center gap-1 transition-colors ${
                callStatus === 'calling' 
                  ? 'animate-pulse bg-blue-600 hover:bg-blue-700' 
                  : callStatus === 'connected'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : callStatus === 'ended'
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : ''
              }`}
            >
              <Video className="h-4 w-4" />
              {callStatus === 'calling' 
                ? 'Calling...' 
                : callStatus === 'connected'
                ? 'Connected'
                : callStatus === 'ended'
                ? 'Call Ended'
                : 'Video Call'
              }
            </Button>
          </div>
          <form onSubmit={handleSendMessage} className="flex gap-2 w-full">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1"
              disabled={sendMessageMutation.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!message.trim() || sendMessageMutation.isPending}
          >
            {sendMessageMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
          </form>
        </div>
      </CardFooter>
    </Card>

    {/* Video call dialogs */}
    <VideoCallDialog
      isOpen={isVideoCallDialogOpen}
      onClose={() => setIsVideoCallDialogOpen(false)}
      matchId={matchId || 0}
      participantName={participantName || 'Unknown'}
    />

    <IncomingCallDialog
      isOpen={isIncomingCallDialogOpen}
      callerName={participantName || 'Unknown'}
      callerPhotoUrl={participantPhotoUrl}
      onAccept={handleAcceptCall}
      onReject={handleRejectCall}
    />
  </>
  );
}