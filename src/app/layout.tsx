import type { Metadata } from "next";
import { Playfair_Display, DM_Sans, JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Chatbot } from "@/components/chatbot/Chatbot";
import { MotionProvider } from "@/components/motion-provider";
import "@/app/globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  style: "normal",
  variable: "--font-playfair",
  display: "swap",
});

const playfairDisplayItalic = Playfair_Display({
  subsets: ["latin"],
  style: "italic",
  variable: "--font-playfair-italic",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Karun",
    default: "Karun — Data Science & AI Automation",
  },
  description:
    "Professional portfolio of Karun — Data Science, Artificial Intelligence, and AI Automation. Verified projects, certificates, and an AI assistant grounded in portfolio knowledge.",
  openGraph: {
    title: "Karun — Data Science & AI Automation",
    description:
      "Data Science & AI Automation portfolio by Karun. Verified projects, certificates, and AI assistant.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Karun — Data Science & AI Automation",
    description:
      "Data Science, AI, and AI Automation portfolio with verified projects, certificates, and an AI assistant.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${playfairDisplay.variable} ${playfairDisplayItalic.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-full flex flex-col bg-background text-foreground antialiased overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[70] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-full focus-visible-ring"
        >
          Skip to main content
        </a>
        <MotionProvider>
          <Navbar />
          <main id="main-content" className="flex-1">{children}</main>
          <Footer />
          <Chatbot />
        </MotionProvider>
      </body>
    </html>
  );
}
