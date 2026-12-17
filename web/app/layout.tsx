import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Nav from "@/components/Nav";
import { THEME_SCRIPT } from "@/lib/theme-tokens";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "RailPulse · Dynamic Train ETA Forecasting", template: "%s · RailPulse" },
  description:
    "Machine-learning ETAs for Indian Railways trains, learned from a year of running history. Live status, what-if forecasts and the research behind them.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${mono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Nav />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pb-16">{children}</main>
        <footer className="border-t border-line text-xs text-muted">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row gap-2 justify-between">
            <span>RailPulse · SIH 26028 prototype · Academic, non-commercial project. Not affiliated with Indian Railways.</span>
            <span>Historical data: etrain.info running history · Live feed: RailRadar API (when configured)</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
