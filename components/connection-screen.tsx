"use client";
import { useRef, useState } from "react";
import { ArrowRight, BarChart3, Check, Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { Button, Input } from "./ui";
import { AnimatedGroup, motion, TextReveal } from "./motion-primitives";
import { LightLines } from "./ui/light-lines";
import { ThemeToggle } from "./theme-toggle";
import { BrandMark } from "./brand-mark";

export function ConnectionScreen({ onConnected, onDemo }: { onConnected: () => void; onDemo: () => void }) {
  const tokenInput = useRef<HTMLInputElement>(null);
  const [token, setToken] = useState(""); const [visible, setVisible] = useState(false); const [loading, setLoading] = useState(false); const [error, setError] = useState("");
  async function connect(event?: React.FormEvent) {
    event?.preventDefault(); const currentToken = (tokenInput.current?.value || token).trim();
    if (!currentToken) { setError("Paste your Upstox access token first."); tokenInput.current?.focus(); return; }
    setLoading(true); setError("");
    try { const response = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: currentToken }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error); if (tokenInput.current) tokenInput.current.value = ""; setToken(""); onConnected(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not connect."); } finally { setLoading(false); }
  }
  return <main className="app-surface relative min-h-screen overflow-hidden bg-[#F7F8FA] text-[#18181B]">
    <LightLines gradientFrom="#F7F8FA" gradientTo="#F7F8FA" lightColor="#9AA0AA" lineColor="#9AA0AA" linesOpacity={.012} lightsOpacity={.06} speedMultiplier={.22} className="pointer-events-none opacity-30 dark:opacity-[.06]"/>
    <motion.nav className="relative border-b border-[#30343B] bg-[#18181B] text-[#F7F8FA]" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex w-full max-w-none items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3"><motion.div initial={{ scale: .85 }} animate={{ scale: 1 }} transition={{ delay: .2 }}><BrandMark/></motion.div><div><div className="text-sm font-semibold tracking-[-.01em]">FinSight</div><div className="hidden text-xs font-normal text-slate-400 sm:block">Investment research</div></div></div>
        <div className="flex items-center gap-5"><span className="hidden text-xs font-normal text-slate-300 sm:block">Indian market research</span><ThemeToggle/></div>
      </div>
    </motion.nav>
    <div className="relative grid min-h-[calc(100vh-73px)] w-full max-w-none gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(380px,.72fr)] lg:items-center lg:gap-20 lg:py-16">
      <section className="relative">
        <motion.div className="mb-6 text-sm font-medium text-slate-500" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .2 }}>Clear, evidence-based investing</motion.div>
        <h1 className="max-w-4xl font-display text-[clamp(2.75rem,5vw,5.5rem)] font-semibold leading-[1.02] tracking-[-.04em]"><TextReveal>See the signal. Study the business.</TextReveal></h1>
        <motion.p className="mt-7 max-w-2xl text-base font-normal leading-7 text-slate-600 sm:text-lg" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .65 }}>A focused workspace for Indian equities—price evidence, business quality and risk without the market noise.</motion.p>
        <AnimatedGroup className="mt-10 grid max-w-2xl gap-3 sm:grid-cols-3" delay={.75} stagger={.1}>{[[BarChart3,"Five-year evidence"],[Check,"Transparent logic"],[ShieldCheck,"Research only"]].map(([Icon,label]) => { const C = Icon as typeof BarChart3; return <div key={label as string} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-900"><C size={18} className="text-slate-500"/><span>{label as string}</span></div>; })}</AnimatedGroup>
      </section>
      <motion.section className="editorial-panel relative p-6 sm:p-8" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .25, duration: .45 }}>
        <div className="mb-7 flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">Secure connection</p><h2 className="mt-1 text-2xl font-semibold tracking-[-.025em]">Connect market data</h2></div><span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><LockKeyhole size={19}/></span></div>
        <p className="text-sm font-bold leading-6 text-slate-500">Use a daily access token or one-year Analytics Token. It remains in this server session.</p>
        <form onSubmit={connect} className="mt-7"><label className="mb-2 block text-sm font-medium" htmlFor="token">Access or Analytics Token</label><div className="relative"><Input ref={tokenInput} id="token" name="upstox-token" autoComplete="off" type={visible ? "text" : "password"} onInput={e => setToken(e.currentTarget.value)} placeholder="Paste your token" className="pr-14"/><button type="button" onClick={() => setVisible(!visible)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-label={visible ? "Hide token" : "Show token"}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>{error && <div className="mt-3 rounded-xl bg-slate-900 p-3 text-sm font-medium text-white">{error}</div>}<Button type="submit" disabled={loading} className="mt-4 h-14 w-full rounded-xl">{loading ? "Validating securely…" : <>Connect Upstox <ArrowRight size={17}/></>}</Button></form>
        <div className="my-5 flex items-center gap-3 text-xs font-normal text-slate-400"><span className="h-px flex-1 bg-slate-200 dark:bg-slate-700"/>or<span className="h-px flex-1 bg-slate-200 dark:bg-slate-700"/></div>
        <Button variant="outline" onClick={onDemo} className="w-full rounded-xl"><Sparkles size={16}/>Explore with demo data</Button>
        <div className="mt-7 flex items-start gap-3 border-t border-slate-200 pt-5 text-xs font-normal leading-5 text-slate-500 dark:border-slate-700"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-slate-500"/><span><b className="block text-slate-700">Private by design</b>Your token is never displayed or written to application logs.</span></div>
      </motion.section>
    </div>
  </main>;
}
