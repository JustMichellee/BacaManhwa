export interface ProxyImagePayload {
  /** Upstream image URL */
  u: string;
  /** Source adapter ID used to resolve Referer/User-Agent headers */
  a: string;
  /** Optional Referer override */
  r?: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function computeHmac(data: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return toBase64Url(new Uint8Array(signature));
}

export async function signProxyImageUrl(
  proxyBaseUrl: string,
  payload: ProxyImagePayload,
  secret: string,
): Promise<string> {
  const encodedPayload = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await computeHmac(encodedPayload, secret);
  const base = proxyBaseUrl.replace(/\/+$/, "");
  return `${base}/img?p=${encodedPayload}&sig=${sig}`;
}

export async function verifyProxyImageParams(
  encodedPayload: string,
  signature: string,
  secret: string,
): Promise<ProxyImagePayload | null> {
  const expected = await computeHmac(encodedPayload, secret);
  if (expected.length !== signature.length) return null;

  // Constant-time string comparison
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  if (diff !== 0) return null;

  try {
    const decoded = new TextDecoder().decode(fromBase64Url(encodedPayload));
    const parsed = JSON.parse(decoded) as ProxyImagePayload;
    if (!parsed?.u || !parsed?.a) return null;
    return parsed;
  } catch {
    return null;
  }
}

