import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#4B5563] bg-[#30343B]",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none">
        <circle cx="17" cy="17" r="10" stroke="#F7F8FA" strokeWidth="2.4" />
        <path d="M24.5 24.5 32 32" stroke="#4B5563" strokeWidth="3" strokeLinecap="round" />
        <path d="m11.5 19.5 3.7-3.7 3.1 2.8 5.1-5.5" stroke="#4B5563" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20.5 13.1h2.9V16" stroke="#4B5563" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
