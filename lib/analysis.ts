import type { Analysis, AnalystBrief, Candle, CompanyResearch, Factor, Instrument } from "./types";

const avg = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
const returnAt = (candles: Candle[], days: number) => {
  if (candles.length < 2) return null;
  const target = new Date(candles.at(-1)!.date).getTime() - days * 86400000;
  const point = candles.reduce((best, candle) => Math.abs(new Date(candle.date).getTime() - target) < Math.abs(new Date(best.date).getTime() - target) ? candle : best);
  if (new Date(candles.at(-1)!.date).getTime() - new Date(point.date).getTime() < days * 86400000 * .7) return null;
  return ((candles.at(-1)!.close / point.close) - 1) * 100;
};
const rsi = (candles: Candle[], period = 14) => {
  if (candles.length <= period) return null;
  const changes = candles.slice(-(period + 1)).slice(1).map((c, i) => c.close - candles.slice(-(period + 1))[i].close);
  const gains = avg(changes.map(v => Math.max(0, v))) ?? 0;
  const losses = avg(changes.map(v => Math.max(0, -v))) ?? 0;
  return losses === 0 ? 100 : 100 - (100 / (1 + gains / losses));
};

export function buildAnalysis(instrument: Instrument, candlesInput: Candle[], rawQuote?: Record<string, any>, isDemo = false, researchInput?: Partial<CompanyResearch>, analystBriefInput?: Partial<AnalystBrief>): Analysis {
  const candles = [...candlesInput].sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const last = candles.at(-1)!;
  const prior = candles.at(-2) ?? last;
  const closes = candles.map(c => c.close);
  const volumes = candles.map(c => c.volume);
  const oneYear = candles.filter(c => +new Date(c.date) >= Date.now() - 365 * 86400000);
  const week52High = Math.max(...oneYear.map(c => c.high));
  const week52Low = Math.min(...oneYear.map(c => c.low));
  const q = rawQuote ?? {};
  const price = Number(q.last_price ?? last.close);
  const previousClose = Number(q.ohlc?.close ?? prior.close);
  const change = Number(q.net_change ?? price - previousClose);
  const ma50 = avg(closes.slice(-50));
  const ma200 = candles.length >= 200 ? avg(closes.slice(-200)) : null;
  const ret = { oneMonth: returnAt(candles, 30), sixMonth: returnAt(candles, 182), oneYear: returnAt(candles, 365), threeYear: returnAt(candles, 1095), fiveYear: returnAt(candles, 1825) };
  const dailyReturns = closes.slice(1).map((v, i) => Math.log(v / closes[i]));
  const volatility = dailyReturns.length > 20 ? Math.sqrt(avg(dailyReturns.map(v => v * v)) ?? 0) * Math.sqrt(252) * 100 : null;
  const recentVol = avg(volumes.slice(-20));
  const olderVol = avg(volumes.slice(-40, -20));
  const volumeTrend = recentVol && olderVol ? ((recentVol / olderVol) - 1) * 100 : null;
  const rsiValue = rsi(candles);
  const trend = (ret.oneYear ?? 0) > 8 && price > (ma200 ?? 0) ? "Upward" : (ret.oneYear ?? 0) < -8 ? "Downward" : "Sideways";

  const trendScore = trend === "Upward" ? 25 : trend === "Sideways" ? 14 : 5;
  const momentumScore = rsiValue == null ? 7 : rsiValue >= 45 && rsiValue <= 68 ? 15 : rsiValue > 75 || rsiValue < 30 ? 5 : 10;
  const riskScore = volatility == null ? 7 : volatility < 25 ? 15 : volatility < 40 ? 10 : 4;
  const volumeScore = volumeTrend == null ? 5 : volumeTrend > 5 ? 10 : volumeTrend > -10 ? 7 : 3;
  const averageScore = ma200 == null ? 8 : price > ma50! && price > ma200 ? 20 : price > ma200 ? 13 : 4;
  const company: CompanyResearch = { sector: researchInput?.sector ?? null, profile: researchInput?.profile ?? null, sectorMarketCap: researchInput?.sectorMarketCap ?? null, ratios: researchInput?.ratios ?? [], news: researchInput?.news ?? [], peers: researchInput?.peers ?? [] };
  const ratioNumber = (name: string, field: "companyValue" | "sectorValue") => { const value = company.ratios.find(r => r.name === name)?.[field]; const parsed = Number.parseFloat(value?.replace(/[^0-9.-]/g, "") ?? ""); return Number.isFinite(parsed) ? parsed : null; };
  const roe = ratioNumber("ROE", "companyValue"), sectorRoe = ratioNumber("ROE", "sectorValue"), pe = ratioNumber("P/E", "companyValue"), sectorPe = ratioNumber("P/E", "sectorValue");
  const fundamentalScore = !company.ratios.length ? 7 : (roe != null && sectorRoe != null && roe >= sectorRoe ? 7 : 3) + (pe != null && sectorPe != null && pe <= sectorPe * 1.15 ? 6 : 3) + (company.profile ? 2 : 0);
  const factors: Factor[] = [
    { name: "Long-term price trend", score: trendScore, max: 25, label: trendScore >= 22 ? "Strong" : trendScore >= 13 ? "Neutral" : "Weak", explanation: `${trend} trend based on multi-period returns.` },
    { name: "Momentum", score: momentumScore, max: 15, label: momentumScore >= 13 ? "Good" : momentumScore >= 8 ? "Neutral" : "Weak", explanation: rsiValue == null ? "Not enough data for RSI." : `RSI is ${rsiValue.toFixed(0)}.` },
    { name: "Volatility & risk", score: riskScore, max: 15, label: riskScore >= 13 ? "Good" : riskScore >= 8 ? "Neutral" : "High Risk", explanation: volatility == null ? "Not enough data." : `Annualised volatility is ${volatility.toFixed(1)}%.` },
    { name: "Volume strength", score: volumeScore, max: 10, label: volumeScore >= 9 ? "Good" : volumeScore >= 6 ? "Neutral" : "Weak", explanation: volumeTrend == null ? "Not enough volume history." : `Recent average volume is ${volumeTrend >= 0 ? "up" : "down"} ${Math.abs(volumeTrend).toFixed(0)}%.` },
    { name: "Moving averages", score: averageScore, max: 20, label: averageScore >= 18 ? "Strong" : averageScore >= 10 ? "Neutral" : "Weak", explanation: ma200 == null ? "200-day average unavailable." : `Price is ${price > ma200 ? "above" : "below"} the 200-day average.` },
    { name: "Fundamentals & valuation", score: fundamentalScore, max: 15, label: !company.ratios.length ? "Neutral" : fundamentalScore >= 12 ? "Strong" : fundamentalScore >= 8 ? "Neutral" : "Weak", explanation: !company.ratios.length ? "Fundamental ratios were not available for this instrument." : `ROE is ${company.ratios.find(r => r.name === "ROE")?.companyValue ?? "unavailable"} versus ${company.ratios.find(r => r.name === "ROE")?.sectorValue ?? "unavailable"} for the sector; P/E is ${company.ratios.find(r => r.name === "P/E")?.companyValue ?? "unavailable"}.` },
  ];
  const rawScore = factors.reduce((sum, f) => sum + f.score, 0);
  const score = Math.round(rawScore / factors.reduce((sum, f) => sum + f.max, 0) * 100);
  const confidence = Math.min(100, Math.round(45 + Math.min(candles.length, 260) / 260 * 30 + (company.profile ? 5 : 0) + (company.ratios.length ? 10 : 0) + (company.news.length ? 5 : 0) + (company.peers.length ? 5 : 0)));
  const verdict: Analysis["verdict"] = candles.length < 50 ? "Insufficient Data" : score >= 75 ? "Good Long-Term Candidate" : score >= 62 ? "Promising but Wait for a Better Entry" : score >= 48 ? "Hold and Monitor" : volatility != null && volatility > 45 ? "High-Risk Candidate" : "Weak Long-Term Candidate";
  const fundamental = { ...analystBriefInput } as Partial<AnalystBrief>;
  const positives = [
    ret.oneYear != null && ret.oneYear > 0 ? `The share price gained ${ret.oneYear.toFixed(1)}% over the last year.` : null,
    ma200 && price > ma200 ? `At ${price.toLocaleString("en-IN", { style: "currency", currency: "INR" })}, the price is above its long-term average of ${ma200.toLocaleString("en-IN", { style: "currency", currency: "INR" })}.` : null,
    fundamental.salesCagr != null && fundamental.salesCagr >= 10 ? `Sales have grown about ${fundamental.salesCagr.toFixed(1)}% a year across the available ${fundamental.salesYears ?? "multi-year"} history.` : null,
    fundamental.roe != null && fundamental.roe >= 15 && fundamental.roce != null && fundamental.roce >= 15 ? `The business has generated strong returns on shareholder and operating capital (${fundamental.roe.toFixed(1)}% and ${fundamental.roce.toFixed(1)}%).` : null,
    fundamental.cashConversion != null && fundamental.cashConversion >= .9 ? `Reported profit is supported by operating cash: ₹${Math.abs(fundamental.operatingCashFlow ?? 0).toLocaleString("en-IN")} Cr of cash for ₹${Math.abs(fundamental.netProfit ?? 0).toLocaleString("en-IN")} Cr of profit.` : null,
    volumeTrend != null && volumeTrend > 5 ? `Average trading activity is ${volumeTrend.toFixed(0)}% higher than the previous 20-session period.` : null,
  ].filter(Boolean).slice(0, 4) as string[];
  const risks = [
    ret.oneYear != null && ret.oneYear < 0 ? `The share price fell ${Math.abs(ret.oneYear).toFixed(1)}% over the last year.` : null,
    ma200 && price < ma200 ? `The price is below its long-term average by ${Math.abs((price / ma200 - 1) * 100).toFixed(1)}%, so the recovery is not confirmed.` : null,
    volatility != null && volatility > 35 ? `Price swings have been high: estimated yearly volatility is ${volatility.toFixed(1)}%.` : null,
    fundamental.salesCagr != null && fundamental.salesCagr < 10 ? `Sales growth has been modest at about ${fundamental.salesCagr.toFixed(1)}% a year in the available history.` : null,
    fundamental.opmTrend === "contracting" ? `The operating profit margin has fallen to ${fundamental.opmLatest?.toFixed(1) ?? "an unverified level"}%.` : null,
    fundamental.debtToEquity != null && fundamental.debtToEquity > .5 && !/bank|finance/i.test(company.sector ?? "") ? `Borrowing is relatively high: debt is ${fundamental.debtToEquity.toFixed(2)} times shareholder capital.` : null,
    fundamental.promoterPledged != null && fundamental.promoterPledged > 1 ? `${fundamental.promoterPledged.toFixed(1)}% of promoter shares are pledged.` : null,
    fundamental.cashConversion != null && fundamental.cashConversion < .9 ? `Operating cash is only ${fundamental.cashConversion.toFixed(2)} times reported profit, so earnings quality needs attention.` : null,
  ].filter(Boolean).slice(0, 4) as string[];
  const monitor = [
    ma200 != null ? (price < ma200 ? `Look for a weekly close above ${ma200.toLocaleString("en-IN", { style: "currency", currency: "INR" })}; that would improve the long-term trend.` : `Watch whether the price stays above ${ma200.toLocaleString("en-IN", { style: "currency", currency: "INR" })}, its current 200-day average.`) : `Wait until enough trading history exists to calculate a reliable long-term price level.`,
    fundamental.salesCagr != null ? `At the next results, check whether sales growth improves from the current ${fundamental.salesCagr.toFixed(1)}% annual pace and whether the ${fundamental.opmTrend} margin trend changes.` : `The next company results need to supply enough history to judge sales growth and profit margins.`,
    fundamental.fiiChange != null || fundamental.diiChange != null ? `Watch the next ownership update: foreign institutions last ${fundamental.fiiChange != null && fundamental.fiiChange >= 0 ? "added" : "reduced"} holdings, while Indian institutions ${fundamental.diiChange != null && fundamental.diiChange >= 0 ? "added" : "reduced"} holdings.` : `Institutional ownership changes could not be verified; check the next exchange shareholding filing.`,
  ];
  const decision: Analysis["decision"] = candles.length < 50 ? { label: "Needs more data", tone: "neutral", rationale: `Only ${candles.length} trading sessions were returned, which is not enough for the long-term checks used here.` } : score >= 72 && price >= (ma200 ?? price) && (rsiValue == null || rsiValue < 72) ? { label: "Consider gradually", tone: "positive", rationale: `The score is ${score}/100, price is above its long-term average and short-term momentum is not overheated. A staggered entry avoids relying on one price point.` } : score >= 55 ? { label: "Watch for a better entry", tone: "caution", rationale: price < (ma200 ?? price) ? `The score is ${score}/100, but price is still below ${ma200?.toLocaleString("en-IN", { style: "currency", currency: "INR" })}, its long-term average.` : rsiValue != null && rsiValue >= 72 ? `The broader score is ${score}/100, but short-term momentum is stretched at ${rsiValue.toFixed(0)}/100. Waiting for a calmer entry reduces the risk of buying after a fast rise.` : `The score is ${score}/100 and the verified strengths are not yet broad enough for a full-size entry.` } : { label: "Avoid for now", tone: "negative", rationale: `The combined score is only ${score}/100; the current trend, momentum and risk readings do not justify a new entry.` };
  const buyLevel = ma50 ?? ma200 ?? price;
  const entryPlan: Analysis["entryPlan"] = {
    now: decision.label === "Consider gradually" ? `The live data supports a small, staggered entry rather than buying the full amount at ${price.toLocaleString("en-IN", { style: "currency", currency: "INR" })}.` : decision.label === "Watch for a better entry" ? `Wait at the current price of ${price.toLocaleString("en-IN", { style: "currency", currency: "INR" })}; the evidence is not strong enough for a fresh full-size position.` : `The current data does not support a new entry at ${price.toLocaleString("en-IN", { style: "currency", currency: "INR" })}.`,
    buyWhen: price >= (ma200 ?? price) ? `A more disciplined entry is near ${buyLevel.toLocaleString("en-IN", { style: "currency", currency: "INR" })}, provided the price remains above ${ma200?.toLocaleString("en-IN", { style: "currency", currency: "INR" }) ?? "its long-term trend"} and the next results do not weaken.` : `Reconsider only after a weekly close above ${ma200?.toLocaleString("en-IN", { style: "currency", currency: "INR" }) ?? buyLevel.toLocaleString("en-IN", { style: "currency", currency: "INR" })}; until then, the long-term trend remains weak.`,
    holdingPeriod: score >= 72 && (fundamental.salesCagr ?? 0) >= 10 ? "If bought and the business trend holds, review it as a 3–5 year investment, not a short trade." : score >= 55 ? "Treat it as a 12–24 month watch-and-review position until business growth and the price trend strengthen." : "Do not assign a holding period yet; first wait for the failed signals to improve.",
    reviewOrExit: [
      ma200 != null ? `Review the position if the price closes below ${ma200.toLocaleString("en-IN", { style: "currency", currency: "INR" })} for two consecutive weeks.` : `Review after a reliable 200-day price trend becomes available.`,
      fundamental.opmLatest != null ? `Reassess if the operating margin falls materially below the current ${fundamental.opmLatest.toFixed(1)}%.` : `Reassess when the next filing makes profit-margin direction verifiable.`,
      fundamental.promoterPledged != null ? `Exit or investigate immediately if promoter pledging rises materially above the current ${fundamental.promoterPledged.toFixed(1)}%.` : `Do not increase the position until promoter pledging is verified in an exchange filing.`,
    ],
  };
  const analystBrief: AnalystBrief = { salesCagr: null, salesYears: null, opmLatest: null, opmTrend: "unavailable", roe, roce: ratioNumber("ROCE", "companyValue"), debtToEquity: null, interestCoverage: null, promoterHolding: null, promoterPledged: null, fiiHolding: null, fiiChange: null, diiHolding: null, diiChange: null, netProfit: null, operatingCashFlow: null, cashConversion: null, verdict: "WATCHLIST", biggestReason: "Full fundamental evidence is not available yet.", evidenceGaps: [], ...analystBriefInput };
  return {
    instrument, retrievedAt: new Date().toISOString(), isDemo,
    quote: { price, change, changePct: previousClose ? change / previousClose * 100 : 0, open: Number(q.ohlc?.open ?? last.open), high: Number(q.ohlc?.high ?? last.high), low: Number(q.ohlc?.low ?? last.low), previousClose, volume: Number(q.volume ?? last.volume), week52High, week52Low },
    candles, indicators: { returns: ret, distanceFromHigh: week52High ? (price / week52High - 1) * 100 : null, volatility, averageVolume: avg(volumes.slice(-50)), volumeTrend, ma50, ma200, rsi: rsiValue, cross: ma200 == null ? "Insufficient data" : ma50! > ma200 ? "Golden cross" : ma50! < ma200 ? "Death cross" : "No crossover", trend },
    factors, score, confidence, verdict, company, decision, entryPlan, analystBrief, positives, risks, monitor,
    summary: `${instrument.name} has ${trend === "Upward" ? "an" : "a"} ${trend.toLowerCase()} long-term price trend with a combined score of ${score}/100. ${ma200 == null ? "There is not enough history for a 200-day comparison." : `The price is ${price > ma200 ? "above" : "below"} its 200-day average.`} ${volatility == null ? "Risk could not be estimated reliably." : `Estimated volatility is ${volatility.toFixed(1)}%.`} ${company.ratios.length ? "The score also includes available valuation and profitability ratios." : "Fundamental ratios were not available for this instrument."} This is research assistance, not personalised financial advice.`
  };
}
