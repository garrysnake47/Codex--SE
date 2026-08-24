import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nivesh Lens — Long-term stock research",
  description: "Simple, transparent Indian stock analysis for long-term investors.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
