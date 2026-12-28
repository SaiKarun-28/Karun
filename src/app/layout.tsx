import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Chatbot } from "@/components/chatbot/Chatbot";
import { MotionProvider } from "@/components/motion-provider";
import "@/app/globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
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
    title: "Karun — Intelligent Personal Portfolio",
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
    <html lang="en" className={`${geist.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="relative min-h-full flex flex-col bg-radial-glow antialiased overflow-x-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-grid-pattern opacity-80"
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[70] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded"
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

