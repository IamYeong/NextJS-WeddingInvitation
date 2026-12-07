"use client";

import { useEffect, useRef } from "react";
import { PEN_PATHS } from "./penPaths";
import styles from "./InvitationLoading.module.css";

const DEFAULT_DURATION_MS = 7200;
const FINISHED_HOLD_MS = 650;
const FADE_DURATION_MS = 260;
const SCALE = 2;
const DOT_DURATION = 30;

type Point = { x: number; y: number; at: number };
type Sample = Point & { radius: number; time: number };
type Stroke = { samples: Sample[]; duration: number };
type Stage = { stroke: Stroke } | { dot: true; duration: number };

function prepareStroke(path: SVGPathElement): Stroke {
  const length = path.getTotalLength();
  const steps = Math.max(2, Math.ceil(length / 0.3));
  const raw: Point[] = Array.from({ length: steps + 1 }, (_, index) => {
    const at = length * index / steps;
    const point = path.getPointAtLength(at);
    return { x: point.x, y: point.y, at };
  });
  const smooth = raw.map((point, index) => {
    if (index === 0 || index === steps) return point;
    const previous = raw[index - 1], next = raw[index + 1];
    return { ...point, x: (previous.x + 2 * point.x + next.x) / 4, y: (previous.y + 2 * point.y + next.y) / 4 };
  });
  const direction = (a: Point, b: Point) => (b.y - a.y) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
  const target = smooth.map((point, index) => {
    const before = smooth[Math.max(0, index - 12)], after = smooth[Math.min(steps, index + 12)];
    // A short downward kink at a crossing is not a heavy downstroke.
    const down = Math.min(direction(before, point), direction(point, after));
    return Math.max(0, Math.min(1, (down - 0.12) / 0.75));
  });
  const samples: Sample[] = [];
  for (let index = 0; index <= steps; index++) {
    let pressure = 0, weight = 0;
    for (let offset = -8; offset <= 8; offset++) {
      const sample = Math.max(0, Math.min(steps, index + offset));
      const factor = 9 - Math.abs(offset);
      pressure += target[sample] * factor;
      weight += factor;
    }
    pressure /= weight;
    const point = smooth[index], previous = samples.at(-1);
    const time = previous ? previous.time + (point.at - previous.at) * (1 - 0.43 * pressure) : 0;
    const taper = Math.min(1, (length - point.at) / 1.2);
    samples.push({ ...point, radius: Math.max(0.10, (0.28 + 1.6 * pressure) * taper), time });
  }
  return { samples, duration: samples[samples.length - 1].time };
}

export default function Handwriting({ durationMs = DEFAULT_DURATION_MS }: { durationMs?: number }) {
  const sourceRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const paths = sourceRef.current?.querySelectorAll("path");
    if (!canvas || !context || !paths || paths.length !== PEN_PATHS.length) return;
    const strokes = [...paths].map(prepareStroke);
    const stages: Stage[] = [
      ...strokes.slice(0, 6).map(stroke => ({ stroke })),
      { dot: true, duration: DOT_DURATION },
      ...strokes.slice(6).map(stroke => ({ stroke })),
    ];
    const duration = stages.reduce((sum, stage) => sum + ("stroke" in stage ? stage.stroke.duration : stage.duration), 0);
    context.setTransform(SCALE, 0, 0, SCALE, 0, -350 * SCALE);
    context.fillStyle = "#231F20";
    let stageIndex = 0, sampleIndex = 0, stageStart = 0;
    let elapsed = 0, lastTime = 0, frame = 0, timer = 0;

    function advance(time: number) {
      while (stageIndex < stages.length) {
        const stage = stages[stageIndex];
        const stageDuration = "stroke" in stage ? stage.stroke.duration : stage.duration;
        const localTime = time - stageStart;
        if (localTime < 0) break;
        if ("stroke" in stage) {
          const { samples } = stage.stroke;
          context!.beginPath();
          while (sampleIndex < samples.length && samples[sampleIndex].time <= localTime) {
            const sample = samples[sampleIndex++];
            context!.moveTo(sample.x + sample.radius, sample.y);
            context!.arc(sample.x, sample.y, sample.radius, 0, 2 * Math.PI);
          }
          context!.fill();
        } else if (sampleIndex === 0 && localTime > 0) {
          context!.beginPath();
          context!.arc(195.2, 404.5, 2.1, 0, 2 * Math.PI);
          context!.fill();
          sampleIndex = 1;
        }
        if (localTime < stageDuration) break;
        stageStart += stageDuration;
        stageIndex++;
        sampleIndex = 0;
      }
    }
    function reset() {
      context!.clearRect(0, 350, 418, 120);
      stageIndex = 0; sampleIndex = 0; stageStart = 0; elapsed = 0; lastTime = 0;
    }
    canvas.style.visibility = "visible";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { advance(duration); return; }
    function tick(now: number) {
      if (!lastTime) lastTime = now;
      elapsed = Math.min(duration, elapsed + Math.min(80, Math.max(0, now - lastTime)) * duration / durationMs);
      lastTime = now;
      advance(elapsed);
      if (elapsed < duration) { frame = requestAnimationFrame(tick); return; }
      timer = window.setTimeout(() => {
        canvas!.style.opacity = "0";
        timer = window.setTimeout(() => { reset(); canvas!.style.opacity = "1"; frame = requestAnimationFrame(tick); }, FADE_DURATION_MS);
      }, FINISHED_HOLD_MS);
    }
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [durationMs]);

  return <><svg ref={sourceRef} className={styles.writingSource} viewBox="0 350 418 120" aria-hidden="true">{PEN_PATHS.map((d, index) => <path key={index} d={d} />)}</svg><canvas ref={canvasRef} className={styles.writing} width={418 * SCALE} height={120 * SCALE} aria-hidden="true" /></>;
}
