"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, MotionConfig, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

export { AnimatePresence, motion };

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 240, damping: 24 }}>{children}</MotionConfig>;
}

export function PageTransition({ children, className }: { children: React.ReactNode; className?: string }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 12, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -8, filter: "blur(6px)" }} transition={{ duration: .4, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

export function AnimatedGroup({ children, className, delay = 0, stagger = .07, inView = false }: { children: React.ReactNode; className?: string; delay?: number; stagger?: number; inView?: boolean }) {
  const state = inView ? { whileInView: "show", viewport: { once: true, margin: "-60px" } } : { animate: "show" };
  return <motion.div className={className} initial="hidden" variants={{ hidden: {}, show: { transition: { delayChildren: delay, staggerChildren: stagger } } }} {...state}>
    {Array.isArray(children) ? children.map((child, i) => <motion.div key={i} variants={{ hidden: { opacity: 0, y: 18, scale: .98 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: .45, ease: [0.22, 1, 0.36, 1] } } }}>{child}</motion.div>) : <motion.div variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}>{children}</motion.div>}
  </motion.div>;
}

export function TextReveal({ children, className }: { children: string; className?: string }) {
  return <motion.span className={cn("inline-flex flex-wrap", className)} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: .045 } } }}>
    {children.split(" ").map((word, i) => <span className="overflow-hidden pb-[.08em]" key={`${word}-${i}`}><motion.span className="inline-block" variants={{ hidden: { y: "110%", opacity: 0 }, show: { y: 0, opacity: 1, transition: { duration: .55, ease: [0.22, 1, 0.36, 1] } } }}>{word}{i < children.split(" ").length - 1 ? "\u00a0" : ""}</motion.span></span>)}
  </motion.span>;
}

export function AnimatedNumber({ value, decimals = 0, className }: { value: number; decimals?: number; className?: string }) {
  const raw = useMotionValue(0);
  const spring = useSpring(raw, { stiffness: 75, damping: 22 });
  const display = useTransform(spring, latest => latest.toFixed(decimals));
  useEffect(() => { raw.set(value); }, [raw, value]);
  return <motion.span className={className}>{display}</motion.span>;
}

export function Lift({ children, className }: { children: React.ReactNode; className?: string }) {
  return <motion.div className={className} whileHover={{ y: -5, scale: 1.008 }} transition={{ type: "spring", stiffness: 320, damping: 24 }}>{children}</motion.div>;
}

export function AmbientOrbs({ dark = false }: { dark?: boolean }) {
  return <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <motion.div className={cn("absolute -right-24 -top-24 h-80 w-80 rounded-full blur-3xl", dark ? "bg-violet-500/20" : "bg-violet-300/25")} animate={{ x: [0, -35, 12, 0], y: [0, 28, -12, 0], scale: [1, 1.12, .96, 1] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}/>
    <motion.div className={cn("absolute -bottom-40 -left-28 h-96 w-96 rounded-full blur-3xl", dark ? "bg-amber-300/10" : "bg-amber-300/20")} animate={{ x: [0, 45, 0], y: [0, -28, 0], scale: [1, .92, 1] }} transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}/>
  </div>;
}

export function ShimmerLine({ className }: { className?: string }) {
  return <div className={cn("relative h-px overflow-hidden bg-black/5 dark:bg-white/5", className)}><motion.div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" animate={{ x: ["-120%", "420%"] }} transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", repeatDelay: 1.2 }}/></div>;
}
