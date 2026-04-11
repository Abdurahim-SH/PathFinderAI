import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/app-context";
import { GlobalOverlays } from "@/components/global-overlays";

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
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[var(--background)] text-[var(--text-primary)]">
        <AppProvider>
          {children}
          <GlobalOverlays />
        </AppProvider>
      </body>
    </html>
  );
}
