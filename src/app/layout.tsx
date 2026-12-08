import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Geist, IM_Fell_English, IM_Fell_DW_Pica } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/Toast";
import { DEFAULT_THEME, THEME_COOKIE, isTheme } from "@/lib/constants";

// Modern theme
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
// Traditional theme: IM Fell English for headings, its Pica cut for text.
const fellEnglish = IM_Fell_English({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-fell",
});
const fellPica = IM_Fell_DW_Pica({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-pica",
});

export const metadata: Metadata = {
  title: {
    default: "CineJournal — Your Personal Film Diary",
    template: "%s | CineJournal",
  },
  description: "Track what you watch, how it made you feel, and relive every film you love.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5efe2" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0f" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The theme is rendered on the server from a cookie, so there's no flash on load.
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(saved) ? saved : DEFAULT_THEME;

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${geist.variable} ${fellEnglish.variable} ${fellPica.variable}`}
    >
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ThemeProvider initialTheme={theme}>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
