"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useCatalog } from "@/lib/use-catalog";
import { liveGroups, liveGuide } from "@/lib/catalog-model";
import { WHATSAPP_URL } from "@/lib/business";
import {
  ChevronDown,
  ArrowUpRight,
  Search,
  GraduationCap,
  BookOpen,
  Building2,
  Truck,
  Globe2,
  CreditCard,
  UsersRound,
  Printer,
} from "lucide-react";
import {
  groups,
  groupDescriptions,
  resolveGroup,
  isUiGroup,
  formatNaira,
} from "@/lib/catalog";
export { groups } from "@/lib/catalog";

const icons = [
  GraduationCap,
  BookOpen,
  Building2,
  Truck,
  Globe2,
  CreditCard,
  UsersRound,
  Printer,
];
export default function ServiceDesk() {
  const [open, setOpen] = useState("");
  const [search, setSearch] = useState("");
  const { catalog, error, retry } = useCatalog();
  useEffect(() => {
    const jump = () => {
      const id = window.location.hash.slice(1);
      if (
        groups.some((g) => g[0] === id) ||
        ["student-services", "transcripts", "nerd-nysc"].includes(id)
      )
      {
        const target = resolveGroup(id)[0];
        setOpen(target);
        requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ block: "start" }));
      }
    };
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, [catalog]);
  const query = search.trim().toLowerCase();
  if (!catalog)
    return (
      <section
        id="services"
        className="mx-auto max-w-5xl scroll-mt-24 px-5 py-16"
      >
        <h2 className="text-3xl font-bold text-[#102E3B]">
          What do you need help with?
        </h2>
        <p role="status" className="mt-4 text-slate-600">
          {error || "Loading current services…"}
        </p>
        {error && (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button type="button" onClick={retry} className="rounded-lg bg-[#102E3B] px-4 py-3 font-semibold text-white">Retry loading services</button>
            <a href={WHATSAPP_URL} className="font-bold text-teal-800 underline">Contact us on WhatsApp</a>
          </div>
        )}
      </section>
    );
  const matches = liveGroups(catalog)
    .map(([id, title, ...items]) => ({
      id,
      title,
      Icon: icons[groups.findIndex((g) => g[0] === id)] || GraduationCap,
      items:
        !query ||
        (title + " " + groupDescriptions[id]).toLowerCase().includes(query)
          ? items
          : items.filter((item) => {
              const guide = liveGuide(catalog, id, item);
              return [
                item,
                guide.description,
                ...(guide.prices ?? []).map((p) => p.label),
              ]
                .join(" ")
                .toLowerCase()
                .includes(query);
            }),
    }))
    .filter((g) => g.items.length > 0);
  const renderGroup = ({
    id,
    title,
    Icon,
    items,
  }: (typeof matches)[number]) => {
    const expanded = open === id || !!query;
    return (
      <article
        key={id}
        id={id}
        className="scroll-mt-32 overflow-hidden rounded-2xl border border-slate-200 bg-white"
      >
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id + "-list"}
          className="flex w-full items-center gap-3 p-4 text-left sm:p-5"
          onClick={() => {
            if (query) setSearch("");
            setOpen(expanded && !query ? "" : id);
          }}
        >
          <span className="shrink-0 rounded-xl bg-[#F5F1E6] p-3 text-[#A1843C]">
            <Icon size={23} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-[#102E3B] sm:text-lg">
              {title}
            </span>
            <span className="mt-1 block text-sm leading-5 text-slate-600">
              {groupDescriptions[id]}
            </span>
          </span>
          <ChevronDown
            className={
              "shrink-0 text-slate-500 motion-safe:transition-transform " +
              (expanded ? "rotate-180" : "")
            }
            size={20}
          />
        </button>
        <div
          id={id + "-list"}
          inert={!expanded}
          className={
            "grid duration-300 motion-safe:transition-[grid-template-rows] " +
            (expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]")
          }
        >
          <div className="min-h-0 overflow-hidden px-4 sm:px-5">
            {items.map((item) => {
              const url =
                "/request?service=" + id + "&item=" + encodeURIComponent(item);
              const guide = liveGuide(catalog, id, item);
              const values =
                guide.prices?.flatMap((p) =>
                  p.naira === null ? [] : [p.naira],
                ) ?? [];
              const priceLabel =
                guide.price !== undefined
                  ? formatNaira(guide.price)
                  : values.length
                    ? "From " + formatNaira(Math.min(...values))
                    : null;
              return (
                <div
                  key={item}
                  className="flex flex-wrap items-center gap-3 border-t border-slate-100 py-4"
                >
                  <div className="min-w-0 flex-1 basis-full sm:basis-48">
                    <p className="font-semibold text-[#102E3B]">{item}</p>
                    {priceLabel && (
                      <p className="mt-1 text-xs font-semibold text-teal-800">
                        {priceLabel} · indicative
                      </p>
                    )}
                    {id === "ui-dlc" && item === "Course materials" && (
                      <p className="mt-1 text-xs font-semibold text-teal-800">
                        Delivery across Nigeria
                      </p>
                    )}
                  </div>
                  <Link
                    className="rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50"
                    href={url + "&ask=1"}
                  >
                    Enquire
                  </Link>
                  <Link
                    className="flex items-center gap-1 rounded-lg bg-[#102E3B] px-3 py-2 text-sm font-semibold text-white"
                    href={url}
                  >
                    Details & request <ArrowUpRight size={15} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </article>
    );
  };
  return (
    <section
      id="services"
      className="mx-auto max-w-5xl scroll-mt-24 px-5 py-16"
    >
      <h2 className="text-3xl font-bold text-[#102E3B]">
        What do you need help with?
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
        Choose the right campus or programme, see requirements and indicative
        prices, then enquire or make a request.
      </p>
      <label className="my-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <Search size={20} className="shrink-0 text-slate-400" />
        <input
          aria-label="Search services"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transcript, DLC, WES, printing…"
          className="w-full min-w-0 outline-none"
        />
      </label>
      {!matches.length && (
        <div className="rounded-xl border bg-white p-6">
          <p>No matching service.</p>
          <Link
            href="/request?ask=1"
            className="mt-3 inline-block font-semibold underline"
          >
            Ask our team
          </Link>
        </div>
      )}
      {matches.some((g) => isUiGroup(g.id)) && (
        <div className="space-y-3">
          <h3 className="mb-2 text-sm font-bold text-slate-600">
            University of Ibadan
          </h3>
          {matches.filter((g) => isUiGroup(g.id)).map(renderGroup)}
        </div>
      )}
      {matches.some((g) => !isUiGroup(g.id)) && (
        <div className="mt-8 space-y-3">
          <h3 className="mb-2 text-sm font-bold text-slate-600">
            Other schools, business & public services
          </h3>
          {matches.filter((g) => !isUiGroup(g.id)).map(renderGroup)}
        </div>
      )}
    </section>
  );
}
