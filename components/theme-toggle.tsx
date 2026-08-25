"use client";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "./motion-primitives";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("finsight-theme") ?? localStorage.getItem("artha-theme") ?? localStorage.getItem("nivesh-theme");
    const shouldUseDark = saved === "dark" || (!saved && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", shouldUseDark);
    setDark(shouldUseDark);
  }, []);
  function toggle() {
    const next = !dark;
    document.documentElement.classList.add("theme-transition");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("finsight-theme", next ? "dark" : "light");
    setDark(next);
    window.setTimeout(() => document.documentElement.classList.remove("theme-transition"), 500);
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`relative h-10 w-[68px] rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#18181B] ${dark ? "border-slate-600 bg-[#171A20]" : "border-slate-600 bg-[#F7F8FA]"}`}
    >
      <Sun size={14} className={`absolute left-3 top-3 ${dark ? "text-slate-500" : "text-slate-700"}`} />
      <Moon size={14} className={`absolute right-3 top-3 ${dark ? "text-slate-200" : "text-slate-500"}`} />
      <motion.span
        className="absolute left-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-[#30343B] text-white ring-1 ring-slate-600 dark:bg-[#F7F8FA] dark:text-[#18181B] dark:ring-slate-600"
        animate={{ x: dark ? 28 : 0, rotate: dark ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={dark ? "moon" : "sun"} initial={{ opacity: 0, scale: .5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .5 }}>
            {dark ? <Moon size={15} /> : <Sun size={15} />}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}
