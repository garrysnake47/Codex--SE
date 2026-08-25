import { NextRequest, NextResponse } from "next/server";
import { gunzipSync } from "node:zlib";
import type { FundInstrument } from "@/lib/types";

const FUND_MASTER = "https://assets.upstox.com/market-quote/instruments/exchange/mf-instruments.json.gz";
let cache: { at: number; rows: any[] } | null = null;

async function fundRows() {
  if (cache && Date.now() - cache.at < 15 * 60_000) return cache.rows;
  const response = await fetch(FUND_MASTER, { cache: "no-store" });
  if (!response.ok) throw new Error("Fund master unavailable");
  const compressed = Buffer.from(await response.arrayBuffer());
  const rows = JSON.parse(gunzipSync(compressed).toString("utf8"));
  cache = { at: Date.now(), rows: Array.isArray(rows) ? rows : [] };
  return cache.rows;
}

const present = (row: any): FundInstrument => ({
  instrumentKey: String(row.instrument_key), name: String(row.name), schemeType: String(row.scheme_type || "Other"),
  plan: String(row.plan || "Unknown"), nav: Number.isFinite(Number(row.last_price)) ? Number(row.last_price) : null,
  navDate: row.last_price_date ? String(row.last_price_date) : null,
  minimumPurchase: Number.isFinite(Number(row.minimum_purchase_amount)) ? Number(row.minimum_purchase_amount) : null,
  purchaseAllowed: Boolean(row.purchase_allowed),
});

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const rows = await fundRows();
    const eligible = rows.filter(row => row.purchase_allowed && /growth/i.test(row.name) && String(row.plan).toUpperCase() === "DIRECT");
    const candidates = query.length >= 2
      ? rows.filter(row => String(row.name).toLowerCase().includes(query) || String(row.instrument_key).toLowerCase().includes(query))
      : eligible.sort((a, b) => Number(a.minimum_purchase_amount || Infinity) - Number(b.minimum_purchase_amount || Infinity) || String(a.name).localeCompare(String(b.name)));
    const seen = new Set<string>();
    const selected = candidates.filter(row => { const key = `${row.instrument_key}|${String(row.name).trim().toLowerCase()}`; if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, query ? 10 : 6);
    const results = selected.map(present);
    const navDates = results.map(row => row.navDate).filter((value): value is string => Boolean(value)).sort();
    return NextResponse.json({
      results,
      ranking: query ? "search" : "lowest minimum purchase among currently purchasable direct-growth schemes",
      retrievedAt: new Date().toISOString(),
      navAsOf: navDates.at(-1) ?? null,
    });
  } catch {
    return NextResponse.json({ error: "The live mutual-fund list is temporarily unavailable." }, { status: 502 });
  }
}
