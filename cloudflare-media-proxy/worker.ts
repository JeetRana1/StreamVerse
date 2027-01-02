/**
 * FluxiumLab — Media Proxy Worker
 *
 * Moves HLS playlist + video-segment proxying from the Google Cloud VM to the
 * Cloudflare edge, eliminating VM egress/billing for streamed bytes.
 *
 * Supports the same two request shapes the FluxiumLab frontend already emits:
 *   1. Path-based (HLS manifests + segments):
 *        /proxy/hls/{host}{path}?referer=...&cookid=...&segment=1
 *   2. Query-based (generic / images / vm hashes returned by providers):
 *        /proxy?url=...&referer=...&origin=...&cookie=...
 *        /utils/proxy?url=...&referer=...
 *
 * Behaviors:
 *   - URL protocol validation (http/https only)
 *   - Unwraps nested /utils/proxy URLs
 *   - Strips If-None-Match / If-Modified-Since to prevent origin 304s
 *   - Forwards Referer / Origin / User-Agent / Range / Cookie (case-insensitive)
 *   - Applies the same referer rewrites as the VM proxy (anikoto CDN -> megaplay)
 *   - Content-sniffs HLS manifests (Play4u/CDN entries can use .png/.jpg/.css/
 *     .html extensions even though the body is an #EXTM3U playlist)
 *   - Rewrites child URIs (bare lines + URI="..."), preserving auth/referer,
 *     segment/subtitle markers and HubStream signed-CDN query params
 *   - Fully unbuffered streaming (upstream body -> response body)
 *   - Strict CORS headers + instant OPTIONS preflight
 */

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const DEFAULT_REFERER = 'https://streameeeeee.site/';

/** Worker environment bindings. MEDIA_PROXY_KEY is optional — set via `wrangler secret put`. */
interface Env {
  MEDIA_PROXY_KEY?: string;
  MEDIA_PROXY_TOKEN_SECRET?: string;
}

function base64UrlBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function isValidMediaProxyToken(token: string, secret: string): Promise<boolean> {
  try {
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return false;
    const data = base64UrlBytes(payload);
    const parsed = JSON.parse(new TextDecoder().decode(data));
    if (!Number.isFinite(Number(parsed?.exp)) || Number(parsed.exp) < Math.floor(Date.now() / 1000)) return false;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('HMAC', key, base64UrlBytes(signature), new TextEncoder().encode(payload));
  } catch {
    return false;
  }
}

// Hosts that reject the provider-site referer but accept the Megaplay origin
// (AniKoto subtitle/CDN hosts). Mirrors the VM proxy behaviour.
const MEGAPLAY_REFERER_DOMAINS =
  /(?:shiora|mikora)\.(?:top|site|club|net)|lostproject\.club|(?:megap|vidtub)\.(?:shiora\.(?:top|site)|akirax\.buzz)|megap\.(?:mikora|norami|akirax)\.(?:top|buzz)|cdn\.mewstream\.|livedns\.|(?:^|\.)imgnex\.top$|(?:^|\.)nexabloom\.top$/i;

const MEGAPLAY_REFERER = 'https://megaplay.buzz/';

const PLAYLIST_CONTENT_TYPE_RE = /(?:mpegurl|m3u8|hls)/i;
const PLAYLIST_URL_RE = /\.m3u8(?:[?#]|$)/i;
const KEY_PATH_RE = /\/keys\/key\.bin(?:$|\?)/i;

/** Extract the first safe http/https upstream URL from a target string. */
function toSafeUrl(value: string): URL | null {
  try {
    const u = new URL(value.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u;
  } catch {
    return null;
  }
}

/**
 * Unwrap nested proxy URLs (a proxied URL whose content is itself a proxied
 * URL string, e.g. ?url contains a /utils/proxy URL). Guards against loops.
 * Returns { url, referer } so an inner referer can propagate outward.
 */
function unwrapNested(url: string, referer: string): { url: string; referer: string } {
  let current = url;
  let currentReferer = referer;
  for (let i = 0; i < 6; i += 1) {
    const u = toSafeUrl(current);
    if (!u) break;
    if (!/\/utils\/proxy$/i.test(u.pathname)) break;

    const innerUrl = u.searchParams.get('url');
    if (!innerUrl) break;
    const innerReferer = u.searchParams.get('referer');
    current = innerUrl;
    if (!currentReferer && innerReferer) currentReferer = innerReferer;
  }
  return { url: current, referer: currentReferer };
}

function buildCorsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Max-Age': '86400',
  };
}

/**
 * Build the outbound request headers, copying provider-supplied Referer /
 * Origin / User-Agent / Cookie case-insensitively and forwarding the client's
 * Range for video seeks. Explicitly omits cache-validation headers.
 */
function buildUpstreamHeaders(
  request: Request,
  {
    referer,
    origin,
    cookie,
    isManifest,
  }: { referer: string; origin: string; cookie: string; isManifest: boolean },
): Headers {
  const headers = new Headers();
  headers.set('User-Agent', request.headers.get('User-Agent') || DEFAULT_USER_AGENT);
  headers.set('Accept-Language', 'en-US,en;q=0.9');
  headers.set('Accept', isManifest ? 'application/vnd.apple.mpegurl,application/x-mpegURL,text/plain,*/*' : '*/*');
  if (!isManifest) headers.set('Accept-Encoding', 'identity');

  if (referer) headers.set('Referer', referer);
  if (origin) headers.set('Origin', origin);
  if (cookie) headers.set('Cookie', cookie);

  const range = request.headers.get('Range');
  if (range) headers.set('Range', range);

  return headers;
}

/** Pick passthrough query params for path-based /proxy/hls/{host}... requests. */
function pathBasedPassthroughQuery(raw: string): string {
  const query = raw.split('?')[1] || '';
  return query
    .split('&')
    .filter(
      (part) =>
        part &&
        !/^(referer|segment|cookie|subtitle|subtitlePlaylist|externalSubtitles|subtitleUrl|subtitleLabel|token|key)=/i.test(
          part,
        ),
    )
    .join('&');
}

function looksLikeManifestText(text: string): boolean {
  const trimmed = String(text || '').replace(/^\uFEFF/, '').trimStart();
  if (!trimmed) return false;
  if (/^#EXTM3U\b/m.test(trimmed)) return true;
  return /^\d{1,3}(?:\s+\d{1,3}){19,}/.test(trimmed);
}

function looksLikeManifestHead(text: string): boolean {
  const trimmed = String(text || '').replace(/^\uFEFF/, '').trimStart();
  if (!trimmed) return false;
  if (/^#EXTM3U\b/.test(trimmed)) return true;
  return /^\d{1,3}(?:\s+\d{1,3}){19,}/.test(trimmed);
}

function decodeNumericHlsManifest(body: string): string {
  const text = String(body || '').trim();
  if (!text || /#EXTM3U\b/m.test(text)) return text;
  const tokens = text.split(/\s+/);
  if (tokens.length < 20 || tokens.some((token) => !/^\d{1,3}$/.test(token))) return text;
  const decoded = tokens.map((token) => String.fromCharCode(Number(token))).join('');
  return /^#EXTM3U\b/m.test(decoded) ? decoded : text;
}

function shouldTreatAsManifestRequest(
  target: URL,
  referer: string,
  incomingRange: string,
  segmentMarker: boolean,
): boolean {
  if (segmentMarker) return false;
  if (PLAYLIST_URL_RE.test(target.toString())) return true;
  if (incomingRange) return false;
  // Play4u uses image extensions for both master and variant playlists.
  // Actual media/key requests are explicitly marked segment=1 by the rewriter.
  if (/^https:\/\/(?:[^/]+\.)?(?:uprising\.best|gothamnet\.vip|neopulse\.vip)\/range\//i.test(target.toString())) return true;
  if (/(?:ok\.ru|okcdn\.ru)\/.*\/video\//i.test(target.toString())) return true;
  if (/\/(?:hls|oppai)\//i.test(target.toString())) return true;
  if (/^https?:\/\/play4u\.org(?:\/|$)/i.test(referer) && target.pathname.startsWith('/range/')) return true;
  return false;
}

const HUBSTREAM_IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

function isHubstreamSignedCdn(u: URL): boolean {
  return HUBSTREAM_IPV4_RE.test(u.hostname) && /^\/v4\//.test(u.pathname);
}

function rewriteHlsManifest(
  manifest: string,
  target: URL,
  opts: {
    publicOrigin: string;
    authToken: string;
    authKey: string;
    requestReferer: string;
    subtitleManifest: boolean;
    subtitlePlaylist: boolean;
  },
): string {
  const { publicOrigin, authToken, authKey, requestReferer, subtitleManifest, subtitlePlaylist } = opts;

  const rewriteUri = (
    value: string,
    isSegment = false,
    isSubtitle = false,
    isSubtitlePlaylist = false,
  ): string => {
    const trimmed = String(value || '').trim();
    if (!trimmed || /^(?:data:|blob:)/i.test(trimmed)) return trimmed;
    try {
      const resolved = new URL(trimmed, target.toString());
      // HubStream's direct-IP CDN signs every resource with the parent
      // playlist's query params (?v=...). Resolving relative references
      // drops that query, so re-inherit it or the CDN rejects the request.
      if (isHubstreamSignedCdn(target)) {
        for (const [key, value2] of target.searchParams) {
          if (!resolved.searchParams.has(key)) resolved.searchParams.set(key, value2);
        }
      }
      const params = new URLSearchParams({ url: resolved.toString() });
      if (authToken) params.set('token', authToken);
      else if (authKey) params.set('key', authKey);
      if (requestReferer) params.set('referer', requestReferer);
      if (isSegment) params.set('segment', '1');
      if (isSubtitle) params.set('subtitle', '1');
      if (isSubtitlePlaylist) params.set('subtitlePlaylist', '1');
      return `${publicOrigin}/proxy?${params.toString()}`;
    } catch {
      return trimmed;
    }
  };

  let output = String(manifest || '');
  const lines = output.split(/\r?\n/);

  // Rewrite all URI="..." attributes first (EXT-X-MEDIA audio/subtitle
  // renditions, EXT-X-KEY, EXT-X-MAP, EXT-X-SESSION-KEY, EXT-X-I-FRAME...).
  output = lines
    .map((line) => {
      const isBinaryResource = /^#EXT-X-(?:KEY|SESSION-KEY|MAP):/i.test(line.trim());
      const isSubtitleMedia = /^#EXT-X-MEDIA:/i.test(line.trim()) && /TYPE=SUBTITLES/i.test(line);
      return line.replace(/URI=(["'])(.*?)\1/gi, (_match, quote, uri) => {
        const proxied = rewriteUri(
          uri,
          isBinaryResource,
          isSubtitleMedia || subtitleManifest,
          isSubtitleMedia,
        );
        return `URI=${quote}${proxied}${quote}`;
      });
    })
    .join('\n');

  // Rewrite bare URI lines (variant playlists and media fragments). Track
  // whether an EXTINF tag is pending instead of only the immediately previous
  // line, so manifests with EXT-X-BYTERANGE/PROGRAM-DATE-TIME still mark
  // fragments as segments.
  let extinfPending = false;
  output = output
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        if (/^#EXTINF\b/i.test(trimmed)) extinfPending = true;
        return line;
      }
      if (/^(?:data:|blob:)/i.test(trimmed)) return line;
      const previousWasSegment = extinfPending;
      extinfPending = false;
      const isSubtitleResource =
        subtitleManifest ||
        subtitlePlaylist ||
        /\.(?:vtt|srt|ass)(?:\?|$)/i.test(trimmed) ||
        (!/^https:\/\/(?:play4u\.org|vidara\.(?:to|so))(?:\/|$)/i.test(requestReferer) &&
          !/^https:\/\/(?:[^/]+\.)?(?:uprising\.best|gothamnet\.vip|neopulse\.vip)\//i.test(
            target.toString(),
          ) &&
          /(?:\/p\/|\.js(?:\?|$))/i.test(trimmed));
      const isSegment = previousWasSegment && !isSubtitleResource;
      return rewriteUri(trimmed, isSegment, isSubtitleResource, false);
    })
    .join('\n');

  // Remove fake ad-site "segments" injected by some providers (HDStream).
  if (
    !/(?:shiora|mikora|norami|akirax)\.|morencius\.com/i.test(target.toString()) &&
    !/^https?:\/\/hubstream\.(?:art|pw|cc|ink|foo|boo)\/hlsmod\//i.test(target.toString())
  ) {
    output = output.replace(
      /#EXTINF:[^\n]*(?:\n#[^\n]*)*\n[^\n]*(?:p1\.ipstatp\.com\/obj\/ad-site-i18n|p\d+-ad-sg\.ibyteimg\.com|p\d+-ad-site-sign-sg\.tiktokcdn\.com)[^\n]*/gi,
      '',
    );
  }

  // StreamVerse attaches external subtitle tracks itself. Some manifests
  // advertise a subtitle file as HLS even though it is a plain payload, which
  // makes HLS.js abort video startup.
  if (!/^https?:\/\/(?:[^/]+\.)?uprising\.best\//i.test(target.toString())) {
    output = output
      .split('\n')
      .filter((line) => !/^#EXT-X-MEDIA:/i.test(line) || !/TYPE=SUBTITLES/i.test(line))
      .join('\n');
  }

  return output;
}

const MANIFEST_SNIFF_BYTES = 16 * 1024;

async function readStreamPrefix(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<{
  prefix: Uint8Array;
  reader: ReadableStreamDefaultReader<Uint8Array>;
  done: boolean;
}> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let done = false;
  while (total < maxBytes) {
    const next = await reader.read();
    if (next.done) {
      done = true;
      break;
    }
    if (next.value && next.value.byteLength) {
      chunks.push(next.value);
      total += next.value.byteLength;
    }
  }
  const prefix = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    prefix.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { prefix, reader, done };
}

async function readFullText(
  prefix: Uint8Array,
  reader: ReadableStreamDefaultReader<Uint8Array>,
  done: boolean,
): Promise<string> {
  const decoder = new TextDecoder();
  let text = decoder.decode(prefix, { stream: !done });
  if (!done) {
    for (;;) {
      const next = await reader.read();
      if (next.done) {
        text += decoder.decode();
        break;
      }
      if (next.value) text += decoder.decode(next.value, { stream: true });
    }
  } else {
    text += decoder.decode();
  }
  return text;
}

function prependToReader(
  prefix: Uint8Array,
  reader: ReadableStreamDefaultReader<Uint8Array>,
): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (prefix.byteLength) controller.enqueue(prefix);
    },
    async pull(controller) {
      try {
        const next = await reader.read();
        if (next.done) {
          controller.close();
          reader.releaseLock();
        } else if (next.value) {
          controller.enqueue(next.value);
        }
      } catch (err) {
        controller.error(err);
      }
    },
    cancel(reason) {
      return reader.cancel(reason).catch(() => undefined);
    },
  });
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // When a MEDIA_PROXY_KEY secret is configured, require it: via the
    // `?key=` query param or an `x-media-proxy-key` header. This keeps the
    // gateway unusable by the public — only your app knows the key.
    function unauthorized() {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', ...buildCorsHeaders() },
      });
    }

    // ---- Preflight: answer CORS OPTIONS instantly. ----
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: { ...buildCorsHeaders(), 'Content-Length': '0' },
      });
    }

    // Prevent cache-validation requests from reaching the origin with a 304.
    // (Implemented here as an explicit guard; also done via header stripping.)
    if (request.headers.has('If-None-Match') || request.headers.has('If-Modified-Since')) {
      const headers = new Headers(request.headers);
      headers.delete('If-None-Match');
      headers.delete('If-Modified-Since');
      request = new Request(request, { headers });
    }

    // ---- Auth gate: enforce the shared key if configured. ----
    const expectedKey = String(env?.MEDIA_PROXY_KEY || '').trim();
    const tokenSecret = String(env?.MEDIA_PROXY_TOKEN_SECRET || '').trim();
    if (tokenSecret) {
      const providedToken = String(url.searchParams.get('token') || '');
      if (!(await isValidMediaProxyToken(providedToken, tokenSecret))) return unauthorized();
    } else if (expectedKey) {
      const providedKey =
        String(url.searchParams.get('key') || '') ||
        String(request.headers.get('x-media-proxy-key') || '');
      if (providedKey !== expectedKey) return unauthorized();
    }

    // ---- Resolve upstream target + forwarding params. ----
    let targetUrl = '';
    let referer = '';
    let origin = '';
    let cookie = '';
    const subtitleParam = String(url.searchParams.get('subtitle') || '').trim() === '1';
    const subtitlePlaylistParam = String(url.searchParams.get('subtitlePlaylist') || '').trim() === '1';
    const segmentParam = String(url.searchParams.get('segment') || '').trim() === '1';

    const pathParam = String(url.searchParams.get('url') || '');
    if (pathParam) {
      // Query-based shape: /proxy?url=...&referer=...&origin=...&cookie=...
      targetUrl = pathParam;
      referer = String(url.searchParams.get('referer') || '');
      origin = String(url.searchParams.get('origin') || '');
      cookie = String(url.searchParams.get('cookie') || '');
    } else if (/^\/proxy\/hls\//i.test(url.pathname)) {
      // Path-based HLS shape: /proxy/hls/{host}{path}?referer=...&cookie=...&segment=1
      const wildcard = url.pathname.replace(/^\/proxy\/hls\//i, '').trim();
      referer = String(url.searchParams.get('referer') || '');
      cookie = String(url.searchParams.get('cookie') || '');
      const passthrough = pathBasedPassthroughQuery(request.url);
      targetUrl = `https://${wildcard}${passthrough ? `?${passthrough}` : ''}`;
    }

    // Unwrap any nested proxy wraps.
    const unwrapped = unwrapNested(targetUrl, referer);
    targetUrl = unwrapped.url;
    if (!referer && unwrapped.referer) referer = unwrapped.referer;

    const target = toSafeUrl(targetUrl);
    if (!target) {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid url' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...buildCorsHeaders() } },
      );
    }

    const incomingRange = request.headers.get('Range') || '';
    // ---- Referer resolution (mirrors VM proxy). ----
    const incomingReferer = (request.headers.get('Referer') || request.headers.get('Referrer') || '')
      .replace(/#.*$/, '');
    let requestReferer = (referer || incomingReferer || DEFAULT_REFERER).replace(/#.*$/, '');
    if (MEGAPLAY_REFERER_DOMAINS.test(target.hostname)) {
      requestReferer = MEGAPLAY_REFERER;
    }

    const upstreamIsManifestHint =
      !segmentParam &&
      !incomingRange &&
      (PLAYLIST_CONTENT_TYPE_RE.test(target.pathname) || PLAYLIST_URL_RE.test(target.toString()));

    // Derive Origin from the provider referer when not explicitly provided,
    // matching the VM proxy (e.g. Play4u sends Origin: https://play4u.org).
    let upstreamOrigin = origin;
    if (!upstreamOrigin) {
      try {
        upstreamOrigin = requestReferer ? new URL(requestReferer).origin : `${target.protocol}//${target.host}`;
      } catch {
        upstreamOrigin = `${target.protocol}//${target.host}`;
      }
    }
    if (
      /^https?:\/\/(?:vidtub\.(?:shiora\.(?:top|site)|akirax\.buzz)|megap\.(?:mikora\.top|norami\.top|akirax\.buzz))\//i.test(
        target.toString(),
      )
    ) {
      upstreamOrigin = '';
    }

    const upstreamHeaders = buildUpstreamHeaders(request, {
      referer: requestReferer,
      origin: upstreamOrigin,
      cookie,
      isManifest: upstreamIsManifestHint,
    });

    let upstream: Response;
    try {
      upstream = await fetch(target.toString(), { headers: upstreamHeaders });
    } catch (err: any) {
      return new Response(
        JSON.stringify({ error: err?.message || 'Upstream fetch failed' }),
        { status: 502, headers: { 'Content-Type': 'application/json', ...buildCorsHeaders() } },
      );
    }

    const upstreamBody = upstream.body;
    if (!upstreamBody) {
      // No body (e.g. 204) — forward status and headers only.
      const headers = new Headers(upstream.headers);
      Object.entries(buildCorsHeaders()).forEach(([k, v]) => headers.set(k, v));
      return new Response(null, { status: upstream.status, headers });
    }

    // ---- Build response headers. ----
    const responseHeaders = new Headers(upstream.headers);
    const upstreamContentType = upstream.headers.get('content-type') || '';
    if (upstreamContentType) responseHeaders.set('Content-Type', upstreamContentType);

    const upstreamOk = upstream.status >= 200 && upstream.status < 300;
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) responseHeaders.set('Content-Length', contentLength);

    // Never cache upstream errors (e.g. Cloudflare challenge HTML) and never
    // rewrite them as if they were playlists.
    if (!upstreamOk) {
      responseHeaders.set('Cache-Control', 'no-store');
      Object.entries(buildCorsHeaders()).forEach(([k, v]) => responseHeaders.set(k, v));
      return new Response(upstreamBody, { status: upstream.status, headers: responseHeaders });
    }

    const knownByType = PLAYLIST_CONTENT_TYPE_RE.test(upstreamContentType);
    const urlLooksPlaylist = shouldTreatAsManifestRequest(target, requestReferer, incomingRange, segmentParam);

    let playlistText: string | null = null;
    let responseBodyStream: ReadableStream<Uint8Array> | null = upstreamBody;
    let treatedAsPlaylist = false;

    if (knownByType || urlLooksPlaylist || subtitlePlaylistParam) {
      candidate: {
        let text: string;
        if (knownByType || urlLooksPlaylist || subtitlePlaylistParam) {
          // If the body was somehow already consumed, there is nothing to do.
          text = await upstream.text();
          if (!looksLikeManifestText(text) && !knownByType) {
            // URL heuristic matched a non-playlist (e.g. an HTML error page
            // served with 200). Pass the text through untouched.
            break candidate;
          }
        } else {
          text = '';
        }
        playlistText = decodeNumericHlsManifest(text);
        responseBodyStream = null;
        treatedAsPlaylist = true;
      }
    } else {
      // Content sniff: Play4u and several CDNs use image/script extensions
      // for HLS playlists. Peek the first bytes, and if this is not a
      // playlist reconstruct an unbuffered stream with the prefix restored.
      const { prefix, reader, done } = await readStreamPrefix(upstreamBody, MANIFEST_SNIFF_BYTES);
      const decoder = new TextDecoder();
      const headText = decoder.decode(prefix, { stream: !done });
      if (looksLikeManifestHead(headText)) {
        const fullText = await readFullText(prefix, reader, done);
        playlistText = decodeNumericHlsManifest(fullText);
        if (looksLikeManifestText(playlistText)) {
          treatedAsPlaylist = true;
          responseBodyStream = null;
        } else {
          // False positive: return the original decoded text bytes.
          const encoder = new TextEncoder();
          responseBodyStream = prependToReader(
            encoder.encode(playlistText),
            {
              read: async () => ({ done: true, value: undefined }),
              cancel: async () => undefined,
              releaseLock: () => undefined,
            } as ReadableStreamDefaultReader<Uint8Array>,
          );
        }
      } else {
        responseBodyStream = prependToReader(prefix, reader);
      }
    }

    if (treatedAsPlaylist && playlistText !== null) {
      const publicOrigin = url.origin;
      const authKey = String(env?.MEDIA_PROXY_KEY || '').trim();
      const authToken = String(url.searchParams.get('token') || '');
      const rewritten = rewriteHlsManifest(playlistText, target, {
        publicOrigin,
        authToken,
        authKey,
        requestReferer,
        subtitleManifest: subtitleParam,
        subtitlePlaylist: subtitlePlaylistParam,
      });
      // Playlists are rewritten so content-length/encoding are no longer accurate.
      responseHeaders.delete('Content-Length');
      responseHeaders.delete('Content-Encoding');
      responseHeaders.set('Content-Type', 'application/vnd.apple.mpegurl');
      // Short positive TTL: hls.js fetches the master/variant manifest multiple
      // times per session (level setup + audio resolution).
      responseHeaders.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
      Object.entries(buildCorsHeaders()).forEach(([k, v]) => responseHeaders.set(k, v));
      return new Response(rewritten, { status: upstream.status, headers: responseHeaders });
    }

    // Subtitle fragments: force a WebVTT content type when the player marked
    // the request as subtitle content.
    if (subtitleParam && !subtitlePlaylistParam) {
      responseHeaders.set('Content-Type', 'text/vtt; charset=utf-8');
    }

    // Free-tier friendly caching: SEGMENTS are immutable files — let the
    // browser reuse them across seeks/re-buffers instead of re-hitting the
    // Worker for every segment. Ignore upstream `no-store` for complete,
    // non-range segment responses. Never cache partial/range responses or
    // key files, and never cache full non-HLS media (large MKV/MP4 ranges).
    const isKeyResponse = KEY_PATH_RE.test(target.toString());
    const canCacheSegment =
      segmentParam && !incomingRange && upstream.status === 200 && !isKeyResponse;
    const isImageResponse = /^image\//i.test(upstreamContentType);
    if (canCacheSegment) {
      responseHeaders.set('Cache-Control', 'private, max-age=600');
    } else if (isImageResponse && !incomingRange && upstream.status === 200) {
      responseHeaders.set('Cache-Control', 'private, max-age=86400');
    } else {
      // Do not cache media/range responses at the edge. A cached 200 response
      // can be incorrectly reused for a later byte-range request, breaking
      // playback for large Archive.org files.
      responseHeaders.set('Cache-Control', 'no-store');
    }

    Object.entries(buildCorsHeaders()).forEach(([k, v]) => responseHeaders.set(k, v));

    if (!responseBodyStream) {
      return new Response(null, { status: upstream.status, headers: responseHeaders });
    }
    return new Response(responseBodyStream, { status: upstream.status, headers: responseHeaders });
  },
};
