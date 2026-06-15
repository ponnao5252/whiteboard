import { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useCanvas } from '../hooks/useCanvas';
import { Toolbar } from './Toolbar';
import type { Tool } from '../types';

interface WhiteboardProps {
  roomId: string;
}

export function Whiteboard({ roomId }: WhiteboardProps) {
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#1a1a1a');
  const [lineWidth, setLineWidth] = useState(4);

  const socketRef = useSocket(roomId);
  const { canvasRef, startDrawing, draw, stopDrawing, clearCanvas } = useCanvas({
    socketRef,
    roomId,
    color,
    lineWidth,
    tool,
  });

  return (
    <div className="whiteboard-container">
      <Toolbar
        tool={tool}
        color={color}
        lineWidth={lineWidth}
        onToolChange={setTool}
        onColorChange={setColor}
        onLineWidthChange={setLineWidth}
        onClear={clearCanvas}
      />
      <div className="canvas-wrapper">
        <canvas
          ref={canvasRef}
          className={`whiteboard-canvas ${tool === 'eraser' ? 'cursor-eraser' : 'cursor-pen'}`}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>
    </div>
  );
}
