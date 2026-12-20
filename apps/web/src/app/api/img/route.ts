import { NextRequest, NextResponse } from "next/server";
import { defaultRegistry } from "@bacamanhwa/adapters";

function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === "localhost" || lower.endsWith(".local") || lower === "::1") return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(lower)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(lower)) return true;
  return false;
}

function isHostAllowed(hostname: string, allowlist: readonly string[]): boolean {
  if (isPrivateOrLocalHost(hostname)) return false;
  const lower = hostname.toLowerCase();
  return allowlist.some((pattern) => {
    const p = pattern.toLowerCase();
    return lower === p || lower.endsWith(`.${p}`);
  });
}

export async function GET(request: NextRequest) {
  const adapterId = request.nextUrl.searchParams.get("a");
  const rawUrl = request.nextUrl.searchParams.get("u");

  if (!adapterId || !rawUrl) {
    return new NextResponse("Missing parameters", { status: 400 });
  }

  const adapter = defaultRegistry.get(adapterId);
  if (!adapter) {
    return new NextResponse("Unknown source adapter", { status: 404 });
  }

  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(rawUrl);
  } catch {
    return new NextResponse("Invalid upstream URL", { status: 400 });
  }

  if (upstreamUrl.protocol !== "https:" && upstreamUrl.protocol !== "http:") {
    return new NextResponse("Forbidden protocol", { status: 403 });
  }

  if (!isHostAllowed(upstreamUrl.hostname, adapter.allowedImageHosts)) {
    return new NextResponse(`Host not allowed: ${upstreamUrl.hostname}`, { status: 403 });
  }

  try {
    const headers = adapter.getImageHeaders(upstreamUrl.toString());
    const upstreamResp = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: {
        ...headers,
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });

    if (!upstreamResp.ok) {
      return new NextResponse("Upstream image error", { status: 502 });
    }

    const contentType = upstreamResp.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) {
      return new NextResponse("Invalid upstream content type", { status: 502 });
    }

    const arrayBuffer = await upstreamResp.arrayBuffer();
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
      },
    });
  } catch {
    return new NextResponse("Upstream fetch timeout", { status: 504 });
  }
}

