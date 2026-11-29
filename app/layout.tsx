import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Geist, Geist_Mono } from "next/font/google";
import "./styles/globals.css";
import ClientShell from "./components/layout/ClientShell";
import Footer from "./components/layout/Footer";
import { ThemeProvider } from "./components/themecontext";
import ScrollToTop from "@/app/components/scroll-top/page";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AshiCoder – Free Online Coding Platform",
  description:
    "Learn programming with free tutorials, coding challenges, projects, and interview preparation on Ashi Coder.",
     verification: {
    google: "3ulVbo4r8toSku5qum88S34iMlXtsUXGjL0RmBO9Mtk",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ScrollToTop />
        <ThemeProvider>
          <ClientShell>
            {children}
          </ClientShell>
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID!} />
        </ThemeProvider>
        <Footer />
      </body>
    </html>
  );
}