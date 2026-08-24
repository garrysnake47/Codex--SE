"use client";
import { useEffect, useState } from "react";
import type { Analysis, FundAnalysis, FundInstrument, Instrument } from "@/lib/types";
import { getDemoAnalysis } from "@/lib/demo";
import { ConnectionScreen } from "@/components/connection-screen";
import { SearchScreen } from "@/components/search-screen";
import { Dashboard } from "@/components/dashboard";
import { FundDashboard } from "@/components/fund-dashboard";
import { ThemeToggle } from "@/components/theme-toggle";
import { AnimatePresence, motion, MotionProvider, PageTransition } from "@/components/motion-primitives";

type Screen = "connect" | "search" | "loading" | "analysis" | "fund";

export default function Home() {
  const [screen, setScreen] = useState<Screen>("connect"); const [demo, setDemo] = useState(false); const [analysis, setAnalysis] = useState<Analysis | null>(null); const [fund, setFund] = useState<FundAnalysis | null>(null); const [loadingFund, setLoadingFund] = useState(false); const [error, setError] = useState("");
  useEffect(() => { fetch("/api/session").then(r => r.json()).then(b => { if (b.connected) setScreen("search"); }).catch(() => {}); }, []);
  async function select(stock: Instrument) {
    setLoadingFund(false); setScreen("loading"); setError("");
    if (demo) { setTimeout(() => { setAnalysis(getDemoAnalysis(stock)); setScreen("analysis"); }, 550); return; }
    try {
      const params = new URLSearchParams({ instrumentKey: stock.instrumentKey, name: stock.name, symbol: stock.symbol, exchange: stock.exchange });
      const r = await fetch(`/api/stocks/analyze?${params}`); const body = await r.json(); if (!r.ok) throw new Error(body.error); setAnalysis(body); setScreen("analysis");
    } catch (e) { setError((e as Error).message); setScreen("search"); }
  }
  async function selectFund(item: FundInstrument) {
    setLoadingFund(true); setScreen("loading"); setError("");
    try {
      const params = new URLSearchParams({ instrumentKey: item.instrumentKey, name: item.name, schemeType: item.schemeType, plan: item.plan, purchaseAllowed: String(item.purchaseAllowed) });
      if (item.nav != null) params.set("nav", String(item.nav)); if (item.minimumPurchase != null) params.set("minimumPurchase", String(item.minimumPurchase));
      const response = await fetch(`/api/funds/analyze?${params}`); const body = await response.json(); if (!response.ok) throw new Error(body.error);
      setFund(body); setScreen("fund");
    } catch (e) { setError((e as Error).message); setScreen("search"); }
  }
  async function disconnect() { if (!demo) await fetch("/api/session", { method: "DELETE" }); setDemo(false); setAnalysis(null); setScreen("connect"); }
  return <MotionProvider><div className="relative"><motion.div className="fixed bottom-5 right-5 z-50 rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-white" initial={{ opacity: 0, scale: .75, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: .65 }}><ThemeToggle/></motion.div>
    <AnimatePresence mode="wait" initial={false}>
      {screen === "connect" && <PageTransition key="connect"><ConnectionScreen onConnected={() => setScreen("search")} onDemo={() => { setDemo(true); setScreen("search"); }}/></PageTransition>}
      {screen === "search" && <PageTransition key="search"><SearchScreen demo={demo} onSelect={select} onFundSelect={selectFund} onDisconnect={disconnect}/>{error && <motion.div initial={{ opacity: 0, y: 20, x: "-50%" }} animate={{ opacity: 1, y: 0, x: "-50%" }} className="fixed bottom-5 left-1/2 z-50 rounded-full bg-red-700 px-5 py-3 text-sm font-bold text-white shadow-xl">{error}</motion.div>}</PageTransition>}
      {screen === "loading" && <PageTransition key="loading"><div className="grid min-h-screen place-items-center bg-[#f7f8fa]"><div className="text-center"><div className="relative mx-auto h-20 w-20"><motion.div className="absolute inset-0 rounded-full border border-blue-200" animate={{ scale: [1, 1.45], opacity: [1, 0] }} transition={{ duration: 1.5, repeat: Infinity }}/><motion.div className="absolute inset-2 rounded-full border-2 border-blue-100 border-t-blue-600" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}/><motion.div className="absolute inset-7 rounded-full bg-blue-600" animate={{ scale: [.7, 1, .7] }} transition={{ duration: 1.2, repeat: Infinity }}/></div><h2 className="mt-7 font-display text-3xl">{loadingFund ? "Building the fund report…" : "Reading the long-term signal…"}</h2><p className="mt-2 text-sm text-slate-500">{loadingFund ? "Matching NAV history, category peers, portfolio data, news and risk." : "Calculating returns, momentum, risk and moving averages."}</p></div></div></PageTransition>}
      {screen === "analysis" && analysis && <PageTransition key="analysis"><Dashboard data={analysis} onBack={() => setScreen("search")} onSelect={select}/></PageTransition>}
      {screen === "fund" && fund && <PageTransition key="fund"><FundDashboard data={fund} onBack={() => setScreen("search")} onSelect={selectFund}/></PageTransition>}
    </AnimatePresence>
  </div></MotionProvider>;
}
