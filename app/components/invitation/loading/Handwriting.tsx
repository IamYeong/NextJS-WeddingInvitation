"use client";

import { useEffect, useRef } from "react";
import HandwritingPaths from "./HandwritingPaths";
import styles from "./InvitationLoading.module.css";

const WRITING_DURATION_MS = 7200;
const FINISHED_HOLD_MS = 650;
const FADE_DURATION_MS = 260;
const CANVAS_SCALE = 2;
const GATES = [
  { group: 0, x: 101, y: 392, width: 10, height: 10, start: 980, end: 1100, strokeWidth: 2 },
  { group: 0, x: 116, y: 378, width: 10, height: 15, start: 1070, end: 1250, strokeWidth: 1 },
  { group: 2, x: 302, y: 369, width: 11, height: 12, start: 6100, end: 6250, strokeWidth: 2 },
] as const;

type Point = { x: number; y: number };
type Brush = { points: Point[]; distances: number[]; length: number; outline: Path2D };

function readBrush(svg: SVGSVGElement, index: number): Brush | null {
  const path = svg.querySelector<SVGPathElement>(`#brush-${index}`)?.getAttribute("d");
  const outline = svg.querySelector<SVGPathElement>(`#ink-group-${index}`)?.getAttribute("d");
  if (!path || !outline) return null;
  const points = Array.from(path.matchAll(/[ML]([\d.]+) ([\d.]+)/g), match => ({ x: Number(match[1]), y: Number(match[2]) }));
  if (points.length < 2) return null;
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  return { points, distances, length: distances[distances.length - 1], outline: new Path2D(outline) };
}

function partialStroke(brush: Brush, distance: number): Path2D {
  const stroke = new Path2D();
  stroke.moveTo(brush.points[0].x, brush.points[0].y);
  for (let i = 1; i < brush.points.length; i++) {
    const point = brush.points[i];
    if (brush.distances[i] <= distance) {
      stroke.lineTo(point.x, point.y);
      continue;
    }
    const previous = brush.points[i - 1];
    const ratio = (distance - brush.distances[i - 1]) / (brush.distances[i] - brush.distances[i - 1]);
    stroke.lineTo(previous.x + ratio * (point.x - previous.x), previous.y + ratio * (point.y - previous.y));
    break;
  }
  return stroke;
}

function drawBrush(context: CanvasRenderingContext2D, brush: Brush, index: number, distance: number, time: number) {
  const stroke = partialStroke(brush, distance);
  const gates = GATES.filter(gate => gate.group === index);
  const outside = new Path2D();
  outside.rect(0, 350, 418, 120);
  gates.forEach(gate => outside.rect(gate.x, gate.y, gate.width, gate.height));
  context.save();
  context.clip(brush.outline);
  context.save();
  context.clip(outside, "evenodd");
  context.lineWidth = 6;
  context.stroke(stroke);
  context.restore();
  gates.forEach(gate => {
    const progress = Math.max(0, Math.min(1, (time - gate.start) / (gate.end - gate.start)));
    context.save();
    context.beginPath();
    context.rect(gate.x, gate.y, gate.width, gate.height);
    context.clip();
    context.lineWidth = gate.strokeWidth + (6 - gate.strokeWidth) * progress;
    context.stroke(stroke);
    context.restore();
  });
  context.restore();
}

export default function Handwriting() {
  const sourceRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const svg = sourceRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!svg || !canvas || !context) return;
    const candidates = Array.from({ length: 4 }, (_, index) => readBrush(svg, index));
    if (candidates.some(brush => !brush)) return;
    const brushes = candidates as Brush[];
    const totalLength = brushes.reduce((sum, brush) => sum + brush.length, 0);
    context.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, -350 * CANVAS_SCALE);
    context.strokeStyle = "#231F20";
    context.lineCap = "round";
    context.lineJoin = "round";
    let frame = 0;
    let timer = 0;
    let elapsed = 0;
    let lastTime = 0;

    function advance(time: number) {
      context!.clearRect(0, 350, 418, 120);
      let remaining = time / WRITING_DURATION_MS * totalLength;
      brushes.forEach((brush, index) => {
        const distance = Math.max(0, Math.min(brush.length, remaining));
        if (distance > 0) drawBrush(context!, brush, index, distance, time);
        remaining -= brush.length;
      });
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    advance(reducedMotion ? WRITING_DURATION_MS : 0);
    canvas.style.visibility = "visible";
    if (reducedMotion) return;

    function tick(now: number) {
      if (!lastTime) lastTime = now;
      elapsed = Math.min(WRITING_DURATION_MS, elapsed + Math.min(80, Math.max(0, now - lastTime)));
      lastTime = now;
      advance(elapsed);
      if (elapsed < WRITING_DURATION_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }
      timer = window.setTimeout(() => {
        canvas!.style.opacity = "0";
        timer = window.setTimeout(() => {
          elapsed = 0;
          lastTime = 0;
          advance(0);
          canvas!.style.opacity = "1";
          frame = requestAnimationFrame(tick);
        }, FADE_DURATION_MS);
      }, FINISHED_HOLD_MS);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);

  return <><HandwritingPaths ref={sourceRef} /><canvas ref={canvasRef} className={styles.writing} width={418 * CANVAS_SCALE} height={120 * CANVAS_SCALE} aria-hidden="true" /></>;
}
