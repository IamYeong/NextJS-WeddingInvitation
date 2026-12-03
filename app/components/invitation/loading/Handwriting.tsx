"use client";

import { useEffect, useRef } from "react";
import HandwritingPaths from "./HandwritingPaths";
import styles from "./InvitationLoading.module.css";
import { useCoverVariant } from "@/app/components/papillon/introduction/CoverVariant";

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

// The original outline has an isolated i-dot. The i and n stems themselves form
// one continuous visible stroke; these points follow it once, without skeleton retracing.
const IN_STROKE: Point[] = [
  { x: 194, y: 410.7 }, { x: 191.7, y: 413 }, { x: 186.7, y: 423.3 },
  { x: 186, y: 425.3 }, { x: 186, y: 427 }, { x: 187, y: 428 },
  { x: 188.7, y: 428 }, { x: 190, y: 427.3 }, { x: 198.3, y: 418 },
  { x: 205.7, y: 409 }, { x: 207.3, y: 408.3 }, { x: 208.3, y: 409 },
  { x: 208.7, y: 411.3 }, { x: 207, y: 415 }, { x: 206.7, y: 417.3 },
  { x: 205, y: 419.3 }, { x: 203.7, y: 422.3 }, { x: 200.3, y: 427.7 },
  { x: 203.7, y: 422.3 }, { x: 206.7, y: 417.3 }, { x: 209, y: 417.3 },
  { x: 213.7, y: 413 }, { x: 216.7, y: 412.3 }, { x: 216, y: 415.7 },
  { x: 213, y: 421.3 }, { x: 211.7, y: 425 }, { x: 211.7, y: 427 },
  { x: 212.7, y: 428 }, { x: 214.3, y: 428 }, { x: 218.3, y: 424.7 },
  { x: 224, y: 417.7 },
];

function readBrush(svg: SVGSVGElement, index: number, refine: boolean): Brush | null {
  const path = svg.querySelector<SVGPathElement>(`#brush-${index}`)?.getAttribute("d");
  const outline = svg.querySelector<SVGPathElement>(`#ink-group-${index}`)?.getAttribute("d");
  if (!path || !outline) return null;
  let points = Array.from(path.matchAll(/[ML]([\d.]+) ([\d.]+)/g), match => ({ x: Number(match[1]), y: Number(match[2]) }));
  if (refine && index === 1) points = [...points.slice(0, 527), ...IN_STROKE, ...points.slice(595)];
  if (points.length < 2) return null;
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  return { points, distances, length: distances[distances.length - 1], outline: new Path2D(outline) };
}

function partialStroke(brush: Brush, distance: number, smoothing: number): Path2D {
  const stroke = new Path2D();
  const visible: Point[] = [brush.points[0]];
  for (let i = 1; i < brush.points.length; i++) {
    const point = brush.points[i];
    if (brush.distances[i] <= distance) {
      visible.push(point);
      continue;
    }
    const previous = brush.points[i - 1];
    const ratio = (distance - brush.distances[i - 1]) / (brush.distances[i] - brush.distances[i - 1]);
    visible.push({ x: previous.x + ratio * (point.x - previous.x), y: previous.y + ratio * (point.y - previous.y) });
    break;
  }
  stroke.moveTo(visible[0].x, visible[0].y);
  if (!smoothing || visible.length < 3) {
    visible.slice(1).forEach(point => stroke.lineTo(point.x, point.y));
  } else {
    const sampled = visible.filter((point, index) => {
      if (index === 0 || index === visible.length - 1 || index % smoothing === 0) return true;
      const previous = visible[index - 1], next = visible[index + 1];
      return Math.hypot(point.x - previous.x, point.y - previous.y) > 1.8 || Math.hypot(next.x - point.x, next.y - point.y) > 1.8;
    });
    for (let index = 1; index < sampled.length - 1; index++) {
      const previous = sampled[index - 1], point = sampled[index], next = sampled[index + 1];
      const longSegment = Math.hypot(point.x - previous.x, point.y - previous.y) > 2.5 || Math.hypot(next.x - point.x, next.y - point.y) > 2.5;
      if (longSegment) stroke.lineTo(point.x, point.y);
      else stroke.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
    }
    const end = sampled[sampled.length - 1];
    stroke.lineTo(end.x, end.y);
  }
  return stroke;
}

function drawBrush(context: CanvasRenderingContext2D, brush: Brush, index: number, distance: number, time: number, smoothing: number) {
  const stroke = partialStroke(brush, distance, smoothing);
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
  const variant = useCoverVariant();
  const sourceRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const svg = sourceRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!svg || !canvas || !context) return;
    const refine = variant === "v2" || variant === "v3" || variant === "v4";
    const smoothing = variant === "v3" ? 1 : variant === "v4" ? 2 : 0;
    const candidates = Array.from({ length: 4 }, (_, index) => readBrush(svg, index, refine));
    if (candidates.some(brush => !brush)) return;
    const brushes = candidates as Brush[];
    const totalLength = brushes.reduce((sum, brush) => sum + brush.length, 0);
    const originalWord = refine ? readBrush(svg, 1, false) : null;
    const removedLength = originalWord ? originalWord.length - brushes[1].length : 0;
    const originalLength = totalLength + removedLength;
    const dotDuration = refine ? 180 : 0;
    const pathDuration = WRITING_DURATION_MS - dotDuration;
    const dotAt = (brushes[0].length + brushes[1].length) / totalLength * pathDuration;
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
      const pathTime = refine ? (time <= dotAt ? time : Math.max(dotAt, time - dotDuration)) : time;
      let remaining = pathTime / pathDuration * totalLength;
      brushes.forEach((brush, index) => {
        const distance = Math.max(0, Math.min(brush.length, remaining));
        // Gate timings track stroke distance even when the middle path is shortened.
        const originalDistance = Math.max(0, pathTime / pathDuration * totalLength + (index >= 2 ? removedLength : 0));
        const gateTime = originalDistance / originalLength * WRITING_DURATION_MS;
        if (distance > 0) drawBrush(context!, brush, index, distance, gateTime, smoothing);
        remaining -= brush.length;
      });
      if (refine && time > dotAt) {
        const progress = Math.min(1, (time - dotAt) / dotDuration);
        context!.save();
        context!.clip(brushes[1].outline);
        context!.fillStyle = "#231F20";
        context!.fillRect(190, 399, 10, 8 * progress);
        context!.restore();
      }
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
  }, [variant]);

  return <><HandwritingPaths ref={sourceRef} /><canvas ref={canvasRef} className={styles.writing} width={418 * CANVAS_SCALE} height={120 * CANVAS_SCALE} aria-hidden="true" /></>;
}
