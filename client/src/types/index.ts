export type Tool = 'pen' | 'eraser';

export interface DrawStartData {
  x: number;
  y: number;
  color: string;
  lineWidth: number;
  tool: Tool;
}

export interface DrawMoveData {
  x: number;
  y: number;
}
