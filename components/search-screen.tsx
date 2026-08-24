"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Search,
  Sparkles,
  TrendingUp,
  WalletCards,
  X,
} from "lucide-react";
import type { FundInstrument, Instrument } from "@/lib/types";
import { demoInstruments } from "@/lib/demo";
import { Badge, Button, Input } from "./ui";
import { AnimatePresence, motion, TextReveal } from "./motion-primitives";
import { LightLines } from "./ui/light-lines";

type Asset = "Stocks" | "Mutual funds";
type TrendingStock = Instrument & { price?: number; changePct?: number | null };

export function SearchScreen({
  demo,
  onSelect,
  onFundSelect,
  onDisconnect,
}: {
  demo: boolean;
  onSelect: (stock: Instrument) => void;
  onFundSelect: (fund: FundInstrument) => void;
  onDisconnect: () => void;
}) {
  const [asset, setAsset] = useState<Asset>("Stocks");
  const [query, setQuery] = useState("");
  const [stocks, setStocks] = useState<Instrument[]>([]);
  const [funds, setFunds] = useState<FundInstrument[]>([]);
  const [trendingStocks, setTrendingStocks] = useState<TrendingStock[]>([]);
  const [trendingFunds, setTrendingFunds] = useState<FundInstrument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (demo) setTrendingStocks(demoInstruments);
    else
      fetch("/api/discover")
        .then((r) => r.json())
        .then((body) => setTrendingStocks(body.results ?? []))
        .catch(() => setTrendingStocks([]));
    fetch("/api/funds")
      .then((r) => r.json())
      .then((body) => setTrendingFunds(body.results ?? []))
      .catch(() => setTrendingFunds([]));
  }, [demo]);
  useEffect(() => {
    setError("");
    if (query.trim().length < 2) {
      setStocks([]);
      setFunds([]);
      return;
    }
    if (demo && asset === "Stocks") {
      setStocks(
        demoInstruments.filter((s) =>
          `${s.name} ${s.symbol}`.toLowerCase().includes(query.toLowerCase()),
        ),
      );
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const endpoint =
          asset === "Stocks"
            ? `/api/stocks/search?q=${encodeURIComponent(query)}`
            : `/api/funds?q=${encodeURIComponent(query)}`;
        const response = await fetch(endpoint, { signal: controller.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        if (asset === "Stocks") setStocks(body.results ?? []);
        else setFunds(body.results ?? []);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, asset, demo]);
  const showResults = query.trim().length >= 2;
  return (
    <main className="app-surface relative min-h-screen overflow-hidden bg-[#f7f8fa] px-5 py-6 text-slate-950 sm:px-8">
      <LightLines
        gradientFrom="#f7f8fa"
        gradientTo="#f7f8fa"
        lightColor="#2563eb"
        lineColor="#2563eb"
        linesOpacity={0.02}
        lightsOpacity={0.12}
        speedMultiplier={0.25}
        className="pointer-events-none opacity-60 dark:opacity-10"
      />
      <motion.nav
        className="relative mx-auto flex max-w-6xl items-center justify-between"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-3 text-sm font-extrabold tracking-[.12em]">
          <motion.span
            className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-white"
            initial={{ rotate: -18, scale: 0.7 }}
            animate={{ rotate: 0, scale: 1 }}
          >
            न
          </motion.span>
          NIVESH LENS
        </div>
        <Button
          variant="ghost"
          onClick={onDisconnect}
          className="text-xs text-slate-500"
        >
          <X size={15} />
          {demo ? "Exit demo" : "Disconnect"}
        </Button>
      </motion.nav>
      <section className="relative mx-auto max-w-5xl py-16 text-center sm:py-24">
        <Badge className="mx-auto mb-5 border border-blue-100 bg-blue-50 text-blue-700">
          <span className="mr-2 h-2 w-2 rounded-full bg-blue-600" />
          {demo ? "Demo data active" : "Live market data connected"}
        </Badge>
        <h1 className="font-display text-5xl font-medium leading-tight sm:text-7xl">
          <TextReveal>Choose an investment to study.</TextReveal>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-sm leading-6 text-slate-500">
          Search Indian stocks or mutual funds from one place. Stock reports
          combine live price history, company fundamentals, news and ownership
          data.
        </p>
        <div className="mx-auto mt-9 flex w-fit rounded-xl bg-slate-100 p-1">
          {(["Stocks", "Mutual funds"] as Asset[]).map((item) => (
            <button
              key={item}
              onClick={() => {
                setAsset(item);
                setQuery("");
              }}
              className={`relative rounded-lg px-5 py-2.5 text-sm font-extrabold ${asset === item ? "text-slate-950" : "text-slate-500"}`}
            >
              {asset === item && (
                <motion.span
                  layoutId="asset-tab"
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}
              <span className="relative">{item}</span>
            </button>
          ))}
        </div>
        <div className="relative mx-auto mt-5 max-w-3xl text-left">
          <Search
            className="absolute left-5 top-[25px] z-10 text-slate-400"
            size={21}
          />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              asset === "Stocks"
                ? "Search a company or stock symbol…"
                : "Search a mutual-fund scheme…"
            }
            className="h-[72px] rounded-2xl bg-white pl-14 pr-14 text-lg text-slate-950 shadow-[0_16px_50px_rgba(15,23,42,.08)] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          {loading && (
            <span className="absolute right-5 top-6 h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          )}
          <AnimatePresence>
            {showResults && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="absolute left-0 right-0 top-[78px] z-20 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                {error ? (
                  <div className="p-5 text-sm font-semibold text-red-600">
                    {error}
                  </div>
                ) : asset === "Stocks" ? (
                  stocks.length ? (
                    stocks.map((stock) => (
                      <StockRow
                        key={stock.instrumentKey}
                        stock={stock}
                        onClick={() => onSelect(stock)}
                      />
                    ))
                  ) : (
                    !loading && <Empty label="No matching stocks found." />
                  )
                ) : funds.length ? (
                  funds.map((fund) => (
                    <FundRow
                      key={fund.instrumentKey}
                      fund={fund}
                      onClick={() => onFundSelect(fund)}
                    />
                  ))
                ) : (
                  !loading && <Empty label="No matching mutual funds found." />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {!showResults && (
          <div className="mt-20 grid gap-10 text-left lg:grid-cols-2">
            <Discovery
              title="Trending stocks"
              subtitle="Live Upstox-ranked MTF-eligible shares"
              icon={TrendingUp}
            >
              {trendingStocks.length ? (
                trendingStocks.map((stock) => (
                  <StockRow
                    key={stock.instrumentKey}
                    stock={stock}
                    onClick={() => onSelect(stock)}
                  />
                ))
              ) : (
                <Empty label="Live stock ranking is unavailable right now." />
              )}
            </Discovery>
            <Discovery
              title="Trending mutual funds"
              subtitle="Live direct-growth schemes with the lowest starting amount"
              icon={WalletCards}
            >
              {trendingFunds.length ? (
                trendingFunds.map((fund) => (
                  <FundRow
                    key={fund.instrumentKey}
                    fund={fund}
                    onClick={() => onFundSelect(fund)}
                  />
                ))
              ) : (
                <Empty label="Live mutual-fund discovery is unavailable right now." />
              )}
            </Discovery>
          </div>
        )}
        <div className="mt-14 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Sparkles size={14} />
          Live evidence where available. No invented scores.
        </div>
      </section>
    </main>
  );
}

function Discovery({
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20, scale: 0.995, filter: "blur(2px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.02, margin: "100px 0px" }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center gap-3">
        <motion.span
          whileHover={{ rotate: -8, scale: 1.08 }}
          className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"
        >
          <Icon size={18} />
        </motion.span>
        <div>
          <h2 className="font-display text-2xl">{title}</h2>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
      </div>
      <div className="mt-5 divide-y divide-slate-100 rounded-3xl border border-slate-200 bg-white px-3">
        {children}
      </div>
    </motion.section>
  );
}
function StockRow({
  stock,
  onClick,
}: {
  stock: TrendingStock;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-xl p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
        <Building2 size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-sm">{stock.name}</b>
        <span className="text-xs text-slate-400">
          {stock.symbol} · {stock.exchange}
        </span>
      </span>
      {stock.price != null && (
        <span className="text-right">
          <b className="block text-sm">
            ₹{stock.price.toLocaleString("en-IN")}
          </b>
          {stock.changePct != null && (
            <small
              className={
                stock.changePct >= 0 ? "text-emerald-600" : "text-red-600"
              }
            >
              {stock.changePct >= 0 ? "+" : ""}
              {stock.changePct.toFixed(1)}%
            </small>
          )}
        </span>
      )}
      <ArrowRight
        size={16}
        className="text-slate-300 group-hover:translate-x-1 group-hover:text-blue-600"
      />
    </button>
  );
}
function FundRow({
  fund,
  onClick,
}: {
  fund: FundInstrument;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-xl p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
        <WalletCards size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-sm">{fund.name}</b>
        <span className="text-xs text-slate-400">
          {fund.schemeType} · {fund.plan}
        </span>
      </span>
      {fund.nav != null && (
        <span className="shrink-0 text-right">
          <small className="block text-slate-400">NAV</small>
          <b className="text-sm">₹{fund.nav.toLocaleString("en-IN")}</b>
        </span>
      )}
      <ArrowRight
        size={16}
        className="text-slate-300 group-hover:translate-x-1 group-hover:text-blue-600"
      />
    </button>
  );
}
function Empty({ label }: { label: string }) {
  return <p className="p-5 text-center text-sm text-slate-400">{label}</p>;
}
