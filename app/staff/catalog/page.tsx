"use client";
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useStaffSession } from "@/lib/use-staff-session";
import { readResponse } from "@/lib/desk-client";
import { groups, formatNaira } from "@/lib/catalog";
import {
  isBuiltin,
  getCatalogItem,
  type CatalogItem,
  type CatalogState,
} from "@/lib/catalog-model";
import { portals, allowedPortals, type PortalId } from "@/lib/portals";
import { ArrowLeft, Plus, Search, Save, RefreshCw } from "lucide-react";
import { profileFor, profileChecklist } from "@/lib/application-profiles";

function priceText(n: number | null) {
  return n === null ? "" : String(n);
}
function parsePrice(s: string): number | null {
  if (!s.trim()) return null;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s.trim()))
    throw new Error(
      "Use a valid Naira amount with up to two decimal places, or leave blank for a quotation.",
    );
  return Number(s);
}
function summary(item: CatalogItem) {
  if (item.prices) {
    const values = item.prices.flatMap((p) =>
      p.naira === null ? [] : [p.naira],
    );
    return values.length
      ? "From " + formatNaira(Math.min(...values))
      : "Request quotation";
  }
  return item.price === null ? "Request quotation" : formatNaira(item.price);
}
function EntryForm({
  item,
  revision,
  user,
  onSave,
  onCancel,
}: {
  item: CatalogItem | null;
  revision: number;
  user: User;
  onSave: (state: CatalogState, group: string, name: string) => void;
  onCancel: () => void;
}) {
  const [group, setGroup] = useState(item?.groupId ?? groups[0][0]);
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [requirements, setRequirements] = useState(
    item?.requirements.join("\n") ?? "",
  );
  const [price, setPrice] = useState(priceText(item?.price ?? null));
  const [prices, setPrices] = useState(
    item?.prices?.map((p) => ({ label: p.label, price: priceText(p.naira) })) ??
      null,
  );
  const [active, setActive] = useState(item?.active ?? true);
  const [portal, setPortal] = useState<PortalId | null>(item?.portal ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const builtin = !!item && isBuiltin(item.groupId, item.name);
  const profile = profileFor(group, name);
  async function save() {
    if (busy) return;
    setError("");
    let payload;
    try {
      payload = {
        action: item ? "edit" : "create",
        expectedRevision: revision,
        groupId: group,
        name: name.trim(),
        description: description.trim(),
        requirements: profile ? profileChecklist(profile) : requirements
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean),
        active,
        portal,
        price: prices ? null : parsePrice(price),
        prices: prices
          ? prices.map((p) => ({ label: p.label, naira: parsePrice(p.price) }))
          : null,
      };
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check the price.");
      return;
    }
    if (
      !window.confirm(
        active
          ? "Publish these service details and prices? Existing customer quotations will not change."
          : "Hide this service from new customers? Existing requests will remain available.",
      )
    )
      return;
    setBusy(true);
    try {
      const result = await readResponse<{ catalog: CatalogState }>(
        await fetch("/api/staff/catalog", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + (await user.getIdToken()),
          },
          body: JSON.stringify(payload),
          cache: "no-store",
        }),
      );
      onSave(result.catalog, group, name.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="gt space-y-5 rounded-2xl border bg-white p-5 sm:p-7"
    >
      <div>
        <h2 className="text-xl font-bold">
          {item ? "Edit service" : "Add a service"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Changes appear on the public service desk after saving. Blank prices
          mean “request a quotation”.
        </p>
      </div>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <label>
          Category
          <select
            aria-label="Service category"
            value={group}
            disabled={!!item}
            onChange={(e) => {
              setGroup(e.target.value);
              setPortal(null);
            }}
          >
            {groups.map((g) => (
              <option key={g[0]} value={g[0]}>
                {g[1]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Service name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            readOnly={!!item}
            required
            maxLength={100}
          />
          {item && (
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Keep the original name so existing requests remain linked.
            </span>
          )}
        </label>
        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            maxLength={400}
          />
        </label>
        <label>
          Requirements (one per line)
          <textarea
            value={profile ? profileChecklist(profile).join("\n") : requirements}
            readOnly={!!profile}
            onChange={(e) => setRequirements(e.target.value)}
            maxLength={1810}
            placeholder="Matriculation number&#10;Statement of result"
          />
          {profile && <span className="mt-1 block text-xs font-normal text-slate-600">This structured application uses a fixed document and official-portal checklist. Prices, descriptions and visibility still remain editable.</span>}
        </label>
        <section className="rounded-xl border border-teal-200 bg-teal-50 p-4">
          <h3 className="font-bold">Listed price (₦)</h3>
          {prices ? (
            <div className="mt-3 space-y-3">
              {prices.map((p, i) => (
                <label key={p.label}>
                  {p.label}
                  <input
                    inputMode="decimal"
                    value={p.price}
                    placeholder="Ask staff"
                    onChange={(e) =>
                      setPrices((prev) =>
                        prev!.map((row, index) =>
                          index === i ? { ...row, price: e.target.value } : row,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
          ) : (
            <label className="mt-3">
              <span className="sr-only">Indicative amount</span>
              <input
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ask staff"
              />
            </label>
          )}
          <p className="mt-3 text-xs text-slate-600">
            This is a business estimate, not an automatic university fee or
            customer quotation.
          </p>
        </section>
        <label>
          Application destination
          <select
            value={portal ?? ""}
            disabled={builtin}
            onChange={(e) => setPortal((e.target.value as PortalId) || null)}
          >
            <option value="">Manual / in-shop processing</option>
            {(builtin
              ? item?.portal
                ? [item.portal]
                : []
              : allowedPortals(group)
            ).map((id) => (
              <option key={id} value={id}>
                {portals[id].title}
              </option>
            ))}
          </select>
          {portal && (
            <span className="mt-1 block break-all text-xs font-normal text-slate-600">
              {portals[portal].url}
            </span>
          )}
          {builtin && (
            <span className="mt-1 block text-xs font-normal text-slate-500">
              The verified destination of a built-in service is fixed.
            </span>
          )}
        </label>
        <label className="flex items-start gap-3 !font-normal">
          <input
            className="!mt-1 !w-5"
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          <span>
            <strong>Visible to customers</strong>
            <span className="block text-xs text-slate-600">
              Turn off to archive instead of deleting. Existing customer
              requests are preserved.
            </span>
          </span>
        </label>
        <p className="text-sm text-slate-600">
          Do not publish customer data, account credentials or unverified
          payment instructions here.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#102E3B] px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            <Save size={18} />
            {busy ? "Saving…" : "Save & publish"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border px-5 py-3 font-semibold"
          >
            Cancel
          </button>
        </div>
      </fieldset>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
    </form>
  );
}
function Manager({ user }: { user: User }) {
  const [catalog, setCatalog] = useState<CatalogState | null>(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [selection, setSelection] = useState<{
    group: string;
    name: string;
  } | null>(null);
  const [adding, setAdding] = useState(false);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    (async () => {
      try {
        const data = await readResponse<{ catalog: CatalogState }>(
          await fetch("/api/staff/catalog", {
            headers: { Authorization: "Bearer " + (await user.getIdToken()) },
            cache: "no-store",
            signal: controller.signal,
          }),
        );
        if (live) setCatalog(data.catalog);
      } catch (e) {
        if (live) {
          setCatalog(null);
          setError(e instanceof Error ? e.message : "Could not load services.");
        }
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
      controller.abort();
    };
  }, [user, refreshCount]);
  const selected =
    catalog && selection
      ? getCatalogItem(catalog, selection.group, selection.name)
      : null;
  const visible = (catalog?.items ?? []).filter(
    (i) =>
      (category === "all" || i.groupId === category) &&
      i.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <main className="mx-auto max-w-7xl px-5 py-9">
      <Link
        className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800"
        href="/staff"
      >
        <ArrowLeft size={17} />
        Back to requests
      </Link>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Services & prices</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage the live service catalogue. Every authorized staff member can
            edit it.
          </p>
        </div>
        {catalog && (
          <div className="flex flex-wrap gap-2">
            <button
              disabled={loading}
              type="button"
              onClick={() => {
                if (
                  (adding || selected) &&
                  !window.confirm("Discard unsaved edits and refresh?")
                )
                  return;
                setAdding(false);
                setSelection(null);
                setRefreshCount((v) => v + 1);
              }}
              className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-3 font-semibold"
            >
              <RefreshCw size={17} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  (adding || selected) &&
                  !window.confirm("Discard unsaved edits?")
                )
                  return;
                setAdding(true);
                setSelection(null);
                setFeedback("");
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#102E3B] px-4 py-3 font-bold text-white"
            >
              <Plus size={19} />
              New service
            </button>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
          {error}
        </p>
      )}
      {feedback && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-teal-50 p-4 text-teal-900"
        >
          {feedback}
        </p>
      )}
      {loading ? (
        <p>Loading the live catalogue…</p>
      ) : (
        catalog && (
          <div className="grid items-start gap-6 lg:grid-cols-[.9fr_1.1fr]">
            <section className="rounded-2xl border bg-white p-4 sm:p-5">
              <div className="flex justify-between gap-3">
                <h2 className="font-bold">{catalog.items.length} services</h2>
                <p className="text-sm text-slate-500">
                  Revision {catalog.revision}
                </p>
              </div>
              <label className="mt-4 flex items-center gap-2 rounded-xl border p-3">
                <Search size={18} />
                <input
                  aria-label="Search catalogue"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full min-w-0 outline-none"
                  placeholder="Search services…"
                />
              </label>
              <label className="mt-3 block text-sm">
                Category
                <select
                  className="mt-1 w-full rounded-xl border bg-white p-3"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="all">All categories</option>
                  {groups.map((g) => (
                    <option key={g[0]} value={g[0]}>
                      {g[1]}
                    </option>
                  ))}
                </select>
              </label>
              <div className="mt-4 max-h-[660px] space-y-2 overflow-y-auto">
                {visible.map((i) => (
                  <button
                    key={i.groupId + "|" + i.name}
                    type="button"
                    onClick={() => {
                      if (
                        (adding || selected) &&
                        !window.confirm("Discard unsaved edits?")
                      )
                        return;
                      setSelection({ group: i.groupId, name: i.name });
                      setAdding(false);
                      setFeedback("");
                    }}
                    className={
                      "w-full rounded-xl border p-3 text-left " +
                      (selection?.group === i.groupId &&
                      selection.name === i.name
                        ? "border-teal-600 bg-teal-50"
                        : "hover:bg-slate-50")
                    }
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <strong className="break-words">{i.name}</strong>
                      <span
                        className={
                          "rounded-full px-2 py-1 text-xs " +
                          (i.active
                            ? "bg-green-50 text-green-800"
                            : "bg-slate-100 text-slate-600")
                        }
                      >
                        {i.active ? "Visible" : "Archived"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {groups.find((g) => g[0] === i.groupId)?.[1]}
                    </p>
                    <p className="mt-2 text-sm font-bold text-teal-800">
                      {summary(i)}
                    </p>
                  </button>
                ))}
                {!visible.length && (
                  <p className="p-4 text-sm text-slate-500">
                    No matching services.
                  </p>
                )}
              </div>
            </section>
            {adding || selected ? (
              <EntryForm
                key={
                  (adding ? "new" : selected!.groupId + "|" + selected!.name) +
                  "|" +
                  catalog.revision
                }
                item={adding ? null : selected}
                revision={catalog.revision}
                user={user}
                onCancel={() => {
                  setAdding(false);
                  setSelection(null);
                }}
                onSave={(next, group, name) => {
                  setCatalog(next);
                  setAdding(false);
                  setSelection({ group, name });
                  setFeedback(
                    "Service saved. New visits to the website use revision " +
                      next.revision +
                      ".",
                  );
                }}
              />
            ) : (
              <section className="rounded-2xl border bg-white p-8 text-slate-600">
                Select a service to edit its price, or add a new service.
              </section>
            )}
          </div>
        )
      )}
    </main>
  );
}
export default function Page() {
  const { user, error } = useStaffSession();
  return (
    <>
      <Navbar />
      {user ? (
        <Manager key={user.uid} user={user} />
      ) : (
        <main className="mx-auto max-w-xl px-5 py-12">
          <p>
            {error ||
              (user === undefined
                ? "Checking staff session…"
                : "Sign in as an authorized staff member to manage services.")}
          </p>
          {user === null && (
            <Link
              className="mt-4 inline-block font-bold text-teal-800 underline"
              href="/staff"
            >
              Staff sign in
            </Link>
          )}
        </main>
      )}
    </>
  );
}
