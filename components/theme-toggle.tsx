"use client";
import { Moon, Sun } from "lucide-react";
import { Button } from "./ui";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => { const saved = localStorage.getItem("nivesh-theme"); const shouldUseDark = saved === "dark" || (!saved && matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.classList.toggle("dark", shouldUseDark); setDark(shouldUseDark); }, []);
  function toggle() { const next = !dark; document.documentElement.classList.toggle("dark", next); localStorage.setItem("nivesh-theme", next ? "dark" : "light"); setDark(next); }
  return <Button variant="ghost" onClick={toggle} aria-label="Toggle theme" className="h-10 w-10 p-0">{dark ? <Sun size={18} /> : <Moon size={18} />}</Button>;
}
