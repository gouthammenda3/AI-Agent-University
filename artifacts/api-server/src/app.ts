import express, { type Express } from "express";
import pinoHttp from "pino-http";
import http from "node:http";
import { clerkMiddleware, getAuth } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import { CLERK_PROXY_PATH, clerkProxyMiddleware, getClerkProxyHost } from "./middlewares/clerkProxyMiddleware";
import { pythonSocket } from "./lib/python-backend";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.disable("x-powered-by");
app.use((_, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);
app.use(express.json({ limit: "100kb" }));

const publicReads = new Set(["/api/healthz", "/api/capabilities", "/api/catalog"]);
const demoRequests = new Map<string, { count: number; reset: number }>();

app.use("/api", (req, res) => {
  const route = req.originalUrl.split("?")[0]!.replace(/\/$/, "");
  const publicRoute = (req.method === "GET" && publicReads.has(route))
    || (req.method === "POST" && route === "/api/demo/runs");
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!publicRoute && !userId) {
    res.status(401).json({ error: "Sign in to continue" });
    return;
  }
  if (req.method !== "GET" && req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== getClerkProxyHost(req)) {
        res.status(403).json({ error: "Cross-origin writes are not allowed" });
        return;
      }
    } catch {
      res.status(403).json({ error: "Invalid request origin" });
      return;
    }
  }
  if (req.method === "POST" && (route === "/api/demo/runs" || route === "/api/runs" || (route.startsWith("/api/agents/") && route.endsWith("/discovery")))) {
    const key = String(userId || req.headers["x-forwarded-for"] || req.socket.remoteAddress);
    const current = Date.now();
    if (demoRequests.size > 10000) {
      for (const [id, entry] of demoRequests) if (entry.reset < current) demoRequests.delete(id);
    }
    const entry = demoRequests.get(key);
    if (entry && entry.reset > current && entry.count >= 30) {
      res.setHeader("Retry-After", String(Math.ceil((entry.reset - current) / 1000)));
      res.status(429).json({ error: "Too many examinations. Please wait a minute." });
      return;
    }
    demoRequests.set(key, entry && entry.reset > current
      ? { count: entry.count + 1, reset: entry.reset } : { count: 1, reset: current + 60000 });
  }
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : JSON.stringify(req.body ?? {});
  // Construct headers explicitly: never forward a caller-supplied identity.
  const proxy = http.request({
    socketPath: pythonSocket, method: req.method, path: req.originalUrl,
    timeout: 10000,
    headers: {
      "content-type": "application/json",
      ...(body ? { "content-length": Buffer.byteLength(body) } : {}),
      ...(!publicRoute && userId ? { "x-aau-user": String(userId) } : {}),
    },
  }, (response) => {
    res.status(response.statusCode || 502);
    res.setHeader("content-type", "application/json");
    const chunks: Buffer[] = [];
    response.on("data", (chunk: Buffer) => chunks.push(chunk));
    response.on("end", () => res.end(Buffer.concat(chunks)));
    response.on("error", () => { if (!res.headersSent) res.status(502).json({ error: "Backend unavailable" }); else res.end(); });
  });
  proxy.on("timeout", () => proxy.destroy());
  proxy.on("error", () => { if (!res.headersSent) res.status(502).json({ error: "Backend unavailable" }); });
  if (body) proxy.write(body);
  proxy.end();
});

app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  req.log.warn({ errorType: err.name }, "Request rejected");
  res.status("status" in err && typeof err.status === "number" ? err.status : 500)
    .json({ error: err instanceof SyntaxError ? "Invalid JSON request" : "Unable to process request" });
});

export default app;
