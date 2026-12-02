"use client";

import { useEffect, useRef } from "react";
import HandwritingPaths from "./HandwritingPaths";

const WRITING_DURATION_MS = 7200;
const FINISHED_HOLD_MS = 650;
const FADE_DURATION_MS = 260;
const CROSSING_GATES = [
  { id: 0, start: 980, end: 1100 },
  { id: 3, start: 1070, end: 1250 },
  { id: 2, start: 6100, end: 6250 },
] as const;

export default function Handwriting() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const paths = Array.from({ length: 4 }, (_, index) => svg.querySelector<SVGPathElement>(`#brush-${index}`));
    if (paths.some(path => !path)) return;
    const brushes = paths as SVGPathElement[];
    const lengths = brushes.map(path => path.getTotalLength());
    const totalLength = lengths.reduce((sum, length) => sum + length, 0);
    const gates = CROSSING_GATES.map(gate => ({
      ...gate,
      black: svg.querySelector<SVGElement>(`#gate-black-${gate.id}`),
      narrow: svg.querySelector<SVGElement>(`#gate-narrow-${gate.id}`),
    }));
    let frame = 0;
    let timer = 0;
    let elapsed = 0;
    let lastTime = 0;

    function advance(time: number) {
      let remainingLength = time / WRITING_DURATION_MS * totalLength;
      brushes.forEach((brush, index) => {
        const drawn = Math.max(0, Math.min(lengths[index], remainingLength));
        brush.style.visibility = drawn > 0 ? "visible" : "hidden";
        brush.style.strokeDashoffset = String(lengths[index] - drawn);
        remainingLength -= lengths[index];
      });
      gates.forEach(({ black, narrow, start, end }) => {
        const opacity = String(1 - Math.max(0, Math.min(1, (time - start) / (end - start))));
        if (black) black.style.opacity = opacity;
        if (narrow) narrow.style.opacity = "1";
      });
    }

    brushes.forEach((brush, index) => {
      brush.style.strokeDasharray = `${lengths[index]} ${lengths[index]}`;
    });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    advance(reducedMotion ? WRITING_DURATION_MS : 0);
    svg.style.visibility = "visible";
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
        svg!.style.opacity = "0";
        timer = window.setTimeout(() => {
          elapsed = 0;
          lastTime = 0;
          advance(0);
          svg!.style.opacity = "1";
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

  return <HandwritingPaths ref={svgRef} />;
}
