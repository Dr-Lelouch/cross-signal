import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Files,
  Waypoints,
  Network as Mesh,
  FolderOpen,
  Radio,
  Search,
  Plus,
  RefreshCw,
  Menu,
  X,
  ArrowRight,
  LogOut,
  ChevronRight,
  Check,
  FileDown,
  Database,
  Plug,
  UploadCloud,
  ScanLine,
  FlaskConical,
  LoaderCircle,
  ChevronDown,
  Orbit,
  ArrowLeft,
  SlidersHorizontal,
  ArrowUpRight,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import { ApiError, request, loadWorkspace } from "./api";
import type {
  Report,
  Workspace,
  Link,
  Case,
  Campaign,
  Vertex,
  Session,
} from "./api";
import { samples } from "./sample";
import { Network, Spotlight, channel, channels } from "./Graph";
import { Signal } from "./Signal";
import { Metrics, ReportTable, readable, Flag, time } from "./Overview";

const preview =
  location.protocol === "file:" ||
  document.documentElement.hasAttribute("data-sample-only");
const nav = [
  ["Overview", LayoutDashboard],
  ["Reports", Files],
  ["Correlations", Waypoints],
  ["Evidence graph", Mesh],
  ["Campaigns", Radio],
  ["Cases", FolderOpen],
] as const;
type Dialog =
  | { type: "report"; report: Report }
  | { type: "link"; link: Link }
  | { type: "case"; item: Case }
  | { type: "campaign"; campaign: Campaign }
  | { type: "node"; node: Vertex }
  | { type: "create"; ids: number[] }
  | { type: "submit" | "connect" | "search" | "run" | "analyse" | "account" };
const ordered = (d: Workspace) => ({
  ...d,
  reports: [...d.reports].sort(
    (a, b) => Date.parse(b.upload_timestamp) - Date.parse(a.upload_timestamp),
  ),
});
function App() {
  const [data, setData] = useState<Workspace>(samples),
    [session, sessionSet] = useState<Session | null>(null);
  const [page, pageSet] = useState("Overview"),
    [modal, modalSet] = useState<Dialog | null>(null),
    [busy, setBusy] = useState(false);
  const [notice, tell] = useState(""),
    [error, fail] = useState(""),
    [menu, toggle] = useState(false),
    [back, stack] = useState<Dialog[]>([]);
  const [q, query] = useState(""),
    [filter, choose] = useState(""),
    [chan, setChan] = useState(""),
    [search, find] = useState("");
  const [ids, pick] = useState<number[]>([]),
    [fileMode, useFile] = useState(false),
    [type, setType] = useState("sms");
  const [limit, show] = useState(25);
  const box = useRef<HTMLDialogElement>(null);
  const live = !!session,
    token = session?.access_token || "",
    user = session?.user || {
      full_name: "Asha Rao",
      role: "investigator",
      email: "Sample workspace",
    };
  const write = user.role !== "viewer";
  const { reports, links, cases, campaigns, graph } = data;
  const short = user.full_name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2);
  const matches = (report: Report, term: string) =>
    [
      report.report_uid,
      report.filename,
      report.scam_category,
      report.excerpt,
      report.channel,
    ]
      .join(" ")
      .toLowerCase()
      .includes(term.toLowerCase().trim());
  const shown = reports.filter(
    (r) =>
      matches(r, q) &&
      (!filter || (r.classification_label || "unscored") === filter) &&
      (!chan || r.channel === chan),
  );
  function dialog(value: Dialog | null) {
    fail("");
    if (!value || !modal) stack([]);
    else if (modal.type !== "submit" && modal.type !== "create")
      stack((b) => [...b.slice(-11), modal]);
    modalSet(value);
    toggle(false);
    if (value?.type === "create") {
      pick(value.ids);
      find("");
    }
    if (value?.type === "search") find("");
    if (value?.type === "submit") {
      useFile(false);
      setType("sms");
    }
  }
  function visit(name: string, f = "", c = "") {
    pageSet(name);
    choose(f);
    setChan(c);
    query("");
    show(25);
    dialog(null);
    window.scrollTo(0, 0);
  }
  function reset() {
    sessionSet(null);
    setData(samples());
    visit("Overview");
    pick([]);
    find("");
  }
  async function act(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    fail("");
    tell("");
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401 && live) {
        reset();
        dialog({ type: "connect" });
        fail("Your session has expired. Sign in again.");
      } else
        fail(
          e instanceof Error ? e.message : "Could not complete the request.",
        );
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    if (live) setData(ordered(await loadWorkspace(token)));
  }
  async function changed(msg: string) {
    dialog(null);
    tell(msg);
    if (live)
      try {
        await refresh();
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) throw e;
        fail(
          "Saved, but the list could not reload. Refresh before doing this again.",
        );
      }
  }
  function detail(r: Report) {
    if (!live) dialog({ type: "report", report: r });
    else
      act(async () =>
        dialog({
          type: "report",
          report: await request<Report>("/reports/" + r.id, token),
        }),
      );
  }
  function reportId(id: number) {
    const r = reports.find((x) => x.id === id);
    if (r) detail(r);
    else if (live)
      act(async () =>
        dialog({
          type: "report",
          report: await request<Report>("/reports/" + id, token),
        }),
      );
  }
  function node(v: Vertex) {
    if (v.metadata?.report_id) reportId(v.metadata.report_id);
    else dialog({ type: "node", node: v });
  }
  function create(ids: number[] = []) {
    dialog({ type: "create", ids });
  }
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => tell(""), 4200);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (modal) {
      box.current?.showModal();
      box.current?.scrollTo(0, 0);
    } else box.current?.close();
  }, [modal]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!busy && !modal) dialog({ type: "search" });
      }
      if (e.key === "Escape") toggle(false);
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [busy, modal]);
  const form =
    (fn: (fd: FormData) => Promise<void>) =>
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      act(() => fn(fd));
    };
  async function login(fd: FormData) {
    const s = await request<Session>("/auth/login", "", {
      email: String(fd.get("email")).trim(),
      password: fd.get("password"),
    });
    if (!s.access_token || !s.user) throw Error("Unexpected sign-in response.");
    try {
      setData(ordered(await loadWorkspace(s.access_token)));
    } catch (err) {
      await request("/auth/logout", s.access_token, {}).catch(() => {});
      throw err;
    }
    sessionSet(s);
    visit("Overview");
    tell("Connected to your local backend.");
  }
  async function submit(fd: FormData) {
    if (fileMode) {
      const res = await request<{ uploaded_count: number }>(
        "/reports/upload",
        token,
        fd,
      );
      await changed(res.uploaded_count + " reports imported.");
      return;
    }
    const content = String(fd.get("content")).trim();
    if (content.length < 3) throw Error("Enter at least three characters.");
    if (live)
      await request("/reports/text", token, {
        content,
        channel: type,
        dataset_classification: fd.get("dataset_classification"),
      });
    else {
      const id = Math.max(...reports.map((r) => r.id)) + 1;
      setData({
        ...data,
        reports: [
          {
            id,
            report_uid: "RPT-" + id,
            channel: type,
            scam_category: "Sample submission",
            classification_label: null,
            classification_probability: null,
            filename: "sample.txt",
            upload_timestamp: new Date().toISOString(),
            excerpt: content,
          },
          ...reports,
        ],
      });
    }
    await changed(
      live
        ? "Report submitted."
        : "Sample added for this session. Connect to classify reports.",
    );
  }
  async function newCase(fd: FormData) {
    const values = {
      title: String(fd.get("title")).trim(),
      description: String(fd.get("description")).trim(),
      lead_analyst: user.full_name,
      report_ids: ids,
    };
    if (values.title.length < 3) throw Error("Enter a case title.");
    if (live) await request("/cases", token, values);
    else
      setData({
        ...data,
        cases: [
          {
            ...values,
            id: cases.length + 1,
            case_uid: "CS-" + (2100 + cases.length),
            created_at: new Date().toISOString(),
            status: "Open",
          },
          ...cases,
        ],
      });
    visit("Cases");
    await changed("Investigation created.");
  }
  async function decision(fd: FormData, l: Link) {
    const item = {
      decision: String(fd.get("decision")),
      reason: String(fd.get("reason")).trim(),
    };
    if (item.reason.length < 3)
      throw Error("Explain your decision in at least three characters.");
    if (live) await request("/correlation/" + l.id + "/decision", token, item);
    else
      setData({
        ...data,
        links: links.map((v) =>
          v.id === l.id
            ? {
                ...v,
                status: item.decision,
                decisions: [
                  { ...item, analyst_name: user.full_name },
                  ...v.decisions,
                ],
              }
            : v,
        ),
      });
    await changed("Review recorded.");
  }
  async function pdf(id: number) {
    const pdf = await request<Blob>(
      "/exports/case/" + id + "/pdf",
      token,
      undefined,
      true,
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(pdf);
    a.download = "Case-" + id + ".pdf";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  const openSearch = () => dialog({ type: "search" });
  const account = () => dialog({ type: live ? "account" : "connect" });
  function group(list: number[]) {
    return (
      <div className="group">
        {list.map((id) => {
          const r = reports.find((x) => x.id === id);
          return (
            <button
              type="button"
              className="row"
              key={id}
              onClick={() => reportId(id)}
            >
              <span>
                <code>
                  {r?.report_uid || "Report " + id} ·{" "}
                  {channel(r?.channel || "Unknown").label}
                </code>
                {r?.excerpt.slice(0, 110)}
              </span>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    );
  }
  const action =
    page === "Cases" ? (
      <button className="primary" onClick={() => create()}>
        <Plus />
        New case
      </button>
    ) : page === "Correlations" || page === "Campaigns" ? (
      <button
        className="primary"
        onClick={() =>
          dialog({
            type: !live ? "connect" : page === "Campaigns" ? "analyse" : "run",
          })
        }
      >
        <ScanLine />
        {!live
          ? preview
            ? "About preview"
            : "Connect backend"
          : page === "Campaigns"
            ? "Analyze campaigns"
            : "Run correlation"}
      </button>
    ) : (
      <button className="primary" onClick={() => dialog({ type: "submit" })}>
        <Plus />
        New report
      </button>
    );
  function content() {
    if (!modal) return;
    const m = modal;
    switch (m.type) {
      case "connect":
        if (preview)
          return (
            <>
              <h2>Offline preview</h2>
              <p>
                You’re exploring 48 synthetic reports. Your changes stay in this
                tab until you reload.
              </p>
              <p>
                For live data, extract the project ZIP and run{" "}
                <code>node launch.mjs</code> in its folder. Open the address
                shown in your terminal and select Connect backend.
              </p>
            </>
          );
        return (
          <>
            <h2>Connect to CrossSignal</h2>
            <p>
              Use the investigator login printed by your local demo server.
              Sample changes will be cleared when you connect.
            </p>
            <form onSubmit={form(login)}>
              <label>
                Email
                <input
                  type="email"
                  autoFocus
                  required
                  name="email"
                  autoComplete="username"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  autoComplete="current-password"
                />
              </label>
              <button className="primary">
                Sign in <ArrowRight />
              </button>
            </form>
            <p>Start the API on port 8000 from the project root.</p>
            <pre>
              {".\\backend\\.venv\\Scripts\\python.exe -m backend.demo serve"}
            </pre>
          </>
        );
      case "account":
        return (
          <>
            <h2>{user.full_name}</h2>
            <p>
              {user.email} · {readable(user.role)}
            </p>
            <p>
              Connected to your FastAPI server on port 8000. Sign out to return
              to the sample workspace.
            </p>
            <button
              className="secondary"
              onClick={() =>
                act(async () => {
                  await request("/auth/logout", token, {});
                  reset();
                  tell("Signed out.");
                })
              }
            >
              <LogOut /> Sign out
            </button>
          </>
        );
      case "search":
        return (
          <>
            <h2>Find a report</h2>
            <input
              autoFocus
              placeholder="Report ID, channel, category or message…"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
            <p>
              {reports.filter((r) => matches(r, search)).length} matching
              reports
            </p>
            {group(
              reports
                .filter((r) => matches(r, search))
                .slice(0, 50)
                .map((r) => r.id),
            )}
          </>
        );
      case "submit":
        return (
          <>
            <h2>New report</h2>
            {!live ? (
              <p>
                Sample text stays in this tab and will remain unscored.{" "}
                <button className="inline" onClick={account}>
                  {preview
                    ? "About this preview"
                    : "Connect for AI analysis and file uploads."}
                </button>
              </p>
            ) : (
              <div className="tabs">
                <button aria-pressed={!fileMode} onClick={() => useFile(false)}>
                  Paste text
                </button>
                <button aria-pressed={fileMode} onClick={() => useFile(true)}>
                  Upload file
                </button>
              </div>
            )}
            <form onSubmit={form(submit)}>
              <label>
                Channel
                <select
                  name="channel"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {channels.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              {live && (
                <label>
                  Dataset
                  <select name="dataset_classification">
                    <option value="synthetic">Synthetic</option>
                    <option value="public">Public</option>
                  </select>
                </label>
              )}
              {fileMode ? (
                <label>
                  File · TXT, CSV{type === "email" ? " or EML" : ""}
                  <input
                    key={type}
                    name="file"
                    required
                    type="file"
                    accept={type === "email" ? ".eml,.txt,.csv" : ".txt,.csv"}
                  />
                </label>
              ) : (
                <label>
                  Message or transcript
                  <textarea
                    name="content"
                    minLength={3}
                    maxLength={200000}
                    required
                    rows={7}
                    placeholder="Paste the original report here…"
                  />
                </label>
              )}
              <button className="primary">
                <UploadCloud />
                {live ? "Submit report" : "Add sample report"}
              </button>
            </form>
          </>
        );
      case "report": {
        const r = m.report;
        return (
          <>
            <code>
              {r.report_uid} · {channel(r.channel).label}
            </code>
            <h2>{r.scam_category || r.filename}</h2>
            <Flag status={r.classification_label} />
            <p>
              Received {time(r.upload_timestamp)}
              {r.classification_probability != null
                ? " · " +
                  Math.round(100 * r.classification_probability) +
                  "% scam probability"
                : ""}
            </p>
            <div className="excerpt">{r.original_content || r.excerpt}</div>
            <h3>Extracted indicators</h3>
            {r.entities?.length ? (
              r.entities.map((x, i) => (
                <div className="fact" key={i}>
                  <span>{readable(x.entity_type)}</span>
                  {x.original_value}
                </div>
              ))
            ) : (
              <p>No extracted indicators.</p>
            )}
            <h3>Related reports</h3>
            {links.some((l) =>
              [l.report_a_id, l.report_b_id].includes(r.id),
            ) ? (
              links
                .filter((l) => [l.report_a_id, l.report_b_id].includes(r.id))
                .map((l) => (
                  <button
                    key={l.id}
                    className="row"
                    onClick={() => dialog({ type: "link", link: l })}
                  >
                    Review link to #
                    {l.report_a_id === r.id ? l.report_b_id : l.report_a_id}
                    <ArrowUpRight />
                  </button>
                ))
            ) : (
              <p>No links in current results.</p>
            )}
            {write && (
              <button className="primary bottom" onClick={() => create([r.id])}>
                <FolderOpen />
                Open a case
              </button>
            )}
          </>
        );
      }
      case "node": {
        const v = m.node;
        const related = graph.edges
          .filter((e) => e.source === v.id || e.target === v.id)
          .map((e) => (e.source === v.id ? e.target : e.source));
        return (
          <>
            <code>{readable(v.node_type)}</code>
            <h2>{v.label}</h2>
            <p>Reports containing this indicator</p>
            {group(
              graph.nodes
                .filter((n) => related.includes(n.id) && n.metadata?.report_id)
                .map((n) => n.metadata!.report_id!),
            )}
          </>
        );
      }
      case "link": {
        const l = m.link;
        return (
          <>
            <code>Relationship #{l.id}</code>
            <h2>Review evidence</h2>
            <Flag status={l.status} />
            <p>
              Link score {l.overall_score.toFixed(3)} · {l.explanation_text}
            </p>
            {group([l.report_a_id, l.report_b_id])}
            <h3>Score contributions</h3>
            {l.evidence_items.map((e, i) => (
              <div className="fact" key={i}>
                <span>
                  {readable(e.evidence_type)} {e.indicator_value}
                </span>
                <code>{e.weight_contribution.toFixed(4)}</code>
              </div>
            ))}
            {l.decisions.map((d, i) => (
              <p key={i}>
                {d.analyst_name} · {readable(d.decision)} — {d.reason}
              </p>
            ))}
            {write && (
              <>
                <form onSubmit={form((fd) => decision(fd, l))}>
                  <label>
                    Analyst decision
                    <select name="decision" defaultValue="needs_review">
                      <option value="needs_review">Needs review</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </label>
                  <label>
                    Reason
                    <textarea name="reason" minLength={3} required rows={2} />
                  </label>
                  <button className="primary">
                    <Check />
                    Save decision
                  </button>
                </form>
                <button
                  className="secondary bottom"
                  onClick={() => create([l.report_a_id, l.report_b_id])}
                >
                  Start a case with both reports
                </button>
              </>
            )}
          </>
        );
      }
      case "case":
        return (
          <>
            <code>{m.item.case_uid}</code>
            <h2>{m.item.title}</h2>
            <Flag status={m.item.status} />
            <p>Lead investigator · {m.item.lead_analyst}</p>
            <div className="excerpt">
              {m.item.description || "No case description"}
            </div>
            <h3>Attached reports</h3>
            {group(m.item.report_ids)}
            {write && (
              <button
                className="primary bottom"
                onClick={() => (live ? act(() => pdf(m.item.id)) : account())}
              >
                <FileDown />
                {live
                  ? "Download case PDF"
                  : preview
                    ? "About live PDF export"
                    : "Connect to export real cases"}
              </button>
            )}
          </>
        );
      case "campaign":
        return (
          <>
            <code>Campaign #{m.campaign.id}</code>
            <h2>{m.campaign.name}</h2>
            <Flag status={m.campaign.analyst_status} />
            <p>Campaign strength · {m.campaign.strength_score.toFixed(3)}</p>
            {group(m.campaign.report_ids)}
            {write && (
              <button
                className="primary bottom"
                onClick={() => create(m.campaign.report_ids)}
              >
                Start investigation
              </button>
            )}
          </>
        );
      case "create":
        return (
          <>
            <h2>New investigation</h2>
            <form onSubmit={form(newCase)}>
              <label>
                Case title
                <input name="title" required minLength={3} maxLength={255} />
              </label>
              <label>
                Description
                <textarea name="description" rows={3} />
              </label>
              <label>
                Reports · {ids.length} selected
                <input
                  value={search}
                  placeholder="Search reports…"
                  onChange={(e) => find(e.target.value)}
                />
              </label>
              <div className="checks">
                {reports
                  .filter((r) => matches(r, search))
                  .map((r) => (
                    <label key={r.id}>
                      <input
                        type="checkbox"
                        checked={ids.includes(r.id)}
                        onChange={(e) =>
                          pick(
                            e.target.checked
                              ? [...ids, r.id]
                              : ids.filter((i) => i !== r.id),
                          )
                        }
                      />
                      {r.report_uid} · {r.scam_category}
                    </label>
                  ))}
              </div>
              <button className="primary">Create case</button>
            </form>
          </>
        );
      case "run":
      case "analyse":
        return (
          <>
            <h2>
              {m.type === "run" ? "Run correlation?" : "Analyze campaigns?"}
            </h2>
            <p>
              {m.type === "run"
                ? "Recalculate relationships for up to 250 reports."
                : "Regenerate campaign groups from the current relationships."}{" "}
              This updates your connected database.
            </p>
            <button
              className="primary"
              onClick={() =>
                act(async () => {
                  await request(
                    m.type === "run"
                      ? "/correlation/run"
                      : "/campaigns/analyse",
                    token,
                    m.type === "run"
                      ? { include_threat_intel: false, limit_reports: 250 }
                      : {},
                  );
                  await changed("Analysis completed.");
                })
              }
            >
              Run analysis
            </button>
          </>
        );
    }
  }
  const entries =
    page === "Cases" ? cases : page === "Campaigns" ? campaigns : links;
  return (
    <div className={"shell " + (menu ? "open " : "")}>
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => toggle(false)}
        />
      )}
      <header>
        <div className="top">
          <button
            className="icon mobile"
            aria-label="Menu"
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <button className="brand" onClick={() => visit("Overview")}>
            <img src="/mark.svg" alt="" />
            <span>CrossSignal</span>
            <small>AI</small>
          </button>
          <nav>
            {nav.map(([name, Icon]) => (
              <button
                key={name}
                aria-current={page === name ? "page" : undefined}
                onClick={() => visit(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button
              className="icon"
              onClick={openSearch}
              aria-label="Search reports"
              title="Search reports (Ctrl + K)"
            >
              <Search />
            </button>
            {live && (
              <button
                className="icon"
                aria-label="Refresh workspace"
                onClick={() =>
                  act(async () => {
                    await refresh();
                    tell("Refreshed.");
                  })
                }
              >
                <RefreshCw />
              </button>
            )}
            <button
              className="user"
              onClick={account}
              title={
                live
                  ? user.email
                  : preview
                    ? "About preview"
                    : "Connect backend"
              }
            >
              <span className="avatar">{short}</span>
              <span className="identity">
                {live ? user.full_name : preview ? "Preview" : "Sample mode"}
                <small>
                  {live
                    ? readable(user.role)
                    : preview
                      ? "Offline"
                      : "Connect backend"}
                </small>
              </span>
              <ChevronDown />
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="canvas">
          {page === "Overview" ? (
            <Signal
              action={write ? action : null}
              reports={reports}
              visit={visit}
            />
          ) : (
            <div className="heading">
              <div>
                <button className="return" onClick={() => visit("Overview")}>
                  <ArrowLeft /> Overview
                </button>
                <h1>{page}</h1>
              </div>
              {write && action}
            </div>
          )}
          {error && !modal && (
            <div role="alert" className="error">
              {error}
            </div>
          )}
          {page === "Overview" ? (
            <>
              <Metrics data={data} visit={visit} />
              <div className="visuals">
                <ReportTable
                  reports={reports.slice(0, 5)}
                  open={detail}
                  more={() => visit("Reports")}
                />
                <Spotlight
                  graph={graph}
                  open={node}
                  expand={() => visit("Evidence graph")}
                />
              </div>
              <section className="highlights">
                <div className="panelTitle">
                  <h2>Campaigns</h2>
                  <button
                    className="textbtn"
                    onClick={() => visit("Campaigns")}
                  >
                    View all <ArrowRight />
                  </button>
                </div>
                <div className="storyGrid">
                  {campaigns.slice(0, 3).map((c, i) => (
                    <button
                      key={c.id}
                      onClick={() => dialog({ type: "campaign", campaign: c })}
                    >
                      <span className="glyph" aria-hidden>
                        {Array.from({ length: 16 }, (_, j) => (
                          <span
                            key={j}
                            style={{
                              transform:
                                "rotate(" +
                                j * (i + 2) * 3.6 +
                                "deg) scale(" +
                                (1 - j * 0.035) +
                                ")",
                              borderRadius: ["50% 20%", "12%", "80% 0"][i],
                            }}
                          />
                        ))}
                      </span>
                      <span>
                        <code>CAM / {String(c.id).padStart(3, "0")}</code>
                        <b>{c.name}</b>
                        <small>{c.report_ids.length} reports</small>
                      </span>
                      <ArrowUpRight />
                    </button>
                  ))}
                </div>
                {!campaigns.length && <p>No campaign groups yet.</p>}
              </section>
            </>
          ) : page === "Reports" ? (
            <>
              <div className="controls">
                <SlidersHorizontal />
                <input
                  aria-label="Search reports"
                  value={q}
                  placeholder="Search reports…"
                  onChange={(e) => query(e.target.value)}
                />
                <select
                  aria-label="Channel"
                  value={chan}
                  onChange={(e) => setChan(e.target.value)}
                >
                  <option value="">All channels</option>
                  {channels.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Classification"
                  value={filter}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">All classifications</option>
                  <option value="suspicious">Suspicious</option>
                  <option value="non_suspicious">Legitimate</option>
                  <option value="unscored">Unscored</option>
                </select>
              </div>
              <ReportTable reports={shown.slice(0, limit)} open={detail} />
              {shown.length > limit && (
                <button className="secondary" onClick={() => show(limit + 25)}>
                  Load more · {shown.length - limit} remaining
                </button>
              )}
            </>
          ) : page === "Evidence graph" ? (
            <>
              <Network graph={graph} large open={node} />
              <p>
                Drag to pan. Select a node to see its evidence. Dashed lines
                connect indicators to reports. Solid lines show direct
                relationships.{" "}
                {live ? "The graph includes up to 200 reports." : ""}
              </p>
            </>
          ) : (
            <section className="panel listing">
              <div className="panelTitle">
                <h2>
                  {page === "Cases"
                    ? "Investigation files"
                    : page === "Campaigns"
                      ? "Campaign groups"
                      : "Report relationships"}
                </h2>
                <code>{entries.length} results</code>
              </div>
              {entries.slice(0, limit).map((x) => {
                if ("overall_score" in x)
                  return (
                    <button
                      className="row"
                      key={x.id}
                      onClick={() => dialog({ type: "link", link: x })}
                    >
                      <span className="pair">
                        {[x.report_a_id, x.report_b_id].map((id) => {
                          const { Icon, label } = channel(
                            reports.find((r) => r.id === id)?.channel ||
                              "Report",
                          );
                          return (
                            <span
                              className="channelIcon"
                              key={id}
                              title={label}
                            >
                              <Icon />
                            </span>
                          );
                        })}
                      </span>
                      <span>
                        Report #{x.report_a_id} ↔ #{x.report_b_id}
                        <small>{x.explanation_text?.slice(0, 105)}</small>
                      </span>
                      <code title="Link score">
                        {x.overall_score.toFixed(3)}
                      </code>
                      <Flag status={x.status} />
                      <ChevronRight />
                    </button>
                  );
                return (
                  <button
                    className="row"
                    key={x.id}
                    onClick={() =>
                      dialog(
                        "name" in x
                          ? { type: "campaign", campaign: x }
                          : { type: "case", item: x },
                      )
                    }
                  >
                    {"name" in x ? <Radio /> : <FolderOpen />}
                    <span>
                      {"name" in x ? x.name : x.title}
                      <small>
                        {x.report_ids.length} reports · {time(x.created_at)}
                      </small>
                    </span>
                    <Flag status={"name" in x ? x.analyst_status : x.status} />
                    <ChevronRight />
                  </button>
                );
              })}
              {!entries.length && (
                <p className="empty">No {page.toLowerCase()} yet.</p>
              )}
              {entries.length > limit && (
                <button className="secondary" onClick={() => show(limit + 25)}>
                  Load more
                </button>
              )}
            </section>
          )}
          <footer>
            <span>
              <Orbit /> CrossSignal AI
            </span>
            <span>
              {live
                ? "Local backend connected"
                : preview
                  ? "Offline preview · Synthetic data"
                  : "Sample data · In memory"}
            </span>
          </footer>
        </div>
      </main>
      <dialog
        ref={box}
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) dialog(null);
        }}
        onClick={(e) => {
          if (!busy && e.target === box.current) dialog(null);
        }}
      >
        <div className="body" key={modal?.type}>
          <button
            className="icon close"
            aria-label="Close"
            disabled={busy}
            onClick={() => dialog(null)}
          >
            <X />
          </button>
          {back.length > 0 && (
            <button
              className="return"
              disabled={busy}
              onClick={() => {
                fail("");
                modalSet(back[back.length - 1]);
                stack(back.slice(0, -1));
              }}
            >
              <ArrowLeft />
              Back
            </button>
          )}
          <fieldset disabled={busy}>{content()}</fieldset>
          {error && (
            <div role="alert" className="error">
              {error}
            </div>
          )}
          {busy && (
            <div className="wait">
              <LoaderCircle /> Working…
            </div>
          )}
        </div>
      </dialog>
      {(notice || (busy && !modal)) && (
        <div className="toast" role="status">
          {busy ? <LoaderCircle /> : <Check />}
          {busy ? "Working…" : notice}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
