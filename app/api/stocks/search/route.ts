import { NextRequest, NextResponse } from "next/server";
import { getToken, SESSION_COOKIE } from "@/lib/session-store";

export async function GET(request: NextRequest) {
  const token = getToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!token) return NextResponse.json({ error: "Connect Upstox first." }, { status: 401 });
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query || query.length < 2) return NextResponse.json({ results: [] });
  try {
    const params = new URLSearchParams({ query, exchanges: "NSE,BSE", segments: "EQ", page_size: "12" });
    const response = await fetch(`https://api.upstox.com/v2/instruments/search?${params}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    if (!response.ok) return NextResponse.json({ error: response.status === 401 ? "Your Upstox token has expired. Reconnect to continue." : "Stock search is temporarily unavailable." }, { status: response.status === 401 ? 401 : 502 });
    const body = await response.json();
    const rows = Array.isArray(body.data) ? body.data : body.data?.instruments ?? [];
    const results = rows.filter((row: any) => ["NSE_EQ", "BSE_EQ"].includes(row.segment)).map((row: any) => ({ instrumentKey: row.instrument_key, name: row.short_name || row.name, symbol: row.trading_symbol, exchange: row.exchange })).slice(0, 8);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "Could not reach Upstox. Please try again." }, { status: 502 });
  }
}
