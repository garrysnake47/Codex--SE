import { NextRequest, NextResponse } from "next/server";
import { getToken, SESSION_COOKIE } from "@/lib/session-store";

export async function GET(request: NextRequest) {
  const token = getToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!token) return NextResponse.json({ error: "Connect Upstox first." }, { status: 401 });
  const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
  try {
    const response = await fetch("https://api.upstox.com/v2/market/smartlist/mtf?page_number=1&page_size=6", { headers, cache: "no-store" });
    if (!response.ok) return NextResponse.json({ results: [] });
    const body = await response.json();
    const ranked = Array.isArray(body?.data?.smartlist) ? body.data.smartlist : [];
    const results = (await Promise.all(ranked.map(async (item: any) => {
      const key = String(item.instrument_key);
      const isin = key.split("|")[1];
      const params = new URLSearchParams({ query: isin, exchanges: "NSE,BSE", segments: "EQ", records: "5" });
      const found = await fetch(`https://api.upstox.com/v2/instruments/search?${params}`, { headers, cache: "no-store" });
      const foundBody = found.ok ? await found.json().catch(() => null) : null;
      const rows = Array.isArray(foundBody?.data) ? foundBody.data : foundBody?.data?.instruments ?? [];
      const row = rows.find((value: any) => value.segment === "NSE_EQ") ?? rows[0];
      if (!row) return null;
      const price = Number(item.price?.actual_price), close = Number(item.price?.close_price);
      return { instrumentKey: row.instrument_key, name: row.short_name || row.name, symbol: row.trading_symbol, exchange: row.exchange === "BSE" ? "BSE" : "NSE", price, changePct: close ? (price / close - 1) * 100 : null };
    }))).filter(Boolean);
    return NextResponse.json({
      results,
      rankedAt: body?.data?.time_stamp ?? Date.now(),
      retrievedAt: new Date().toISOString(),
      ranking: "Upstox real-time MTF Smartlist",
    });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
