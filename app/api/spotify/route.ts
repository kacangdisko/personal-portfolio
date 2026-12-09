import { NextResponse } from "next/server";
import { getSpotifySnapshot } from "@/lib/spotify";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getSpotifySnapshot();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=45",
      },
    });
  } catch {
    return NextResponse.json(
      {
        configured: false,
        isPlaying: false,
        track: null,
        recent: [],
        fetchedAt: new Date().toISOString(),
      },
      { status: 200 },
    );
  }
}
