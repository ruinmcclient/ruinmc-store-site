import { createReadStream, promises as fs } from "node:fs";
import { createServer } from "node:http";
import { extname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handler as orderHandler } from "./netlify/functions/order.mjs";
import { handler as recentOrdersHandler } from "./netlify/functions/recent-orders.mjs";

const publicRoot = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT) || 3000;
const maxRequestBytes = 5.5 * 1024 * 1024;

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};
const privateFiles = new Set(["README.md", "netlify.toml", "package.json", "server.mjs", "supabase.sql"]);

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(data));
}

async function invokeFunction(request, response, handler) {
  const chunks = [];
  let requestBytes = 0;
  for await (const chunk of request) {
    requestBytes += chunk.length;
    if (requestBytes > maxRequestBytes) {
      sendJson(response, 413, { error: "The order or screenshot is too large." });
      return;
    }
    chunks.push(chunk);
  }

  const body = Buffer.concat(chunks);
  const result = await handler({
    httpMethod: request.method,
    headers: request.headers,
    body: body.toString("base64"),
    isBase64Encoded: true,
  });

  response.writeHead(result.statusCode, result.headers);
  response.end(result.body);
}

async function serveStatic(pathname, response, method) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  if (decodedPath.split("/").some((part) => part.startsWith("."))) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  const filePath = resolve(publicRoot, `.${decodedPath === "/" ? "/index.html" : decodedPath}`);
  const relativePath = relative(publicRoot, filePath);
  const pathParts = relativePath.split(/[\\/]/);
  if (
    relativePath.startsWith("..") ||
    isAbsolute(relativePath) ||
    pathParts.some((part) => part.toLowerCase() === "netlify") ||
    privateFiles.has(pathParts[pathParts.length - 1])
  ) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  let file;
  try {
    file = await fs.stat(filePath);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    throw error;
  }

  if (!file.isFile()) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": contentTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
    "content-length": file.size,
    "x-content-type-options": "nosniff",
  });
  if (method === "HEAD") {
    response.end();
    return;
  }

  createReadStream(filePath).pipe(response);
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");

    if (url.pathname === "/healthz" && request.method === "GET") {
      sendJson(response, 200, { ok: true });
      return;
    }

    if (url.pathname === "/api/order" && request.method === "POST") {
      await invokeFunction(request, response, orderHandler);
      return;
    }

    if (url.pathname === "/api/recent-orders" && request.method === "GET") {
      await invokeFunction(request, response, recentOrdersHandler);
      return;
    }

    if (url.pathname.startsWith("/api/")) {
      sendJson(response, 404, { error: "API route not found." });
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { allow: "GET, HEAD" });
      response.end("Method not allowed");
      return;
    }

    await serveStatic(url.pathname, response, request.method);
  } catch (error) {
    console.error("Request failed:", error);
    if (!response.headersSent) {
      sendJson(response, 500, { error: "The server could not complete this request." });
    } else {
      response.destroy(error);
    }
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`RuinMC Store listening on port ${port}`);
});
