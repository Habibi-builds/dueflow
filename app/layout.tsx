import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import MobileHeader from "@/components/ui/MobileHeader";
import NewDealSheet from "@/components/ui/NewDealSheet";
import SearchSheet from "@/components/ui/SearchSheet";
import TabBar from "@/components/ui/TabBar";
import { UIProvider } from "@/components/ui/UIProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F7F7F8" };

const TITLE = "Dueflow · AI business manager for creators";
const DESCRIPTION =
  "Paste a brand's WhatsApp or email offer, in English or Pidgin. Dueflow flags the risky lines, drafts your reply, makes the invoice and chases late payments.";

export const metadata: Metadata = {
  // Absolute URLs for link previews (WhatsApp, X). Set NEXT_PUBLIC_SITE_URL to override.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://dueflow-coral.vercel.app"),
  title: { default: TITLE, template: "%s · Dueflow" },
  description: DESCRIPTION,
  applicationName: "Dueflow",
  openGraph: {
    type: "website",
    siteName: "Dueflow",
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Dueflow home: what you're owed, money paid in, deals that need attention" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans">
        <UIProvider>
          <Sidebar />
          <MobileHeader />
          <main className="min-h-screen pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-0 md:pl-[220px]">{children}</main>
          <TabBar />
          <NewDealSheet />
          <SearchSheet />
        </UIProvider>
      </body>
    </html>
  );
}
