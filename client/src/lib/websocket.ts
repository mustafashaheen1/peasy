/**
 * WebSocket client service for chat messaging
 */

import { ChatMessage } from '@shared/schema';

export type WebSocketEvent = 
  | { type: 'new_message', message: ChatMessage }
  | { type: 'message_sent', message: ChatMessage }
  | { type: 'messages_marked_read', matchId: number }
  | { type: 'video_call_signal', senderId: number, signal: string };

let socket: WebSocket | null = null;
let reconnectInterval: ReturnType<typeof setTimeout> | null = null;
let eventListeners: ((event: WebSocketEvent) => void)[] = [];
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;

/**
 * Initialize the WebSocket connection
 * @param userId The current user's ID
 */
export function initWebSocket(userId: number): void {
  if (socket) {
    // Don't initialize if already connected
    return;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/ws`;
  
  socket = new WebSocket(wsUrl);
  
  socket.onopen = () => {
    console.log('WebSocket connection established');
    reconnectAttempts = 0;
    
    // Authenticate the connection with the user's ID
    socket?.send(JSON.stringify({
      type: 'auth',
      userId: userId
    }));
  };
  
  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data) as WebSocketEvent;
      
      // Notify all registered listeners
      eventListeners.forEach(listener => {
        listener(data);
      });
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  };
  
  socket.onclose = (event) => {
    console.log('WebSocket connection closed:', event.code, event.reason);
    socket = null;
    
    // Attempt to reconnect
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      const delay = Math.pow(2, reconnectAttempts) * 1000;
      console.log(`Attempting to reconnect in ${delay}ms`);
      
      reconnectInterval = setTimeout(() => {
        reconnectAttempts++;
        initWebSocket(userId);
      }, delay);
    } else {
      console.error('Max reconnect attempts reached, giving up');
    }
  };
  
  socket.onerror = (error) => {
    console.error('WebSocket error:', error);
  };
}

/**
 * Add a listener for WebSocket events
 * @param listener A function to call when events are received
 * @returns A function to remove the listener
 */
export function addWebSocketListener(listener: (event: WebSocketEvent) => void): () => void {
  eventListeners.push(listener);
  
  return () => {
    eventListeners = eventListeners.filter(l => l !== listener);
  };
}

/**
 * Send a chat message via WebSocket
 * @param matchId The match ID
 * @param content The message content
 */
export function sendChatMessage(matchId: number, content: string): void {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.error('WebSocket not connected');
    throw new Error('WebSocket not connected');
  }
  
  socket.send(JSON.stringify({
    type: 'chat_message',
    matchId,
    content
  }));
}

/**
 * Mark messages in a match as read
 * @param matchId The match ID
 */
export function markMessagesAsRead(matchId: number): void {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.error('WebSocket not connected');
    return;
  }
  
  socket.send(JSON.stringify({
    type: 'mark_read',
    matchId
  }));
}

/**
 * Send video call signaling message via WebSocket
 * @param recipientId The recipient's user ID
 * @param signal The video call signal
 */
export function sendVideoCallSignal(recipientId: number, signal: any): void {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.error('WebSocket not connected');
    throw new Error('WebSocket not connected');
  }
  
  socket.send(JSON.stringify({
    type: 'video_call_signal',
    recipientId,
    signal
  }));
}

/**
 * Close the WebSocket connection
 */
export function closeWebSocket(): void {
  if (reconnectInterval) {
    clearTimeout(reconnectInterval);
    reconnectInterval = null;
  }
  
  if (socket) {
    socket.close();
    socket = null;
  }
  
  eventListeners = [];
  reconnectAttempts = 0;
}