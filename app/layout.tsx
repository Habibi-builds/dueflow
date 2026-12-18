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

export const metadata: Metadata = {
  title: "dueflow",
  description: "Business manager for Nigerian creators.",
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
