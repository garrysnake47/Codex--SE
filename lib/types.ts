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
export type FundInstrument = { instrumentKey: string; name: string; schemeType: string; plan: string; nav: number | null; navDate?: string | null; minimumPurchase: number | null; purchaseAllowed: boolean };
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
  reviewPlan: { now: string; nextWindow: string; holdingPeriod: string; reviewTriggers: string[] };
  peers: FundPeer[];
  sectors: { name: string; value: number }[];
  sectorAsOf: string | null;
  news: FundNews[];
  fdRates: { years: 1 | 3 | 5 | 10; rate: number }[];
  ai?: AIAnalysis;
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
export type AIOutlookDirection = "Bullish" | "Neutral" | "Bearish" | "Insufficient evidence";
export type AIHorizonOutlook = { direction: AIOutlookDirection; rationale: string };
export type AIBuyCheck = {
  status: "Supportive" | "Mixed" | "Weak" | "Unavailable";
  summary: string;
};
export type AIPredictionGauge = {
  score: number;
  label: "Very weak" | "Weak" | "Balanced" | "Strong" | "Very strong";
  rationale: string;
};
export type AIBuyAssessment = {
  action: "Consider buying gradually" | "Wait for better conditions" | "Avoid buying for now" | "Insufficient evidence";
  overallSuitability: "Suitable" | "Mixed" | "Not suitable" | "Unknown";
  rationale: string;
  predictions: {
    performance: AIPredictionGauge;
    valuation: AIPredictionGauge;
    earnings: AIPredictionGauge;
  };
  checks: {
    fundamentals: AIBuyCheck;
    valuation: AIBuyCheck;
    priceTrend: AIBuyCheck;
    risk: AIBuyCheck;
    ownership: AIBuyCheck;
    news: AIBuyCheck;
  };
};
export type AITokenUsage = {
  inputTokens: number;
  cachedInputTokens: number;
  cacheWriteTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
};
export type AIFailureDebug = {
  provider: "Groq" | "OpenAI" | "Unknown";
  category: "rate_limit" | "context_limit" | "output_limit" | "authentication" | "timeout" | "schema_validation" | "provider_response" | "request_failed";
  status: number | null;
  code: string;
  detail?: string;
  retryAfterSeconds?: number;
  tokenRelated: boolean;
  nextStep: string;
};
export type AIAnalysis = {
  status: "available";
  generatedAt: string;
  provider: "Groq" | "OpenAI" | "Demo";
  model: string;
  evidenceConfidence: number;
  buyAssessment?: AIBuyAssessment;
  usage: AITokenUsage;
  newsAssessment: {
    sentiment: "Positive" | "Mixed" | "Negative" | "No reliable news";
    likelyImpact: "High" | "Moderate" | "Low" | "Unclear";
    summary: string;
    keyEvents: string[];
  };
  outlook: {
    shortTerm: AIHorizonOutlook;
    mediumTerm: AIHorizonOutlook;
    longTerm: AIHorizonOutlook;
  };
  limitations: string[];
} | {
  status: "unavailable";
  reason: string;
  debug?: AIFailureDebug;
};
export type AnalystBrief = {
  salesCagr: number | null; salesYears: number | null; opmLatest: number | null; opmTrend: "expanding" | "stable" | "contracting" | "unavailable";
  roe: number | null; roce: number | null; debtToEquity: number | null; interestCoverage: number | null;
  promoterHolding: number | null; promoterPledged: number | null; fiiHolding: number | null; fiiChange: number | null; diiHolding: number | null; diiChange: number | null;
  netProfit: number | null; operatingCashFlow: number | null; cashConversion: number | null;
  verdict: "STRONG BUY" | "WATCHLIST" | "PASS"; biggestReason: string; evidenceGaps: string[];
};

export type RuleBasedAnalysis = {
  verdict: "Good Long-Term Candidate" | "Promising but Wait for a Better Entry" | "Hold and Monitor" | "High-Risk Candidate" | "Weak Long-Term Candidate" | "Insufficient Data";
  summary: string;
  decision: ResearchDecision;
  entryPlan: EntryPlan;
  positives: string[];
  risks: string[];
  monitor: string[];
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
  ruleBased?: RuleBasedAnalysis;
  ai?: AIAnalysis;
};
