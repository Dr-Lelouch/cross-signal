import { useState, useEffect, useRef } from "react";
import { ArrowUpRight, Pause, Play, AudioLines } from "lucide-react";
import { channels } from "./Graph";
import type { Report } from "./api";

// A ruled surface of light. The three labels show counts, not a time series.
function Field({ playing, focus }: { playing: boolean; focus: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = useRef(0);
  const target = useRef(focus);
  target.current = focus;
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d")!;
    const s = Math.sin,
      cos = Math.cos,
      exp = Math.exp;
    let width = 0,
      height = 0,
      frame = 0,
      visible = true,
      last = -Infinity;
    let seed = 7819;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const dust = Array.from({ length: 2200 }, () => [
      random(),
      random(),
      random(),
      random(),
    ]);
    function render() {
      if (!width || !height) return;
      const t = phase.current;
      const c = ctx;
      c.clearRect(0, 0, width, height);
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "#7baaff";
      for (const [x, y, v, i] of dust) {
        const rx = x * width,
          ry = y * height;
        c.globalAlpha =
          (0.11 + 0.45 * v * v) *
          (0.58 + 0.4 * s(16 * i + t * 2)) *
          Math.min(1, x * 4);
        const dot = v ** 5 * 1.35 + 0.35;
        c.fillRect(
          rx + cos(t + y * 6) * 3,
          ry + 6 * s(t * 0.7 + 14 * x),
          dot,
          dot,
        );
      }
      const step = width < 580 ? 3.2 : 3.85,
        cols = Math.ceil(width / step);
      const bands = width < 580 ? 66 : 94;
      const at =
        target.current >= 0 ? [0.32, 0.584, 0.831][target.current] : -3;
      for (let j = 0; j <= bands; j++) {
        const z = j / bands,
          h = 2 * z - 1;
        const pulse = t * 0.42;
        const a = 0.23 + 0.012 * s(pulse * 1.4) + 0.12 * z,
          b = 0.62 - 0.17 * z + 0.021 * cos(pulse),
          d = 0.81 + 0.135 * z + 0.02 * s(0.55 * pulse);
        const bottom = 0.6 + 0.235 * h + 0.053 * s(h * 3.55 + t * 0.4);
        const crest =
          0.36 + 0.128 * cos(z * 3.15 + pulse * 0.44) + 0.04 * s(pulse);
        const size = (0.75 + 0.94 * z) * Math.min(1, width / 640 + 0.35);
        const glow = 0.49 + 0.48 * cos(z * 6.7 - 0.7);
        const rowAlpha = 0.48 + 0.35 * cos(z * 21 + pulse);
        c.fillStyle =
          j % 8 === 0
            ? "#739dff"
            : j % 5 === 1
              ? "#5890ff"
              : j % 3 === 1
                ? "#1056fc"
                : "#1b61ff";
        c.beginPath();
        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const x = width * (u + 0.022 * s(13 * u + h * 2 + pulse) * z);
          const hill1 = exp(-((u - a) ** 2) * 92);
          const hill2 = exp(-((u - b) ** 2) * (52 + 24 * z));
          const hill3 = exp(-((u - d) ** 2) * 62);
          const y =
            height *
            (bottom -
              (0.16 - 0.14 * h) * hill1 -
              crest * hill2 -
              (0.23 + 0.13 * h) * hill3 +
              0.118 * s(17 * u - 5 * z + pulse) * (0.55 + 0.4 * z) +
              0.046 * cos(31 * u + 4 * z - pulse) * s(7 * z + u * 6) +
              0.062 * s(u * 9 + 5 * z + t * 0.35));
          const shine = exp(-((u - at) ** 2) * 90);
          const alpha =
            (0.34 +
              0.18 * glow +
              0.28 * rowAlpha +
              0.15 * s(i * 0.25 + z * 9 - t) +
              0.46 * shine) *
            Math.min(1, u * 4.7);
          c.globalAlpha = Math.min(0.99, Math.max(0.09, alpha));
          const r = size * (1 + 0.35 * s(i * 133.3 + j * 17) + 0.32 * shine);
          c.fillRect(x, y, r, r);
          if (j % 4 === 0) {
            if (!i) c.moveTo(x, y);
            else c.lineTo(x, y);
          }
        }
        if (j % 4 === 0) {
          c.globalAlpha = 0.12 + glow * 0.17;
          c.lineWidth = 0.55;
          c.strokeStyle = "#2465ff";
          c.stroke();
        }
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
    function animate(now: number) {
      if (visible && !document.hidden && now - last > 48) {
        phase.current += Math.min(70, now - last) * 0.00068;
        render();
        last = now;
      }
      frame = requestAnimationFrame(animate);
    }
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = width * ratio;
      el.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      render();
    });
    resize.observe(el);
    const obs = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    obs.observe(el);
    if (playing) frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
      resize.disconnect();
    };
  }, [playing]);
  return <canvas aria-hidden ref={canvas} />;
}
export function Signal({
  reports,
  action,
  visit,
}: {
  reports: Report[];
  action: React.ReactNode;
  visit: (page: string, f?: string, c?: string) => void;
}) {
  const [playing, play] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hover, set] = useState(-1);
  const stamp = new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <section className="hero">
      <div className="field">
        <Field playing={playing} focus={hover} />
        {channels.map(({ key, Icon, label }, i) => (
          <button
            className={"pin pin" + i}
            key={key}
            onClick={() => visit("Reports", "", key)}
            onPointerEnter={() => set(i)}
            onPointerLeave={() => set(-1)}
            onFocus={() => set(i)}
            onBlur={() => set(-1)}
          >
            <span>
              <Icon />
              {label} <b>{reports.filter((r) => r.channel === key).length}</b>
            </span>
            <i />
          </button>
        ))}
        <button
          onClick={() => play(!playing)}
          className="pause"
          aria-label={playing ? "Pause wave" : "Play wave"}
          title={playing ? "Pause wave" : "Play wave"}
        >
          {playing ? <Pause /> : <Play />}
        </button>
      </div>
      <div className="intro">
        <div className="stamp">
          <AudioLines />
          {stamp}
        </div>
        <h1>Signal overview</h1>
        <div className="heroActions">
          {action}
          <button className="secondary" onClick={() => visit("Evidence graph")}>
            Explore graph <ArrowUpRight />
          </button>
        </div>
      </div>
    </section>
  );
}
