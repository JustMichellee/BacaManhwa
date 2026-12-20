import { verifyProxyImageParams } from "@bacamanhwa/adapters";

export interface Env {
  IMAGE_PROXY_HMAC_SECRET: string;
  ALLOWED_IMAGE_HOSTS: string;
}

const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";

function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === "localhost" || lower.endsWith(".local") || lower === "::1") return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(lower)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(lower)) return true;
  return false;
}

function isAllowedHost(hostname: string, allowlistRaw: string): boolean {
  if (isPrivateOrLocalHost(hostname)) return false;
  const lower = hostname.toLowerCase();
  const allowed = allowlistRaw
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return allowed.some((pattern) => lower === pattern || lower.endsWith(`.${pattern}`));
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "content-type": "application/json" },
      });
    }

    if (url.pathname !== "/img") {
      return new Response("Not Found", { status: 404 });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const encodedPayload = url.searchParams.get("p");
    const sig = url.searchParams.get("sig");
    const retryNonce = url.searchParams.get("r");

    if (!encodedPayload || !sig || !env.IMAGE_PROXY_HMAC_SECRET) {
      return new Response("Forbidden", { status: 403 });
    }

    const payload = await verifyProxyImageParams(
      encodedPayload,
      sig,
      env.IMAGE_PROXY_HMAC_SECRET,
    );
    if (!payload) {
      return new Response("Invalid Signature", { status: 403 });
    }

    let upstreamUrl: URL;
    try {
      upstreamUrl = new URL(payload.u);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    if (upstreamUrl.protocol !== "https:" && upstreamUrl.protocol !== "http:") {
      return new Response("Forbidden Protocol", { status: 403 });
    }

    if (!isAllowedHost(upstreamUrl.hostname, env.ALLOWED_IMAGE_HOSTS ?? "")) {
      return new Response("Upstream Host Not Allowed", { status: 403 });
    }

    // Build canonical cache key (bypass cache if client sends explicit retry nonce)
    const cache = caches.default;
    const cacheKey = new Request(`${url.origin}/img?p=${encodedPayload}`, { method: "GET" });

    if (!retryNonce) {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const hitHeaders = new Headers(cached.headers);
        hitHeaders.set("X-Proxy-Cache", "HIT");
        return new Response(cached.body, { status: cached.status, headers: hitHeaders });
      }
    }

    const upstreamHeaders = new Headers({
      "User-Agent": DEFAULT_UA,
      Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
    });
    if (payload.r) {
      upstreamHeaders.set("Referer", payload.r);
    }

    const upstreamResp = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: upstreamHeaders,
      redirect: "follow",
    });

    if (!upstreamResp.ok) {
      return new Response("Upstream Error", { status: 502 });
    }

    const contentType = upstreamResp.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) {
      // Guard against upstream HTML challenge / anti-bot pages returning 200 OK
      return new Response("Invalid Upstream Content-Type", { status: 502 });
    }

    const responseHeaders = new Headers({
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=604800, immutable",
      "Access-Control-Allow-Origin": "*",
      "X-Proxy-Cache": "MISS",
    });

    const response = new Response(upstreamResp.body, {
      status: 200,
      headers: responseHeaders,
    });

    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  },
};

