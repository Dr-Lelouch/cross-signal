import { useMemo, useState, useRef } from "react";
import {
  Mail,
  Phone,
  MessageSquare,
  Maximize2,
  Minus,
  Plus,
  LocateFixed,
  Fingerprint,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  forceSimulation,
  forceManyBody,
  forceLink,
  forceX,
  forceY,
  forceCollide,
} from "d3-force";
import type { Vertex, GraphData } from "./api";
export const channels = [
  { key: "sms", label: "SMS", color: "#548dff", Icon: MessageSquare },
  { key: "email", label: "Email", color: "#a2c1ff", Icon: Mail },
  {
    key: "call_transcript",
    label: "Voice call",
    color: "#f3f6ff",
    Icon: Phone,
  },
];
export const channel = (name: string) =>
  channels.find((x) => x.key === name) ?? {
    key: "entity",
    label: name,
    color: "#4669d8",
    Icon: Fingerprint,
  };
type Point = Vertex & { x: number; y: number; degree: number };
function layout(graph: GraphData, large: boolean) {
  const w = large ? 1060 : 760,
    h = large ? 505 : 275;
  const nodes = graph.nodes.map((v, i): Point => ({
    ...v,
    x: w / 2 + Math.cos(i * 2.4) * 15 * Math.sqrt(i),
    y: h / 2 + Math.sin(i * 2.4) * 9 * Math.sqrt(i),
    degree: 0,
  }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const lines = graph.edges.flatMap((e) => {
    const a = byId.get(e.source),
      b = byId.get(e.target);
    if (!a || !b) return [];
    a.degree++;
    b.degree++;
    return [{ a, b, link: e.relationship_id }];
  });
  const links = lines.map(({ a, b }) => ({ source: a, target: b }));
  if (nodes.length) {
    const sim = forceSimulation(nodes)
      .stop()
      .force(
        "links",
        forceLink<Point, (typeof links)[number]>(links)
          .distance(large ? 65 : 51)
          .strength(0.72),
      )
      .force("many", forceManyBody().strength(-230))
      .force("x", forceX(w / 2).strength(0.045))
      .force("y", forceY(h / 2).strength(0.24))
      .force("space", forceCollide<Point>().radius(large ? 19 : 15))
      .tick(nodes.length > 300 ? 70 : 170);
    sim.stop();
    for (const axis of ["x", "y"] as const) {
      const min = Math.min(...nodes.map((n) => n[axis])),
        max = Math.max(...nodes.map((n) => n[axis]));
      const dimension = axis === "x" ? w : h,
        pad = axis === "x" ? 46 : 28;
      const scale = Math.min(1.45, (dimension - pad * 2) / (max - min || 1));
      nodes.forEach(
        (n) => (n[axis] = dimension / 2 + (n[axis] - (min + max) / 2) * scale),
      );
    }
  }
  return { w, h, nodes, lines };
}
export function Network({
  graph,
  large = false,
  open,
  expand,
}: {
  graph: GraphData;
  large?: boolean;
  open: (n: Vertex) => void;
  expand?: () => void;
}) {
  const [view, set] = useState({ x: 0, y: 0, z: 1 }),
    [hot, hover] = useState("");
  const drag = useRef<{
    x: number;
    y: number;
    ox: number;
    oy: number;
    move: boolean;
  } | null>(null);
  const { w, h, nodes, lines } = useMemo(
    () => layout(graph, large),
    [graph, large],
  );
  const near = new Set(
    lines
      .filter((l) => l.a.id === hot || l.b.id === hot)
      .flatMap((l) => [l.a.id, l.b.id]),
  );
  const selected = nodes.find((n) => n.id === hot);
  const zoom = (by: number) =>
    set((v) => ({ ...v, z: Math.min(4, Math.max(0.5, v.z * by)) }));
  const colors = (n: Vertex) => channel(n.channel || "entity");
  return (
    <section className={"panel network " + (large ? "large" : "")}>
      <div className="panelTitle">
        <h2>Evidence network</h2>
        {expand ? (
          <button onClick={expand} className="textbtn">
            Explore <Maximize2 size={14} />
          </button>
        ) : (
          <span>
            {nodes.length} nodes · {lines.length} edges
          </span>
        )}
      </div>
      <div className="plot">
        {nodes.length === 0 ? (
          <div className="empty">No evidence to display</div>
        ) : (
          <svg
            className="map"
            viewBox={"0 0 " + w + " " + h}
            aria-label="Interactive evidence network"
            onPointerDown={(e) => {
              const p = e.currentTarget.getScreenCTM()!;
              drag.current = {
                x: e.clientX / p.a,
                y: e.clientY / p.d,
                ox: view.x,
                oy: view.y,
                move: false,
              };
            }}
            onPointerMove={(e) => {
              if (!drag.current || !e.buttons) return;
              const c = e.currentTarget.getScreenCTM()!,
                d = drag.current,
                dx = e.clientX / c.a - d.x,
                dy = e.clientY / c.d - d.y;
              if (Math.abs(dx) + Math.abs(dy) > 4) {
                d.move = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                set({ ...view, x: d.ox + dx, y: d.oy + dy });
              }
            }}
            onPointerUp={() => {
              const d = drag.current;
              setTimeout(() => {
                if (d === drag.current) drag.current = null;
              }, 0);
            }}
            onPointerCancel={() => (drag.current = null)}
          >
            <g
              transform={
                "translate(" +
                (w / 2 + view.x) +
                " " +
                (h / 2 + view.y) +
                ") scale(" +
                view.z +
                ") translate(" +
                -w / 2 +
                " " +
                -h / 2 +
                ")"
              }
            >
              {lines.map(({ a, b, link }, i) => (
                <line
                  key={i}
                  x1={a.x}
                  x2={b.x}
                  y1={a.y}
                  y2={b.y}
                  stroke={hot ? "#629aff" : link ? "#779ce7" : "#5c7294"}
                  strokeOpacity={
                    hot
                      ? a.id === hot || b.id === hot
                        ? 1
                        : 0.09
                      : link
                        ? 0.71
                        : 0.42
                  }
                  strokeWidth={hot ? 1.8 : 1.2}
                  strokeDasharray={link ? undefined : "4 3"}
                />
              ))}
              {nodes.map((n) => {
                const { Icon, color } = colors(n),
                  focus = hot === n.id,
                  indicator = n.node_type !== "report";
                const r =
                  (focus
                    ? 17
                    : n.degree >= 5
                      ? 14
                      : indicator
                        ? 7
                        : n.degree > 2
                          ? 10
                          : 5) * (large ? 1.16 : 1);
                return (
                  <g
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    aria-label={n.label}
                    transform={"translate(" + n.x + " " + n.y + ")"}
                    opacity={hot && !near.has(n.id) && !focus ? 0.27 : 1}
                    style={{ cursor: "pointer" }}
                    onPointerEnter={() => hover(n.id)}
                    onPointerLeave={() => hover("")}
                    onFocus={() => hover(n.id)}
                    onBlur={() => hover("")}
                    onClick={() => {
                      if (!drag.current?.move) open(n);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") open(n);
                    }}
                  >
                    <circle r={r + 6} fill={color} opacity=".085" />
                    {r > 11 && (
                      <circle
                        r={r + 5}
                        stroke={color}
                        strokeWidth={1}
                        strokeOpacity=".35"
                        fill="none"
                      />
                    )}
                    <circle
                      r={r}
                      fill={r > 9 ? "#10151e" : color}
                      stroke={color}
                      strokeWidth={1.6}
                    />
                    {r > 9 && (
                      <Icon
                        x={-r * 0.58}
                        y={-r * 0.58}
                        width={r * 1.16}
                        height={r * 1.16}
                        color={color}
                        strokeWidth={2.2}
                      />
                    )}
                    <title>{n.label}</title>
                  </g>
                );
              })}
            </g>
          </svg>
        )}
        <div className="zoom">
          <button aria-label="Zoom in" onClick={() => zoom(1.3)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" onClick={() => zoom(1 / 1.3)}>
            <Minus />
          </button>
          <button
            aria-label="Center network"
            onClick={() => set({ x: 0, y: 0, z: 1 })}
          >
            <LocateFixed />
          </button>
        </div>
        {selected && (
          <div className="hint">
            {selected.label} · {selected.degree} links
          </div>
        )}
      </div>
      <div className="legend">
        {[...channels, channel("Indicator")].map((c) => (
          <span key={c.key}>
            <i style={{ background: c.color }} />
            {c.label}
          </span>
        ))}
      </div>
    </section>
  );
}

// Focus on an actual indicator and its direct neighbours. No inferred links are drawn.
export function Spotlight({
  graph,
  open,
  expand,
}: {
  graph: GraphData;
  open: (n: Vertex) => void;
  expand: () => void;
}) {
  const [at, change] = useState(0);
  const [hover, point] = useState("");
  const groups = useMemo(() => {
    const map = new Map(graph.nodes.map((n) => [n.id, n]));
    const connections = new Map<string, Set<Vertex>>();
    for (const e of graph.edges) {
      const a = map.get(e.source),
        b = map.get(e.target);
      if (!a || !b) continue;
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        if (!connections.has(x.id)) connections.set(x.id, new Set());
        connections.get(x.id)!.add(y);
      }
    }
    return graph.nodes
      .filter((n) => n.node_type !== "report")
      .map((n) => {
        const ring = [...(connections.get(n.id) ?? [])].filter(
          (r) => r.node_type === "report",
        );
        return {
          node: n,
          ring,
          outer: ring.map((r) =>
            [...(connections.get(r.id) ?? [])].filter(
              (x) => x !== n && !ring.includes(x),
            ),
          ),
        };
      })
      .filter((g) => g.ring.length)
      .sort(
        (a, b) =>
          Number(a.node.node_type === "organisation") -
            Number(b.node.node_type === "organisation") ||
          b.ring.length - a.ring.length,
      );
  }, [graph]);
  const idx = groups.length ? at % groups.length : 0,
    g = groups[idx];
  const [x, y] = [225, 138],
    r = g?.ring.slice(0, 9) || [];
  const pts = r.map((n, i) => {
    const angle = (i / r.length) * Math.PI * 2 - 0.68;
    return {
      n,
      x: x + Math.cos(angle) * 144,
      y: y + Math.sin(angle) * 98,
      a: angle,
    };
  });
  const focus = graph.nodes.find((n) => n.id === hover);
  const outer = pts.flatMap((p, i) =>
    g.outer[i]
      .slice(0, 2)
      .map((n, j) => ({
        n,
        from: p,
        x: Math.max(
          16,
          Math.min(435, p.x + Math.cos(p.a + (j ? 1.12 : -0.94)) * 65),
        ),
        y: Math.max(
          14,
          Math.min(258, p.y + Math.sin(p.a + (j ? 1.12 : -0.94)) * 51),
        ),
      })),
  );
  const event = (n: Vertex) => ({
    tabIndex: 0,
    role: "button",
    "aria-label": n.label,
    onClick: () => open(n),
    onPointerEnter: () => point(n.id),
    onPointerLeave: () => point(""),
    onFocus: () => point(n.id),
    onBlur: () => point(""),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter") open(n);
    },
  });
  return (
    <section className="spotlight">
      <div className="panelTitle">
        <h2>Evidence focus</h2>
        <button className="textbtn" onClick={expand}>
          Full graph <ArrowUpRight />
        </button>
      </div>
      {!g ? (
        <div className="empty">No linked indicators yet</div>
      ) : (
        <div className="scope">
          <div className="orb">
            <svg
              viewBox="0 0 450 275"
              key={g.node.id}
              aria-label="Reports linked by this indicator"
            >
              <defs>
                <radialGradient id="well">
                  <stop stopColor="#2879ff" stopOpacity=".58" />
                  <stop offset="1" stopColor="#1154ff" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="glass" cx=".32" cy=".15" r="1">
                  <stop stopColor="#74b1ff" />
                  <stop offset=".5" stopColor="#175aff" />
                  <stop offset="1" stopColor="#002480" />
                </radialGradient>
              </defs>
              {[49, 80, 117, 167, 209].map((radius, i) => (
                <circle
                  key={radius}
                  cx={x}
                  cy={y}
                  r={radius}
                  fill="none"
                  stroke="#739bea"
                  strokeWidth=".7"
                  opacity={i % 2 ? 0.22 : 0.13}
                  strokeDasharray={i % 2 ? "2 5" : undefined}
                />
              ))}
              <circle cx={x} cy={y} r={93} fill="url(#well)" opacity=".78" />
              {Array.from({ length: 92 }, (_, i) => {
                const a = i * 2.4,
                  d = 64 + ((i * 35.34) % 216);
                return (
                  <circle
                    key={i}
                    cx={x + d * Math.cos(a)}
                    cy={y + d * 0.69 * Math.sin(a)}
                    r={i % 5 === 0 ? 1.4 : 0.75}
                    fill="#6698fe"
                    opacity={0.14 + 0.08 * (i % 5)}
                  />
                );
              })}
              {outer.map(({ n, from, x, y }, i) => (
                <g key={i} {...event(n)}>
                  <path
                    d={"M" + from.x + " " + from.y + " L" + x + " " + y}
                    stroke="#4870ae"
                    strokeDasharray="2 3"
                  />
                  <circle cx={x} cy={y} r={9} fill="#2566e5" opacity=".22" />
                  <circle
                    cx={x}
                    cy={y}
                    r={hover === n.id ? 6 : 3.8}
                    fill="#91b9ff"
                  />
                </g>
              ))}
              {graph.edges
                .filter((e) => e.relationship_id)
                .map((edge, i) => {
                  const a = pts.find((p) => p.n.id === edge.source),
                    b = pts.find((p) => p.n.id === edge.target);
                  if (!a || !b) return null;
                  return (
                    <path
                      key={i}
                      d={
                        "M" +
                        a.x +
                        " " +
                        a.y +
                        " Q" +
                        ((a.x + b.x) / 2 + 30) +
                        " " +
                        ((a.y + b.y) / 2 + 30) +
                        " " +
                        b.x +
                        " " +
                        b.y
                      }
                      fill="none"
                      stroke="#777e90"
                      opacity=".48"
                      strokeDasharray="3 5"
                    />
                  );
                })}
              {pts.map((p) => (
                <g key={p.n.id}>
                  <line
                    x1={x}
                    y1={y}
                    x2={p.x}
                    y2={p.y}
                    stroke="#357aff"
                    strokeWidth="4"
                    opacity=".17"
                  />
                  <line
                    x1={x}
                    y1={y}
                    x2={p.x}
                    y2={p.y}
                    stroke="#629cff"
                    opacity=".85"
                  />
                  <circle
                    r="2.2"
                    fill="#d0efff"
                    cx={(p.x + x) / 2}
                    cy={(p.y + y) / 2}
                  />
                </g>
              ))}
              {pts.map(({ n, x, y }) => {
                const { Icon } = channel(n.channel || "");
                return (
                  <g
                    key={n.id}
                    {...event(n)}
                    transform={"translate(" + x + " " + y + ")"}
                  >
                    <circle r="25" fill="#176dff" opacity=".1" />
                    <circle
                      r="18"
                      fill={hover === n.id ? "#1856da" : "#121f35"}
                      stroke="#568bee"
                    />
                    <Icon
                      x="-8"
                      y="-8"
                      width="16"
                      height="16"
                      color="#dfedff"
                    />
                  </g>
                );
              })}
              <g
                {...event(g.node)}
                transform={"translate(" + x + " " + y + ")"}
              >
                <circle r="41" fill="#136aff" opacity=".18" />
                <circle r="35" fill="none" stroke="#3674ee" opacity=".78" />
                <circle r="28" fill="url(#glass)" stroke="#639aff" />
                <Fingerprint
                  x="-14"
                  y="-14"
                  width="28"
                  height="28"
                  color="white"
                />
              </g>
            </svg>
            {focus && <span className="graphTooltip">{focus.label}</span>}
          </div>
          <div className="focusBar">
            <button onClick={() => open(g.node)}>
              <b>{g.node.label}</b>
              <small>
                {g.node.node_type.replaceAll("_", " ")} · {g.ring.length}{" "}
                {g.ring.length === 1 ? "report" : "reports"}
                {g.ring.length > 9 ? " · 9 shown" : ""}
              </small>
            </button>
            <div>
              <button
                disabled={groups.length < 2}
                title="Previous indicator"
                onClick={() =>
                  change((idx + groups.length - 1) % groups.length)
                }
              >
                <ChevronLeft />
              </button>
              <button
                disabled={groups.length < 2}
                title="Next indicator"
                onClick={() => change((idx + 1) % groups.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
