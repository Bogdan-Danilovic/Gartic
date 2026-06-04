'use client';
import { useEffect, useRef } from 'react';
import { GarticStroke } from '@/lib/types/gartic';

interface Props { strokes: GarticStroke[]; }

function draw(ctx: CanvasRenderingContext2D, strokes: GarticStroke[], w: number, h: number) {
  ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,w,h);
  strokes.forEach((s) => {
    if(s.points.length<2) return;
    ctx.beginPath(); ctx.strokeStyle=s.color; ctx.lineWidth=s.width*Math.min(w,h);
    ctx.lineCap='round'; ctx.lineJoin='round';
    ctx.moveTo(s.points[0][0]*w,s.points[0][1]*h);
    s.points.slice(1).forEach(([x,y])=>ctx.lineTo(x*w,y*h)); ctx.stroke();
  });
}

export function StaticCanvas({ strokes }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el=containerRef.current, c=canvasRef.current; if(!el||!c) return;
    const ro = new ResizeObserver(() => { const {width:w,height:h}=el.getBoundingClientRect(); c.width=w; c.height=h; draw(c.getContext('2d')!,strokes,w,h); });
    ro.observe(el); return () => ro.disconnect();
  }, [strokes]);

  useEffect(() => {
    const c=canvasRef.current; if(!c||!c.width) return;
    draw(c.getContext('2d')!,strokes,c.width,c.height);
  }, [strokes]);

  return <div ref={containerRef} className="relative w-full h-full"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div>;
}
