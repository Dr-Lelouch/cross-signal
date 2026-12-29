// Dependency-free launcher for the included build. Accept local browser requests only.
import { createServer, request } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { spawn } from "node:child_process";
import { access } from "node:fs/promises";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};
const dist = new URL("./dist/", import.meta.url);
export function serve(req, res) {
  const fail = (code, msg) => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify({ detail: msg }));
  };
  const { url, method, headers } = req;
  const port = req.socket?.localPort || 5174;
  const allowed = ["127.0.0.1:" + port, "localhost:" + port];
  // A tab opened from another website may be marked cross-site. Only serve
  // public local UI files in that context. Keep the API same-origin.
  if (!allowed.includes(headers.host)) return fail(403, "Local requests only.");
  if (
    url.startsWith("/api/") &&
    ((headers.origin && headers.origin !== "http://" + headers.host) ||
      (headers["sec-fetch-site"] &&
        !["none", "same-origin"].includes(headers["sec-fetch-site"])))
  )
    return fail(403, "Open the dashboard in a new local tab.");
  if (!["GET", "POST"].includes(method))
    return fail(405, "Unsupported method.");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  if (url.startsWith("/api/")) {
    const outHeaders = {};
    for (const key of [
      "content-type",
      "content-length",
      "authorization",
      "accept",
    ])
      if (headers[key]) outHeaders[key] = headers[key];
    const upstream = request(
      {
        hostname: "127.0.0.1",
        port: 8000,
        path: url,
        method,
        headers: outHeaders,
      },
      (reply) => {
        res.writeHead(reply.statusCode, {
          "Content-Type":
            reply.headers["content-type"] || "application/octet-stream",
          "Cache-Control": "no-store",
        });
        reply.on("error", () => res.destroy());
        reply.pipe(res);
      },
    );
    upstream.setTimeout(180000, () => upstream.destroy());
    upstream.on("error", () =>
      fail(502, "Start backend.demo serve on port 8000 and try again."),
    );
    req.on("aborted", () => upstream.destroy());
    req.pipe(upstream);
    return;
  }
  const file = url.split("?")[0].slice(1) || "index.html";
  if (
    method !== "GET" ||
    !/^(index\.html|mark\.svg|assets\/[a-zA-Z0-9_-]+\.(css|js|woff2?))$/.test(
      file,
    )
  )
    return fail(404, "Unknown file.");
  readFile(new URL(file, dist)).then(
    (bytes) => {
      res.writeHead(200, {
        "Content-Type": types[extname(file)],
        "Cache-Control": "no-cache",
      });
      res.end(bytes);
    },
    () =>
      fail(404, "Build missing. Extract the full ZIP or run npm run build."),
  );
}
// Use the on-disk entry name so Windows drive-letter casing cannot suppress startup.
if (process.argv[1] && /(?:^|[\\/])launch\.mjs$/i.test(process.argv[1])) {
  start().catch((err) => {
    console.error("Unable to start CrossSignal.", err.message);
    process.exitCode = 1;
  });
}

export function openBrowser(address) {
  if (process.platform !== "win32") return;
  // The URL is built only from our loopback address and assigned numeric port.
  const child = spawn(
    "rundll32.exe",
    ["url.dll,FileProtocolHandler", address],
    {
      stdio: "ignore",
      detached: true,
      windowsHide: true,
    },
  );
  child.on("error", () =>
    console.log("Paste the address above into your browser."),
  );
  child.unref();
}

async function start() {
  await access(new URL("index.html", dist)).catch(() => {
    throw Error(
      "The dist folder is missing. Right-click the ZIP and select Extract All first.",
    );
  });
  const server = createServer(serve);
  let port = 5174;
  server.on("error", (err) => {
    if (port && ["EADDRINUSE", "EACCES"].includes(err.code)) {
      console.log("Port 5174 unavailable. Choosing a free local port.");
      port = 0;
      server.listen(port, "127.0.0.1");
    } else {
      console.error(err.message);
      process.exitCode = 1;
    }
  });
  server.once("listening", () => {
    const address = "http://127.0.0.1:" + server.address().port + "/";
    console.log(
      "CrossSignal is running. Open this address in your browser:\n\n  " +
        address +
        "\n\nKeep this window open. Press Ctrl+C to stop.",
    );
    if (process.argv.includes("--open")) openBrowser(address);
  });
  server.listen(port, "127.0.0.1");
}
