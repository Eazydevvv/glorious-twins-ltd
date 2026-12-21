import "./globals.css";
import "./desk.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Glorious Twins Ltd | Academic & Digital Services",
  description: "NERD registration, transcript assistance, certificates, NYSC, DLC course materials, printing, consultancy and digital services in Ibadan, Nigeria.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
