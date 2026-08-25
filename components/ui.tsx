import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:pointer-events-none disabled:opacity-50",
  { variants: { variant: {
    default: "bg-[#30343B] px-5 py-3 text-white shadow-sm hover:bg-[#18181B] dark:border dark:border-slate-600 dark:bg-[#F7F8FA] dark:text-[#18181B] dark:hover:bg-white",
    outline: "border border-slate-200 bg-white px-5 py-3 text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800",
    ghost: "px-3 py-2 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800",
  } }, defaultVariants: { variant: "default" } }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { asChild?: boolean }
export function Button({ className, variant, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant }), className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass-panel rounded-[28px]", className)} {...props} />;
}

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("data-capsule inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold", className)} {...props} />;
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn("h-14 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-4 focus:ring-slate-200/60 dark:border-slate-700 dark:bg-slate-900", className)} {...props} />
);
Input.displayName = "Input";
