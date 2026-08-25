import { NextRequest, NextResponse } from "next/server";
import { buildAnalysis } from "@/lib/analysis";
import { buildAnalystBrief } from "@/lib/fundamental-brief";
import { buildAIStockAnalysis, describeAIError, isAIConfigured } from "@/lib/ai-stock-analysis";
import { getToken, SESSION_COOKIE } from "@/lib/session-store";
import type { Candle, Instrument } from "@/lib/types";

const date = (d: Date) => d.toISOString().slice(0, 10);
export async function GET(request: NextRequest) {
  const token = getToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!token) return NextResponse.json({ error: "Connect Upstox first." }, { status: 401 });
  const instrumentKey = request.nextUrl.searchParams.get("instrumentKey");
  const name = request.nextUrl.searchParams.get("name") || "Selected company";
  const symbol = request.nextUrl.searchParams.get("symbol") || "—";
  const exchange = request.nextUrl.searchParams.get("exchange") === "BSE" ? "BSE" : "NSE";
  if (!instrumentKey || !/^(NSE_EQ|BSE_EQ)\|[\w ]+$/.test(instrumentKey)) return NextResponse.json({ error: "Invalid instrument." }, { status: 400 });
  const now = new Date(); const from = new Date(); from.setFullYear(from.getFullYear() - 5);
  const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
  const isin = instrumentKey.split("|")[1];
  try {
    const newsParams = new URLSearchParams({ category: "instrument_keys", instrument_keys: instrumentKey, page_number: "1", page_size: "8" });
    const [quoteResponse, historyResponse, profileResponse, ratiosResponse, competitorsResponse, newsResponse, incomeResponse, balanceResponse, cashFlowResponse, holdingsResponse] = await Promise.all([
      fetch(`https://api.upstox.com/v2/market-quote/quotes?instrument_key=${encodeURIComponent(instrumentKey)}`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v3/historical-candle/${encodeURIComponent(instrumentKey)}/days/1/${date(now)}/${date(from)}`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/fundamentals/${encodeURIComponent(isin)}/profile`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/fundamentals/${encodeURIComponent(isin)}/key-ratios`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/fundamentals/${encodeURIComponent(isin)}/competitors`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/news?${newsParams}`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/fundamentals/${encodeURIComponent(isin)}/income-statement?type=consolidated&time_period=yearly&fs=true`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/fundamentals/${encodeURIComponent(isin)}/balance-sheet?type=consolidated&fs=true`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/fundamentals/${encodeURIComponent(isin)}/cash-flow?type=consolidated&fs=true`, { headers, cache: "no-store" }),
      fetch(`https://api.upstox.com/v2/fundamentals/${encodeURIComponent(isin)}/share-holdings`, { headers, cache: "no-store" }),
    ]);
    if (quoteResponse.status === 401 || historyResponse.status === 401) return NextResponse.json({ error: "Your Upstox token has expired. Reconnect to continue." }, { status: 401 });
    if (!quoteResponse.ok || !historyResponse.ok) return NextResponse.json({ error: "Upstox could not return complete market history for this stock." }, { status: 502 });
    const safeJson = async (response: Response) => response.ok ? response.json().catch(() => null) : null;
    const [quoteBody, historyBody, profileBody, ratiosBody, competitorsBody, newsBody, incomeBody, balanceBody, cashFlowBody, holdingsBody] = await Promise.all([quoteResponse.json(), historyResponse.json(), safeJson(profileResponse), safeJson(ratiosResponse), safeJson(competitorsResponse), safeJson(newsResponse), safeJson(incomeResponse), safeJson(balanceResponse), safeJson(cashFlowResponse), safeJson(holdingsResponse)]);
    const quote = Object.values(quoteBody.data ?? {})[0] as Record<string, any> | undefined;
    const candles: Candle[] = (historyBody.data?.candles ?? []).map((c: any[]) => ({ date: c[0], open: Number(c[1]), high: Number(c[2]), low: Number(c[3]), close: Number(c[4]), volume: Number(c[5]) }));
    if (!quote || candles.length < 2) return NextResponse.json({ error: "There is not enough market data to analyse this stock." }, { status: 422 });
    const instrument: Instrument = { instrumentKey, name, symbol, exchange };
    const profile = profileBody?.data ?? {};
    let news = (Array.isArray(newsBody?.data?.[instrumentKey]) ? newsBody.data[instrumentKey] : []).slice(0, 8).map((n: any) => ({ heading: n.heading, summary: n.summary, link: n.article_link, publishedTime: Number(n.published_time), source: "Upstox News" }));
    if (!news.length) {
      try {
        const rssParams = new URLSearchParams({ q: `${name} ${symbol} stock`, hl: "en-IN", gl: "IN", ceid: "IN:en" });
        const rss = await fetch(`https://news.google.com/rss/search?${rssParams}`, { cache: "no-store", signal: AbortSignal.timeout(4500) });
        if (rss.ok) {
          const xml = await rss.text();
          const decode = (value: string) => value.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
          news = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map(match => { const item = match[1]; const pick = (tag: string) => decode(item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))?.[1] ?? ""); const heading = pick("title"); const source = pick("source") || heading.split(" - ").at(-1) || "Google News"; return { heading, summary: `Open this ${source} article for the full report.`, link: pick("link"), publishedTime: +new Date(pick("pubDate")) || Date.now(), source }; }).filter(item => item.heading && item.link);
        }
      } catch { /* News is optional; the report remains usable without it. */ }
    }
    const ratios = (Array.isArray(ratiosBody?.data) ? ratiosBody.data : []).map((r: any) => ({ name: String(r.name), companyValue: String(r.company_value ?? "—"), sectorValue: String(r.sector_value ?? "—") }));
    let competitorRows = (Array.isArray(competitorsBody?.data) ? competitorsBody.data : []).filter((p: any) => p.instrument_key && p.instrument_key !== instrumentKey).slice(0, 5);
    if (!competitorRows.length) {
      try {
        const screenerHeaders = { "User-Agent": "Mozilla/5.0 (compatible; NiveshLens/1.0; public-research-page)" };
        const companyPage = await fetch(`https://www.screener.in/company/${encodeURIComponent(symbol)}/consolidated/`, { headers: screenerHeaders, cache: "no-store", signal: AbortSignal.timeout(4500) });
        if (companyPage.ok) {
          const companyHtml = await companyPage.text();
          const industryPaths = [...companyHtml.matchAll(/href="(\/market\/[A-Z0-9/]+)"/g)].map(match => match[1]).sort((a, b) => b.length - a.length);
          if (industryPaths[0]) {
            const industryPage = await fetch(`https://www.screener.in${industryPaths[0]}`, { headers: screenerHeaders, cache: "no-store", signal: AbortSignal.timeout(4500) });
            if (industryPage.ok) {
              const html = await industryPage.text();
              const decode = (value: string) => value.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").trim();
              competitorRows = [...html.matchAll(/href="\/company\/([A-Z][A-Z0-9&-]*)\/(?:consolidated\/)?"[^>]*>([^<]+)/g)]
                .map(match => ({ screener_symbol: match[1], company_name: decode(match[2]), sector: profile.sector || "Same industry" }))
                .filter(row => row.screener_symbol !== symbol).slice(0, 5);
            }
          }
        }
      } catch { /* The primary report remains valid if the public peer page is unavailable. */ }
    }
    const resolvedPeers = await Promise.all(competitorRows.map(async (peer: any) => {
      const peerIsin = peer.instrument_key ? String(peer.instrument_key).split("|")[1] : "";
      const searchParams = new URLSearchParams({ query: peerIsin || peer.screener_symbol || peer.company_name, exchanges: "NSE,BSE", segments: "EQ", records: "8" });
      const response = await fetch(`https://api.upstox.com/v2/instruments/search?${searchParams}`, { headers, cache: "no-store" });
      const body = response.ok ? await response.json().catch(() => null) : null;
      const rows = Array.isArray(body?.data) ? body.data : body?.data?.instruments ?? [];
      const listing = rows.find((row: any) => row.segment === "NSE_EQ") ?? rows.find((row: any) => row.segment === "BSE_EQ");
      if (!listing) return null;
      return { instrumentKey: listing.instrument_key, name: listing.short_name || listing.name || peer.company_name, symbol: listing.trading_symbol, exchange: listing.exchange === "BSE" ? "BSE" as const : "NSE" as const, sector: peer.sector || profile.sector || "Same sector", description: peer.company_profile || "Same-industry company resolved from current public listings and Upstox.", marketCap: peer.sector_market_cap_inr?.formatted };
    }));
    const peerBase = resolvedPeers.filter(Boolean) as NonNullable<(typeof resolvedPeers)[number]>[];
    let peers = peerBase;
    if (peerBase.length) {
      const peerKeys = peerBase.map(peer => peer.instrumentKey).join(",");
      const peerQuotesResponse = await fetch(`https://api.upstox.com/v2/market-quote/quotes?instrument_key=${encodeURIComponent(peerKeys)}`, { headers, cache: "no-store" });
      const peerQuoteBody = peerQuotesResponse.ok ? await peerQuotesResponse.json().catch(() => null) : null;
      const quoteRows = Object.values(peerQuoteBody?.data ?? {}) as any[];
      peers = peerBase.map((peer, index) => {
        const peerQuote = quoteRows.find(row => row.instrument_token === peer.instrumentKey) ?? quoteRows[index];
        const price = Number(peerQuote?.last_price);
        const previous = Number(peerQuote?.ohlc?.close);
        return { ...peer, price: Number.isFinite(price) ? price : undefined, changePct: Number.isFinite(price) && Number.isFinite(previous) && previous ? (price / previous - 1) * 100 : undefined };
      });
    }
    const research = {
      sector: profile.sector ?? null,
      profile: profile.company_profile ?? null,
      sectorMarketCap: profile.sector_market_cap_inr?.formatted ?? null,
      ratios,
      peers,
      news,
    };
    const analystBrief = buildAnalystBrief({ income: incomeBody, balance: balanceBody, cashFlow: cashFlowBody, holdings: holdingsBody, ratios });
    const baseAnalysis = buildAnalysis(instrument, candles, quote, false, research, analystBrief);
    const ruleBased = {
      verdict: baseAnalysis.verdict,
      summary: baseAnalysis.summary,
      decision: baseAnalysis.decision,
      entryPlan: baseAnalysis.entryPlan,
      positives: baseAnalysis.positives,
      risks: baseAnalysis.risks,
      monitor: baseAnalysis.monitor,
    };
    if (!isAIConfigured()) {
      return NextResponse.json({ ...baseAnalysis, ruleBased, ai: { status: "unavailable", reason: "AI analysis is not configured on the server." } });
    }
    try {
      const ai = await buildAIStockAnalysis(baseAnalysis);
      if (!ai) return NextResponse.json({ ...baseAnalysis, ruleBased });
      return NextResponse.json({
        ...baseAnalysis,
        ruleBased,
        verdict: ai.verdict,
        summary: ai.summary,
        decision: ai.decision,
        entryPlan: ai.entryPlan,
        positives: ai.positives,
        risks: ai.risks,
        monitor: ai.monitor,
        ai: {
          status: ai.status,
          generatedAt: ai.generatedAt,
          provider: ai.provider,
          model: ai.model,
          evidenceConfidence: ai.evidenceConfidence,
          buyAssessment: ai.buyAssessment,
          usage: ai.usage,
          newsAssessment: ai.newsAssessment,
          outlook: ai.outlook,
          limitations: ai.limitations,
        },
      });
    } catch (error) {
      const failure = describeAIError(error);
      return NextResponse.json({
        ...baseAnalysis,
        ruleBased,
        ai: { status: "unavailable", reason: failure.reason, debug: failure.debug },
      });
    }
  } catch {
    return NextResponse.json({ error: "Could not reach Upstox. Please try again." }, { status: 502 });
  }
}
