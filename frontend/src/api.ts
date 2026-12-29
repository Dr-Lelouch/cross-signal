export type Report = {
  id: number;
  report_uid: string;
  filename: string;
  channel: string;
  scam_category: string;
  classification_label: string | null;
  classification_probability: number | null;
  upload_timestamp: string;
  excerpt: string;
  original_content?: string;
  entities?: { original_value: string; entity_type: string }[];
};
export type Link = {
  id: number;
  report_a_id: number;
  report_b_id: number;
  overall_score: number;
  status: string;
  created_at: string;
  explanation_text: string;
  evidence_items: {
    indicator_value: string;
    evidence_type: string;
    weight_contribution: number;
  }[];
  decisions: { analyst_name: string; reason: string; decision: string }[];
};
export type Campaign = {
  id: number;
  name: string;
  report_ids: number[];
  strength_score: number;
  analyst_status: string;
  created_at: string;
};
export type Case = {
  id: number;
  case_uid: string;
  title: string;
  description: string;
  status: string;
  report_ids: number[];
  lead_analyst: string;
  created_at: string;
};
export type Vertex = {
  id: string;
  label: string;
  node_type: string;
  channel?: string;
  metadata?: { report_id?: number };
};
export type Edge = { source: string; target: string; relationship_id?: number };
export type GraphData = { nodes: Vertex[]; edges: Edge[] };
export type Workspace = {
  reports: Report[];
  links: Link[];
  cases: Case[];
  campaigns: Campaign[];
  graph: GraphData;
};
export type User = { full_name: string; email: string; role: string };
export type Session = { access_token: string; user: User };
export class ApiError extends Error {
  constructor(
    public status: number,
    msg: string,
  ) {
    super(msg);
  }
}
export async function request<T>(
  path: string,
  token: string = "",
  body?: object,
  download = false,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = "Bearer " + token;
  if (body && !(body instanceof FormData))
    headers["Content-Type"] = "application/json";
  const res = await fetch("/api" + path, {
    headers,
    method: body ? "POST" : "GET",
    body: body instanceof FormData ? body : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    const msg = Array.isArray(error.detail)
      ? error.detail.map((i: { msg: string }) => i.msg).join(" · ")
      : error.detail;
    throw new ApiError(
      res.status,
      typeof msg === "string"
        ? msg
        : res.status >= 500
          ? "Backend unavailable. Start backend.demo serve on port 8000."
          : "Request failed (" + res.status + ")",
    );
  }
  if (download) {
    if (!res.headers.get("Content-Type")?.includes("pdf"))
      throw new Error("The server did not return a PDF.");
    return (await res.blob()) as T;
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}
async function pages<T>(path: string, token: string) {
  const rows: T[] = [];
  while (true) {
    const r = await request<{ items: T[]; total: number }>(
      path + "?limit=200&offset=" + rows.length,
      token,
    );
    rows.push(...r.items);
    if (!r.items.length || rows.length >= r.total) return rows;
  }
}
export async function loadWorkspace(token: string): Promise<Workspace> {
  const [reports, links, cases, campaigns, graph] = await Promise.all([
    pages<Report>("/reports", token),
    pages<Link>("/correlation/results", token),
    request<{ items: Case[] }>("/cases", token),
    request<{ items: Campaign[] }>("/campaigns", token),
    request<GraphData>("/graph?limit_reports=200", token),
  ]);
  return {
    reports,
    links,
    cases: cases.items,
    campaigns: campaigns.items,
    graph,
  };
}
