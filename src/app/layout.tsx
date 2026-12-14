import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter, VT323 } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";

// Marquee lettering for headings and numbers, Inter for everything else.
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-bebas" });
const vt323 = VT323({ subsets: ["latin"], weight: "400", variable: "--font-vt323" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "CineJournal — Log films, build watchlists, relive your year in cinema",
    template: "%s | CineJournal",
  },
  description:
    "Log every film you watch, keep a watchlist, see where to stream it, and get a year-in-review of your cinema life.",
};

export const viewport: Viewport = {
  themeColor: "#0b0a17",
  colorScheme: "dark",
};

// Applies the saved theme before first paint so there is no flash of the default look.
const THEME_SCRIPT = `try{var t=localStorage.getItem("cj-theme");if(t==="noir"||t==="vhs")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bebas.variable} ${inter.variable} ${vt323.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
