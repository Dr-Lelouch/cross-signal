import type { Workspace, Report, Link, GraphData } from "./api";
const stories = [
  [
    "Bank KYC verification",
    "Verify your bank details before 6 pm or your account will be suspended.",
    "verify@kyc-check.example",
  ],
  [
    "Parcel redelivery fee",
    "A delivery fee is due. Pay today to release your parcel.",
    "parcel.example",
  ],
  [
    "Remote job offer",
    "Your application is selected. Submit a refundable onboarding fee.",
    "jobs@workdesk.example",
  ],
  [
    "Electricity bill alert",
    "Power will be disconnected tonight. Contact the billing desk.",
    "grid.example",
  ],
  [
    "UPI cashback request",
    "Approve a collect request to unlock your cashback.",
    "reward@paydemo",
  ],
  [
    "Investment group",
    "Join our private trading group for guaranteed returns.",
    "capital.example",
  ],
  [
    "Reward redemption",
    "Your points expire today. Claim your complimentary gift.",
    "bonus@award.example",
  ],
  [
    "Refund assistance",
    "An agent can help you collect a pending refund.",
    "refund.example",
  ],
  [
    "Loan approval",
    "Your instant loan is ready. Pay the processing fee.",
    "desk@loan.example",
  ],
  [
    "Support impersonation",
    "Your device needs urgent support. Book a remote session.",
    "support.example",
  ],
];
const normal = [
  "Library reminder",
  "Team meeting",
  "Train ticket",
  "Course schedule",
  "Package delivered",
  "Workshop invite",
];
const days = [
  0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 3, 3, 3, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 6, 6, 6,
  7, 7, 8, 8, 8, 9, 10, 10, 10, 10, 10, 11, 11, 12, 12, 12, 12, 13, 13, 13, 13,
  13,
];
const ago = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
export function samples(): Workspace {
  const reports: Report[] = [],
    links: Link[] = [],
    graph: GraphData = { nodes: [], edges: [] };
  const groups: number[][] = stories.map(() => []);
  let j = 0;
  for (let i = 0; i < 48; i++) {
    const id = 1048 - i,
      good = i % 4 === 2,
      k = j % 10,
      round = Math.floor(j / 10);
    const [topic, text, indicator] = stories[k];
    const channel = good
      ? i % 12 === 2
        ? "call_transcript"
        : "sms"
      : ["sms", "email", "call_transcript"][(k + round) % 3];
    const excerpt = good
      ? [
          "Please return your library books by Friday.",
          "Our team will meet at 3 pm tomorrow.",
          "Your train ticket is confirmed for Saturday.",
          "The morning class has moved to room 12.",
          "Your parcel arrived at reception.",
          "Join us for a design workshop on campus.",
        ][Math.floor(i / 4) % 6]
      : text + " " + indicator;
    reports.push({
      id,
      report_uid: "RPT-" + id,
      filename: "message-" + id + ".txt",
      channel,
      scam_category: good ? normal[Math.floor(i / 4) % 6] : topic,
      upload_timestamp: ago(days[i] + i * 0.004 + 0.002),
      excerpt,
      classification_label: good ? "non_suspicious" : "suspicious",
      classification_probability: good ? 0.04 : 0.97 - ((i * 3) % 14) / 100,
      entities: good
        ? []
        : [
            {
              original_value: indicator,
              entity_type: indicator.includes("@") ? "email" : "domain",
            },
          ],
    });
    if (!good) {
      groups[k].push(id);
      j++;
    }
  }
  const campaigns = groups.map((ids, i) => {
    const [name, , indicator] = stories[i],
      created_at = reports.find((r) => r.id === ids[0])!.upload_timestamp;
    const hub = "indicator_" + i;
    graph.nodes.push({
      id: hub,
      node_type: i === 4 ? "upi" : indicator.includes("@") ? "email" : "domain",
      label: indicator,
    });
    ids.forEach((id, index) => {
      const r = reports.find((x) => x.id === id)!;
      graph.nodes.push({
        id: "report_" + id,
        label: r.report_uid,
        channel: r.channel,
        node_type: "report",
        metadata: { report_id: id },
      });
      graph.edges.push({ source: hub, target: "report_" + id });
      if (index < 3) {
        const other = ids[(index + 1) % 3],
          lid = links.length + 1,
          score = 0.86 - ((lid * 7) % 28) / 100;
        links.push({
          id: lid,
          report_a_id: id,
          report_b_id: other,
          overall_score: score,
          status: "candidate",
          created_at,
          explanation_text:
            "Shared contact details and a similar request across two messages.",
          evidence_items: [
            {
              indicator_value: indicator,
              evidence_type: "Shared indicator",
              weight_contribution: score * 0.7,
            },
            {
              indicator_value: name,
              evidence_type: "Message similarity",
              weight_contribution: score * 0.3,
            },
          ],
          decisions: [],
        });
        graph.edges.push({
          source: "report_" + id,
          target: "report_" + other,
          relationship_id: lid,
        });
      }
    });
    return {
      id: i + 1,
      name,
      report_ids: ids,
      strength_score: 0.92 - i * 0.036,
      analyst_status: "machine_suggested",
      created_at,
    };
  });
  // Synthetic common services connect otherwise distinct groups.
  const services = ["Helpdrop", "Quicklink", "Webpost", "Sendbox", "Helpdesk"];
  [
    [0, 1, 4, 6],
    [0, 2, 5, 8],
    [0, 3, 7, 9],
    [2, 4, 8, 9],
    [1, 3, 5, 6, 7],
  ].forEach((members, index) => {
    const label = services[index],
      id = "brand_" + index;
    graph.nodes.push({ id, label, node_type: "organisation" });
    for (const [pos, k] of members.entries()) {
      const report = reports.find(
        (r) => r.id === groups[k][(pos + index) % 3],
      )!;
      report.entities!.push({
        original_value: label,
        entity_type: "organisation",
      });
      report.excerpt += " via " + label;
      graph.edges.push({ source: id, target: "report_" + report.id });
    }
  });
  const cases = [0, 3, 5, 7].map((i, k) => ({
    id: k + 1,
    case_uid: "CS-20" + (14 - k),
    title: stories[i][0],
    description:
      "Review linked reports and compare contact details across channels.",
    report_ids: groups[i],
    lead_analyst: "Asha Rao",
    status: "Open",
    created_at: campaigns[i].created_at,
  }));
  return { reports, links, campaigns, cases, graph };
}
