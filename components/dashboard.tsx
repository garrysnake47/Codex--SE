"use client";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock3,
  Eye,
  ExternalLink,
  Newspaper,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { Analysis, FactorLabel, Instrument, PeerStock } from "@/lib/types";
import { Badge, Button } from "./ui";
import { compact, money, pct } from "@/lib/utils";
import { AnimatePresence, motion } from "./motion-primitives";
import GaugeChart from "./animata/graphs/gauge-chart";
import { ThemeToggle } from "./theme-toggle";

type Tab = "Overview" | "Chart" | "Score" | "Analyst brief" | "Company & news" | "AI usage";
const tabs: Tab[] = [
  "Overview",
  "Chart",
  "Score",
  "Analyst brief",
  "Company & news",
  "AI usage",
];
const periods = {
  "1M": 31,
  "6M": 183,
  "1Y": 366,
  "3Y": 1096,
  "5Y": 1830,
} as const;
const tone: Record<FactorLabel, string> = {
  Strong: "rating-capsule rating-strong",
  Good: "rating-capsule rating-good",
  Neutral: "rating-capsule rating-neutral",
  Weak: "rating-capsule rating-weak",
  "High Risk": "rating-capsule rating-high-risk",
};
const meterTone: Record<FactorLabel, string> = {
  Strong: "factor-meter-strong",
  Good: "factor-meter-good",
  Neutral: "factor-meter-neutral",
  Weak: "factor-meter-weak",
  "High Risk": "factor-meter-high-risk",
};
const Panel = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <motion.section
    initial={{ opacity: 0, y: 20, scale: 0.995, filter: "blur(2px)" }}
    whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
    viewport={{ once: true, amount: 0.02, margin: "100px 0px" }}
    transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    whileHover={{ y: -3, scale: 1.002 }}
    className={`analysis-panel rounded-3xl border border-slate-200 bg-white ${className}`}
  >
    {children}
  </motion.section>
);

function simpleStockAction(data: Analysis) {
  const action = data.ai?.status === "available" && data.ai.buyAssessment
    ? data.ai.buyAssessment.action
    : data.ruleBased?.decision.label ?? data.decision.label;
  if (/consider/i.test(action)) return { label: "Buy gradually", tone: "positive" as const };
  if (/avoid/i.test(action)) return { label: "Do not buy now", tone: "negative" as const };
  if (/insufficient|needs more/i.test(action)) return { label: "Not enough data yet", tone: "neutral" as const };
  return { label: "Wait before buying", tone: "caution" as const };
}

function BeginnerStockOverview({ data }: { data: Analysis }) {
  const ai = data.ai?.status === "available" ? data.ai : null;
  const assessment = ai?.buyAssessment;
  const verifiedDecision = data.ruleBased?.decision ?? data.decision;
  const action = simpleStockAction(data);
  const toneClass = action.tone === "positive"
    ? "simple-decision-positive"
    : action.tone === "negative"
      ? "simple-decision-negative"
      : action.tone === "caution"
        ? "simple-decision-caution"
        : "simple-decision-neutral";
  const reason = assessment?.rationale ?? verifiedDecision.rationale;
  const buyTiming = action.tone === "positive" ? data.entryPlan.now : data.entryPlan.buyWhen;
  const signals = assessment?.predictions
    ? [
        ["Performance", assessment.predictions.performance],
        ["Valuation", assessment.predictions.valuation],
        ["Earnings", assessment.predictions.earnings],
      ] as const
    : null;
  const overallGaugeScore = signals
    ? Math.max(1, Math.min(5, Math.round(signals.reduce((sum, [, signal]) => sum + signal.score, 0) / signals.length)))
    : Math.max(1, Math.min(5, Math.round(data.score / 20)));
  const fallbackReasons = [...data.positives.slice(0, 2), ...data.risks.slice(0, 1)];

  return (
    <motion.div
      key="simple-overview"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="simple-report"
    >
      <section className={`simple-decision-hero ${toneClass}`}>
        <div className="simple-decision-topline">
          <span>{ai ? "AI answer using verified data" : "Answer from verified data"}</span>
          <span>{money(data.quote.price)} now</span>
        </div>
        <div className="simple-hero-layout">
          <div className="simple-hero-copy">
            <p className="simple-decision-question">Is this a good time to buy?</p>
            <h2>{action.label}</h2>
            <p className="simple-decision-reason">{reason}</p>
          </div>
          <div className="simple-overall-gauge" role="img" aria-label={`Overall AI signal ${overallGaugeScore} out of 5`}>
            <div className="simple-overall-gauge-visual">
              <GaugeChart
                size={140}
                gap={70}
                progress={overallGaugeScore * 20}
                circleWidth={10}
                progressWidth={10}
                trackClassName="simple-overall-gauge-track"
                progressClassName="simple-overall-gauge-progress"
              />
              <div><strong>{overallGaugeScore}</strong><span>/5</span></div>
            </div>
            <p>Overall signal</p>
          </div>
        </div>
      </section>

      <div className="simple-next-steps">
        <section>
          <div className="simple-step-icon"><Clock3 size={19} /></div>
          <p className="simple-step-label">If you have not bought yet</p>
          <h3>{action.tone === "positive" ? "Start small" : "Wait for this"}</h3>
          <p>{buyTiming}</p>
        </section>
        <section>
          <div className="simple-step-icon"><CheckCircle2 size={19} /></div>
          <p className="simple-step-label">If you already own it</p>
          <h3>How long to hold</h3>
          <p>{data.entryPlan.holdingPeriod}</p>
        </section>
      </div>

      {signals ? (
        <section className="simple-reasons-panel">
          <div className="simple-section-heading">
            <div>
              <p>Why this answer</p>
              <h3>Only the three signals that matter most</h3>
            </div>
            <Badge className="simple-confidence-badge">AI confidence {ai?.evidenceConfidence}%</Badge>
          </div>
          <div className="simple-signal-grid">
            {signals.map(([label, signal]) => {
              const signalTone = signal.score >= 4
                ? "simple-signal-positive"
                : signal.score <= 2
                  ? "simple-signal-negative"
                  : "simple-signal-balanced";
              return (
              <article key={label} className={signalTone}>
                <p className="simple-signal-title">{label}</p>
                <div className="simple-signal-gauge" aria-label={`${label} signal ${signal.score} out of 5`}>
                  <GaugeChart
                    size={128}
                    gap={72}
                    progress={signal.score * 20}
                    circleWidth={9}
                    progressWidth={9}
                    trackClassName="simple-signal-gauge-track"
                    progressClassName="simple-signal-gauge-progress"
                  />
                  <div className="simple-signal-score">
                    <strong>{signal.score}</strong><span>/5</span>
                  </div>
                </div>
                <p className="simple-signal-label">{signal.label}</p>
                <p className="simple-signal-reason">{signal.rationale}</p>
              </article>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="simple-reasons-panel">
          <div className="simple-section-heading"><div><p>Why this answer</p><h3>Most relevant points</h3></div></div>
          <ul className="simple-bullet-list">{fallbackReasons.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      )}

      {ai && (
        <section className="simple-accuracy-panel">
          <ShieldAlert size={21} />
          <div>
            <p className="simple-step-label">How accurate is the AI?</p>
            <h3>Accuracy is not measured yet</h3>
            <p>{ai.evidenceConfidence}% is the AI&apos;s confidence in the available evidence, not a {ai.evidenceConfidence}% chance that this prediction will be correct. Proven accuracy requires comparing past calls with later outcomes.</p>
          </div>
        </section>
      )}

      <section className="simple-review-strip">
        <div>
          <p className="simple-step-label">Review earlier if</p>
          <p>{data.entryPlan.reviewOrExit.slice(0, 2).join(" · ")}</p>
        </div>
        <ShieldAlert size={21} />
      </section>

      {ai && data.ruleBased && (
        <details className="simple-verified-details">
          <summary>See the verified calculation</summary>
          <p><strong>{data.ruleBased.decision.label}.</strong> {data.ruleBased.decision.rationale}</p>
        </details>
      )}
      <p className="simple-disclaimer">This is a general research view, not a guaranteed return or personalised financial advice.</p>
    </motion.div>
  );
}

export function Dashboard({
  data,
  onBack,
  onSelect,
}: {
  data: Analysis;
  onBack: () => void;
  onSelect: (stock: Instrument) => void;
}) {
  const [tab, setTab] = useState<Tab>("Overview");
  const showLegacyOverview: boolean = false;
  const [period, setPeriod] = useState<keyof typeof periods>("1Y");
  const positive = data.quote.change >= 0;
  const chartData = useMemo(() => {
    const enriched = data.candles.map((c, i, all) => {
      const average = (days: number) =>
        i + 1 < days
          ? undefined
          : all
              .slice(i + 1 - days, i + 1)
              .reduce((sum, point) => sum + point.close, 0) / days;
      return {
        ...c,
        ma50: average(50),
        ma200: average(200),
        label: new Date(c.date).toLocaleDateString("en-IN", {
          month: "short",
          year: period === "1M" ? undefined : "2-digit",
          day: period === "1M" ? "numeric" : undefined,
        }),
      };
    });
    return enriched.filter(
      (c) => +new Date(c.date) >= Date.now() - periods[period] * 86400000,
    );
  }, [data, period]);
  const stats = [
    ["Open", money(data.quote.open)],
    ["Day high", money(data.quote.high)],
    ["Day low", money(data.quote.low)],
    ["Previous close", money(data.quote.previousClose)],
    ["Volume", compact(data.quote.volume)],
    [
      "52-week range",
      `${money(data.quote.week52Low)} – ${money(data.quote.week52High)}`,
    ],
  ];
  const performance = [
    ["1 month", data.indicators.returns.oneMonth],
    ["6 months", data.indicators.returns.sixMonth],
    ["1 year", data.indicators.returns.oneYear],
    ["3 years", data.indicators.returns.threeYear],
    ["5 years", data.indicators.returns.fiveYear],
  ] as const;
  const indicators = [
    [
      "50-day average",
      data.indicators.ma50 ? money(data.indicators.ma50) : "Unavailable",
    ],
    [
      "200-day average",
      data.indicators.ma200 ? money(data.indicators.ma200) : "Unavailable",
    ],
    ["RSI", data.indicators.rsi?.toFixed(1) ?? "Unavailable"],
    ["Volume trend", pct(data.indicators.volumeTrend)],
    ["From 52W high", pct(data.indicators.distanceFromHigh)],
    [
      "Average volume",
      data.indicators.averageVolume
        ? compact(data.indicators.averageVolume)
        : "Unavailable",
    ],
    [
      "Volatility",
      data.indicators.volatility
        ? `${data.indicators.volatility.toFixed(1)}%`
        : "Unavailable",
    ],
    ["MA signal", data.indicators.cross],
  ];
  const periodStart = chartData[0]?.close ?? data.quote.price;
  const periodEnd = chartData.at(-1)?.close ?? data.quote.price;
  const periodChange = periodEnd - periodStart;
  const periodChangePct = periodStart ? (periodChange / periodStart) * 100 : 0;
  const periodHigh = chartData.length
    ? Math.max(...chartData.map((c) => c.high))
    : data.quote.high;
  const periodLow = chartData.length
    ? Math.min(...chartData.map((c) => c.low))
    : data.quote.low;
  const volumeData = chartData
    .slice(-70)
    .map((c) => ({ ...c, volumeLabel: compact(c.volume) }));
  const brief = data.analystBrief;
  const ai = data.ai?.status === "available" ? data.ai : null;
  const buyAssessment = ai?.buyAssessment;
  const aiEvidenceLabel = ai
    ? ai.evidenceConfidence >= 75
      ? "Strong evidence"
      : ai.evidenceConfidence >= 50
        ? "Moderate evidence"
        : "Limited evidence"
    : null;
  const aiUnavailable = data.ai?.status === "unavailable" ? data.ai : null;
  const [decisionView, setDecisionView] = useState<"verified" | "ai">(
    ai ? "ai" : "verified",
  );
  const [showAIErrorPopup, setShowAIErrorPopup] = useState(false);
  const [retryCountdown, setRetryCountdown] = useState(0);
  useEffect(() => {
    setDecisionView(data.ai?.status === "available" ? "ai" : "verified");
  }, [data.instrument.instrumentKey, data.retrievedAt, data.ai?.status]);
  useEffect(() => {
    if (!aiUnavailable?.debug) return;
    setShowAIErrorPopup(true);
    setRetryCountdown(aiUnavailable.debug.retryAfterSeconds ?? 0);
  }, [aiUnavailable, data.retrievedAt]);
  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = window.setTimeout(
      () => setRetryCountdown((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [retryCountdown]);
  useEffect(() => {
    if (!showAIErrorPopup) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [showAIErrorPopup]);
  const plainChange = (value: number | null) =>
    value == null
      ? "could not be verified"
      : value > 0.05
        ? `increased by ${value.toFixed(2)} percentage points since the previous report`
        : value < -0.05
          ? `decreased by ${Math.abs(value).toFixed(2)} percentage points since the previous report`
          : "was broadly unchanged since the previous report";
  const verifiedDecision = data.ruleBased?.decision ?? data.decision;
  const visibleDecision = decisionView === "verified" ? verifiedDecision : data.decision;
  const visibleTone = decisionView === "ai" && aiUnavailable
    ? "caution"
    : visibleDecision.tone;
  const decisionTone =
    visibleTone === "positive"
      ? "decision-panel-positive"
      : visibleTone === "negative"
        ? "decision-panel-negative"
        : visibleTone === "caution"
          ? "decision-panel-caution"
          : "decision-panel-neutral";

  return (
    <main className="analysis-surface app-surface min-h-screen text-slate-950">
      <header className="analysis-header">
        <div className="w-full max-w-none px-5 pb-3 pt-4 sm:px-8 sm:pt-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="ghost"
                onClick={onBack}
                className="h-10 w-10 shrink-0 border border-white/10 bg-white/[.06] p-0 text-white hover:bg-white/[.12]"
                aria-label="Back to investment search"
              >
                <ArrowLeft size={18} />
              </Button>
              <div className="min-w-0">
                <p className="mb-0.5 text-[9px] font-extrabold uppercase tracking-[.2em] text-sky-300">
                  Equity research
                </p>
                <h1 className="truncate text-base font-extrabold text-white sm:text-lg">
                  {data.instrument.name}
                </h1>
                <p className="text-xs font-medium text-slate-400">
                  {data.instrument.symbol} · {data.instrument.exchange}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right text-[11px] font-medium leading-5 text-slate-400 sm:block">
                Updated {new Date(data.retrievedAt).toLocaleString("en-IN")}
                {data.isDemo && (
                  <Badge className="ml-3 border border-amber-300/20 bg-amber-300/10 text-amber-200">Demo</Badge>
                )}
              </div>
              <ThemeToggle />
            </div>
          </div>
          <nav
            className="hide-scrollbar mt-4 flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-white/[.055] p-1.5 sm:w-fit"
            aria-label="Analysis sections"
          >
            {tabs.map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={`relative whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${tab === item ? "text-slate-950" : "text-slate-400 hover:bg-white/[.06] hover:text-white"}`}
              >
                {tab === item && (
                  <motion.span
                    layoutId="active-analysis-tab"
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_8px_22px_rgba(0,0,0,.22)]"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{item}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>
      <div className="w-full max-w-none px-5 py-8 sm:px-8 sm:py-10">
        <AnimatePresence mode="wait">
          {tab === "Overview" && <BeginnerStockOverview data={data} />}
          {showLegacyOverview && tab === "Overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <section className="grid gap-8 border-b border-slate-200 pb-10 lg:grid-cols-[1fr_240px] lg:items-center">
                <motion.div
                  initial="hidden"
                  animate="show"
                  variants={{
                    hidden: {},
                    show: { transition: { staggerChildren: 0.1 } },
                  }}
                >
                  <motion.p
                    variants={{
                      hidden: { opacity: 0, y: 8 },
                      show: { opacity: 1, y: 0 },
                    }}
                    className="text-xs font-extrabold uppercase tracking-[.18em] text-blue-600"
                  >
                    Long-term assessment ·{" "}
                    {data.company.sector || "Sector unavailable"}
                  </motion.p>
                  <motion.h2
                    variants={{
                      hidden: { opacity: 0, y: 18 },
                      show: { opacity: 1, y: 0 },
                    }}
                    className="mt-3 max-w-3xl font-display text-4xl leading-tight sm:text-6xl"
                  >
                    {data.verdict}
                  </motion.h2>
                  <motion.p
                    variants={{
                      hidden: { opacity: 0, y: 14 },
                      show: { opacity: 1, y: 0 },
                    }}
                    className="mt-5 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base"
                  >
                    {data.summary}
                  </motion.p>
                  <motion.div
                    variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}
                    className="mt-5 flex flex-wrap gap-2"
                  >
                    <Badge className="bg-slate-100 text-slate-600">
                      <BarChart3 size={13} className="mr-1.5" />
                      Price + fundamentals
                    </Badge>
                    {ai && (
                      <Badge className="bg-slate-50 text-slate-700">
                        <Sparkles size={13} className="mr-1.5" />
                        {data.isDemo ? "AI demo preview" : "AI combined analysis"}
                      </Badge>
                    )}
                    {aiUnavailable && (
                      <Badge className="bg-amber-50 text-amber-700" title={aiUnavailable.reason}>
                        <AlertTriangle size={13} className="mr-1.5" />
                        Rules-based fallback
                      </Badge>
                    )}
                    <Badge className="bg-slate-100 text-slate-600">
                      <ShieldAlert size={13} className="mr-1.5" />
                      Research view, not advice
                    </Badge>
                  </motion.div>
                </motion.div>
                <motion.div
                  className="rounded-3xl border border-slate-200 bg-white p-6 text-center"
                  initial={{ opacity: 0, scale: 0.82, rotate: -3 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{ delay: 0.25 }}
                >
                  <div className="relative mx-auto h-[150px] w-[150px]">
                    <GaugeChart
                      size={150}
                      gap={70}
                      progress={data.score}
                      circleWidth={10}
                      progressWidth={10}
                      trackClassName="text-slate-200 dark:text-slate-700"
                      progressClassName="text-blue-600"
                      className="absolute inset-0"
                    />
                    <div className="absolute inset-0 grid place-items-center">
                      <motion.div
                        className="-mt-2 flex items-baseline whitespace-nowrap text-4xl font-extrabold tabular-nums"
                        initial={{ opacity: 0, scale: 0.75 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.45 }}
                      >
                        {data.score}
                        <span className="text-2xl">%</span>
                      </motion.div>
                    </div>
                  </div>
                  <p className="-mt-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Long-term score
                  </p>
                  <p className="mt-2 text-[10px] text-slate-400">
                    Data coverage {data.confidence}%
                  </p>
                </motion.div>
              </section>
              <div className="decision-view-shell">
                <div className="decision-view-header">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[.16em] text-slate-500">
                      Decision view
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Compare the calculated result with the AI interpretation.
                    </p>
                  </div>
                  <div className="decision-view-toggle" role="tablist" aria-label="Decision source">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={decisionView === "verified"}
                      className={decisionView === "verified" ? "is-active" : ""}
                      onClick={() => setDecisionView("verified")}
                    >
                      <BarChart3 size={15} />
                      Verified data
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={decisionView === "ai"}
                      className={decisionView === "ai" ? "is-active" : ""}
                      onClick={() => setDecisionView("ai")}
                    >
                      <Sparkles size={15} />
                      AI view
                      {aiUnavailable && <span className="decision-view-alert" aria-label="AI unavailable" />}
                    </button>
                  </div>
                </div>
                <motion.section
                  key={decisionView}
                  className={`decision-panel mt-4 rounded-3xl border p-6 sm:p-8 ${decisionTone}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  {decisionView === "ai" && aiUnavailable ? (
                    <div className="flex flex-wrap items-center justify-between gap-5">
                      <div>
                        <p className="decision-eyebrow text-xs font-bold uppercase tracking-[.15em]">
                          AI view unavailable
                        </p>
                        <h3 className="decision-title mt-2 text-2xl font-bold">
                          Retry the AI analysis
                        </h3>
                        <p className="decision-copy mt-2 max-w-3xl text-sm font-medium leading-6">
                          {aiUnavailable.reason} The verified-data result remains available in the other view.
                        </p>
                        {retryCountdown > 0 && (
                          <p className="decision-copy mt-3 text-xs font-bold">
                            Retry available in about {retryCountdown} second{retryCountdown === 1 ? "" : "s"}.
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <Button
                          className="ai-retry-primary min-w-44"
                          disabled={retryCountdown > 0}
                          onClick={() => onSelect(data.instrument)}
                        >
                          {retryCountdown > 0 ? `Retry in ${retryCountdown}s` : "Retry AI analysis"}
                        </Button>
                        {aiUnavailable.debug && (
                          <Button variant="outline" onClick={() => setTab("AI usage")}>
                            View error details
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : decisionView === "ai" && buyAssessment ? (
                    <div className="ai-prediction-layout">
                      <div className="ai-prediction-heading">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="decision-eyebrow text-xs font-bold uppercase tracking-[.15em]">
                              AI prediction
                            </p>
                            <h3 className="decision-title mt-2 text-2xl font-bold sm:text-3xl">
                              Three signals, one clear decision
                            </h3>
                            <p className="decision-copy mt-2 max-w-2xl text-sm font-medium leading-6">
                              Each gauge is predicted from the supplied market, valuation, and company data.
                            </p>
                          </div>
                          <Badge className="decision-score">{aiEvidenceLabel}</Badge>
                        </div>
                      </div>
                      <div className="ai-gauge-grid">
                        {(
                          [
                            ["Performance", "performance", TrendingUp],
                            ["Valuation", "valuation", BarChart3],
                            ["Earnings", "earnings", Building2],
                          ] as const
                        ).map(([label, key, Icon]) => {
                          const prediction = buyAssessment.predictions[key];
                          const gaugeTone = prediction.score >= 4
                            ? "ai-gauge-positive"
                            : prediction.score <= 2
                              ? "ai-gauge-negative"
                              : "ai-gauge-balanced";
                        return (
                            <section className={`ai-gauge-card ${gaugeTone}`} key={key}>
                              <div className="ai-gauge-label">
                                <Icon size={16} aria-hidden="true" />
                                <span>{label}</span>
                              </div>
                              <div
                                className="ai-gauge-visual"
                                role="img"
                                aria-label={`${label} prediction ${prediction.score} out of 5, ${prediction.label}`}
                              >
                                <GaugeChart
                                  size={132}
                                  gap={72}
                                  progress={prediction.score * 20}
                                  circleWidth={10}
                                  progressWidth={10}
                                  trackClassName="ai-gauge-track"
                                  progressClassName="ai-gauge-progress"
                                />
                                <div className="ai-gauge-number">
                                  <strong>{prediction.score}</strong>
                                  <span>/5</span>
                                </div>
                              </div>
                              <p className="ai-gauge-rating">{prediction.label}</p>
                              <p className="ai-gauge-reason">{prediction.rationale}</p>
                            </section>
                          );
                        })}
                      </div>
                      <section className="ai-action-result">
                        <div className="ai-action-kicker">
                          <Sparkles size={16} aria-hidden="true" />
                          AI result
                        </div>
                        <div className="ai-action-copy">
                          <div>
                            <h4>{buyAssessment.action}</h4>
                            <p>{buyAssessment.rationale}</p>
                          </div>
                          <span
                            className={`buy-overall-status ${
                              buyAssessment.overallSuitability === "Suitable"
                                ? "buy-check-supportive"
                                : buyAssessment.overallSuitability === "Mixed"
                                  ? "buy-check-mixed"
                                  : buyAssessment.overallSuitability === "Not suitable"
                                    ? "buy-check-weak"
                                    : "buy-check-unavailable"
                            }`}
                          >
                            {buyAssessment.overallSuitability}
                          </span>
                        </div>
                      </section>
                      <p className="ai-prediction-note">
                        AI prediction based on available evidence, not a guaranteed return or personalised advice.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="decision-eyebrow text-xs font-bold uppercase tracking-[.15em]">
                          Verified-data decision
                        </p>
                        <h3 className="decision-title mt-2 text-2xl font-bold">
                          {visibleDecision.label}
                        </h3>
                        <p className="decision-copy mt-2 max-w-3xl text-sm font-medium leading-6">
                          {visibleDecision.rationale}
                        </p>
                      </div>
                      <Badge className="decision-score">Score {data.score}/100</Badge>
                    </div>
                  )}
                </motion.section>
              </div>
              <section>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-500">
                      Current market price
                    </p>
                    <div className="mt-1 flex flex-wrap items-end gap-3">
                      <span className="font-display text-5xl sm:text-6xl">
                        {money(data.quote.price)}
                      </span>
                      <Badge
                        className={
                          positive
                            ? "market-change-capsule market-change-positive"
                            : "market-change-capsule market-change-negative"
                        }
                      >
                        {positive ? (
                          <TrendingUp size={13} className="mr-1" />
                        ) : (
                          <TrendingDown size={13} className="mr-1" />
                        )}
                        {pct(data.quote.changePct)} today
                      </Badge>
                    </div>
                  </div>
                  <Button onClick={() => setTab("Chart")} variant="outline">
                    View price chart
                  </Button>
                </div>
                <div className="mt-8 grid gap-y-6 border-y border-slate-200 py-6 sm:grid-cols-3 lg:grid-cols-6">
                  {stats.map(([label, value]) => (
                    <div
                      key={label}
                      className="sm:border-r sm:border-slate-200 sm:px-4 first:pl-0 last:border-0"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-extrabold">{value}</p>
                    </div>
                  ))}
                </div>
              </section>
              <Panel className="p-6 sm:p-8">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      Quick read
                    </p>
                    <h3 className="mt-1 text-xl font-extrabold">
                      What the combined data says
                    </h3>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => setTab("Company & news")}
                  >
                    Full research <Eye size={16} />
                  </Button>
                </div>
                <div className="mt-6 grid gap-6 md:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-400">Sector</p>
                    <p className="mt-1 font-bold">
                      {data.company.sector || "Unavailable"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Trend</p>
                    <p className="mt-1 font-bold">{data.indicators.trend}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">MA signal</p>
                    <p className="mt-1 font-bold">{data.indicators.cross}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Volatility</p>
                    <p className="mt-1 font-bold">
                      {data.indicators.volatility
                        ? `${data.indicators.volatility.toFixed(1)}%`
                        : "Unavailable"}
                    </p>
                  </div>
                </div>
              </Panel>
              {ai && (
                <Panel className="overflow-hidden">
                  <div className="border-b border-slate-100 p-6 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <Sparkles size={20} className="mt-0.5 text-slate-600" />
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                            {data.isDemo ? "AI outlook preview from demo evidence" : "AI outlook from all available evidence"}
                          </p>
                          <h3 className="mt-1 text-xl font-extrabold">
                            Price, business factors and news considered together
                          </h3>
                        </div>
                      </div>
                      <Badge className="bg-slate-50 text-slate-700">
                        Evidence confidence {ai.evidenceConfidence}%
                      </Badge>
                    </div>
                  </div>
                  <div className="grid divide-y divide-slate-100 md:grid-cols-3 md:divide-x md:divide-y-0">
                    {[
                      ["Short term · 1–4 weeks", ai.outlook.shortTerm],
                      ["Medium term · 1–6 months", ai.outlook.mediumTerm],
                      ["Long term · 1–3 years", ai.outlook.longTerm],
                    ].map(([label, outlook]) => {
                      const item = outlook as typeof ai.outlook.shortTerm;
                      return (
                        <section className="p-6" key={label as string}>
                          <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
                            {label as string}
                          </p>
                          <p className={`outlook-direction mt-2 text-xl font-bold ${item.direction === "Bullish" ? "outlook-bullish" : item.direction === "Bearish" ? "outlook-bearish" : item.direction === "Neutral" ? "outlook-neutral" : "outlook-unavailable"}`}>
                            {item.direction}
                          </p>
                          <p className="mt-3 text-sm leading-6 text-slate-600">
                            {item.rationale}
                          </p>
                        </section>
                      );
                    })}
                  </div>
                  <section className="border-t border-slate-100 p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <Newspaper size={18} className="text-blue-600" />
                      <h4 className="font-extrabold">News assessment</h4>
                      <Badge className="bg-blue-50 text-blue-700">{ai.newsAssessment.sentiment}</Badge>
                      <Badge className="bg-slate-100 text-slate-600">{ai.newsAssessment.likelyImpact} likely impact</Badge>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {ai.newsAssessment.summary}
                    </p>
                    {ai.newsAssessment.keyEvents.length > 0 && (
                      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                        {ai.newsAssessment.keyEvents.map((event) => (
                          <li key={event} className="text-sm leading-6 text-slate-500">• {event}</li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-5 text-xs leading-5 text-slate-400">
                      This is a directional AI assessment, not a backtested probability or guaranteed price forecast.
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      Limits: {ai.limitations.join(" ")}
                    </p>
                  </section>
                </Panel>
              )}
              <Panel className="overflow-hidden">
                <div className="border-b border-slate-100 p-6 sm:p-8">
                  <div className="flex items-center gap-2">
                    <Clock3 size={19} className="text-blue-600" />
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                        {ai ? "AI plan grounded in the live data" : "Practical plan from the live data"}
                      </p>
                      <h3 className="mt-1 text-xl font-extrabold">
                        When to buy, how long to hold, when to review
                      </h3>
                    </div>
                  </div>
                </div>
                {[
                  [
                    "Right now",
                    `${data.entryPlan.now}\n${data.entryPlan.buyWhen}`,
                  ],
                  ["Suggested review horizon", data.entryPlan.holdingPeriod],
                  [
                    "Review or exit triggers",
                    data.entryPlan.reviewOrExit
                      .map((item) => `• ${item}`)
                      .join("\n"),
                  ],
                ].map(([label, value]) => (
                  <section
                    key={label}
                    className="grid gap-3 border-b border-slate-100 p-6 last:border-0 sm:grid-cols-[220px_1fr] sm:px-8"
                  >
                    <p className="text-xs font-extrabold uppercase tracking-wide text-slate-400">
                      {label}
                    </p>
                    <p className="whitespace-pre-line text-sm leading-7 text-slate-600">
                      {value}
                    </p>
                  </section>
                ))}
              </Panel>
              <div className="grid gap-5 lg:grid-cols-3">
                {[
                  {
                    title: "What supports it",
                    icon: CheckCircle2,
                    color: "report-heading-positive",
                    items: data.positives,
                  },
                  {
                    title: "What weakens it",
                    icon: AlertTriangle,
                    color: "report-heading-negative",
                    items: data.risks,
                  },
                  {
                    title: "What to watch next",
                    icon: Eye,
                    color: "report-heading-neutral",
                    items: data.monitor,
                  },
                ].map((group) => (
                  <Panel className="p-6" key={group.title}>
                    <div className={`flex items-center gap-2 ${group.color}`}>
                      <group.icon size={18} />
                      <h3 className="font-extrabold">{group.title}</h3>
                    </div>
                    {group.items.length ? (
                      <ul className="mt-5 space-y-4">
                        {group.items.map((item) => (
                          <li
                            key={item}
                            className="border-l-2 border-slate-200 pl-4 text-sm leading-6 text-slate-600"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-5 text-sm leading-6 text-slate-500">
                        The live inputs did not produce a confirmed item in this
                        group.
                      </p>
                    )}
                  </Panel>
                ))}
              </div>
              <Panel className="p-6 sm:p-8">
                <h3 className="text-xl font-extrabold">
                  Calculated indicators
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  These values are calculated from the returned price and volume
                  history.
                </p>
                <div className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                  {indicators.map(([label, value]) => (
                    <div key={label}>
                      <p className="text-xs text-slate-400">{label}</p>
                      <p className="mt-1 font-bold">{value}</p>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel className="p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                      Same sector
                    </p>
                    <h3 className="mt-1 text-xl font-extrabold">
                      Live alternatives to compare
                    </h3>
                  </div>
                  <Building2 size={19} className="text-slate-400" />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Hover for a quick live comparison. Click a company to load its
                  complete report.
                </p>
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {data.company.peers.length ? (
                    data.company.peers
                      .slice(0, 4)
                      .map((peer) => (
                        <PeerCard
                          key={peer.instrumentKey}
                          peer={peer}
                          current={data}
                          onSelect={onSelect}
                        />
                      ))
                  ) : (
                    <p className="py-6 text-sm text-slate-500">
                      No same-industry company could be matched across the live
                      sources right now.
                    </p>
                  )}
                </div>
              </Panel>
            </motion.div>
          )}
          {tab === "Chart" && (
            <motion.div
              key="chart"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <Panel className="p-5 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                      Price history
                    </p>
                    <h2 className="mt-1 text-2xl font-extrabold">
                      Price and moving averages
                    </h2>
                  </div>
                  <div className="flex rounded-xl bg-slate-100 p-1">
                    {Object.keys(periods).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPeriod(p as keyof typeof periods)}
                        className={`rounded-lg px-3 py-2 text-xs font-bold ${period === p ? "bg-white text-blue-700 shadow-sm dark:bg-slate-800 dark:text-blue-300" : "text-slate-500"}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-7 grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Start price
                    </p>
                    <p className="chart-stat-value chart-stat-start mt-1 text-lg font-bold">
                      {money(periodStart)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Current price
                    </p>
                    <p className="chart-stat-value chart-stat-current mt-1 text-lg font-bold">
                      {money(periodEnd)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Change in {period}
                    </p>
                    <p
                      className={`chart-stat-value mt-1 text-lg font-bold ${periodChange >= 0 ? "chart-stat-positive" : "chart-stat-negative"}`}
                    >
                      {periodChange >= 0 ? "+" : "−"}
                      {money(Math.abs(periodChange))}{" "}
                      <span className="text-sm">
                        ({periodChangePct >= 0 ? "+" : ""}
                        {periodChangePct.toFixed(1)}%)
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Period range
                    </p>
                    <p className="chart-stat-value chart-stat-range mt-1 text-sm font-bold">
                      {money(periodLow)} – {money(periodHigh)}
                    </p>
                  </div>
                </div>
                <div className="mt-7 h-[390px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={chartData}
                      margin={{ left: -10, right: 10, top: 10 }}
                    >
                      <defs>
                        <linearGradient
                          id="lightPrice"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="var(--chart-price)"
                            stopOpacity={0.18}
                          />
                          <stop
                            offset="100%"
                            stopColor="var(--chart-price)"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        minTickGap={45}
                        fontSize={11}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => `₹${Math.round(v)}`}
                        fontSize={11}
                      />
                      <Tooltip
                        formatter={(v: number, key: string) => [
                          money(v),
                          key === "close"
                            ? "Price"
                            : key === "ma50"
                              ? "50-day MA"
                              : "200-day MA",
                        ]}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid var(--chart-grid)",
                          boxShadow: "0 12px 30px rgba(15,23,42,.1)",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="close"
                        stroke="var(--chart-price)"
                        strokeWidth={2.5}
                        fill="url(#lightPrice)"
                        isAnimationActive
                        animationBegin={100}
                        animationDuration={3200}
                        animationEasing="ease-out"
                      />
                      <Line
                        type="monotone"
                        dataKey="ma50"
                        dot={false}
                        stroke="var(--chart-average-short)"
                        strokeWidth={1.5}
                        connectNulls
                        isAnimationActive
                        animationBegin={220}
                        animationDuration={3200}
                        animationEasing="ease-out"
                      />
                      <Line
                        type="monotone"
                        dataKey="ma200"
                        dot={false}
                        stroke="var(--chart-average-long)"
                        strokeWidth={1.5}
                        connectNulls
                        isAnimationActive
                        animationBegin={340}
                        animationDuration={3200}
                        animationEasing="ease-out"
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 flex flex-wrap gap-5 text-xs">
                  <span className="chart-legend-price">— Price</span>
                  <span className="chart-legend-average-short">— 50-day average</span>
                  <span className="chart-legend-average-long">— 200-day average</span>
                </div>
              </Panel>
              <Panel className="p-6 sm:p-8">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                    Participation
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold">
                    Recent trading volume
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Higher bars indicate more shares traded; use this to see
                    whether price moves have market participation.
                  </p>
                </div>
                <div className="mt-6 h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={volumeData}>
                      <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        minTickGap={55}
                        fontSize={10}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => compact(v)}
                        fontSize={10}
                      />
                      <Tooltip
                        formatter={(v: number) => [compact(v), "Volume"]}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid var(--chart-grid)",
                        }}
                      />
                      <Bar
                        dataKey="volume"
                        fill="var(--chart-volume)"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive
                        animationBegin={100}
                        animationDuration={2400}
                        animationEasing="ease-out"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
              <Panel className="p-6 sm:p-8">
                <h3 className="text-xl font-extrabold">
                  Performance by period
                </h3>
                <div className="mt-6 divide-y divide-slate-100">
                  {performance.map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between py-4"
                    >
                      <span className="performance-period-label text-sm font-medium">
                        {label}
                      </span>
                      <span
                        className={`performance-period-value ${
                          value == null
                            ? "performance-period-neutral"
                            : value < 0
                              ? "performance-period-negative"
                              : "performance-period-positive"
                        }`}
                      >
                        {pct(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </Panel>
            </motion.div>
          )}
          {tab === "Score" && (
            <motion.div
              key="score"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                    Transparent methodology
                  </p>
                  <h2 className="mt-2 font-display text-4xl sm:text-5xl">
                    Score: {data.score}/100
                  </h2>
                </div>
                <p className="max-w-md text-sm leading-6 text-slate-500">
                  This is the stock-quality score. Data coverage is{" "}
                  {data.confidence}% and is shown separately because coverage is
                  not a recommendation.
                </p>
              </div>
              <Panel className="divide-y divide-slate-100 px-6 sm:px-8">
                {data.factors.map((f) => (
                  <div
                    key={f.name}
                    className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 py-6 md:grid-cols-[190px_96px_1fr_72px] md:items-center"
                  >
                    <h3 className="font-extrabold">{f.name}</h3>
                    <span
                      className={`inline-flex w-24 items-center justify-center rounded-full px-3 py-1 text-center text-xs font-bold ${tone[f.label]}`}
                    >
                      {f.label}
                    </span>
                    <div className="col-span-2 md:col-span-1">
                      <p className="text-sm leading-6 text-slate-500">
                        {f.explanation}
                      </p>
                      <div className="mt-3 h-1.5 rounded-full bg-slate-100">
                        <motion.div
                          className={`h-full rounded-full ${meterTone[f.label]}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${(f.score / f.max) * 100}%` }}
                          transition={{ duration: 0.7 }}
                        />
                      </div>
                    </div>
                    <div className="col-span-2 text-right text-xl font-extrabold md:col-span-1">
                      {f.score}
                      <span className="text-sm text-slate-400">/{f.max}</span>
                    </div>
                  </div>
                ))}
              </Panel>
            </motion.div>
          )}
          {tab === "Analyst brief" && (
            <motion.div
              key="analyst-brief"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.18em] text-blue-600">
                  Business health check
                </p>
                <h2 className="mt-2 font-display text-4xl sm:text-5xl">
                  Should you consider {data.instrument.name}?
                </h2>
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                <Panel className="p-6 sm:p-8">
                  <h3 className="brief-card-title brief-card-title-growth text-lg font-bold">
                    Is the business growing well?
                  </h3>
                  <p className="brief-card-copy mt-4 text-sm leading-7">
                    {brief.salesCagr == null
                      ? "The available filing did not contain enough comparable years to measure sales growth reliably."
                      : `Sales grew by about ${brief.salesCagr.toFixed(1)}% per year across ${brief.salesYears} years. ${brief.salesCagr >= 10 ? "That is a healthy pace for this screen." : "That is below the growth pace this screen looks for."}`}{" "}
                    {brief.opmLatest == null
                      ? "Profit margin history was not complete."
                      : `The company currently keeps about ₹${brief.opmLatest.toFixed(1)} as operating profit from every ₹100 of sales, and that margin is ${brief.opmTrend}.`}
                  </p>
                </Panel>
                <Panel className="p-6 sm:p-8">
                  <h3 className="brief-card-title brief-card-title-cash text-lg font-bold">
                    Does profit turn into real cash?
                  </h3>
                  <p className="brief-card-copy mt-4 text-sm leading-7">
                    {brief.cashConversion == null
                      ? "The source did not provide enough matching cash-flow and profit history to confirm this."
                      : brief.cashConversion >= 0.9
                        ? `Yes. The company generated ₹${compact(Math.abs(brief.operatingCashFlow ?? 0))} Cr from operations against ₹${compact(Math.abs(brief.netProfit ?? 0))} Cr of reported profit.`
                        : `Not fully. It generated ₹${compact(Math.abs(brief.operatingCashFlow ?? 0))} Cr from operations against ₹${compact(Math.abs(brief.netProfit ?? 0))} Cr of reported profit, so the gap needs watching.`}
                  </p>
                </Panel>
                <Panel className="p-6 sm:p-8">
                  <h3 className="brief-card-title brief-card-title-risk text-lg font-bold">
                    Are debt or promoter actions a concern?
                  </h3>
                  <p className="brief-card-copy mt-4 text-sm leading-7">
                    {brief.debtToEquity == null
                      ? "The exact borrowing level could not be verified from the returned statement."
                      : /bank|finance/i.test(data.company.sector ?? "")
                        ? `Borrowing is ${brief.debtToEquity.toFixed(2)} times shareholder capital, but bank and finance-company debt must be judged differently from industrial-company debt.`
                        : `Borrowing is ${brief.debtToEquity.toFixed(2)} times shareholder capital; ${brief.debtToEquity < 0.5 ? "this is within the conservative limit used here" : "this is above the conservative limit used here"}.`}{" "}
                    {brief.promoterPledged == null
                      ? "The returned ownership disclosure did not verify whether promoter shares are pledged, so this remains an open check."
                      : brief.promoterPledged > 1
                        ? `${brief.promoterPledged.toFixed(1)}% of promoter shares are pledged, which is a warning.`
                        : `Promoter pledging is low at ${brief.promoterPledged.toFixed(1)}%.`}
                  </p>
                </Panel>
                <Panel className="p-6 sm:p-8">
                  <h3 className="brief-card-title brief-card-title-ownership text-lg font-bold">
                    What are large investors doing?
                  </h3>
                  <p className="brief-card-copy mt-4 text-sm leading-7">
                    {brief.fiiHolding == null
                      ? "Foreign institutional ownership could not be verified."
                      : `Foreign institutions own ${brief.fiiHolding.toFixed(1)}% and their stake ${plainChange(brief.fiiChange)}.`}{" "}
                    {brief.diiHolding == null
                      ? "Indian institutions and mutual funds could not be verified."
                      : `Indian institutions and mutual funds own ${brief.diiHolding.toFixed(1)}% and their combined stake ${plainChange(brief.diiChange)}.`}
                  </p>
                </Panel>
              </div>
              <Panel
                className={`p-6 sm:p-8 ${brief.verdict === "STRONG BUY" ? "border-emerald-300" : brief.verdict === "PASS" ? "border-red-300" : "border-amber-300"}`}
              >
                <p className="text-xs font-extrabold uppercase tracking-[.15em] text-slate-400">
                  Bottom line from verified data
                </p>
                <h3 className="mt-3 text-2xl font-extrabold">
                  {brief.verdict === "STRONG BUY"
                    ? "Strong enough to consider gradually"
                    : brief.verdict === "PASS"
                      ? "Do not buy yet"
                      : "Keep it on your watchlist"}
                </h3>
                <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
                  {brief.biggestReason}
                </p>
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <p className="font-extrabold">Practical next step</p>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {data.entryPlan.buyWhen} {data.entryPlan.holdingPeriod}
                  </p>
                </div>
                {brief.evidenceGaps.length > 0 && (
                  <p className="mt-4 text-xs leading-5 text-slate-400">
                    Still not verified by the returned data:{" "}
                    {brief.evidenceGaps.join(", ")}.
                  </p>
                )}
              </Panel>
              <p className="text-xs leading-5 text-slate-400">
                This is a data-driven research screen, not a guaranteed
                prediction or personalised recommendation. Price levels change
                as live data changes.
              </p>
            </motion.div>
          )}
          {tab === "AI usage" && (
            <motion.div
              key="ai-usage"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.18em] text-slate-600">
                  Per-request accounting
                </p>
                <h2 className="mt-2 font-display text-4xl sm:text-5xl">
                  AI token usage
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                  These are the exact counters {ai?.provider || "the AI provider"} returned for the AI analysis of {data.instrument.name}. They do not include Upstox requests or deterministic calculations performed by this application.
                </p>
              </div>
              {data.isDemo ? (
                <Panel className="p-6 sm:p-8">
                  <h3 className="text-xl font-extrabold">No API tokens used</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">Demo mode creates an illustrative AI preview locally and does not call an external AI provider.</p>
                </Panel>
              ) : ai ? (
                <>
                  <Panel className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Total for this stock request</p>
                        <p className="mt-2 font-display text-5xl">{ai.usage.totalTokens.toLocaleString("en-IN")}</p>
                        <p className="mt-2 text-sm text-slate-500">tokens · {ai.model}</p>
                      </div>
                      <Badge className="bg-slate-50 text-slate-700">Completed {new Date(ai.generatedAt).toLocaleString("en-IN")}</Badge>
                    </div>
                    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      {[
                        ["Input", ai.usage.inputTokens, "Prompt and stock evidence"],
                        ["Cached input", ai.usage.cachedInputTokens, "Part of input reused from cache"],
                        ["Cache writes", ai.usage.cacheWriteTokens, "Input written to prompt cache"],
                        ["Output", ai.usage.outputTokens, "Visible output plus reasoning"],
                        ["Reasoning", ai.usage.reasoningTokens, "Included inside output tokens"],
                      ].map(([label, value, note]) => (
                        <section key={label as string} className="rounded-2xl border border-slate-200 p-4">
                          <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">{label as string}</p>
                          <p className="mt-2 text-2xl font-extrabold tabular-nums">{(value as number).toLocaleString("en-IN")}</p>
                          <p className="mt-2 text-xs leading-5 text-slate-500">{note as string}</p>
                        </section>
                      ))}
                    </div>
                  </Panel>
                  <Panel className="p-6 sm:p-8">
                    <h3 className="text-xl font-extrabold">How to read the total</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">Cached input is already included in input tokens, and reasoning tokens are already included in output tokens. Use the provider’s total token value rather than adding every card together.</p>
                    <p className="mt-3 text-xs font-semibold text-emerald-700">Request status: successful · no provider token-limit error was returned.</p>
                  </Panel>
                </>
              ) : (
                <Panel className="border-amber-200 bg-amber-50 p-6 sm:p-8">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 text-amber-700" size={20} />
                    <div>
                      <h3 className="text-xl font-extrabold text-amber-900">No successful AI request</h3>
                      <p className="mt-2 text-sm leading-6 text-amber-800">{aiUnavailable?.reason || "This report did not call an AI provider, so there are no token counters to show."}</p>
                      {aiUnavailable?.debug && (
                        <div className="ai-debug-panel mt-5">
                          <p className="text-[10px] font-bold uppercase tracking-[.16em]">Debug details</p>
                          <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
                            <div><dt>Provider</dt><dd>{aiUnavailable.debug.provider}</dd></div>
                            <div><dt>HTTP status</dt><dd>{aiUnavailable.debug.status ?? "No response"}</dd></div>
                            <div><dt>Error code</dt><dd>{aiUnavailable.debug.code}</dd></div>
                            <div><dt>Category</dt><dd>{aiUnavailable.debug.category.replaceAll("_", " ")}</dd></div>
                            <div><dt>Token-related</dt><dd>{aiUnavailable.debug.tokenRelated ? "Yes" : "No"}</dd></div>
                          </dl>
                          {aiUnavailable.debug.detail && <p className="mt-4 text-xs leading-5"><b>Provider detail:</b> {aiUnavailable.debug.detail}</p>}
                          <p className="mt-4 text-xs leading-5"><b>Next step:</b> {aiUnavailable.debug.nextStep}</p>
                          <p className="mt-2 text-[10px] leading-4 opacity-70">API keys, authorization headers, and raw provider responses are intentionally not displayed.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </Panel>
              )}
              <Panel className="p-6 sm:p-8">
                <h3 className="text-xl font-extrabold">Groq account dashboards</h3>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button asChild variant="outline"><a href="https://console.groq.com/dashboard" target="_blank" rel="noreferrer">Usage dashboard <ExternalLink size={15} /></a></Button>
                  <Button asChild variant="outline"><a href="https://console.groq.com/settings/limits" target="_blank" rel="noreferrer">Rate limits <ExternalLink size={15} /></a></Button>
                  <Button asChild variant="outline"><a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">API keys <ExternalLink size={15} /></a></Button>
                </div>
              </Panel>
            </motion.div>
          )}
          {tab === "Company & news" && (
            <motion.div
              key="company-news"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <Panel className="p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-5">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                      {data.company.sector || "Sector unavailable"}
                    </p>
                    <h2 className="mt-2 text-2xl font-extrabold">
                      About {data.instrument.name}
                    </h2>
                    <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
                      {data.company.profile ||
                        "Upstox did not return a company profile for this instrument."}
                    </p>
                  </div>
                  {data.company.sectorMarketCap && (
                    <div className="rounded-2xl bg-slate-50 px-5 py-4">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        Sector market cap
                      </p>
                      <p className="mt-1 font-extrabold">
                        {data.company.sectorMarketCap}
                      </p>
                    </div>
                  )}
                </div>
              </Panel>
              <Panel className="p-6 sm:p-8">
                <h3 className="text-xl font-extrabold">
                  Fundamentals versus sector
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Valuation and profitability ratios from the Upstox
                  fundamentals API.
                </p>
                {data.company.ratios.length ? (
                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          <th className="pb-3">Ratio</th>
                          <th className="pb-3">Company</th>
                          <th className="pb-3">Sector benchmark</th>
                          <th className="pb-3">Quick comparison</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.company.ratios.map((r) => {
                          const companyValue = Number.parseFloat(
                              r.companyValue,
                            ),
                            sectorValue = Number.parseFloat(r.sectorValue);
                          const lowerIsUsuallyBetter = [
                            "P/E",
                            "P/B",
                            "EV/EBITDA",
                          ].includes(r.name);
                          const favourable =
                            Number.isFinite(companyValue) &&
                            Number.isFinite(sectorValue)
                              ? lowerIsUsuallyBetter
                                ? companyValue <= sectorValue
                                : companyValue >= sectorValue
                              : null;
                          return (
                            <tr
                              key={r.name}
                              className="border-b border-slate-100 last:border-0"
                            >
                              <td className="py-4 font-extrabold">{r.name}</td>
                              <td className="py-4 text-sm">{r.companyValue}</td>
                              <td className="py-4 text-sm text-slate-500">
                                {r.sectorValue}
                              </td>
                              <td className="py-4">
                                <Badge
                                  className={
                                    favourable == null
                                      ? "comparison-capsule comparison-neutral"
                                      : favourable
                                        ? "comparison-capsule comparison-favourable"
                                        : "comparison-capsule comparison-below"
                                  }
                                >
                                  {favourable == null
                                    ? "Compare manually"
                                    : favourable
                                      ? "Favourable"
                                      : "Below benchmark"}
                                </Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-slate-500">
                    Fundamental ratios are not available for this instrument.
                  </p>
                )}
              </Panel>
              <Panel className="p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <Newspaper size={19} className="text-blue-600" />
                  <h3 className="text-xl font-extrabold">
                    Latest company news
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Instrument-specific articles published during the last seven
                  days.
                </p>
                <div className="mt-6 divide-y divide-slate-100">
                  {data.company.news.length ? (
                    data.company.news.map((item) => (
                      <a
                        key={`${item.heading}-${item.publishedTime}`}
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="group grid gap-2 py-5 first:pt-0 sm:grid-cols-[1fr_auto]"
                      >
                        <div>
                          <h4 className="font-extrabold leading-6 group-hover:text-blue-600">
                            {item.heading}
                          </h4>
                          <p className="mt-1 max-w-4xl text-sm leading-6 text-slate-500">
                            {item.summary}
                          </p>
                          <p className="mt-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            {item.source || "Upstox News"} ·{" "}
                            {new Date(item.publishedTime).toLocaleString(
                              "en-IN",
                            )}
                          </p>
                        </div>
                        <ArrowUpRight
                          size={17}
                          className="text-slate-300 group-hover:text-blue-600"
                        />
                      </a>
                    ))
                  ) : (
                    <p className="py-6 text-sm text-slate-500">
                      No instrument-specific articles were returned for the last
                      seven days. This does not mean there is no material
                      company information; review exchange filings before
                      investing.
                    </p>
                  )}
                </div>
              </Panel>
              <Panel className="p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <Building2 size={19} className="text-blue-600" />
                  <h3 className="text-xl font-extrabold">
                    Similar and alternative stocks
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Live peers resolved from Upstox or the company’s current
                  public industry listing. Hover to compare price movement;
                  click to open the company report.
                </p>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {data.company.peers.length ? (
                    data.company.peers.map((peer) => (
                      <PeerCard
                        key={peer.instrumentKey}
                        peer={peer}
                        current={data}
                        onSelect={onSelect}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">
                      No same-industry company could be matched across the live
                      sources right now.
                    </p>
                  )}
                </div>
              </Panel>
              <p className="mx-auto max-w-3xl text-center text-xs leading-5 text-slate-400">
                This is a rules-based research view, not personalised investment
                advice. Confirm material facts through company filings and
                consider your risk tolerance before acting.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {showAIErrorPopup && aiUnavailable?.debug && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-black/60 p-4 backdrop-blur-sm">
          <section
            className="ai-error-modal max-h-[calc(100dvh-2rem)] w-full max-w-3xl overflow-y-auto rounded-3xl border p-6 shadow-2xl sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-error-title"
          >
            <p className="text-xs font-bold uppercase tracking-[.16em]">AI analysis notice</p>
            <h2 id="ai-error-title" className="mt-2 text-2xl font-bold">
              {aiUnavailable.debug.category === "rate_limit"
                ? "AI limit reached for this request"
                : "AI analysis could not finish"}
            </h2>
            <p className="mt-3 text-sm leading-6">
              {aiUnavailable.reason} The complete rules-based stock report is still available.
            </p>
            {aiUnavailable.debug.category === "rate_limit" && (
              <div className="ai-retry-timer mt-5 rounded-2xl p-4 text-sm font-semibold">
                {retryCountdown > 0
                  ? `You can retry this stock in about ${retryCountdown} second${retryCountdown === 1 ? "" : "s"}.`
                  : "The suggested wait has passed. You can retry the same stock now."}
              </div>
            )}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <Button
                className="ai-modal-action ai-retry-primary"
                disabled={retryCountdown > 0}
                onClick={() => onSelect(data.instrument)}
              >
                {retryCountdown > 0 ? `Retry in ${retryCountdown}s` : "Retry AI analysis"}
              </Button>
              <Button className="ai-modal-action" variant="outline" onClick={() => setShowAIErrorPopup(false)}>
                Continue with report
              </Button>
              <Button
                className="ai-modal-action"
                variant="outline"
                onClick={() => {
                  setShowAIErrorPopup(false);
                  setTab("AI usage");
                }}
              >
                Open AI debug
              </Button>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </main>
  );
}

function PeerCard({
  peer,
  current,
  onSelect,
}: {
  peer: PeerStock;
  current: Analysis;
  onSelect: (stock: Instrument) => void;
}) {
  const peerMove = peer.changePct;
  return (
    <motion.button
      whileHover={{ y: -4 }}
      onClick={() =>
        onSelect({
          instrumentKey: peer.instrumentKey,
          name: peer.name,
          symbol: peer.symbol,
          exchange: peer.exchange,
        })
      }
      className="group relative overflow-hidden rounded-2xl border border-slate-400 bg-white p-5 text-left transition hover:border-blue-600 hover:bg-blue-50/30 dark:border-slate-600 dark:bg-slate-900 dark:hover:border-sky-400 dark:hover:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate font-extrabold">{peer.name}</h4>
          <p className="mt-1 text-xs font-bold text-blue-600">
            {peer.symbol} · {peer.sector}
          </p>
        </div>
        <ArrowRight
          size={17}
          className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600"
        />
      </div>
      <div className="mt-5 flex items-end justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Current price
          </p>
          <p className="mt-1 text-lg font-extrabold">
            {peer.price == null ? "Unavailable" : money(peer.price)}
          </p>
        </div>
        {peerMove != null && (
          <Badge
            className={
              peerMove >= 0
                ? "market-change-capsule market-change-positive"
                : "market-change-capsule market-change-negative"
            }
          >
            {peerMove >= 0 ? "+" : ""}
            {peerMove.toFixed(2)}% today
          </Badge>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-4 rounded-xl bg-slate-950 p-3 text-xs text-white opacity-0 shadow-xl transition group-hover:translate-y-0 group-hover:opacity-100">
        <b>
          {peerMove == null
            ? "Live price comparison unavailable"
            : `${peer.name} is ${Math.abs(peerMove - current.quote.changePct).toFixed(2)} percentage points ${peerMove >= current.quote.changePct ? "ahead of" : "behind"} ${current.instrument.name} today.`}
        </b>
        <p className="mt-1 text-slate-300">
          Click to replace this report with {peer.name}.
        </p>
      </div>
    </motion.button>
  );
}
