"use client";
import { useMemo, useState } from "react";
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
  Newspaper,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { Analysis, FactorLabel, Instrument, PeerStock } from "@/lib/types";
import { Badge, Button } from "./ui";
import { compact, money, pct } from "@/lib/utils";
import { AnimatePresence, motion } from "./motion-primitives";
import GaugeChart from "./animata/graphs/gauge-chart";

type Tab = "Overview" | "Chart" | "Score" | "Analyst brief" | "Company & news";
const tabs: Tab[] = [
  "Overview",
  "Chart",
  "Score",
  "Analyst brief",
  "Company & news",
];
const periods = {
  "1M": 31,
  "6M": 183,
  "1Y": 366,
  "3Y": 1096,
  "5Y": 1830,
} as const;
const tone: Record<FactorLabel, string> = {
  Strong: "bg-emerald-50 text-emerald-700",
  Good: "bg-blue-50 text-blue-700",
  Neutral: "bg-amber-50 text-amber-700",
  Weak: "bg-orange-50 text-orange-700",
  "High Risk": "bg-red-50 text-red-700",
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
    className={`rounded-3xl border border-slate-200 bg-white ${className}`}
  >
    {children}
  </motion.section>
);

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
  const decisionTone =
    data.decision.tone === "positive"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100"
      : data.decision.tone === "negative"
        ? "border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-100"
        : data.decision.tone === "caution"
          ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
          : "border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";
  const brief = data.analystBrief;
  const plainChange = (value: number | null) =>
    value == null
      ? "could not be verified"
      : value > 0.05
        ? `increased by ${value.toFixed(2)} percentage points since the previous report`
        : value < -0.05
          ? `decreased by ${Math.abs(value).toFixed(2)} percentage points since the previous report`
          : "was broadly unchanged since the previous report";

  return (
    <main className="app-surface min-h-screen bg-[#f7f8fa] text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-5 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="ghost"
                onClick={onBack}
                className="h-10 w-10 shrink-0 p-0"
              >
                <ArrowLeft size={18} />
              </Button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-extrabold">
                  {data.instrument.name}
                </h1>
                <p className="text-xs text-slate-500">
                  {data.instrument.symbol} · {data.instrument.exchange}
                </p>
              </div>
            </div>
            <div className="hidden text-right text-xs text-slate-400 sm:block">
              Updated {new Date(data.retrievedAt).toLocaleString("en-IN")}
              {data.isDemo && (
                <Badge className="ml-3 bg-amber-50 text-amber-700">Demo</Badge>
              )}
            </div>
          </div>
          <nav
            className="mt-6 flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 sm:w-fit"
            aria-label="Analysis sections"
          >
            {tabs.map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={`relative whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition ${tab === item ? "text-slate-950" : "text-slate-500 hover:text-slate-800"}`}
              >
                {tab === item && (
                  <motion.span
                    layoutId="active-analysis-tab"
                    className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{item}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <AnimatePresence mode="wait">
          {tab === "Overview" && (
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
              <motion.section
                className={`rounded-3xl border p-6 sm:p-8 ${decisionTone}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[.15em] opacity-60">
                      Research decision
                    </p>
                    <h3 className="mt-2 text-2xl font-extrabold">
                      {data.decision.label}
                    </h3>
                    <p className="mt-2 max-w-3xl text-sm leading-6 opacity-75">
                      {data.decision.rationale}
                    </p>
                  </div>
                  <Badge className="bg-white/70 text-current dark:bg-white/10">
                    Score {data.score}/100
                  </Badge>
                </div>
              </motion.section>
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
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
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
              <Panel className="overflow-hidden">
                <div className="border-b border-slate-100 p-6 sm:p-8">
                  <div className="flex items-center gap-2">
                    <Clock3 size={19} className="text-blue-600" />
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                        Practical plan from the live data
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
                    color: "text-emerald-700",
                    items: data.positives,
                  },
                  {
                    title: "What weakens it",
                    icon: AlertTriangle,
                    color: "text-orange-700",
                    items: data.risks,
                  },
                  {
                    title: "What to watch next",
                    icon: Eye,
                    color: "text-blue-700",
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
                    <p className="mt-1 text-lg font-extrabold">
                      {money(periodStart)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Current price
                    </p>
                    <p className="mt-1 text-lg font-extrabold">
                      {money(periodEnd)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Change in {period}
                    </p>
                    <p
                      className={`mt-1 text-lg font-extrabold ${periodChange >= 0 ? "text-emerald-700" : "text-red-600"}`}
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
                    <p className="mt-1 text-sm font-extrabold">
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
                            stopColor="#2563eb"
                            stopOpacity={0.18}
                          />
                          <stop
                            offset="100%"
                            stopColor="#2563eb"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#e7eaf0" />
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
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 12px 30px rgba(15,23,42,.1)",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="close"
                        stroke="#2563eb"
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
                        stroke="#7c3aed"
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
                        stroke="#d97706"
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
                  <span className="text-blue-600">— Price</span>
                  <span className="text-violet-600">— 50-day average</span>
                  <span className="text-amber-600">— 200-day average</span>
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
                      <CartesianGrid vertical={false} stroke="#e7eaf0" />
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
                          border: "1px solid #e2e8f0",
                        }}
                      />
                      <Bar
                        dataKey="volume"
                        fill="#60a5fa"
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
                      <span className="text-sm text-slate-500">{label}</span>
                      <b
                        className={
                          value != null && value < 0
                            ? "text-red-600"
                            : "text-emerald-700"
                        }
                      >
                        {pct(value)}
                      </b>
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
                    <Badge
                      className={`w-24 justify-center text-center ${tone[f.label]}`}
                    >
                      {f.label}
                    </Badge>
                    <div className="col-span-2 md:col-span-1">
                      <p className="text-sm leading-6 text-slate-500">
                        {f.explanation}
                      </p>
                      <div className="mt-3 h-1.5 rounded-full bg-slate-100">
                        <motion.div
                          className="h-full rounded-full bg-blue-600"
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
                  <h3 className="text-lg font-extrabold text-emerald-700">
                    Is the business growing well?
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    {brief.salesCagr == null
                      ? "The available filing did not contain enough comparable years to measure sales growth reliably."
                      : `Sales grew by about ${brief.salesCagr.toFixed(1)}% per year across ${brief.salesYears} years. ${brief.salesCagr >= 10 ? "That is a healthy pace for this screen." : "That is below the growth pace this screen looks for."}`}{" "}
                    {brief.opmLatest == null
                      ? "Profit margin history was not complete."
                      : `The company currently keeps about ₹${brief.opmLatest.toFixed(1)} as operating profit from every ₹100 of sales, and that margin is ${brief.opmTrend}.`}
                  </p>
                </Panel>
                <Panel className="p-6 sm:p-8">
                  <h3 className="text-lg font-extrabold text-blue-700">
                    Does profit turn into real cash?
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    {brief.cashConversion == null
                      ? "The source did not provide enough matching cash-flow and profit history to confirm this."
                      : brief.cashConversion >= 0.9
                        ? `Yes. The company generated ₹${compact(Math.abs(brief.operatingCashFlow ?? 0))} Cr from operations against ₹${compact(Math.abs(brief.netProfit ?? 0))} Cr of reported profit.`
                        : `Not fully. It generated ₹${compact(Math.abs(brief.operatingCashFlow ?? 0))} Cr from operations against ₹${compact(Math.abs(brief.netProfit ?? 0))} Cr of reported profit, so the gap needs watching.`}
                  </p>
                </Panel>
                <Panel className="p-6 sm:p-8">
                  <h3 className="text-lg font-extrabold text-red-700">
                    Are debt or promoter actions a concern?
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-slate-600">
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
                  <h3 className="text-lg font-extrabold text-violet-700">
                    What are large investors doing?
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-slate-600">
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
                                      ? "bg-slate-100 text-slate-600"
                                      : favourable
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-amber-50 text-amber-700"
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
      className="group relative overflow-hidden rounded-2xl border border-slate-200 p-5 text-left transition hover:border-blue-300 hover:shadow-lg"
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
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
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
