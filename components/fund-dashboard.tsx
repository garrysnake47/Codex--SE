"use client";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  ExternalLink,
  Landmark,
  Newspaper,
  PieChart as PieIcon,
  WalletCards,
} from "lucide-react";
import type { FundAnalysis, FundInstrument } from "@/lib/types";
import { Badge, Button } from "./ui";
import { AnimatePresence, motion } from "./motion-primitives";
import GaugeChart from "./animata/graphs/gauge-chart";
import { ThemeToggle } from "./theme-toggle";

type Tab = "Overview" | "Chart" | "Score" | "Analyst brief" | "AI usage" | "Company & news";
const tabs: Tab[] = [
  "Overview",
  "Chart",
  "Score",
  "Analyst brief",
  "AI usage",
  "Company & news",
];
const ranges = { "1Y": 366, "3Y": 1096, "5Y": 1830, "10Y": 3660 } as const;
const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
  "var(--chart-9)",
  "var(--chart-10)",
];
const fmt = (n: number | null) =>
  n == null ? "Unavailable" : `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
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

function simpleFundAction(data: FundAnalysis) {
  if (data.verdict === "Consider gradually") return { label: "Invest gradually", tone: "positive" as const };
  if (data.verdict === "High risk") return { label: "Do not invest now", tone: "negative" as const };
  if (data.verdict === "Insufficient history") return { label: "Not enough data yet", tone: "neutral" as const };
  return { label: "Wait and review", tone: "caution" as const };
}

function BeginnerFundOverview({ data }: { data: FundAnalysis }) {
  const ai = data.ai?.status === "available" ? data.ai : null;
  const action = simpleFundAction(data);
  const toneClass = action.tone === "positive"
    ? "simple-decision-positive"
    : action.tone === "negative"
      ? "simple-decision-negative"
      : action.tone === "caution"
        ? "simple-decision-caution"
        : "simple-decision-neutral";
  const reasons = [...data.positives.slice(0, 2), ...data.risks.slice(0, 2)].slice(0, 3);
  const latestNav = data.history.at(-1)?.nav ?? data.instrument.nav;
  const overallGaugeScore = Math.max(1, Math.min(5, Math.round(data.score / 20)));

  return (
    <motion.div
      key="simple-fund-overview"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="simple-report"
    >
      <section className={`simple-decision-hero ${toneClass}`}>
        <div className="simple-decision-topline">
          <span>{ai ? "AI answer using verified fund data" : "Answer from verified fund data"}</span>
          <span>{latestNav == null ? "NAV unavailable" : `NAV ₹${latestNav.toLocaleString("en-IN")}`}</span>
        </div>
        <div className="simple-hero-layout">
          <div className="simple-hero-copy">
            <p className="simple-decision-question">Is this a good time to invest?</p>
            <h2>{action.label}</h2>
            <p className="simple-decision-reason">{data.summary}</p>
          </div>
          <div className="simple-overall-gauge" role="img" aria-label={`Overall fund signal ${overallGaugeScore} out of 5`}>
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
          <p className="simple-step-label">If you have not invested yet</p>
          <h3>{action.tone === "positive" ? "Start in small parts" : "When to check again"}</h3>
          <p>{action.tone === "positive" ? data.reviewPlan.now : data.reviewPlan.nextWindow}</p>
        </section>
        <section>
          <div className="simple-step-icon"><CheckCircle2 size={19} /></div>
          <p className="simple-step-label">If you already own it</p>
          <h3>How long to hold</h3>
          <p>{data.reviewPlan.holdingPeriod}</p>
        </section>
      </div>

      <section className="simple-reasons-panel">
        <div className="simple-section-heading">
          <div><p>Why this answer</p><h3>The few numbers worth knowing</h3></div>
          <Badge className="simple-confidence-badge">{ai ? "AI" : "Data"} confidence {ai?.evidenceConfidence ?? data.confidence}%</Badge>
        </div>
        <div className="simple-fund-facts">
          <article><span>Past 3 years</span><strong>{fmt(data.returns.threeYear)} a year</strong><p>What the fund actually returned each year on average.</p></article>
          <article><span>Biggest fall</span><strong>{data.maxDrawdown == null ? "Unavailable" : `${data.maxDrawdown.toFixed(1)}%`}</strong><p>The worst drop seen in the available history.</p></article>
        </div>
        <ul className="simple-bullet-list">{reasons.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      {ai && (
        <section className="simple-accuracy-panel">
          <AlertTriangle size={21} />
          <div>
            <p className="simple-step-label">How accurate is the AI?</p>
            <h3>Accuracy is not measured yet</h3>
            <p>{ai.evidenceConfidence}% is the AI&apos;s confidence in the available evidence, not a {ai.evidenceConfidence}% chance that this prediction will be correct. Proven accuracy requires comparing past calls with later outcomes.</p>
          </div>
        </section>
      )}

      <section className="simple-review-strip">
        <div><p className="simple-step-label">Review earlier if</p><p>{data.reviewPlan.reviewTriggers.slice(0, 2).join(" · ")}</p></div>
        <AlertTriangle size={21} />
      </section>
      <p className="simple-disclaimer">Returns shown are historical. This is a general research view, not a promise or personalised recommendation.</p>
    </motion.div>
  );
}

export function FundDashboard({
  data,
  onBack,
  onSelect,
}: {
  data: FundAnalysis;
  onBack: () => void;
  onSelect: (fund: FundInstrument) => void;
}) {
  const [tab, setTab] = useState<Tab>("Overview");
  const showLegacyOverview: boolean = false;
  const [range, setRange] = useState<keyof typeof ranges>("3Y");
  const [amountInput, setAmountInput] = useState("10000");
  const chartData = useMemo(
    () =>
      data.history.filter(
        (row) =>
          +new Date(row.date) >=
          +new Date(data.navDate) - ranges[range] * 86400000,
      ),
    [data, range],
  );
  const currentNav = data.history.at(-1)?.nav ?? data.instrument.nav;
  const returnRows: [string, number | null][] = [
    ["1 year", data.returns.oneYear],
    ["3 years", data.returns.threeYear],
    ["5 years", data.returns.fiveYear],
    ["10 years", data.returns.tenYear],
  ];
  const monthlyAmount = Math.min(
    10_000_000,
    Math.max(0, Number(amountInput) || 0),
  );
  const projectionFdEntry =
    ([10, 5, 3, 1] as const)
      .map((years) => ({
        years,
        value: data.fdRates.find((row) => row.years === years)?.rate ?? null,
      }))
      .find((row) => row.value != null) ?? null;
  const projectionFdRate = projectionFdEntry?.value ?? null;
  const futureSipValue = (
    monthly: number,
    annualRate: number | null,
    months: number,
  ) => {
    if (annualRate == null) return null;
    const monthlyRate = annualRate / 1200;
    return monthlyRate === 0
      ? monthly * months
      : monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  };
  const monthlyNavHistory = data.history.reduce<FundAnalysis["history"]>((rows, point) => {
    const month = point.date.slice(0, 7);
    if (rows.at(-1)?.date.slice(0, 7) === month) rows[rows.length - 1] = point;
    else rows.push(point);
    return rows;
  }, []);
  let accumulatedUnits = 0;
  const scenarioChart = monthlyNavHistory.map((point, index) => {
    accumulatedUnits += point.nav > 0 ? monthlyAmount / point.nav : 0;
    const months = index + 1;
    return { date: point.date, invested: monthlyAmount * months, fund: accumulatedUnits * point.nav, fd: futureSipValue(monthlyAmount, projectionFdRate, months) };
  });
  const scenarios = [1, 3, 5, 10].map((years) => {
    const requiredMonths = years * 12;
    const points = monthlyNavHistory.slice(-requiredMonths);
    const hasHistory = points.length >= Math.ceil(requiredMonths * 0.9);
    let units = 0;
    if (hasHistory) for (const point of points) units += point.nav > 0 ? monthlyAmount / point.nav : 0;
    const contributed = monthlyAmount * (hasHistory ? points.length : requiredMonths);
    const fund = hasHistory && points.length ? units * points.at(-1)!.nav : null;
    const fd = futureSipValue(monthlyAmount, projectionFdRate, hasHistory ? points.length : requiredMonths);
    return {
      years,
      label: `${years} year${years === 1 ? "" : "s"}`,
      contributed,
      fund,
      fd,
      difference: fund == null || fd == null ? null : fund - fd,
    };
  });
  const positives = data.positives.length
    ? data.positives
    : ["No positive signal crossed the rules used for this report."];
  const risks = data.risks.length
    ? data.risks
    : [
        "No major risk signal crossed the rules used for this report; this does not remove market risk.",
      ];
  const ai = data.ai?.status === "available" ? data.ai : null;
  const aiUnavailable = data.ai?.status === "unavailable" ? data.ai : null;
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
                  Mutual fund research
                </p>
                <h1 className="truncate text-base font-extrabold text-white sm:text-lg">
                  {data.instrument.name}
                </h1>
                <p className="text-xs font-medium text-slate-400">
                  {data.category} · {data.instrument.plan}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <p className="hidden text-right text-[11px] font-medium leading-5 text-slate-400 sm:block">
                NAV dated {new Date(data.navDate).toLocaleDateString("en-IN")}
                <br />
                Report refreshed{" "}
                {new Date(data.retrievedAt).toLocaleString("en-IN")}
              </p>
              <ThemeToggle />
            </div>
          </div>
          <nav className="hide-scrollbar mt-4 flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-white/[.055] p-1.5 sm:w-fit" aria-label="Fund analysis sections">
            {tabs.map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={`relative whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${tab === item ? "text-slate-950" : "text-slate-400 hover:bg-white/[.06] hover:text-white"}`}
              >
                {tab === item && (
                  <motion.span
                    layoutId="fund-tab"
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_8px_22px_rgba(0,0,0,.22)]"
                  />
                )}
                <span className="relative">{item}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>
      <div className="w-full max-w-none px-5 py-8 sm:px-8 sm:py-10">
        <AnimatePresence mode="wait">
          {tab === "Overview" && <BeginnerFundOverview data={data} />}
          {showLegacyOverview && tab === "Overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-7"
            >
              <section className="grid gap-8 border-b border-slate-200 pb-10 lg:grid-cols-[1fr_240px] lg:items-center">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[.18em] text-blue-600">
                    Mutual-fund assessment
                  </p>
                  <h2 className="mt-3 font-display text-4xl sm:text-6xl">
                    {data.verdict}
                  </h2>
                  <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-600">
                    {data.summary}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Badge className={ai ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}>
                      {ai ? `${ai.provider} AI + verified fund evidence` : "Historical NAV evidence"}
                    </Badge>
                    <Badge className="bg-slate-100 text-slate-600">
                      Not a guaranteed forecast
                    </Badge>
                  </div>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center">
                  <div className="relative mx-auto h-[150px] w-[150px]">
                    <GaugeChart
                      size={150}
                      gap={70}
                      progress={data.score}
                      circleWidth={10}
                      progressWidth={10}
                      trackClassName="text-slate-200"
                      progressClassName="text-blue-600"
                      className="absolute inset-0"
                    />
                    <div className="absolute inset-0 grid place-items-center">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.75 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="-mt-2 whitespace-nowrap text-4xl font-extrabold tabular-nums"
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
                </div>
              </section>
              <Panel className="p-6 sm:p-8">
                <div className="grid gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    [
                      "Latest NAV",
                      currentNav == null
                        ? "Unavailable"
                        : `₹${currentNav.toLocaleString("en-IN")}`,
                    ],
                    ["3-year annualised", fmt(data.returns.threeYear)],
                    [
                      "Largest observed fall",
                      data.maxDrawdown == null
                        ? "Unavailable"
                        : `${data.maxDrawdown.toFixed(1)}%`,
                    ],
                    [
                      "NAV volatility",
                      data.volatility == null
                        ? "Unavailable"
                        : `${data.volatility.toFixed(1)}%`,
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="lg:border-r lg:border-slate-200 lg:px-5 first:pl-0 last:border-0"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        {label}
                      </p>
                      <p className="mt-2 text-lg font-extrabold">{value}</p>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel className="overflow-hidden">
                <div className="border-b border-slate-100 p-6 sm:p-8">
                  <div className="flex items-center gap-2">
                    <Clock3 size={19} className="text-blue-600" />
                    <h3 className="text-xl font-extrabold">
                      Investment and review window
                    </h3>
                  </div>
                </div>
                {[
                  ["Current reading", data.reviewPlan.now],
                  ["Next decision window", data.reviewPlan.nextWindow],
                  [
                    "Review triggers",
                    data.reviewPlan.reviewTriggers
                      .map((item) => `• ${item}`)
                      .join("\n"),
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label as string}
                    className="grid gap-3 border-b border-slate-100 p-6 last:border-0 sm:grid-cols-[190px_1fr] sm:px-8"
                  >
                    <p className="text-xs font-extrabold uppercase tracking-wide text-slate-400">
                      {label}
                    </p>
                    <p className="whitespace-pre-line text-sm leading-7 text-slate-600">
                      {value}
                    </p>
                  </div>
                ))}
              </Panel>
              <div className="grid gap-5 lg:grid-cols-3">
                {[
                  {
                    title: "What supports it",
                    Icon: CheckCircle2,
                    color: "report-heading-positive",
                    items: positives,
                  },
                  {
                    title: "What weakens it",
                    Icon: AlertTriangle,
                    color: "report-heading-negative",
                    items: risks,
                  },
                  {
                    title: "What to watch next",
                    Icon: Eye,
                    color: "report-heading-neutral",
                    items: data.monitor,
                  },
                ].map((group) => (
                  <Panel key={group.title} className="p-6">
                    <div className={`flex items-center gap-2 ${group.color}`}>
                      <group.Icon size={18} />
                      <h3 className="font-extrabold">{group.title}</h3>
                    </div>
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
                  </Panel>
                ))}
              </div>
              <PeerPanel data={data} onSelect={onSelect} />
            </motion.div>
          )}
          {tab === "Chart" && (
            <motion.div
              key="chart"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <Panel className="p-5 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide text-blue-600">
                      Verified NAV history
                    </p>
                    <h2 className="mt-1 text-2xl font-extrabold">
                      NAV performance
                    </h2>
                  </div>
                  <RangePicker value={range} setValue={setRange} />
                </div>
                <div className="mt-8 h-[390px]">
                  <ResponsiveContainer>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient
                          id="navFill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0"
                            stopColor="var(--chart-fund)"
                            stopOpacity={0.24}
                          />
                          <stop
                            offset="1"
                            stopColor="var(--chart-fund)"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                      <XAxis
                        dataKey="date"
                        minTickGap={45}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => `₹${v}`}
                      />
                      <Tooltip
                        formatter={(v: number) => [
                          `₹${Number(v).toFixed(2)}`,
                          "NAV",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="nav"
                        stroke="var(--chart-fund)"
                        strokeWidth={2.5}
                        fill="url(#navFill)"
                        isAnimationActive
                        animationBegin={80}
                        animationDuration={3200}
                        animationEasing="ease-out"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
              <Panel className="p-5 sm:p-8">
                <div className="flex flex-col justify-between gap-6 border-b border-slate-100 pb-7 md:flex-row md:items-end">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide text-blue-700">
                      Verified SIP backtest · 1, 3, 5 and 10 years
                    </p>
                    <h3 className="mt-1 text-2xl font-extrabold">
                      What the available NAV history produced
                    </h3>
                    <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-600">
                      This uses the fund's actual monthly NAV records, not an
                      assumed future fund-return rate. The FD column is a separate
                      comparison using the current official-bank benchmark.
                    </p>
                  </div>
                  <label className="w-full shrink-0 md:w-72">
                    <span className="mb-2 block text-[10px] font-extrabold uppercase tracking-wide text-slate-600">
                      Monthly investment
                    </span>
                    <span className="flex h-12 items-center rounded-xl border border-slate-300 bg-slate-50 px-4 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
                      <span className="mr-2 font-extrabold text-slate-600">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        max="10000000"
                        step="500"
                        inputMode="numeric"
                        value={amountInput}
                        onChange={(event) => setAmountInput(event.target.value)}
                        className="min-w-0 flex-1 bg-transparent font-extrabold outline-none"
                        aria-label="Monthly investment amount"
                      />
                    </span>
                    <span className="mt-2 block text-xs font-medium text-slate-600">
                      ₹{(monthlyAmount * 12).toLocaleString("en-IN")} invested
                      per year
                    </span>
                  </label>
                </div>
                <div className="mt-7 space-y-7">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {scenarios.map((row, index) => (
                      <motion.div
                        key={row.years}
                        initial={{ opacity: 0, y: 22, scale: 0.96 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.02, margin: "80px 0px" }}
                        transition={{
                          delay: index * 0.035,
                          duration: 0.35,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        whileHover={{
                          y: -5,
                          boxShadow: "0 16px 35px rgba(15,23,42,.08)",
                        }}
                        className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
                      >
                        <p className="text-xs font-extrabold uppercase tracking-[.12em] text-slate-700">
                          Last {row.label}
                        </p>
                        <div className="mt-5 divide-y divide-slate-100 border-y border-slate-100">
                          <div className="flex items-center justify-between gap-4 py-3">
                            <span className="text-xs font-semibold text-slate-600">Total contributed</span>
                            <b className="whitespace-nowrap">₹{row.contributed.toLocaleString("en-IN")}</b>
                          </div>
                          <div className="flex items-center justify-between gap-4 py-3">
                            <span className="text-xs font-semibold text-slate-600">Historical fund value</span>
                            <b className="whitespace-nowrap text-blue-700">{row.fund == null ? "Not enough NAV history" : `₹${Math.round(row.fund).toLocaleString("en-IN")}`}</b>
                          </div>
                          <div className="flex items-center justify-between gap-4 py-3">
                            <span className="text-xs font-semibold text-slate-600">Current market-FD comparison</span>
                            <b className="whitespace-nowrap text-teal-700">{row.fd == null ? "Unavailable" : `₹${Math.round(row.fd).toLocaleString("en-IN")}`}</b>
                          </div>
                          <div className="flex items-center justify-between gap-4 py-3">
                            <span className="text-xs font-semibold text-slate-600">Fund versus FD</span>
                            <b className={`whitespace-nowrap ${row.difference == null ? "text-slate-500" : row.difference >= 0 ? "text-emerald-700" : "text-red-700"}`}>{row.difference == null ? "Not comparable" : `${row.difference >= 0 ? "+" : "−"}₹${Math.round(Math.abs(row.difference)).toLocaleString("en-IN")}`}</b>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  <motion.div
                    initial={{ opacity: 0, x: 35 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.02, margin: "100px 0px" }}
                    transition={{ duration: 0.4, delay: 0.04 }}
                    className="min-w-0 border-t border-slate-100 pt-7"
                  >
                    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                      <div><p className="text-xs font-extrabold uppercase tracking-wide text-blue-700">Historical monthly path</p><h4 className="mt-1 text-xl font-extrabold">SIP value versus money invested</h4></div>
                      <p className="text-xs text-slate-500">{monthlyNavHistory[0] ? `${new Date(monthlyNavHistory[0].date).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}–${new Date(data.navDate).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}` : "History unavailable"}</p>
                    </div>
                    <div className="h-[320px]">
                      <ResponsiveContainer>
                        <AreaChart
                          data={scenarioChart}
                          margin={{ top: 12, right: 18, left: 12, bottom: 8 }}
                        >
                          <defs>
                            <linearGradient
                              id="fundScenarioFill"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0"
                                stopColor="var(--chart-fund)"
                                stopOpacity={0.22}
                              />
                              <stop
                                offset="1"
                                stopColor="var(--chart-fund)"
                                stopOpacity={0.01}
                              />
                            </linearGradient>
                            <linearGradient
                              id="fdScenarioFill"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0"
                                stopColor="var(--chart-benchmark)"
                                stopOpacity={0.14}
                              />
                              <stop
                                offset="1"
                                stopColor="var(--chart-benchmark)"
                                stopOpacity={0.01}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                          <XAxis
                            dataKey="date"
                            minTickGap={55}
                            tickFormatter={(date) => new Date(date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" })}
                            tick={{ fontSize: 11, fill: "#30343B" }}
                          />
                          <YAxis
                            width={72}
                            domain={[0, "auto"]}
                            tickFormatter={(value) =>
                              `₹${value >= 10000000 ? `${(value / 10000000).toFixed(1)}Cr` : value >= 100000 ? `${(value / 100000).toFixed(1)}L` : `${Math.round(value / 1000)}k`}`
                            }
                            tick={{ fontSize: 11, fill: "#30343B" }}
                          />
                          <Tooltip
                            labelFormatter={(date) => new Date(String(date)).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                            formatter={(value: number, name: string) => [
                              `₹${Math.round(Number(value)).toLocaleString("en-IN")}`,
                              name,
                            ]}
                          />
                          <Legend />
                          <Area
                            type="monotone"
                            dataKey="fund"
                            name="Historical fund value"
                            stroke="var(--chart-fund)"
                            strokeWidth={3}
                            fill="url(#fundScenarioFill)"
                            activeDot={{ r: 6 }}
                            isAnimationActive
                            animationBegin={100}
                            animationDuration={3200}
                            animationEasing="ease-out"
                          />
                          <Area
                            type="monotone"
                            dataKey="fd"
                            name="Market FD estimate"
                            stroke="var(--chart-benchmark)"
                            strokeWidth={2.5}
                            fill="url(#fdScenarioFill)"
                            isAnimationActive
                            animationBegin={250}
                            animationDuration={3200}
                            animationEasing="ease-out"
                          />
                          <Line
                            type="monotone"
                            dataKey="invested"
                            name="Total invested"
                            stroke="var(--chart-invested)"
                            strokeWidth={2.5}
                            strokeDasharray="7 5"
                            dot={false}
                            isAnimationActive
                            animationBegin={400}
                            animationDuration={3000}
                            animationEasing="ease-out"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </motion.div>
                </div>
              </Panel>
            </motion.div>
          )}
          {tab === "Score" && (
            <motion.div
              key="score"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.18em] text-blue-600">
                  Transparent calculation
                </p>
                <h2 className="mt-2 font-display text-4xl sm:text-5xl">
                  What drives the score
                </h2>
              </div>
              <Panel className="divide-y divide-slate-100">
                {returnRows.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid gap-3 p-6 sm:grid-cols-[180px_150px_1fr] sm:items-center sm:px-8"
                  >
                    <p className="font-extrabold">{label} return</p>
                    <Badge
                      className={
                        value == null || value === 0
                          ? "bg-slate-100 text-slate-600"
                          : value > 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                      }
                    >
                      {fmt(value)}
                    </Badge>
                    <p className="text-sm text-slate-500">
                      Annualised from the first and last verified NAV near this
                      period; unavailable when history is too short.
                    </p>
                  </div>
                ))}
                <div className="grid gap-3 p-6 sm:grid-cols-[180px_150px_1fr] sm:items-center sm:px-8">
                  <p className="font-extrabold">Risk</p>
                  <Badge className="bg-slate-100 text-slate-700">
                    {data.volatility == null
                      ? "Unavailable"
                      : `${data.volatility.toFixed(1)}% volatility`}
                  </Badge>
                  <p className="text-sm text-slate-500">
                    The score reduces as volatility and the largest
                    peak-to-trough NAV fall increase.
                  </p>
                </div>
              </Panel>
              <p className="text-xs leading-5 text-slate-400">
                The score is a rules-based summary of available history, not a
                rating from the AMC, SEBI, Upstox or MFAPI.
              </p>
            </motion.div>
          )}
          {tab === "Analyst brief" && (
            <motion.div
              key="brief"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.18em] text-blue-600">
                  Decision brief
                </p>
                <h2 className="mt-2 font-display text-4xl sm:text-5xl">
                  Should you consider this fund?
                </h2>
              </div>
              <Panel className="p-6 sm:p-8">
                <p className="text-xs font-extrabold uppercase tracking-wide text-slate-400">
                  Current verdict
                </p>
                <h3 className="mt-3 text-3xl font-extrabold">{data.verdict}</h3>
                <p className="mt-4 max-w-4xl text-sm leading-7 text-slate-600">
                  {data.summary}
                </p>
              </Panel>
              <Panel className="overflow-hidden">
                {[
                  ["When it may suit", positives.join(" ")],
                  ["What can go wrong", risks.join(" ")],
                  ["When to reconsider", data.reviewPlan.nextWindow],
                  [
                    "How long to review",
                    `Use the ${data.returns.fiveYear != null ? "five-year" : data.returns.threeYear != null ? "three-year" : "one-year"} verified history as the current review horizon, and reassess earlier if the live risk triggers fail.`,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="grid gap-3 border-b border-slate-100 p-6 last:border-0 sm:grid-cols-[190px_1fr] sm:px-8"
                  >
                    <p className="font-extrabold">{label}</p>
                    <p className="text-sm leading-7 text-slate-600">{value}</p>
                  </div>
                ))}
              </Panel>
              <p className="text-xs leading-5 text-slate-400">
                An exact future buy date cannot be derived reliably. The report
                therefore gives a live condition and next review window instead
                of false date precision.
              </p>
            </motion.div>
          )}
          {tab === "AI usage" && (
            <motion.div
              key="ai-usage"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-600">
                  Per-request accounting
                </p>
                <h2 className="mt-2 font-display text-4xl sm:text-5xl">
                  Mutual-fund AI usage
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                  These are the exact counters returned for this fund analysis.
                  They do not include NAV, peer, allocation, news, or FD data requests.
                </p>
              </div>
              {ai ? (
                <>
                  <Panel className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                          Total for this fund request
                        </p>
                        <p className="mt-2 font-display text-5xl">
                          {ai.usage.totalTokens.toLocaleString("en-IN")}
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                          tokens · {ai.model}
                        </p>
                      </div>
                      <Badge className="bg-slate-50 text-slate-700">
                        {ai.provider} · completed {new Date(ai.generatedAt).toLocaleString("en-IN")}
                      </Badge>
                    </div>
                    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      {[
                        ["Input", ai.usage.inputTokens, "Fund evidence sent to the model"],
                        ["Cached input", ai.usage.cachedInputTokens, "Input reused from provider cache"],
                        ["Cache writes", ai.usage.cacheWriteTokens, "Input written to prompt cache"],
                        ["Output", ai.usage.outputTokens, "Visible analysis plus reasoning"],
                        ["Reasoning", ai.usage.reasoningTokens, "Included inside output tokens"],
                      ].map(([label, value, note]) => (
                        <section key={label as string} className="rounded-2xl border border-slate-200 p-4">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            {label as string}
                          </p>
                          <p className="mt-2 text-2xl font-bold tabular-nums">
                            {(value as number).toLocaleString("en-IN")}
                          </p>
                          <p className="mt-2 text-xs leading-5 text-slate-500">
                            {note as string}
                          </p>
                        </section>
                      ))}
                    </div>
                  </Panel>
                  <Panel className="p-6 sm:p-8">
                    <h3 className="text-xl font-bold">Usage is not the fund score</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Reasoning tokens show how much internal model processing was used.
                      They are already included in output tokens and do not indicate whether
                      the fund is good or bad. Use the separate long-term score for that assessment.
                    </p>
                    <p className="mt-3 text-xs font-semibold text-emerald-700">
                      Request status: successful · no provider token-limit error was returned.
                    </p>
                  </Panel>
                  <Panel className="p-6 sm:p-8">
                    <h3 className="text-xl font-bold">{ai.provider} account dashboard</h3>
                    <div className="mt-5 flex flex-wrap gap-3">
                      {ai.provider === "Groq" ? (
                        <>
                          <Button asChild variant="outline"><a href="https://console.groq.com/dashboard" target="_blank" rel="noreferrer">Usage dashboard <ExternalLink size={15} /></a></Button>
                          <Button asChild variant="outline"><a href="https://console.groq.com/settings/limits" target="_blank" rel="noreferrer">Rate limits <ExternalLink size={15} /></a></Button>
                        </>
                      ) : (
                        <>
                          <Button asChild variant="outline"><a href="https://platform.openai.com/usage" target="_blank" rel="noreferrer">Usage dashboard <ExternalLink size={15} /></a></Button>
                          <Button asChild variant="outline"><a href="https://platform.openai.com/settings/organization/limits" target="_blank" rel="noreferrer">Rate limits <ExternalLink size={15} /></a></Button>
                        </>
                      )}
                    </div>
                  </Panel>
                </>
              ) : (
                <Panel className="border-amber-200 bg-amber-50 p-6 sm:p-8">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 text-amber-700" size={20} />
                    <div>
                      <h3 className="text-xl font-bold">No successful AI fund request</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {aiUnavailable?.reason || "This fund report did not call an AI provider, so there are no token counters to show."}
                      </p>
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
            </motion.div>
          )}
          {tab === "Company & news" && (
            <motion.div
              key="company"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <Panel className="p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <Landmark size={19} className="text-blue-600" />
                  <h2 className="text-2xl font-extrabold">Fund details</h2>
                </div>
                <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["Fund house", data.fundHouse],
                    ["Category", data.category],
                    ["Plan", data.instrument.plan],
                    [
                      "Minimum purchase",
                      data.instrument.minimumPurchase == null
                        ? "Unavailable"
                        : `₹${data.instrument.minimumPurchase.toLocaleString("en-IN")}`,
                    ],
                  ].map(([l, v]) => (
                    <div key={l}>
                      <p className="text-xs text-slate-400">{l}</p>
                      <p className="mt-1 font-bold">{v}</p>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel className="p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <PieIcon size={19} className="text-blue-600" />
                  <h3 className="text-xl font-extrabold">
                    Live sector allocation
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {data.sectorAsOf
                    ? `Portfolio disclosure dated ${data.sectorAsOf}.`
                    : "Shown only when the portfolio data provider returns a dated allocation."}
                </p>
                {data.sectors.length ? (
                  <div className="mt-6 grid items-center gap-6 lg:grid-cols-[380px_1fr]">
                    <div className="h-[320px]">
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            data={data.sectors}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={70}
                            outerRadius={120}
                            paddingAngle={2}
                            isAnimationActive
                            animationBegin={100}
                            animationDuration={2400}
                            animationEasing="ease-out"
                          >
                            {data.sectors.map((_, i) => (
                              <Cell key={i} fill={COLORS[i % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(v: number) =>
                              `${Number(v).toFixed(1)}%`
                            }
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {data.sectors.map((row, i) => (
                        <div
                          key={row.name}
                          className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 text-sm"
                        >
                          <span className="flex items-center gap-2">
                            <i
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ background: COLORS[i % COLORS.length] }}
                            />
                            {row.name}
                          </span>
                          <b>{row.value.toFixed(1)}%</b>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-6 rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">
                    A verified portfolio-sector breakdown is not available for
                    this scheme right now.
                  </p>
                )}
              </Panel>
              <PeerPanel data={data} onSelect={onSelect} />
              <Panel className="p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <Newspaper size={19} className="text-blue-600" />
                  <h3 className="text-xl font-extrabold">Latest fund news</h3>
                </div>
                <div className="mt-6 divide-y divide-slate-100">
                  {data.news.length ? (
                    data.news.map((item) => (
                      <a
                        key={`${item.heading}-${item.publishedAt}`}
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-start justify-between gap-4 py-5 first:pt-0"
                      >
                        <div>
                          <h4 className="font-extrabold leading-6 group-hover:text-blue-600">
                            {item.heading}
                          </h4>
                          <p className="mt-2 text-xs text-slate-400">
                            {item.source} ·{" "}
                            {new Date(item.publishedAt).toLocaleString("en-IN")}
                          </p>
                        </div>
                        <ArrowRight
                          size={17}
                          className="shrink-0 text-slate-300"
                        />
                      </a>
                    ))
                  ) : (
                    <p className="py-5 text-sm text-slate-500">
                      No matching recent fund articles were returned. This is
                      not evidence that no material update exists.
                    </p>
                  )}
                </div>
              </Panel>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

function RangePicker({
  value,
  setValue,
}: {
  value: keyof typeof ranges;
  setValue: (value: keyof typeof ranges) => void;
}) {
  return (
    <div className="flex rounded-xl bg-slate-100 p-1">
      {Object.keys(ranges).map((item) => (
        <button
          key={item}
          onClick={() => setValue(item as keyof typeof ranges)}
          className={`rounded-lg px-3 py-2 text-xs font-bold ${value === item ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
function PeerPanel({
  data,
  onSelect,
}: {
  data: FundAnalysis;
  onSelect: (fund: FundInstrument) => void;
}) {
  return (
    <Panel className="p-6 sm:p-8">
      <div className="flex items-center gap-2">
        <WalletCards size={19} className="text-blue-600" />
        <h3 className="text-xl font-extrabold">Live category alternatives</h3>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Only schemes matched to the same live category are shown. Hover to
        compare and click to load its report.
      </p>
      {data.peers.length ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {data.peers.map((peer) => (
            <motion.button
              key={peer.schemeCode}
              whileHover={{ y: -4 }}
              onClick={() =>
                onSelect({
                  instrumentKey: peer.instrumentKey,
                  name: peer.name,
                  schemeType: data.category,
                  plan: "Direct Growth",
                  nav: peer.nav,
                  minimumPurchase: null,
                  purchaseAllowed: false,
                })
              }
              className="group relative overflow-hidden rounded-2xl border border-slate-400 bg-white p-5 text-left transition hover:border-blue-600 hover:bg-blue-50/30 dark:border-slate-600 dark:bg-slate-900 dark:hover:border-sky-400 dark:hover:bg-slate-900"
            >
              <div className="flex justify-between gap-3">
                <h4 className="line-clamp-2 font-extrabold">{peer.name}</h4>
                <ArrowRight size={17} className="shrink-0 text-slate-300" />
              </div>
              <div className="mt-5 flex justify-between gap-5">
                <div>
                  <p className="text-[10px] uppercase text-slate-400">
                    Current NAV
                  </p>
                  <b>
                    {peer.nav == null
                      ? "Unavailable"
                      : `₹${peer.nav.toFixed(2)}`}
                  </b>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase text-slate-400">
                    3Y annualised
                  </p>
                  <b>{fmt(peer.returns.threeYear)}</b>
                </div>
              </div>
              <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-4 rounded-xl bg-slate-950 p-3 text-xs text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                {peer.returns.threeYear == null ||
                data.returns.threeYear == null
                  ? "A comparable 3-year history is unavailable."
                  : `${peer.name} is ${Math.abs(peer.returns.threeYear - data.returns.threeYear).toFixed(1)} percentage points ${peer.returns.threeYear >= data.returns.threeYear ? "ahead" : "behind"} over 3 years.`}
              </div>
            </motion.button>
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">
          No same-category scheme could be matched across the live sources for
          this fund.
        </p>
      )}
    </Panel>
  );
}
