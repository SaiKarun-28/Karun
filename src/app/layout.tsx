import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Chatbot } from "@/components/chatbot/Chatbot";
import { MotionProvider } from "@/components/motion-provider";
import "@/app/globals.css";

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
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded"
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

