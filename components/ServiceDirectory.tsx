"use client";
import { useSearchParams } from "next/navigation";
import ServiceDesk from "@/components/ServiceDesk";
export default function ServiceDirectory() {
  const params = useSearchParams();
  return <ServiceDesk key={params.toString()} directory initialQuery={(params.get("q") ?? "").slice(0, 120)} initialCategory={params.get("category") ?? "all"} initialNerdMode={params.get("mode") ?? ""} />;
}
