import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "./launch.mjs";
import { readFile } from "node:fs/promises";
function local(url, host = "127.0.0.1:5174") {
  return new Promise((resolve) => {
    const res = {
      setHeader() {},
      writeHead(status, headers) {
        this.status = status;
        this.headers = headers;
      },
      end(body) {
        resolve([this.status, String(body)]);
      },
    };
    serve({ headers: { host }, url, method: "GET" }, res);
  });
}
test("built launcher serves included HTML, CSS, JS and logo", async () => {
  const [status, html] = await local("/");
  assert.equal(status, 200);
  const assets = [...html.matchAll(/(?:href|src)="(\/[^"]+)"/g)];
  assert.ok(assets.length >= 3);
  for (const [, file] of assets) assert.equal((await local(file))[0], 200);
});
test("source, traversal and nonlocal origins are excluded", async () => {
  assert.equal((await local("/src/main.tsx"))[0], 404);
  assert.equal((await local("/assets/../../launch.mjs"))[0], 404);
  assert.equal((await local("/", "wrong.example"))[0], 403);
});
const compile = async (path) => {
  const ts = await import("typescript");
  const { outputText } = ts.transpileModule(await readFile(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  return import(
    "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
  );
};
test("sample workspace links reference valid reports and graph nodes", async () => {
  const data = (await compile("./src/sample.ts")).samples();
  assert.equal(data.reports.length, 48);
  assert.equal(data.links.length, 30);
  for (const e of data.graph.edges)
    for (const k of ["source", "target"])
      assert.ok(data.graph.nodes.some((n) => n.id === e[k]));
  for (const link of data.links)
    for (const id of [link.report_a_id, link.report_b_id])
      assert.ok(data.reports.some((r) => r.id === id));
});
test("authenticated client loads a paginated workspace, shows validation errors and handles PDF", async (t) => {
  const { request, loadWorkspace } = await compile("./src/api.ts");
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (url, init) => {
    assert.equal(init.headers.Authorization, "Bearer fixture");
    if (url === "/api/exports/case/1/pdf")
      return new Response("%PDF-test", {
        headers: { "Content-Type": "application/pdf" },
      });
    if (url === "/api/reports/text")
      return Response.json(
        { detail: [{ msg: "Invalid channel" }] },
        { status: 422 },
      );
    if (url.startsWith("/api/reports?"))
      return Response.json({
        items: [{ id: url.endsWith("offset=0") ? 1 : 2 }],
        total: 2,
      });
    if (url.startsWith("/api/graph?"))
      return Response.json({ nodes: [], edges: [] });
    return Response.json({ items: [], total: 0 });
  };
  assert.equal((await loadWorkspace("fixture")).reports.length, 2);
  await assert.rejects(
    request("/reports/text", "fixture", {}),
    /Invalid channel/,
  );
  assert.equal(
    (await request("/exports/case/1/pdf", "fixture", undefined, true)).type,
    "application/pdf",
  );
});
test("opening the UI from a different site still protects the API", async () => {
  const send = (url, port) =>
    new Promise((resolve) => {
      const res = {
        setHeader() {},
        writeHead(n) {
          this.status = n;
        },
        end() {
          resolve(this.status);
        },
      };
      serve(
        {
          url,
          method: "GET",
          headers: {
            host: "127.0.0.1:" + port,
            "sec-fetch-site": "cross-site",
            origin: "https://example.com",
          },
          socket: { localPort: port },
        },
        res,
      );
    });
  for (const port of [5174, 52100]) {
    assert.equal(await send("/", port), 200);
    assert.equal(await send("/api/reports", port), 403);
  }
});
