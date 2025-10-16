import { sendChatMessage } from './websocket';

export interface VideoCallState {
  isInCall: boolean;
  isInitiator: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  peerConnection: RTCPeerConnection | null;
}

export type VideoCallEvent = 
  | { type: 'call_initiated', matchId: number, offer: RTCSessionDescriptionInit }
  | { type: 'call_answered', matchId: number, answer: RTCSessionDescriptionInit }
  | { type: 'ice_candidate', matchId: number, candidate: RTCIceCandidateInit }
  | { type: 'call_ended', matchId: number }
  | { type: 'call_rejected', matchId: number };

let videoCallState: VideoCallState = {
  isInCall: false,
  isInitiator: false,
  localStream: null,
  remoteStream: null,
  peerConnection: null
};

let eventListeners: ((event: VideoCallEvent) => void)[] = [];

// STUN servers for NAT traversal
const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

/**
 * Initialize a video call
 */
export async function initiateVideoCall(matchId: number): Promise<boolean> {
  try {
    // If already in a call, end the previous one first
    if (videoCallState.isInCall) {
      console.log('Ending previous call before starting new one');
      await endVideoCall(matchId);
    }

    // Get user media (camera and microphone)
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    videoCallState.localStream = stream;
    videoCallState.isInitiator = true;
    videoCallState.isInCall = true;

    // Create peer connection
    const peerConnection = new RTCPeerConnection({ iceServers });
    videoCallState.peerConnection = peerConnection;

    // Add local stream to peer connection
    stream.getTracks().forEach(track => {
      peerConnection.addTrack(track, stream);
    });

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      videoCallState.remoteStream = event.streams[0];
      notifyListeners({ type: 'call_answered', matchId, answer: {} } as any);
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        // Send ICE candidate via chat system
        sendVideoCallMessage(matchId, {
          type: 'ice_candidate',
          matchId,
          candidate: event.candidate
        });
      }
    };

    // Create offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    // Send offer via chat system
    sendVideoCallMessage(matchId, {
      type: 'call_initiated',
      matchId,
      offer: offer
    });

    return true;
  } catch (error) {
    console.error('Error initiating video call:', error);
    
    // Check if it's a permission error
    if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError') {
        console.error('Camera/microphone permission denied');
      } else if (error.name === 'NotFoundError') {
        console.error('No camera/microphone found');
      } else if (error.name === 'NotReadableError') {
        console.error('Camera/microphone already in use');
      }
    }
    
    await endVideoCall(matchId);
    return false;
  }
}

/**
 * Answer a video call
 */
export async function answerVideoCall(matchId: number, offer: RTCSessionDescriptionInit): Promise<boolean> {
  try {
    if (videoCallState.isInCall) {
      console.warn('Already in a call');
      return false;
    }

    // Get user media
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    videoCallState.localStream = stream;
    videoCallState.isInitiator = false;
    videoCallState.isInCall = true;

    // Create peer connection
    const peerConnection = new RTCPeerConnection({ iceServers });
    videoCallState.peerConnection = peerConnection;

    // Add local stream
    stream.getTracks().forEach(track => {
      peerConnection.addTrack(track, stream);
    });

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      videoCallState.remoteStream = event.streams[0];
      notifyListeners({ type: 'call_answered', matchId, answer: {} } as any);
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        sendVideoCallMessage(matchId, {
          type: 'ice_candidate',
          matchId,
          candidate: event.candidate
        });
      }
    };

    // Set remote description and create answer
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    // Send answer
    sendVideoCallMessage(matchId, {
      type: 'call_answered',
      matchId,
      answer: answer
    });

    return true;
  } catch (error) {
    console.error('Error answering video call:', error);
    await endVideoCall(matchId);
    return false;
  }
}

/**
 * Handle incoming call answer
 */
export async function handleCallAnswer(answer: RTCSessionDescriptionInit): Promise<void> {
  if (!videoCallState.peerConnection) {
    console.error('No peer connection available');
    return;
  }

  try {
    await videoCallState.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  } catch (error) {
    console.error('Error handling call answer:', error);
  }
}

/**
 * Handle ICE candidate
 */
export async function handleIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
  if (!videoCallState.peerConnection) {
    console.error('No peer connection available');
    return;
  }

  try {
    await videoCallState.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (error) {
    console.error('Error handling ICE candidate:', error);
  }
}

/**
 * End video call
 */
export async function endVideoCall(matchId: number): Promise<void> {
  // Send end call message
  if (videoCallState.isInCall) {
    sendVideoCallMessage(matchId, {
      type: 'call_ended',
      matchId
    });
  }

  // Close peer connection
  if (videoCallState.peerConnection) {
    videoCallState.peerConnection.close();
    videoCallState.peerConnection = null;
  }

  // Stop local stream
  if (videoCallState.localStream) {
    videoCallState.localStream.getTracks().forEach(track => track.stop());
    videoCallState.localStream = null;
  }

  // Reset state
  videoCallState.remoteStream = null;
  videoCallState.isInCall = false;
  videoCallState.isInitiator = false;
}

/**
 * Reject a video call
 */
export function rejectVideoCall(matchId: number): void {
  sendVideoCallMessage(matchId, {
    type: 'call_rejected',
    matchId
  });
}

/**
 * Send video call signaling messages via the existing chat system
 */
function sendVideoCallMessage(matchId: number, message: VideoCallEvent): void {
  // Send as a special chat message that will be handled differently
  sendChatMessage(matchId, `__VIDEO_CALL_SIGNAL__${JSON.stringify(message)}`);
}

/**
 * Add event listener for video call events
 */
export function addVideoCallListener(listener: (event: VideoCallEvent) => void): () => void {
  eventListeners.push(listener);

  return () => {
    eventListeners = eventListeners.filter(l => l !== listener);
  };
}

/**
 * Get current video call state
 */
export function getVideoCallState(): VideoCallState {
  return { ...videoCallState };
}

/**
 * Toggle mute/unmute audio
 */
export function toggleAudio(): boolean {
  if (!videoCallState.localStream) return false;

  const audioTrack = videoCallState.localStream.getAudioTracks()[0];
  if (audioTrack) {
    audioTrack.enabled = !audioTrack.enabled;
    return audioTrack.enabled;
  }
  return false;
}

/**
 * Toggle video on/off
 */
export function toggleVideo(): boolean {
  if (!videoCallState.localStream) return false;

  const videoTrack = videoCallState.localStream.getVideoTracks()[0];
  if (videoTrack) {
    videoTrack.enabled = !videoTrack.enabled;
    return videoTrack.enabled;
  }
  return false;
}

function notifyListeners(event: any): void {
  eventListeners.forEach(listener => listener(event));
}

/**
 * Force reset video call state (useful when state gets stuck)
 */
export function resetVideoCallState(): void {
  // Stop local stream if it exists
  if (videoCallState.localStream) {
    videoCallState.localStream.getTracks().forEach(track => track.stop());
  }

  // Close peer connection if it exists
  if (videoCallState.peerConnection) {
    videoCallState.peerConnection.close();
  }

  // Reset state
  videoCallState = {
    isInCall: false,
    isInitiator: false,
    localStream: null,
    remoteStream: null,
    peerConnection: null
  };

  console.log('Video call state reset');
}