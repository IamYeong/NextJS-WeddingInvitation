import confetti from "canvas-confetti";

/** Use the reference animation's shared particle queue, so repeated clicks overlap. */
export function burst(x: number, y: number): void {
  void confetti({
    particleCount: 80,
    spread: 70,
    startVelocity: 38,
    scalar: 0.9,
    origin: { x: x / window.innerWidth, y: y / window.innerHeight },
    colors: ["#cbcbcb", "#ffffff", "#353535", "#d9d9d9"],
    disableForReducedMotion: true,
  });
}

export function resetConfetti(): void {
  confetti.reset();
}
