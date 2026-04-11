import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/app-context";
import { GlobalOverlays } from "@/components/global-overlays";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PathFinder",
  description: "Scholarship management platform MVP",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#FAFAFA] text-zinc-900">
        <AppProvider>
          {children}
          <GlobalOverlays />
        </AppProvider>
      </body>
    </html>
  );
}
