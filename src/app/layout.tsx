import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/context/app-context";
import { GlobalOverlays } from "@/components/global-overlays";

export const metadata: Metadata = {
  title: "PathFinder",
  description: "Scholarship management platform MVP",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full overflow-x-hidden antialiased">
      <body className="min-h-full overflow-x-hidden bg-[var(--background)] text-[var(--text-primary)]">
        <AppProvider>
          {children}
          <GlobalOverlays />
        </AppProvider>
      </body>
    </html>
  );
}
