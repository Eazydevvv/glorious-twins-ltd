"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Search, X, GraduationCap, BookOpen,
  Building2, Truck, Globe2, CreditCard, UsersRound, Printer,
} from "lucide-react";
import { useCatalog } from "@/lib/use-catalog";
import { liveGroups, liveGuide, type CatalogState } from "@/lib/catalog-model";
import { groups, groupDescriptions, formatNaira } from "@/lib/catalog";
import { WHATSAPP_URL } from "@/lib/business";
import { NERD_MODES, isNerdService, nerdModeLabel } from "@/lib/application-profiles";

export { groups } from "@/lib/catalog";
const icons = [GraduationCap, BookOpen, Building2, Truck, Globe2, CreditCard, UsersRound, Printer];
const shortLabels: Record<string, string> = {
  "ui-main":"UI Main Campus", "ui-pg":"Postgraduate", "ui-affiliate":"Affiliated",
  "ui-dlc":"DLC", "other-institutions":"Other schools", payments:"Payments",
  consultancy:"Consultancy", "digital-services":"Cybercafé",
};

function requestUrl(id: string, item: string, ask = false, mode = "") {
  return "/request?service=" + encodeURIComponent(id) + "&item=" + encodeURIComponent(item) + (ask ? "&ask=1" : "") + (!ask && isNerdService(item) && mode ? "&mode=" + encodeURIComponent(mode) : "");
}
function normalize(s: string) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function includesWords(source: string, words: string[]) {
  const value = normalize(source);
  return words.every(word => value.includes(word));
}
function sortItems(items: string[]) {
  // Preserve the catalogue order, except surface the most commonly sought service first.
  return [...items].sort((a, b) => Number(b.toLowerCase() === "nerd registration") - Number(a.toLowerCase() === "nerd registration"));
}
function modeFromSearch(query: string) {
  const text=normalize(query);
  if(!text.split(" ").includes("nerd")) return "";
  if(/\bpart\s*time\b/.test(text)) return "part-time";
  if(/\bfull\s*time\b/.test(text)) return "full-time";
  if(/\bdistance\s*learning\b/.test(text)) return "distance-learning";
  return "";
}
function matchesFor(catalog: CatalogState, query: string, category: string) {
  const searchText=normalize(query);
  const matchedMode=modeFromSearch(query);
  const serviceText=matchedMode?searchText.replace(/\b(?:part\s*time|full\s*time|distance\s*learning)\b/g," "):searchText;
  const words = serviceText.split(" ").filter(Boolean);
  const sections = liveGroups(catalog)
    .filter(([id]) => category === "all" || category === id)
    .map(([id, title, ...items]) => ({ id, title, items: sortItems(items), Icon: icons[groups.findIndex(g => g[0] === id)] || GraduationCap }));
  if (!words.length) return sections;
  // Prioritize the service name and institution, so NERD returns NERD registration,
  // not every activity mentioned in an institution's description.
  const direct = sections.map(g => ({ ...g, items: g.items.filter(item => includesWords(g.title + " " + item, words)) })).filter(g => g.items.length);
  if (direct.length) return direct;
  return sections.map(g => ({
    ...g,
    items: g.items.filter(item => {
      const guide = liveGuide(catalog, g.id, item);
      return includesWords([g.title, item, guide.description, ...guide.requirements, ...(guide.prices ?? []).map(p => p.label)].join(" "), words);
    }),
  })).filter(g => g.items.length);
}

type Props = { directory?: boolean; initialQuery?: string; initialCategory?: string; initialNerdMode?: string };
export default function ServiceDesk({ directory = false, initialQuery = "", initialCategory = "all", initialNerdMode = "" }: Props) {
  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState(groups.some(g => g[0] === initialCategory) ? initialCategory : "all");
  const [nerdMode, setNerdMode] = useState(()=>NERD_MODES.find(m=>m.label===nerdModeLabel(initialNerdMode))?.id ?? "");
  const { catalog, error, retry } = useCatalog();

  const activeGroups = catalog ? liveGroups(catalog) : [];
  const total = activeGroups.reduce((count, g) => count + g.length - 2, 0);
  const matches = catalog ? matchesFor(catalog, search, category) : [];
  const count = matches.reduce((sum, g) => sum + g.items.length, 0);
  const popular = ["NERD registration", "Transcript", "Certificate", "NYSC", "DLC", "Printing"];
  const nerdSearch=directory && normalize(search).split(" ").includes("nerd");
  const selectedMode=nerdMode||modeFromSearch(search);
  function clear() { setSearch(""); setCategory("all"); setNerdMode(""); }

  return (
    <section id="services" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-6 sm:py-14 lg:px-8">
      {directory ? (
        <div>
          <div className="hidden sm:block">
            <Link href="/" className="text-sm font-semibold text-teal-800 hover:underline">Home</Link>
            <span aria-hidden="true" className="mx-2 text-slate-400">/</span>
            <span className="text-sm text-slate-600">All services</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#102E3B] sm:mt-4 sm:text-4xl">All services</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Find a service, choose your institution and see its requirements and price.
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[#102E3B]">Find your service</h2>
            <p className="mt-2 text-sm text-slate-600">Search by service or browse by institution and service category.</p>
          </div>
          <Link href="/services" className="inline-flex items-center gap-2 rounded-xl bg-[#102E3B] px-5 py-3 font-semibold text-white">View all services <ArrowRight size={18}/></Link>
        </div>
      )}

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:mt-6 sm:p-5">
        {directory ? (
          <>
            <label htmlFor="service-search" className="mb-2 block text-sm font-semibold">Search services</label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-300 px-4 py-3 focus-within:ring-2 focus-within:ring-teal-700">
              <Search size={20} className="shrink-0 text-slate-500"/>
              <input id="service-search" type="search" value={search} onChange={e => {setSearch(e.target.value);setNerdMode("");}} placeholder="Try NERD, transcript, affidavit, printing…" className="min-w-0 flex-1 bg-transparent outline-none"/>
              {!!search && <button type="button" aria-label="Clear search" onClick={() => {setSearch("");setNerdMode("");}} className="shrink-0 rounded-md p-1 text-slate-600 hover:bg-slate-100"><X size={20}/></button>}
            </div>
          </>
        ) : (
          <form action="/services" method="get">
            <label htmlFor="home-service-search" className="mb-2 block text-sm font-semibold">Search services</label>
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-300 px-4 py-3 focus-within:ring-2 focus-within:ring-teal-700">
                <Search size={20} className="shrink-0 text-slate-500"/>
                <input id="home-service-search" name="q" type="search" placeholder="NERD, transcript, printing…" className="min-w-0 flex-1 bg-transparent outline-none"/>
              </div>
              <button className="w-full rounded-xl bg-[#102E3B] px-5 py-3 font-semibold text-white sm:w-auto">Search</button>
            </div>
          </form>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:mt-4 sm:gap-2">
          <span className="w-full text-xs font-semibold text-slate-600 sm:mr-1 sm:w-auto">Popular searches</span>
          {popular.map(q => directory ? (
            <button key={q} type="button" onClick={() => {setCategory("all"); setSearch(q);setNerdMode("");}}
              className={"rounded-full border px-3 py-2 text-xs font-semibold transition-colors " + (q === "NERD registration" ? "border-[#D4AF37] bg-[#F5F1E6] text-[#102E3B]" : "border-slate-200 text-teal-800 hover:bg-teal-50")}>{q}</button>
          ) : (
            <Link key={q} href={"/services?q=" + encodeURIComponent(q)} className={"rounded-full border px-3 py-2 text-xs font-semibold " + (q === "NERD registration" ? "border-[#D4AF37] bg-[#F5F1E6] text-[#102E3B]" : "border-slate-200 text-teal-800 hover:bg-teal-50")}>{q}</Link>
          ))}
        </div>
      </div>

      {!catalog ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <p role="status" className="text-slate-600">{error || "Loading current services…"}</p>
          {error && <div className="mt-4 flex flex-wrap items-center gap-4">
            <button type="button" onClick={retry} className="rounded-lg bg-[#102E3B] px-4 py-3 font-semibold text-white">Retry loading services</button>
            <a href={WHATSAPP_URL} className="font-semibold text-teal-800 underline">Contact us on WhatsApp</a>
          </div>}
        </div>
      ) : !directory ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {activeGroups.map(([id, title, ...items]) => {
            const Icon = icons[groups.findIndex(g => g[0] === id)] || GraduationCap;
            return <Link key={id} id={id} href={"/services?category=" + encodeURIComponent(id)} className="group flex min-w-0 scroll-mt-28 flex-col rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#D4AF37]">
              <span className="mb-3 flex items-center justify-between"><span className="rounded-xl bg-[#F5F1E6] p-3 text-[#A1843C]"><Icon size={22}/></span><span className="text-xs font-semibold text-slate-500">{items.length} services</span></span>
              <h3 className="font-bold text-[#102E3B]">{title}</h3>
              <p className="mt-2 flex-1 text-xs leading-5 text-slate-600">{groupDescriptions[id]}</p>
              <span className="mt-4 flex items-center gap-2 text-sm font-semibold text-teal-800">Browse services <ArrowRight size={16}/></span>
            </Link>;
          })}
        </div>
      ) : (
        <>
          {nerdSearch && <section className="mt-4 rounded-xl border border-[#D4AF37]/60 bg-white p-4 sm:p-5">
            <h2 className="text-base font-bold">NERD — choose your study mode</h2>
            <p className="mt-1 text-sm text-slate-600">Choose the way you studied, then select your institution below.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {NERD_MODES.slice(0,3).map(mode=><button type="button" key={mode.id} aria-pressed={selectedMode===mode.id} onClick={()=>setNerdMode(mode.id)} className="rounded-xl border border-teal-200 px-3 py-3 text-sm font-bold text-teal-900 aria-pressed:border-[#102E3B] aria-pressed:bg-[#102E3B] aria-pressed:text-white">{mode.label}</button>)}
              <button type="button" aria-pressed={selectedMode==="other"} onClick={()=>setNerdMode("other")} className="rounded-xl border border-teal-200 px-3 py-3 text-sm font-bold text-teal-900 aria-pressed:border-[#102E3B] aria-pressed:bg-[#102E3B] aria-pressed:text-white">Other / not sure</button>
            </div>
            {selectedMode && <p role="status" className="mt-3 text-xs font-semibold text-teal-800">Study mode selected: {nerdModeLabel(selectedMode)}. Open your institution's NERD request below.</p>}
          </section>}
          <div className="mt-4 sm:hidden">
            <label htmlFor="mobile-service-category" className="mb-2 block text-sm font-bold">Filter by institution or category</label>
            <select id="mobile-service-category" value={category} onChange={e => setCategory(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-semibold">
              <option value="all">All categories</option>
              {activeGroups.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
            </select>
          </div>
          <fieldset className="mt-6 hidden min-w-0 sm:block">
            <legend className="mb-2 text-sm font-bold text-[#102E3B]">Filter by institution or category</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={category === "all"} onClick={() => setCategory("all")} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold aria-pressed:border-[#102E3B] aria-pressed:bg-[#102E3B] aria-pressed:text-white">All categories</button>
              {activeGroups.map(([id]) => <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold aria-pressed:border-[#102E3B] aria-pressed:bg-[#102E3B] aria-pressed:text-white">{shortLabels[id] ?? id}</button>)}
            </div>
          </fieldset>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 sm:mt-6">
            <p role="status" aria-live="polite" className="font-semibold text-[#102E3B]">{count} {count === 1 ? "service" : "services"}{search.trim() || category !== "all" ? " found" : " available"}{count !== total ? " · " + total + " total" : ""}</p>
            {(search || category !== "all") && <button type="button" onClick={clear} className="rounded-lg px-2 py-2 text-sm font-semibold text-teal-800 underline">Clear filters</button>}
          </div>
          {!matches.length ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-bold">No matching service</h2>
              <p className="mt-2 text-sm text-slate-600">Try a different search or category. If you still can’t find what you need, our staff can help.</p>
              <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={clear} className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold">Show all services</button><Link href="/request?ask=1" className="rounded-lg bg-[#102E3B] px-4 py-3 text-sm font-semibold text-white">Ask our team</Link></div>
            </div>
          ) : (
            <div className="mt-4 grid items-start gap-5 lg:grid-cols-2">
              {matches.map(({id, title, Icon, items}) => (
                <article key={id} id={id} data-service-group={id} className="min-w-0 scroll-mt-28 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex items-center gap-3 border-b border-slate-200 bg-[#FCFBF8] p-4 sm:p-5">
                    <span className="shrink-0 rounded-xl bg-[#F5F1E6] p-3 text-[#A1843C]"><Icon size={22}/></span>
                    <div className="min-w-0 flex-1"><h2 className="font-bold leading-snug text-[#102E3B] sm:text-lg">{title}</h2><p className="mt-1 text-xs text-slate-500">{items.length} {items.length===1 ? "service" : "services"}</p></div>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {items.map(item => {
                      const guide = liveGuide(catalog,id,item);
                      const values = guide.prices?.flatMap(p => p.naira === null ? [] : [p.naira]) ?? [];
                      const price = guide.price !== undefined ? formatNaira(guide.price) : values.length ? "From " + formatNaira(Math.min(...values)) : null;
                      return <li key={item} data-service-item={item} className="flex flex-wrap items-center gap-2 px-4 py-3 sm:flex-nowrap sm:px-5">
                        <Link href={requestUrl(id,item,false,nerdSearch?selectedMode:"")} aria-label={item + " — " + title + ", details and request"} className="group flex min-w-0 flex-1 items-center gap-2 rounded-lg py-2 pr-1 hover:text-teal-800">
                          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-snug">{item}</span>{price && <span className="mt-1 block text-xs font-medium text-teal-800">{price} · indicative</span>}{id === "ui-dlc" && item === "Course materials" && <span className="mt-1 block text-xs text-teal-800">Nationwide delivery</span>}</span>
                          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-800">Request <ArrowUpRight size={15}/></span>
                        </Link>
                        <Link href={requestUrl(id,item,true)} aria-label={"Enquire about " + item + " — " + title} className="shrink-0 rounded-lg border border-teal-200 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50">Enquire</Link>
                      </li>;
                    })}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
