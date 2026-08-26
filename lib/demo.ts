import { buildAnalysis } from "./analysis";
import type { Candle, Instrument } from "./types";

export const demoInstruments: Instrument[] = [
  { instrumentKey: "NSE_EQ|INE002A01018", name: "Reliance Industries", symbol: "RELIANCE", exchange: "NSE" },
  { instrumentKey: "NSE_EQ|INE009A01021", name: "Infosys", symbol: "INFY", exchange: "NSE" },
  { instrumentKey: "NSE_EQ|INE467B01029", name: "Tata Consultancy Services", symbol: "TCS", exchange: "NSE" },
];

export function getDemoAnalysis(instrument = demoInstruments[0]) {
  const start = new Date(); start.setFullYear(start.getFullYear() - 5);
  let value = instrument.symbol === "INFY" ? 780 : instrument.symbol === "TCS" ? 1750 : 920;
  const candles: Candle[] = [];
  const totalDays = Math.ceil((Date.now() - start.getTime()) / 86400000) + 1;
  for (let i = 0; i < totalDays; i++) {
    const date = new Date(start); date.setDate(start.getDate() + i);
    if (date.getDay() === 0 || date.getDay() === 6) continue;
    const wave = Math.sin(i / 31) * 0.012 + Math.sin(i / 89) * 0.007;
    const shock = Math.sin(i * 12.9898) * 0.013;
    value *= 1 + 0.00055 + wave * .08 + shock * .22;
    const open = value * (1 - shock * .3);
    candles.push({ date: date.toISOString(), open, high: Math.max(open, value) * 1.008, low: Math.min(open, value) * .992, close: value, volume: Math.round(3500000 * (1 + Math.abs(shock) * 18 + Math.sin(i / 20) * .15)) });
  }
  const demoCompany = instrument.symbol === "RELIANCE" ? {
    sector: "Refineries & diversified energy", profile: "Reliance Industries operates across energy, petrochemicals, retail, digital services and new energy.", sectorMarketCap: "₹19,42,866 Cr",
    ratios: [{ name: "P/E", companyValue: "20.15", sectorValue: "12.46" }, { name: "P/B", companyValue: "2.13", sectorValue: "1.53" }, { name: "ROE", companyValue: "8.94%", sectorValue: "16.46%" }, { name: "ROCE", companyValue: "10.39%", sectorValue: "16.90%" }],
    peers: [{ instrumentKey: "NSE_EQ|INE242A01010", name: "Indian Oil Corporation", symbol: "IOC", exchange: "NSE" as const, sector: "Refineries", description: "Integrated refining and fuel marketing company.", marketCap: "₹2,04,334 Cr", price: 151.4, changePct: .7 }, { instrumentKey: "NSE_EQ|INE029A01011", name: "Bharat Petroleum", symbol: "BPCL", exchange: "NSE" as const, sector: "Refineries", description: "Refining and petroleum-products marketing company.", marketCap: "₹1,31,392 Cr", price: 338.2, changePct: -1.1 }],
  } : instrument.symbol === "INFY" ? {
    sector: "Information technology", profile: "Infosys provides consulting, technology, outsourcing and digital transformation services globally.", sectorMarketCap: "₹15,20,000 Cr",
    ratios: [{ name: "P/E", companyValue: "24.4", sectorValue: "27.1" }, { name: "P/B", companyValue: "7.2", sectorValue: "6.8" }, { name: "ROE", companyValue: "31.2%", sectorValue: "25.4%" }, { name: "ROCE", companyValue: "39.1%", sectorValue: "31.7%" }],
    peers: [{ instrumentKey: "NSE_EQ|INE467B01029", name: "Tata Consultancy Services", symbol: "TCS", exchange: "NSE" as const, sector: "Information technology", description: "Global IT services and consulting company.", price: 3210, changePct: .4 }, { instrumentKey: "NSE_EQ|INE860A01027", name: "HCL Technologies", symbol: "HCLTECH", exchange: "NSE" as const, sector: "Information technology", description: "Technology services, software and engineering company.", price: 1485, changePct: -.2 }],
  } : {
    sector: "Information technology", profile: "Tata Consultancy Services provides IT services, consulting and business solutions globally.", sectorMarketCap: "₹15,20,000 Cr",
    ratios: [{ name: "P/E", companyValue: "35.6", sectorValue: "27.1" }, { name: "P/B", companyValue: "13.4", sectorValue: "6.8" }, { name: "ROE", companyValue: "48.6%", sectorValue: "25.4%" }, { name: "ROCE", companyValue: "61.2%", sectorValue: "31.7%" }],
    peers: [{ instrumentKey: "NSE_EQ|INE009A01021", name: "Infosys", symbol: "INFY", exchange: "NSE" as const, sector: "Information technology", description: "Global consulting and digital services company.", price: 1510, changePct: .8 }, { instrumentKey: "NSE_EQ|INE860A01027", name: "HCL Technologies", symbol: "HCLTECH", exchange: "NSE" as const, sector: "Information technology", description: "Technology services, software and engineering company.", price: 1485, changePct: -.2 }],
  };
  const news = [{ heading: `${instrument.name}: demo news preview`, summary: "Connect Upstox to load verified instrument-specific articles published during the last seven days.", link: `https://news.google.com/search?q=${encodeURIComponent(instrument.name + " stock")}`, publishedTime: Date.now(), source: "Demo" }];
  const analystBrief = instrument.symbol === "RELIANCE" ? { salesCagr: 9.8, salesYears: 4, opmLatest: 11.3, opmTrend: "stable" as const, roe: 8.94, roce: 10.39, debtToEquity: .42, interestCoverage: 6.1, promoterHolding: 50, promoterPledged: null, fiiHolding: 18.67, fiiChange: -.42, diiHolding: 20.55, diiChange: .37, netProfit: 95610, operatingCashFlow: 178703, cashConversion: 1.87, verdict: "WATCHLIST" as const, biggestReason: "Capital returns are below the preferred 15% threshold and pledge evidence is not verified in demo mode.", evidenceGaps: ["promoter pledge disclosure"] } : instrument.symbol === "INFY" ? { salesCagr: 12.2, salesYears: 4, opmLatest: 21.1, opmTrend: "stable" as const, roe: 31.2, roce: 39.1, debtToEquity: .08, interestCoverage: 28.4, promoterHolding: 14.6, promoterPledged: null, fiiHolding: 31.4, fiiChange: .3, diiHolding: 37.2, diiChange: .5, netProfit: 26800, operatingCashFlow: 31200, cashConversion: 1.16, verdict: "WATCHLIST" as const, biggestReason: "Core financial quality is strong, but promoter pledge evidence is not verified in demo mode.", evidenceGaps: ["promoter pledge disclosure"] } : { salesCagr: 11.1, salesYears: 4, opmLatest: 24.6, opmTrend: "stable" as const, roe: 48.6, roce: 61.2, debtToEquity: .09, interestCoverage: 45.2, promoterHolding: 71.7, promoterPledged: null, fiiHolding: 12.1, fiiChange: -.2, diiHolding: 18.7, diiChange: .4, netProfit: 48100, operatingCashFlow: 52600, cashConversion: 1.09, verdict: "WATCHLIST" as const, biggestReason: "Financial quality is strong, but valuation is elevated and pledge evidence is not verified in demo mode.", evidenceGaps: ["promoter pledge disclosure"] };
  const analysis = buildAnalysis(instrument, candles, undefined, true, { ...demoCompany, news }, analystBrief);
  const longDirection = analysis.score >= 70 ? "Bullish" as const : analysis.score < 48 ? "Bearish" as const : "Neutral" as const;
  const shortDirection = analysis.indicators.rsi != null && analysis.indicators.rsi > 72 ? "Bearish" as const : analysis.indicators.trend === "Upward" ? "Bullish" as const : "Neutral" as const;
  return {
    ...analysis,
    ruleBased: {
      verdict: analysis.verdict,
      summary: analysis.summary,
      decision: analysis.decision,
      entryPlan: analysis.entryPlan,
      positives: analysis.positives,
      risks: analysis.risks,
      monitor: analysis.monitor,
    },
    ai: {
      status: "available" as const,
      generatedAt: new Date().toISOString(),
      model: "demo-preview",
      evidenceConfidence: Math.min(75, analysis.confidence),
      provider: "Demo" as const,
      buyAssessment: {
        action: analysis.decision.label === "Consider gradually"
          ? "Consider buying gradually" as const
          : analysis.decision.label === "Avoid for now"
            ? "Avoid buying for now" as const
            : "Wait for better conditions" as const,
        overallSuitability: analysis.decision.tone === "positive"
          ? "Suitable" as const
          : analysis.decision.tone === "negative"
            ? "Not suitable" as const
            : "Mixed" as const,
        rationale: analysis.decision.rationale,
        predictions: {
          performance: {
            score: analysis.indicators.trend === "Upward" ? 4 : analysis.indicators.trend === "Downward" ? 2 : 3,
            label: analysis.indicators.trend === "Upward" ? "Strong" as const : analysis.indicators.trend === "Downward" ? "Weak" as const : "Balanced" as const,
            rationale: `The sample price history is ${analysis.indicators.trend.toLowerCase()}, which shapes the near-term momentum outlook.`,
          },
          valuation: {
            score: instrument.symbol === "INFY" ? 4 : instrument.symbol === "RELIANCE" ? 2 : 2,
            label: instrument.symbol === "INFY" ? "Strong" as const : "Weak" as const,
            rationale: instrument.symbol === "INFY" ? "The sample price multiple is close to its sector comparison." : "The sample price multiple is above its sector comparison.",
          },
          earnings: {
            score: analystBrief.cashConversion >= 1 && analystBrief.roce >= 15 ? 5 : analystBrief.cashConversion >= .8 ? 3 : 2,
            label: analystBrief.cashConversion >= 1 && analystBrief.roce >= 15 ? "Very strong" as const : analystBrief.cashConversion >= .8 ? "Balanced" as const : "Weak" as const,
            rationale: "The sample profit, cash generation, and capital-return figures are combined into this earnings-quality view.",
          },
        },
        checks: {
          fundamentals: { status: "Mixed" as const, summary: analystBrief.biggestReason },
          valuation: { status: instrument.symbol === "INFY" ? "Supportive" as const : "Weak" as const, summary: "Compared with the sample sector valuation." },
          priceTrend: { status: analysis.indicators.trend === "Upward" ? "Supportive" as const : "Mixed" as const, summary: "Based on the sample price trend." },
          risk: { status: "Mixed" as const, summary: "Sample price movement still carries normal market risk." },
          ownership: { status: "Unavailable" as const, summary: "Demo ownership evidence is incomplete." },
          news: { status: "Unavailable" as const, summary: "Live news is unavailable in demo mode." },
        },
      },
      usage: { inputTokens: 0, cachedInputTokens: 0, cacheWriteTokens: 0, outputTokens: 0, reasoningTokens: 0, totalTokens: 0 },
      newsAssessment: {
        sentiment: "No reliable news" as const,
        likelyImpact: "Unclear" as const,
        summary: "Demo mode does not contain verified current articles, so news is excluded from the directional view.",
        keyEvents: [],
      },
      outlook: {
        shortTerm: { direction: shortDirection, rationale: `The demo trend is ${analysis.indicators.trend.toLowerCase()} and RSI is ${analysis.indicators.rsi?.toFixed(0) ?? "unavailable"}; live news is not included.` },
        mediumTerm: { direction: analysis.indicators.trend === "Upward" ? "Bullish" as const : "Neutral" as const, rationale: `The price trend and moving-average signal are the main medium-term evidence in this preview.` },
        longTerm: { direction: longDirection, rationale: `The demo quality score is ${analysis.score}/100, combining price, risk and sample fundamental inputs.` },
      },
      limitations: ["Demo prices and fundamentals are illustrative.", "Current news is unavailable in demo mode."],
    },
  };
}
