'use client';
import { useEffect, useRef } from 'react';
import { GarticStroke } from '@/lib/types/gartic';

interface Props { onStrokesChange: (s: GarticStroke[]) => void; color: string; width: number; tool: 'pen'|'eraser'; externalClear?: number; }

function draw(ctx: CanvasRenderingContext2D, strokes: GarticStroke[], w: number, h: number) {
  strokes.forEach((s) => {
    if (s.points.length < 2) return;
    ctx.beginPath(); ctx.strokeStyle = s.color; ctx.lineWidth = s.width * Math.min(w,h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.moveTo(s.points[0][0]*w, s.points[0][1]*h);
    s.points.slice(1).forEach(([x,y]) => ctx.lineTo(x*w, y*h));
    ctx.stroke();
  });
}

export function GarticCanvas({ onStrokesChange, color, width, tool, externalClear }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const strokesRef = useRef<GarticStroke[]>([]);
  const current = useRef<[number,number][]>([]);
  const drawing = useRef(false);

  const repaint = () => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,c.width,c.height);
    draw(ctx, strokesRef.current, c.width, c.height);
    if (current.current.length >= 2) draw(ctx, [{ points: current.current, color: tool==='eraser'?'#ffffff':color, width, tool }], c.width, c.height);
  };

  useEffect(() => { strokesRef.current=[]; current.current=[]; const c=canvasRef.current; if(!c)return; const ctx=c.getContext('2d')!; ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,c.width,c.height); onStrokesChange([]); }, [externalClear]); // eslint-disable-line

  useEffect(() => {
    const container = containerRef.current, canvas = canvasRef.current; if (!container||!canvas) return;
    const ro = new ResizeObserver(() => { const {width:w,height:h}=container.getBoundingClientRect(); canvas.width=w; canvas.height=h; const ctx=canvas.getContext('2d')!; ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,w,h); draw(ctx,strokesRef.current,w,h); });
    ro.observe(container); return () => ro.disconnect();
  }, []);

  function pos(e: React.MouseEvent|React.TouchEvent): [number,number]|null {
    const c=canvasRef.current; if(!c) return null;
    const r=c.getBoundingClientRect();
    const cx='touches' in e?e.touches[0]?.clientX:e.clientX;
    const cy='touches' in e?e.touches[0]?.clientY:e.clientY;
    if(cx===undefined||cy===undefined) return null;
    return [(cx-r.left)/r.width,(cy-r.top)/r.height];
  }

  function onStart(e: React.MouseEvent|React.TouchEvent) { e.preventDefault(); const p=pos(e); if(!p)return; drawing.current=true; current.current=[p]; repaint(); }
  function onMove(e: React.MouseEvent|React.TouchEvent) { if(!drawing.current)return; e.preventDefault(); const p=pos(e); if(!p)return; current.current.push(p); repaint(); }
  function onEnd() {
    if(!drawing.current)return; drawing.current=false;
    if(current.current.length<2){current.current=[];return;}
    strokesRef.current=[...strokesRef.current,{points:[...current.current],color:tool==='eraser'?'#ffffff':color,width,tool}];
    current.current=[]; onStrokesChange([...strokesRef.current]); repaint();
  }

  return (
    <div ref={containerRef} className="relative w-full h-full touch-none select-none" style={{cursor:tool==='eraser'?'cell':'crosshair'}}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full"
        onMouseDown={onStart} onMouseMove={onMove} onMouseUp={onEnd} onMouseLeave={onEnd}
        onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} />
    </div>
  );
}
