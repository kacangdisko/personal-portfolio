import type { SpotifyPayload, SpotifyTrack } from "./types";

const TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token";
const NOW_PLAYING_ENDPOINT = "https://api.spotify.com/v1/me/player/currently-playing";
const RECENTLY_PLAYED_ENDPOINT = "https://api.spotify.com/v1/me/player/recently-played?limit=8";

const PAYLOAD_TTL_MS = 15_000;
const TOKEN_SKEW_MS = 60_000;

interface RawSpotifyImage {
  url: string;
  width?: number;
  height?: number;
}

interface RawSpotifyArtist {
  name: string;
}

interface RawSpotifyTrack {
  id?: string;
  uri?: string;
  name?: string;
  duration_ms?: number;
  artists?: RawSpotifyArtist[];
  album?: {
    name?: string;
    images?: RawSpotifyImage[];
  };
  external_urls?: {
    spotify?: string;
  };
}

let cachedToken: { value: string; expiresAt: number } | null = null;
let cachedPayload: { value: SpotifyPayload; expiresAt: number } | null = null;

function pickAlbumArt(images?: RawSpotifyImage[]): string | null {
  if (!images || images.length === 0) return null;
  // Prefer a medium thumbnail (~300px) when available to keep popover loads fast.
  const medium = images.find((img) => img.width && img.width >= 200 && img.width <= 400);
  return (medium ?? images[0]).url;
}

function normalizeTrack(raw: RawSpotifyTrack | null | undefined, playedAt?: string): SpotifyTrack | null {
  if (!raw?.id || !raw.uri || !raw.name) return null;
  return {
    id: raw.id,
    uri: raw.uri,
    name: raw.name,
    artist: raw.artists?.map((a) => a.name).join(", ") || "Unknown Artist",
    album: raw.album?.name ?? "",
    albumArt: pickAlbumArt(raw.album?.images),
    durationMs: raw.duration_ms ?? 0,
    url: raw.external_urls?.spotify ?? `https://open.spotify.com/track/${raw.id}`,
    ...(playedAt ? { playedAt } : {}),
  };
}

async function getAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) return null;

  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.value;
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
  });

  if (!res.ok) return null;

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) return null;

  const ttlMs = Math.max(60_000, (data.expires_in ?? 3600) * 1000 - TOKEN_SKEW_MS);
  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + ttlMs,
  };
  return cachedToken.value;
}

export async function getSpotifySnapshot(): Promise<SpotifyPayload> {
  const hasCreds = Boolean(
    process.env.SPOTIFY_CLIENT_ID &&
      process.env.SPOTIFY_CLIENT_SECRET &&
      process.env.SPOTIFY_REFRESH_TOKEN,
  );

  if (!hasCreds) {
    return {
      configured: false,
      isPlaying: false,
      track: null,
      recent: [],
      fetchedAt: new Date().toISOString(),
    };
  }

  if (cachedPayload && Date.now() < cachedPayload.expiresAt) {
    return cachedPayload.value;
  }

  const token = await getAccessToken();
  if (!token) {
    return {
      configured: true,
      isPlaying: false,
      track: cachedPayload?.value.track ?? null,
      recent: cachedPayload?.value.recent ?? [],
      fetchedAt: new Date().toISOString(),
    };
  }

  const headers = { Authorization: `Bearer ${token}` };

  const [nowRes, recentRes] = await Promise.all([
    fetch(NOW_PLAYING_ENDPOINT, { headers, cache: "no-store" }).catch(() => null),
    fetch(RECENTLY_PLAYED_ENDPOINT, { headers, cache: "no-store" }).catch(() => null),
  ]);

  let isPlaying = false;
  let progressMs: number | undefined;
  let currentTrack: SpotifyTrack | null = null;

  if (nowRes && nowRes.status === 200) {
    const nowJson = (await nowRes.json().catch(() => null)) as {
      is_playing?: boolean;
      progress_ms?: number;
      currently_playing_type?: string;
      item?: RawSpotifyTrack;
    } | null;

    if (nowJson?.currently_playing_type === "track" && nowJson.item) {
      currentTrack = normalizeTrack(nowJson.item);
      isPlaying = Boolean(nowJson.is_playing && currentTrack);
      if (isPlaying && typeof nowJson.progress_ms === "number") {
        progressMs = nowJson.progress_ms;
      }
    }
  }

  const recentTracks: SpotifyTrack[] = [];
  if (recentRes && recentRes.ok) {
    const recentJson = (await recentRes.json().catch(() => null)) as {
      items?: Array<{ track?: RawSpotifyTrack; played_at?: string }>;
    } | null;

    const seen = new Set<string>();
    for (const entry of recentJson?.items ?? []) {
      const t = normalizeTrack(entry.track, entry.played_at);
      if (t && !seen.has(t.id)) {
        seen.add(t.id);
        recentTracks.push(t);
      }
    }
  }

  const primaryTrack = currentTrack ?? recentTracks[0] ?? null;
  const recentList = recentTracks
    .filter((t) => t.id !== primaryTrack?.id)
    .slice(0, 4);

  const payload: SpotifyPayload = {
    configured: true,
    isPlaying,
    ...(typeof progressMs === "number" ? { progressMs } : {}),
    track: primaryTrack,
    recent: recentList,
    fetchedAt: new Date().toISOString(),
  };

  cachedPayload = {
    value: payload,
    expiresAt: Date.now() + PAYLOAD_TTL_MS,
  };

  return payload;
}
