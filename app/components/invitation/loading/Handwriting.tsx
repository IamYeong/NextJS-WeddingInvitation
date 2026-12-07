"use client";

import { useEffect, useRef } from "react";
import HandwritingPaths from "./HandwritingPaths";
import { AY_GLYPHS, WORD_GLYPHS } from "./WordGlyphs";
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

// Follow the diagonal through W's crossing instead of taking a detour along
// the adjacent vertical stem. Coordinates stay inside the original thin line.
const W_DIAGONAL: Point[] = [
  { x: 103.7, y: 400.5 }, { x: 105, y: 399.4 }, { x: 107, y: 397.7 },
  { x: 108, y: 396.75 }, { x: 110, y: 395.25 }, { x: 112, y: 393.5 },
  { x: 114, y: 391.75 }, { x: 116, y: 390 }, { x: 118, y: 388 },
  { x: 120, y: 386.2 }, { x: 122, y: 384.2 }, { x: 124, y: 381.9 },
  { x: 126, y: 379.25 }, { x: 128.33, y: 375.33 },
];

function readBrush(svg: SVGSVGElement, index: number, refine: boolean, refineW = false, refineG = 0): Brush | null {
  const path = svg.querySelector<SVGPathElement>(`#brush-${index}`)?.getAttribute("d");
  const outline = svg.querySelector<SVGPathElement>(`#ink-group-${index}`)?.getAttribute("d");
  if (!path || !outline) return null;
  let points = Array.from(path.matchAll(/[ML]([\d.]+) ([\d.]+)/g), match => ({ x: Number(match[1]), y: Number(match[2]) }));
  if (refine && index === 1) points = [...points.slice(0, 527), ...IN_STROKE, ...points.slice(595)];
  if (refineW && index === 0) points = [...points.slice(0, 246), ...W_DIAGONAL, ...points.slice(282)];
  if (refineG && index === 1) points = [...points.slice(0, refineG === 2 ? 640 : 629), ...points.slice(698)];
  if (points.length < 2) return null;
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  return { points, distances, length: distances[distances.length - 1], outline: new Path2D(outline) };
}

function partialStroke(brush: Brush, distance: number, smoothing: number, startIndex = 0, endIndex = brush.points.length - 1): Path2D {
  const stroke = new Path2D();
  const visible: Point[] = [brush.points[startIndex]];
  for (let i = startIndex + 1; i <= endIndex; i++) {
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


// A mask follows the same future diagonal of W, instead of cutting it at a
// rectangle edge that can itself create a detached fragment.
function pathCorridor(points: Point[], first: number, last: number, radius: number): Path2D {
  const corridor = new Path2D();
  const offsets = points.slice(first, last + 1).map((point, index, slice) => {
    const before = slice[Math.max(0, index - 1)], after = slice[Math.min(slice.length - 1, index + 1)];
    const dx = after.x - before.x, dy = after.y - before.y, length = Math.hypot(dx, dy) || 1;
    return { x: point.x, y: point.y, nx: -dy / length * radius, ny: dx / length * radius };
  });
  offsets.forEach((point, index) => index ? corridor.lineTo(point.x + point.nx, point.y + point.ny) : corridor.moveTo(point.x + point.nx, point.y + point.ny));
  offsets.reverse().forEach(point => corridor.lineTo(point.x - point.nx, point.y - point.ny));
  corridor.closePath();
  return corridor;
}

function drawBrush(context: CanvasRenderingContext2D, brush: Brush, index: number, distance: number, time: number, smoothing: number, outline: Path2D = brush.outline, protectWCrossing = false, extendedWGate = false, unifiedCrossings = false, broadWGate = false, tunedWGate: number | null = null, wCorridor: Path2D | null = null, keepSecondWGate = false, clipFutureW = false, wEnd = 280, wRelease = 305, futurePathOnly = false, guardGJoin = false) {
  const stroke = partialStroke(brush, distance, smoothing);
  if (clipFutureW && index === 0 && wCorridor) {
    // In the overlap region, keep the diagonal visible while delaying the
    // neighboring vertical stroke until the pen reaches that part of its path.
    const region = new Path2D(); region.rect(114, 375, 15, 32);
    const outside = new Path2D(); outside.rect(0, 350, 418, 120); outside.addPath(region);
    const outsideCorridor = new Path2D(); outsideCorridor.rect(0, 350, 418, 120); outsideCorridor.addPath(wCorridor);
    context.save(); context.clip(outline); context.lineWidth = 6;
    context.save(); context.clip(outside, "evenodd"); context.stroke(stroke); context.restore();
    context.save(); context.clip(region); context.clip(wCorridor); context.stroke(stroke); context.restore();
    const progress = Math.max(0, Math.min(1, (distance - brush.distances[wEnd]) / (brush.distances[wRelease] - brush.distances[wEnd])));
    if (progress > 0) {
      context.save(); context.clip(region); context.clip(outsideCorridor, "evenodd");
      if (futurePathOnly) {
        // This is the later portion of the same ordered trajectory, not a
        // second independently animated stroke.
        context.stroke(partialStroke(brush, distance, smoothing, wEnd));
      } else { context.globalAlpha = progress; context.stroke(stroke); }
      context.restore();
    }
    context.restore();
    return;
  }
  const gates: { x: number; y: number; width: number; height: number; strokeWidth: number; progress: number; shape?: Path2D }[] = GATES.filter(gate => gate.group === index && !(wCorridor && index === 0 && (!keepSecondWGate || gate.x === 101))).map(gate => ({
    ...gate,
    ...(protectWCrossing && gate.group === 0 && gate.x === 101 ? { x: tunedWGate ?? (broadWGate ? 99 : 101), width: 111 - (tunedWGate ?? (broadWGate ? 99 : 101)), height: extendedWGate ? 24 : 14, strokeWidth: 1 } : {}),
    ...((broadWGate || tunedWGate !== null || keepSecondWGate) && gate.group === 0 && gate.x === 116 ? { height: keepSecondWGate ? 24 : 20 } : {}),
    progress: Math.max(0, Math.min(1, (time - gate.start) / (gate.end - gate.start))),
  }));
  if (wCorridor && index === 0) gates.push({ x: 0, y: 0, width: 0, height: 0, strokeWidth: 1, shape: wCorridor, progress: Math.max(0, Math.min(1, (distance - brush.distances[210]) / (brush.distances[280] - brush.distances[210]))) });
  if (unifiedCrossings && index === 1) gates.push({ x: 235, y: 410, width: 7, height: 9, strokeWidth: 1, progress: Math.max(0, Math.min(1, (distance - brush.distances[576]) / (brush.distances[586] - brush.distances[576]))) });
  if (guardGJoin && index === 1) gates.push({ x: 229, y: 421, width: 5, height: 7, strokeWidth: 1, progress: Math.max(0, Math.min(1, (distance - brush.distances[610]) / (brush.distances[620] - brush.distances[610]))) });
  if (unifiedCrossings && index === 3) gates.push({ x: 343, y: 422, width: 8, height: 9, strokeWidth: 1, progress: Math.max(0, Math.min(1, (distance - brush.distances[136]) / (brush.distances[145] - brush.distances[136]))) });
  const inverse = (gate: (typeof gates)[number]) => {
    const path = new Path2D();
    path.rect(0, 350, 418, 120);
    if (gate.shape) path.addPath(gate.shape); else path.rect(gate.x, gate.y, gate.width, gate.height);
    return path;
  };
  const clipGate = (gate: (typeof gates)[number]) => {
    if (gate.shape) context.clip(gate.shape);
    else { context.beginPath(); context.rect(gate.x, gate.y, gate.width, gate.height); context.clip(); }
  };
  const width = (gate: (typeof gates)[number]) => gate.strokeWidth + (6 - gate.strokeWidth) * gate.progress;
  context.save();
  context.clip(outline);
  context.save();
  gates.forEach(gate => context.clip(inverse(gate), "evenodd"));
  context.lineWidth = 6;
  context.stroke(stroke);
  context.restore();
  gates.forEach((gate, index) => {
    context.save();
    clipGate(gate);
    gates.forEach((other, otherIndex) => { if (otherIndex !== index) context.clip(inverse(other), "evenodd"); });
    context.lineWidth = width(gate);
    context.stroke(stroke);
    context.restore();
  });
  if (gates.length === 2) {
    context.save();
    gates.forEach(clipGate);
    context.lineWidth = Math.min(...gates.map(width));
    context.stroke(stroke);
    context.restore();
  }
  context.restore();
}

export default function Handwriting({ durationMs = WRITING_DURATION_MS }: { durationMs?: number }) {
  const variant = useCoverVariant();
  const sourceRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const svg = sourceRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!svg || !canvas || !context) return;
    const version = variant ? Number(variant.slice(1)) : 42;
    const refine = version >= 2;
    const smoothing = version === 4 ? 2 : (version === 3 || (version >= 6 && version % 2 === 0) || version >= 19) ? 1 : 0;
    const protectNextLetter = version === 5 || version === 6 || version >= 15;
    const protectEachGlyph = version >= 7 && version <= 14;
    const protectYCrossing = version >= 9 && version <= 14;
    const protectWCrossing = version >= 11;
    const extendedWGate = version >= 13;
    const unifiedCrossings = version >= 15;
    const broadWGate = version === 17 || version === 18;
    const tunedWGate = version >= 19 && version <= 22 ? [100, 100.5, 101.5, 102][version - 19] : null;
    const refineW = version >= 33;
    const refineG = version >= 39 ? 2 : version >= 37 ? 1 : 0;
    const candidates = Array.from({ length: 4 }, (_, index) => readBrush(svg, index, refine, refineW, refineG));
    if (candidates.some(brush => !brush)) return;
    const brushes = candidates as Brush[];
    const wEnd = refineW ? 245 + W_DIAGONAL.length : 280;
    const wRelease = refineW ? wEnd + 24 : 305;
    const corridorRadius = version === 33 || version === 35 || version === 37 || version === 39 || version === 41 ? 0.8 : version === 38 ? 1 : version === 34 || version === 36 || version === 40 || version === 42 ? 1.2 : version === 31 ? 0.5 : version === 32 ? 0.8 : version === 29 ? 1.5 : version === 30 ? 2 : version === 23 || version === 26 || version === 27 ? 4 : version === 28 ? 5 : 3;
    const wCorridor = version >= 23 ? pathCorridor(brushes[0].points, 210, wEnd, corridorRadius) : null;
    const totalLength = brushes.reduce((sum, brush) => sum + brush.length, 0);
    const originalWord = refine ? readBrush(svg, 1, false) : null;
    const originalW = refineW ? readBrush(svg, 0, false) : null;
    const removedWordLength = originalWord ? originalWord.length - brushes[1].length : 0;
    const removedWLength = originalW ? originalW.length - brushes[0].length : 0;
    const originalLength = totalLength + removedWordLength + removedWLength;
    const dotDuration = refine ? 180 : 0;
    const pathDuration = WRITING_DURATION_MS - dotDuration;
    const dotAt = (brushes[0].length + brushes[1].length) / totalLength * pathDuration;
    const letterStarts = [0, 52, 288, 527, 535, 558];
    const wordOutlines = protectEachGlyph ? WORD_GLYPHS.map(path => new Path2D(path)) : [];
    const ayOutlines = protectEachGlyph ? AY_GLYPHS.map(path => new Path2D(path)) : [];
    const revealedWordOutlines = protectNextLetter ? WORD_GLYPHS.map((_, end) => {
      const outline = new Path2D();
      WORD_GLYPHS.slice(0, end + 1).forEach(path => outline.addPath(new Path2D(path)));
      return outline;
    }) : [];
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
        const originalDistance = Math.max(0, pathTime / pathDuration * totalLength + (index >= 2 ? removedWordLength : 0) + (index >= 1 ? removedWLength : 0));
        const gateTime = originalDistance / originalLength * WRITING_DURATION_MS;
        context!.save();
        if (refine && index === 1) {
          const outsideDot = new Path2D();
          outsideDot.rect(0, 350, 418, 120);
          outsideDot.rect(190, 399, 10, 8);
          context!.clip(outsideDot, "evenodd");
        }
        if (distance > 0 && protectEachGlyph && (index === 1 || index === 3)) {
          const starts = index === 1 ? letterStarts : [0, 81];
          const outlines = index === 1 ? wordOutlines : ayOutlines;
          // All pieces use the same ordered pen trajectory; boundaries only limit
          // which original outline can receive ink from its own part of that path.
          starts.forEach((start, letter) => {
            const first = Math.max(0, start - 1);
            const last = Math.min(brush.points.length - 1, starts[letter + 1] ?? brush.points.length - 1);
            if (distance <= brush.distances[start]) return;
            context!.save();
            context!.clip(outlines[letter]);
            const stroke = partialStroke(brush, distance, smoothing, first, last);
            if (protectYCrossing && index === 3 && letter === 1) {
              const outside = new Path2D();
              outside.rect(0, 350, 418, 120);
              outside.rect(343, 422, 8, 9);
              context!.save();
              context!.clip(outside, "evenodd");
              context!.lineWidth = 6;
              context!.stroke(stroke);
              context!.restore();
              context!.beginPath();
              context!.rect(343, 422, 8, 9);
              context!.clip();
              const gate = Math.max(0, Math.min(1, (distance - brush.distances[136]) / (brush.distances[145] - brush.distances[136])));
              context!.lineWidth = 1 + gate * 5;
            } else context!.lineWidth = 6;
            context!.stroke(stroke);
            context!.restore();
          });
        } else if (distance > 0) {
          const currentLetter = protectNextLetter && index === 1
            ? letterStarts.reduce((current, start, letter) => distance >= brush.distances[start] ? letter : current, 0)
            : -1;
          drawBrush(context!, brush, index, distance, gateTime, smoothing, currentLetter >= 0 ? revealedWordOutlines[currentLetter] : brush.outline, protectWCrossing, extendedWGate, unifiedCrossings, broadWGate, tunedWGate, wCorridor, version >= 25, version >= 27, wEnd, wRelease, version >= 35, version >= 41);
        }
        context!.restore();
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
      elapsed = Math.min(WRITING_DURATION_MS, elapsed + Math.min(80, Math.max(0, now - lastTime)) * WRITING_DURATION_MS / durationMs);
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
  }, [variant, durationMs]);

  return <><HandwritingPaths ref={sourceRef} /><canvas ref={canvasRef} className={styles.writing} width={418 * CANVAS_SCALE} height={120 * CANVAS_SCALE} aria-hidden="true" /></>;
}
