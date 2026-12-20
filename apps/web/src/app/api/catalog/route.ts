import { NextRequest, NextResponse } from "next/server";
import type { SourceLanguage } from "@bacamanhwa/adapters";
import { fetchLiveLatest, fetchLiveSearch } from "@/lib/live-sources";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawLang = searchParams.get("lang") ?? "all";
  const lang: "all" | SourceLanguage =
    rawLang === "id" || rawLang === "en" ? rawLang : "all";
  const q = searchParams.get("q")?.trim() ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  try {
    const data = q ? await fetchLiveSearch(q, lang) : await fetchLiveLatest(lang, page);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        items: [],
        errors: [err instanceof Error ? err.message : "Failed to scrape upstream sources"],
      },
      { status: 502 },
    );
  }
}

