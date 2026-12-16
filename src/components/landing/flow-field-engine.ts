type Particle = {
  x: number;
  y: number;
  px: number;
  py: number;
  life: number;
  maxLife: number;
  hue: number;
};

const COLORS = ["146, 112, 255", "255, 128, 107", "190, 242, 100"] as const;
const DPR_CAP = 1.5;
const FRAME_MS = 1000 / 30;

export function startFlowField(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const ctx = context;

  let width = 0;
  let height = 0;
  let particles: Particle[] = [];
  let frame = 0;
  let lastStep = 0;
  let running = false;
  let visible = true;
  let inView = true;
  let disposed = false;

  const wide = window.matchMedia("(min-width: 1024px)");

  function spawn(): Particle {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const maxLife = 140 + Math.random() * 160;
    return {
      x,
      y,
      px: x,
      py: y,
      life: Math.random() * maxLife,
      maxLife,
      hue: Math.floor(Math.random() * COLORS.length),
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(110, Math.max(50, Math.round(width / 14)));
    particles = Array.from({ length: count }, spawn);
  }

  function fieldAngle(x: number, y: number, t: number) {
    return (
      (Math.sin(x * 0.0016 + t * 0.00021) + Math.cos(y * 0.0014 - t * 0.00017)) *
      Math.PI
    );
  }

  function step(t: number) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0, 0, 0, 0.075)";
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "source-over";
    ctx.lineWidth = 1.1;
    ctx.lineCap = "round";

    for (const particle of particles) {
      const angle = fieldAngle(particle.x, particle.y, t);
      particle.px = particle.x;
      particle.py = particle.y;
      particle.x += Math.cos(angle) * 0.85;
      particle.y += Math.sin(angle) * 0.85;
      particle.life += 1;

      if (
        particle.life >= particle.maxLife ||
        particle.x < -8 ||
        particle.x > width + 8 ||
        particle.y < -8 ||
        particle.y > height + 8
      ) {
        Object.assign(particle, spawn(), { life: 0 });
        continue;
      }

      const fade = Math.min(particle.life / 24, 1) *
        Math.min((particle.maxLife - particle.life) / 32, 1);
      ctx.strokeStyle = `rgba(${COLORS[particle.hue]}, ${0.2 * fade})`;
      ctx.beginPath();
      ctx.moveTo(particle.px, particle.py);
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();
    }
  }

  function loop(t: number) {
    if (!running || disposed) return;
    frame = requestAnimationFrame(loop);
    if (t - lastStep < FRAME_MS) return;
    lastStep = t;
    step(t);
  }

  function syncRunning() {
    const shouldRun = visible && inView && wide.matches && !disposed;
    if (shouldRun && !running) {
      running = true;
      lastStep = 0;
      frame = requestAnimationFrame(loop);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(frame);
    }
  }

  const onVisibility = () => {
    visible = document.visibilityState === "visible";
    syncRunning();
  };
  const onWideChange = () => syncRunning();

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      syncRunning();
    },
    { threshold: 0.04 },
  );

  const resizeObserver = new ResizeObserver(() => {
    resize();
  });

  resize();
  observer.observe(canvas);
  resizeObserver.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);
  wide.addEventListener("change", onWideChange);
  syncRunning();

  return () => {
    disposed = true;
    running = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    wide.removeEventListener("change", onWideChange);
    ctx.clearRect(0, 0, width, height);
  };
}