import { NextRequest, NextResponse } from "next/server";
import type { FundAnalysis, FundNavPoint, FundPeriodReturns } from "@/lib/types";
import { buildAIFundAnalysis } from "@/lib/ai-fund-analysis";
import { describeAIError, isAIConfigured } from "@/lib/ai-stock-analysis";

type MfHistory = { meta?: { fund_house?: string; scheme_category?: string; scheme_code?: number; scheme_name?: string; isin_growth?: string }; data?: { date?: string; nav?: string }[] };
const clean = (value: string) => value.toLowerCase().replace(/\b(direct|regular|growth|idcw|plan|option)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const number = (value: unknown) => { const n = Number(value); return Number.isFinite(n) ? n : null; };
const parseDate = (value: string) => { const [d, m, y] = value.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const annualized = (history: FundNavPoint[], years: number) => {
  const last = history.at(-1); if (!last) return null;
  const target = +new Date(last.date) - years * 365.25 * 86400000;
  const start = history.reduce<FundNavPoint | null>((best, p) => Math.abs(+new Date(p.date) - target) < Math.abs(+new Date(best?.date ?? 0) - target) ? p : best, null);
  if (!start || +new Date(last.date) - +new Date(start.date) < years * 365.25 * 86400000 * .82 || start.nav <= 0) return null;
  const elapsed = (+new Date(last.date) - +new Date(start.date)) / (365.25 * 86400000);
  return (Math.pow(last.nav / start.nav, 1 / elapsed) - 1) * 100;
};
const returnsFor = (history: FundNavPoint[]): FundPeriodReturns => ({ oneYear: annualized(history, 1), threeYear: annualized(history, 3), fiveYear: annualized(history, 5), tenYear: annualized(history, 10) });

async function mfJson(path: string) {
  const response = await fetch(`https://api.mfapi.in${path}`, { cache: "no-store", signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error("MFAPI unavailable");
  return response.json();
}

function parseHistory(body: MfHistory): FundNavPoint[] {
  return (body.data ?? []).map(row => ({ date: parseDate(String(row.date)).toISOString().slice(0, 10), nav: Number(row.nav) }))
    .filter(row => Number.isFinite(row.nav)).sort((a, b) => a.date.localeCompare(b.date));
}

async function findScheme(name: string, isin: string) {
  const candidates = await mfJson(`/mf/search?q=${encodeURIComponent(name)}`) as { schemeCode: number; schemeName: string }[];
  const ranked = [...candidates].sort((a, b) => {
    const target = clean(name); const aa = clean(a.schemeName); const bb = clean(b.schemeName);
    return Number(bb === target) - Number(aa === target) || Math.abs(aa.length - target.length) - Math.abs(bb.length - target.length);
  }).slice(0, 12);
  for (const candidate of ranked) {
    const body = await mfJson(`/mf/${candidate.schemeCode}`) as MfHistory;
    if (body.meta?.isin_growth === isin || clean(body.meta?.scheme_name ?? candidate.schemeName) === clean(name)) return body;
  }
  throw new Error("No matching public NAV history was found for this scheme.");
}

async function peerFunds(category: string, currentCode: number, currentName: string) {
  const categoryQuery = category.replace(/open ended schemes?|scheme|fund of funds|\(domestic\)/ig, " ").split(/[-:]/).at(-1)?.trim();
  const nameQuery = currentName.replace(/^\S+\s+/, "").replace(/\b(direct|regular|plan|growth|idcw|option)\b/ig, " ").replace(/[-]+/g, " ").replace(/\s+/g, " ").trim();
  const query = categoryQuery && categoryQuery.length > 4 ? categoryQuery : nameQuery;
  const search = await mfJson(`/mf/search?q=${encodeURIComponent(query)}`).catch(() => []) as { schemeCode: number; schemeName: string }[];
  const candidates = search.filter(row => row.schemeCode !== currentCode && /direct/i.test(row.schemeName) && /growth/i.test(row.schemeName)).slice(0, 10);
  const resolved = await Promise.all(candidates.map(async row => {
    try { const body = await mfJson(`/mf/${row.schemeCode}`) as MfHistory; const history = parseHistory(body); return { schemeCode: row.schemeCode, instrumentKey: body.meta?.isin_growth ? `NSE_MF|${body.meta.isin_growth}` : `MFAPI|${row.schemeCode}`, name: body.meta?.scheme_name ?? row.schemeName, nav: history.at(-1)?.nav ?? null, returns: returnsFor(history), category: body.meta?.scheme_category ?? "" }; }
    catch { return null; }
  }));
  return resolved.filter((row): row is NonNullable<typeof row> => Boolean(row) && clean(row!.category) === clean(category)).slice(0, 4).map(({ category: _category, ...row }) => row);
}

async function sectorAllocation(schemeCode: number) {
  try {
    const detailResponse = await fetch(`https://api.mfdata.in/api/v1/schemes/${schemeCode}`, { cache: "no-store", signal: AbortSignal.timeout(3500) });
    if (!detailResponse.ok) return { sectors: [], asOf: null };
    const detail = await detailResponse.json(); const familyId = detail.family_id ?? detail.data?.family_id;
    if (!familyId) return { sectors: [], asOf: null };
    const response = await fetch(`https://api.mfdata.in/api/v1/families/${familyId}/sectors`, { cache: "no-store", signal: AbortSignal.timeout(3500) });
    if (!response.ok) return { sectors: [], asOf: null };
    const body = await response.json(); const rows = Array.isArray(body) ? body : body.data ?? body.sectors ?? [];
    const sectors = rows.map((row: any) => ({ name: String(row.sector_name ?? row.sector ?? row.name ?? "Other"), value: Number(row.percentage ?? row.allocation ?? row.value) })).filter((row: any) => Number.isFinite(row.value) && row.value > 0).slice(0, 10);
    return { sectors, asOf: body.as_of_date ?? detail.as_of_date ?? null };
  } catch { return { sectors: [], asOf: null }; }
}

async function officialFdRates() {
  try {
    const [sbiResponse, hdfcResponse] = await Promise.all([
      fetch("https://sbi.co.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits", { cache: "no-store", signal: AbortSignal.timeout(5000) }).catch(() => null),
      fetch("https://www.hdfcbank.com/personal/save/deposits/fixed-deposit-interest-rate", { headers: { "User-Agent": "Mozilla/5.0 (compatible; NiveshLens/1.0)" }, cache: "no-store", signal: AbortSignal.timeout(5000) }).catch(() => null),
    ]);
    const sbiText = sbiResponse?.ok ? (await sbiResponse.text()).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ") : "";
    const hdfcText = hdfcResponse?.ok ? (await hdfcResponse.text()).replace(/\s+/g, " ") : "";
    const sbi = (pattern: RegExp) => number(sbiText.match(pattern)?.[1]);
    const hdfc = (pattern: RegExp) => number(hdfcText.match(pattern)?.[1]);
    const rows = [
      { years: 1 as const, rates: [sbi(/1 year to less than 2 years[\s\S]{0,180}?([0-9]+\.[0-9]{1,2})/i), hdfc(/1 Year to (?:&lt;|<) 15 months<\/td>[\s\S]{0,80}?([0-9]+\.[0-9]{1,2})%/i)] },
      { years: 3 as const, rates: [sbi(/3 years to less than 5 years[\s\S]{0,180}?([0-9]+\.[0-9]{1,2})/i), hdfc(/3 Years 1 day to (?:&lt;|<) 4 Years 7 Months<\/td>[\s\S]{0,80}?([0-9]+\.[0-9]{1,2})%/i)] },
      { years: 5 as const, rates: [sbi(/5 years and up to 10 years[\s\S]{0,180}?([0-9]+\.[0-9]{1,2})/i), hdfc(/5 Years 1 day to 10 Years<\/td>[\s\S]{0,80}?([0-9]+\.[0-9]{1,2})%/i)] },
      { years: 10 as const, rates: [sbi(/5 years and up to 10 years[\s\S]{0,180}?([0-9]+\.[0-9]{1,2})/i), hdfc(/5 Years 1 day to 10 Years<\/td>[\s\S]{0,80}?([0-9]+\.[0-9]{1,2})%/i)] },
    ];
    return rows.map(row => { const valid = row.rates.filter((rate): rate is number => rate != null && rate > 0 && rate < 20); return { years: row.years, rate: valid.length ? valid.reduce((sum, rate) => sum + rate, 0) / valid.length : null }; }).filter((row): row is { years: 1 | 3 | 5 | 10; rate: number } => row.rate != null);
  } catch { return []; }
}

async function fundNews(name: string) {
  try {
    const params = new URLSearchParams({ q: `"${name}" mutual fund`, hl: "en-IN", gl: "IN", ceid: "IN:en" });
    const response = await fetch(`https://news.google.com/rss/search?${params}`, { cache: "no-store", signal: AbortSignal.timeout(4500) });
    if (!response.ok) return [];
    const xml = await response.text(); const decode = (v: string) => v.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, "\"");
    return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map(match => { const item = match[1]; const pick = (tag: string) => decode(item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))?.[1] ?? ""); const heading = pick("title"); return { heading, link: pick("link"), source: pick("source") || heading.split(" - ").at(-1) || "Google News", publishedAt: new Date(pick("pubDate")).toISOString() }; }).filter(row => row.heading && row.link);
  } catch { return []; }
}

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams; const instrumentKey = p.get("instrumentKey") ?? ""; const name = p.get("name") ?? "";
  if (!instrumentKey || !name) return NextResponse.json({ error: "Choose a mutual fund first." }, { status: 400 });
  try {
    const isin = instrumentKey.split("|").at(-1) ?? instrumentKey;
    const body = await findScheme(name, isin); const history = parseHistory(body); const latest = history.at(-1);
    if (!latest || history.length < 30 || !body.meta?.scheme_code) return NextResponse.json({ error: "Not enough verified NAV history is available for this scheme." }, { status: 422 });
    const periods = returnsFor(history); const daily = history.slice(1).map((row, i) => Math.log(row.nav / history[i].nav)).filter(Number.isFinite);
    const mean = daily.reduce((a, b) => a + b, 0) / daily.length; const volatility = daily.length > 20 ? Math.sqrt(daily.reduce((s, r) => s + (r - mean) ** 2, 0) / (daily.length - 1)) * Math.sqrt(252) * 100 : null;
    let peak = history[0].nav, drawdown = 0; for (const row of history) { peak = Math.max(peak, row.nav); drawdown = Math.min(drawdown, row.nav / peak - 1); }
    const available = Object.values(periods).filter(v => v != null) as number[]; const longReturn = periods.fiveYear ?? periods.threeYear ?? periods.oneYear;
    const score = longReturn == null ? 0 : Math.round(Math.max(0, Math.min(100, 50 + longReturn * 2 - Math.max(0, (volatility ?? 15) - 15) - Math.abs(drawdown * 100) * .3)));
    const confidence = Math.round((available.length / 4) * 70 + (history.length > 500 ? 15 : 5) + (volatility != null ? 15 : 0));
    const positives = [longReturn != null && longReturn > 10 ? `The longest verified return available is ${longReturn.toFixed(1)}% a year.` : null, drawdown > -.2 ? `The largest fall in the available NAV history was ${Math.abs(drawdown * 100).toFixed(1)}%.` : null].filter(Boolean) as string[];
    const risks = [longReturn != null && longReturn < 8 ? `The longest verified annualised return is ${longReturn.toFixed(1)}%, below the 8% review level used here.` : null, drawdown <= -.2 ? `NAV fell as much as ${Math.abs(drawdown * 100).toFixed(1)}% from a previous peak.` : null, volatility != null && volatility > 20 ? `NAV volatility is high at ${volatility.toFixed(1)}% annualised.` : null].filter(Boolean) as string[];
    const last50 = history.slice(-50).reduce((s, r) => s + r.nav, 0) / Math.min(50, history.length); const last200 = history.slice(-200).reduce((s, r) => s + r.nav, 0) / Math.min(200, history.length);
    const aboveBoth = latest.nav >= last50 && latest.nav >= last200;
    const verdict: FundAnalysis["verdict"] = longReturn == null ? "Insufficient history" : score >= 70 ? "Consider gradually" : score >= 45 ? "Watchlist" : "High risk";
    const [peers, sectors, news, fdRates] = await Promise.all([peerFunds(body.meta.scheme_category ?? "", body.meta.scheme_code, name), sectorAllocation(body.meta.scheme_code), fundNews(name), officialFdRates()]);
    const result: FundAnalysis = {
      instrument: { instrumentKey, name, schemeType: p.get("schemeType") ?? body.meta.scheme_category ?? "Mutual fund", plan: p.get("plan") ?? "Unknown", nav: number(p.get("nav")), minimumPurchase: number(p.get("minimumPurchase")), purchaseAllowed: p.get("purchaseAllowed") === "true" },
      schemeCode: body.meta.scheme_code, retrievedAt: new Date().toISOString(), navDate: latest.date, fundHouse: body.meta.fund_house ?? "Unavailable", category: body.meta.scheme_category ?? "Unavailable", history, returns: periods, volatility, maxDrawdown: drawdown * 100, score, confidence, verdict,
      summary: longReturn == null ? "The public record does not yet contain enough history for a long-term return assessment." : `${verdict}. The longest verified annualised return is ${longReturn.toFixed(1)}%, with a maximum observed fall of ${Math.abs(drawdown * 100).toFixed(1)}%.`, positives, risks,
      monitor: [`Review the next published NAV after ${new Date(latest.date).toLocaleDateString("en-IN")}.`, `Compare the fund's rolling return and drawdown with live category alternatives before adding money.`],
      reviewPlan: { now: aboveBoth ? `The fund is in a stronger trend. If you choose to invest, add money gradually instead of all at once.` : `The fund is below an important longer-term price level. Wait for the trend to improve or use only a small staggered investment.`, nextWindow: `Check again after the next monthly portfolio update, or when NAV ${aboveBoth ? "falls materially below" : "moves back above"} ₹${(aboveBoth ? last200 : Math.max(last50, last200)).toFixed(2)}.`, holdingPeriod: `Plan for at least ${volatility != null && volatility > 20 ? "5 years" : "3–5 years"}, with a review every 6 months. Mutual funds can fall during shorter periods.`, reviewTriggers: [`The 3-year return weakens materially from ${periods.threeYear == null ? "the currently unavailable reading" : `${periods.threeYear.toFixed(1)}%`}.`, `The largest fall becomes meaningfully worse than ${Math.abs(drawdown * 100).toFixed(1)}%.`, "The fund changes its category, investment style, manager, or costs materially."] },
      peers, sectors: sectors.sectors, sectorAsOf: sectors.asOf, news, fdRates,
    };
    if (!isAIConfigured()) {
      return NextResponse.json({
        ...result,
        ai: { status: "unavailable", reason: "AI analysis is not configured on the server." },
      });
    }
    try {
      const ai = await buildAIFundAnalysis(result);
      if (!ai) return NextResponse.json(result);
      return NextResponse.json({
        ...result,
        verdict: ai.verdict,
        summary: ai.summary,
        positives: ai.positives,
        risks: ai.risks,
        monitor: ai.monitor,
        reviewPlan: ai.reviewPlan,
        ai: {
          status: ai.status,
          generatedAt: ai.generatedAt,
          provider: ai.provider,
          model: ai.model,
          evidenceConfidence: ai.evidenceConfidence,
          usage: ai.usage,
          newsAssessment: ai.newsAssessment,
          outlook: ai.outlook,
          limitations: ai.limitations,
        },
      });
    } catch (error) {
      const failure = describeAIError(error);
      return NextResponse.json({
        ...result,
        ai: { status: "unavailable", reason: failure.reason, debug: failure.debug },
      });
    }
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not assemble a verified fund report." }, { status: 502 }); }
}
