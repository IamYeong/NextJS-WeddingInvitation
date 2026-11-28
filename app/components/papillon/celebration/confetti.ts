const COLORS = ["#cbcbcb", "#ffffff", "#353535", "#d9d9d9"];

type Particle = { x: number; y: number; dx: number; dy: number; angle: number; spin: number; color: string };
export function burst(canvas: HTMLCanvasElement, x: number, y: number): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  context.scale(devicePixelRatio, devicePixelRatio);
  const particles: Particle[] = Array.from({ length: 80 }, () => {
    const angle = (-90 + (Math.random() - .5) * 70) * Math.PI / 180;
    const velocity = 8 + Math.random() * 9;
    return { x, y, dx: Math.cos(angle) * velocity, dy: Math.sin(angle) * velocity, angle: Math.random() * 6, spin: (Math.random() - .5) * .3, color: COLORS[Math.floor(Math.random() * COLORS.length)] };
  });
  let frame = 0; let animation = 0;
  const draw = () => {
    context.clearRect(0, 0, innerWidth, innerHeight);
    for (const particle of particles) {
      particle.x += particle.dx; particle.y += particle.dy; particle.dy += .28; particle.dx *= .985; particle.angle += particle.spin;
      context.save(); context.translate(particle.x, particle.y); context.rotate(particle.angle); context.fillStyle = particle.color; context.fillRect(-4, -3, 8, 6); context.restore();
    }
    if (++frame < 120) animation = requestAnimationFrame(draw);
    else context.clearRect(0, 0, innerWidth, innerHeight);
  };
  animation = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(animation); context.clearRect(0, 0, innerWidth, innerHeight); };
}
