import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export function useSocket(roomId: string) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    socketRef.current = io(SERVER_URL);
    socketRef.current.emit('join-room', roomId);

    return () => {
      socketRef.current?.disconnect();
    };
  }, [roomId]);

  return socketRef;
}
