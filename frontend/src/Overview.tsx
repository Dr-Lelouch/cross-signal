import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  CircleAlert,
  Files,
  Folder,
  Waypoints,
  Radio,
  Clock3,
} from "lucide-react";
import { channel } from "./Graph";
import type { Report, Workspace } from "./api";
export function readable(text: string) {
  return text.replaceAll("_", " ").replace(/^\w/, (x) => x.toUpperCase());
}
function date(d: string) {
  return new Date(/(Z|[+-]\d\d:\d\d)$/.test(d) ? d : d + "Z");
}
export function time(d: string) {
  const stamp = date(d);
  return isNaN(+stamp)
    ? "—"
    : stamp.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
}
export function ago(d: string) {
  const min = (Date.now() - date(d).getTime()) / 60000;
  if (!Number.isFinite(min) || min < 0 || min > 1440 * 6) return time(d);
  return min < 1
    ? "Just now"
    : min < 60
      ? Math.floor(min) + "m ago"
      : min < 1440
        ? Math.floor(min / 60) + "h ago"
        : Math.floor(min / 1440) + "d ago";
}
export function Flag({ status }: { status: string | null }) {
  const state =
    status === "suspicious" || status === "rejected"
      ? "danger"
      : status === "non_suspicious" || status === "confirmed"
        ? "safe"
        : "";
  return (
    <span className={"flag " + state}>
      <i />
      {status === "non_suspicious"
        ? "Legitimate"
        : readable(status || "Unscored")}
    </span>
  );
}
export function Metrics({
  data,
  visit,
}: {
  data: Workspace;
  visit: (page: string, filter?: string) => void;
}) {
  const { reports, links, cases, campaigns } = data;
  const items = [
    { name: "Total reports", n: reports.length, Icon: Files, go: "Reports" },
    {
      name: "Suspicious",
      n: reports.filter((r) => r.classification_label === "suspicious").length,
      Icon: CircleAlert,
      go: "Reports",
      filter: "suspicious",
    },
    {
      name: "Correlations",
      n: links.length,
      Icon: Waypoints,
      go: "Correlations",
    },
    { name: "Campaigns", n: campaigns.length, Icon: Radio, go: "Campaigns" },
    { name: "Cases", n: cases.length, Icon: Folder, go: "Cases" },
  ];
  return (
    <div className="metrics">
      {items.map(({ name, n, Icon, go, filter }) => (
        <button key={name} onClick={() => visit(go, filter)}>
          <span>
            <Icon />
            {name}
          </span>
          <strong>{n.toLocaleString()}</strong>
          <ArrowUpRight className="jump" />
        </button>
      ))}
    </div>
  );
}
export function ReportTable({
  reports,
  open,
  more,
}: {
  reports: Report[];
  open: (r: Report) => void;
  more?: () => void;
}) {
  return (
    <section className={"tableBox " + (more ? "compact" : "")}>
      {more && (
        <div className="panelTitle">
          <h2>Recent reports</h2>
          <button className="textbtn" onClick={more}>
            View all <ArrowRight />
          </button>
        </div>
      )}
      <div className="records">
        <div className="record labels">
          <span>Report</span>
          <span className="wide">Channel</span>
          <span>Classification</span>
          <span>Scam probability</span>
          <span>
            <Clock3 /> Received
          </span>
          <span />
        </div>
        {reports.map((r) => {
          const { Icon, label } = channel(r.channel),
            p = r.classification_probability;
          return (
            <button key={r.id} className="record" onClick={() => open(r)}>
              <span className="titleCell">
                <span className="channelIcon" title={label}>
                  <Icon />
                </span>
                <span>
                  <b>
                    {r.scam_category && r.scam_category !== "Uncategorized"
                      ? r.scam_category
                      : r.filename}
                  </b>
                  <code>
                    {r.report_uid}
                    <span className="channelName"> / {label}</span>
                  </code>
                </span>
              </span>
              <span className="wide">{label}</span>
              <span>
                <Flag status={r.classification_label} />
              </span>
              <span className="prob">
                {p == null ? (
                  "—"
                ) : (
                  <>
                    <span className="meter" aria-hidden>
                      {Array.from({ length: 12 }, (_, i) => (
                        <i
                          key={i}
                          className={i < Math.round(p * 12) ? "on" : ""}
                        />
                      ))}
                    </span>
                    {Math.round(p * 100)}%
                  </>
                )}
              </span>
              <span className="received" title={time(r.upload_timestamp)}>
                {ago(r.upload_timestamp)}
              </span>
              <ChevronRight />
            </button>
          );
        })}
      </div>
      {!reports.length && (
        <div className="empty">No reports match this view.</div>
      )}
    </section>
  );
}
