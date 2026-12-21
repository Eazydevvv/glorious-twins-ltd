import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import ServiceDirectory from "@/components/ServiceDirectory";

export const metadata: Metadata = {
  title: "All Services | Glorious Twins Ltd",
  description: "Browse NERD registration, transcripts, certificates, NYSC, UI DLC, Remita, printing and other assistance services by institution.",
};
export default function ServicesPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen">
        <Suspense fallback={<p className="mx-auto max-w-7xl px-5 py-12" role="status">Loading services…</p>}>
          <ServiceDirectory />
        </Suspense>
      </main>
    </>
  );
}
