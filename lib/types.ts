export type Instrument = {
  instrumentKey: string;
  name: string;
  symbol: string;
  exchange: "NSE" | "BSE";
};

export type Candle = { date: string; open: number; high: number; low: number; close: number; volume: number };
export type FactorLabel = "Strong" | "Good" | "Neutral" | "Weak" | "High Risk";
export type Factor = { name: string; label: FactorLabel; score: number; max: number; explanation: string };
export type KeyRatio = { name: string; companyValue: string; sectorValue: string };
export type StockNews = { heading: string; summary: string; link: string; publishedTime: number; source?: string };
export type PeerStock = { instrumentKey: string; name: string; symbol: string; exchange: "NSE" | "BSE"; sector: string; description: string; marketCap?: string; price?: number; changePct?: number };
export type FundInstrument = { instrumentKey: string; name: string; schemeType: string; plan: string; nav: number | null; minimumPurchase: number | null; purchaseAllowed: boolean };
export type FundPeriodReturns = { oneYear: number | null; threeYear: number | null; fiveYear: number | null; tenYear: number | null };
export type FundNavPoint = { date: string; nav: number };
export type FundPeer = { schemeCode: number; instrumentKey: string; name: string; nav: number | null; returns: FundPeriodReturns };
export type FundNews = { heading: string; link: string; source: string; publishedAt: string };
export type FundAnalysis = {
  instrument: FundInstrument;
  schemeCode: number;
  retrievedAt: string;
  navDate: string;
  fundHouse: string;
  category: string;
  history: FundNavPoint[];
  returns: FundPeriodReturns;
  volatility: number | null;
  maxDrawdown: number | null;
  score: number;
  confidence: number;
  verdict: "Consider gradually" | "Watchlist" | "High risk" | "Insufficient history";
  summary: string;
  positives: string[];
  risks: string[];
  monitor: string[];
  reviewPlan: { now: string; nextWindow: string; reviewTriggers: string[] };
  peers: FundPeer[];
  sectors: { name: string; value: number }[];
  sectorAsOf: string | null;
  news: FundNews[];
  fdRates: { years: 1 | 3 | 5 | 10; rate: number }[];
};
export type CompanyResearch = {
  sector: string | null;
  profile: string | null;
  sectorMarketCap: string | null;
  ratios: KeyRatio[];
  news: StockNews[];
  peers: PeerStock[];
};
export type ResearchDecision = { label: "Consider gradually" | "Watch for a better entry" | "Avoid for now" | "Needs more data"; rationale: string; tone: "positive" | "caution" | "negative" | "neutral" };
export type EntryPlan = { now: string; buyWhen: string; holdingPeriod: string; reviewOrExit: string[] };
export type AnalystBrief = {
  salesCagr: number | null; salesYears: number | null; opmLatest: number | null; opmTrend: "expanding" | "stable" | "contracting" | "unavailable";
  roe: number | null; roce: number | null; debtToEquity: number | null; interestCoverage: number | null;
  promoterHolding: number | null; promoterPledged: number | null; fiiHolding: number | null; fiiChange: number | null; diiHolding: number | null; diiChange: number | null;
  netProfit: number | null; operatingCashFlow: number | null; cashConversion: number | null;
  verdict: "STRONG BUY" | "WATCHLIST" | "PASS"; biggestReason: string; evidenceGaps: string[];
};

export type Analysis = {
  instrument: Instrument;
  retrievedAt: string;
  isDemo?: boolean;
  quote: { price: number; change: number; changePct: number; open: number; high: number; low: number; previousClose: number; volume: number; week52High: number; week52Low: number };
  candles: Candle[];
  indicators: {
    returns: { oneMonth: number | null; sixMonth: number | null; oneYear: number | null; threeYear: number | null; fiveYear: number | null };
    distanceFromHigh: number | null; volatility: number | null; averageVolume: number | null; volumeTrend: number | null;
    ma50: number | null; ma200: number | null; rsi: number | null; cross: "Golden cross" | "Death cross" | "No crossover" | "Insufficient data";
    trend: "Upward" | "Downward" | "Sideways";
  };
  factors: Factor[];
  score: number;
  confidence: number;
  company: CompanyResearch;
  decision: ResearchDecision;
  entryPlan: EntryPlan;
  analystBrief: AnalystBrief;
  verdict: "Good Long-Term Candidate" | "Promising but Wait for a Better Entry" | "Hold and Monitor" | "High-Risk Candidate" | "Weak Long-Term Candidate" | "Insufficient Data";
  positives: string[];
  risks: string[];
  monitor: string[];
  summary: string;
};
