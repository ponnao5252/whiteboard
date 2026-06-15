import { useEffect, useRef, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import type { Tool, DrawStartData, DrawMoveData } from '../types';

interface UseCanvasProps {
  socketRef: React.RefObject<Socket | null>;
  roomId: string;
  color: string;
  lineWidth: number;
  tool: Tool;
}

export function useCanvas({ socketRef, roomId, color, lineWidth, tool }: UseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current;
    return canvas ? canvas.getContext('2d') : null;
  }, []);

  const applyDrawStyle = useCallback(
    (ctx: CanvasRenderingContext2D, drawTool: Tool, drawColor: string, drawWidth: number) => {
      ctx.globalCompositeOperation = drawTool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = drawTool === 'eraser' ? 'rgba(0,0,0,1)' : drawColor;
      ctx.lineWidth = drawTool === 'eraser' ? drawWidth * 4 : drawWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    },
    []
  );

  // Remote drawing handlers
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const handleCanvasState = (imageData: string) => {
      const canvas = canvasRef.current;
      const ctx = getCtx();
      if (!canvas || !ctx) return;
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = imageData;
    };

    const handleDrawStart = (data: DrawStartData) => {
      const ctx = getCtx();
      if (!ctx) return;
      applyDrawStyle(ctx, data.tool, data.color, data.lineWidth);
      ctx.beginPath();
      ctx.moveTo(data.x, data.y);
    };

    const handleDrawMove = (data: DrawMoveData) => {
      const ctx = getCtx();
      if (!ctx) return;
      ctx.lineTo(data.x, data.y);
      ctx.stroke();
    };

    const handleDrawEnd = () => {
      const ctx = getCtx();
      ctx?.beginPath();
    };

    const handleClearCanvas = () => {
      const canvas = canvasRef.current;
      const ctx = getCtx();
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    socket.on('canvas-state', handleCanvasState);
    socket.on('draw-start', handleDrawStart);
    socket.on('draw-move', handleDrawMove);
    socket.on('draw-end', handleDrawEnd);
    socket.on('clear-canvas', handleClearCanvas);

    return () => {
      socket.off('canvas-state', handleCanvasState);
      socket.off('draw-start', handleDrawStart);
      socket.off('draw-move', handleDrawMove);
      socket.off('draw-end', handleDrawEnd);
      socket.off('clear-canvas', handleClearCanvas);
    };
  }, [socketRef, getCtx, applyDrawStyle]);

  // Canvas resize handler
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const imageData = canvas.toDataURL();
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = imageData;
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ('touches' in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      const ctx = getCtx();
      if (!ctx) return;
      isDrawing.current = true;
      const { x, y } = getPos(e);
      applyDrawStyle(ctx, tool, color, lineWidth);
      ctx.beginPath();
      ctx.moveTo(x, y);
      socketRef.current?.emit('draw-start', { roomId, x, y, color, lineWidth, tool });
    },
    [getCtx, tool, color, lineWidth, roomId, socketRef, applyDrawStyle]
  );

  const draw = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      if (!isDrawing.current) return;
      const ctx = getCtx();
      if (!ctx) return;
      const { x, y } = getPos(e);
      ctx.lineTo(x, y);
      ctx.stroke();
      socketRef.current?.emit('draw-move', { roomId, x, y });
    },
    [getCtx, roomId, socketRef]
  );

  const stopDrawing = useCallback(() => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    const ctx = getCtx();
    ctx?.beginPath();
    socketRef.current?.emit('draw-end', { roomId });

    // Save snapshot for new users
    const canvas = canvasRef.current;
    if (canvas) {
      socketRef.current?.emit('canvas-snapshot', {
        roomId,
        imageData: canvas.toDataURL(),
      });
    }
  }, [getCtx, roomId, socketRef]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = getCtx();
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    socketRef.current?.emit('clear-canvas', { roomId });
  }, [getCtx, roomId, socketRef]);

  return { canvasRef, startDrawing, draw, stopDrawing, clearCanvas };
}
