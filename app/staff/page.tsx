"use client";
import { useCallback, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  type User,
} from "firebase/auth";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  RefreshCw,
  Wallet,
  FileDown,
  LogOut,
  Search,
  Phone,
  Mail,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import StaffBusinessTools from "@/components/StaffBusinessTools";
import { nigeriaDay } from "@/lib/desk-payments";
import { getStaffAuth } from "@/lib/staff-auth";
import { formatNaira } from "@/lib/catalog";
import {
  currentListedAmount,
  getCatalogItem,
  catalogGroup,
  type CatalogState,
} from "@/lib/catalog-model";
import Link from "next/link";
import { ExternalLink, Settings2 } from "lucide-react";
import { getStaff, readResponse } from "@/lib/desk-client";
import { isNerdService, nerdModeLabel, NERD_STAGES } from "@/lib/application-profiles";
import {
  STATUSES,
  money,
  timeLabel,
  type StaffJob,
  type Status,
} from "@/lib/desk-types";

function JobEditor({
  job,
  user,
  catalog,
  onUpdate,
}: {
  job: StaffJob;
  user: User;
  catalog: CatalogState;
  onUpdate: (job: StaffJob) => void;
}) {
  const [status, setStatus] = useState<Status>(job.status);
  const [quote, setQuote] = useState(
    job.quoteKobo === null ? "" : (job.quoteKobo / 100).toFixed(2),
  );
  const [note, setNote] = useState(job.publicNote);
  const suggested =
    job.kind === "request"
      ? currentListedAmount(catalog, job.category, job.service, job.details)
      : null;
  const serviceEntry = getCatalogItem(
    catalog,
    catalogGroup(job.category) ?? "",
    job.service,
  );
  const canPrefillQuote =
    (serviceEntry?.groupId === "digital-services" && !serviceEntry.portal) ||
    (serviceEntry?.groupId === "ui-dlc" &&
      serviceEntry.name === "Course materials");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  async function action(data: Record<string, unknown>) {
    return fetch("/api/staff", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (await user.getIdToken()),
      },
      body: JSON.stringify({ id: job.id, ...data }),
      cache: "no-store",
    });
  }
  async function download(fileId: string, name: string) {
    setBusy(fileId);
    setMessage("");
    try {
      const response = await action({ action: "download", fileId });
      if (!response.ok) {
        await readResponse(response);
        return;
      }
      const blob = await response.blob(),
        url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not download file.");
    } finally {
      setBusy("");
    }
  }
  async function remove(fileId: string) {
    if (!window.confirm("Remove this uploaded file permanently?")) return;
    setBusy(fileId);
    setMessage("");
    try {
      const data = await readResponse<{ job: StaffJob }>(
        await action({ action: "deleteFile", fileId }),
      );
      onUpdate(data.job);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not remove file.");
    } finally {
      setBusy("");
    }
  }
  return (
    <article className="gt space-y-5 rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-teal-800">
            {job.reference} · {job.kind}
          </p>
          <h2 className="mt-1 text-xl font-bold">{job.service}</h2>
          <p className="mt-1 text-sm font-semibold text-[#102E3B]">
            {job.category}
          </p>
          {isNerdService(job.service) && job.kind==="request" && <p className="mt-1 text-sm font-medium text-teal-800">{nerdModeLabel(job.details["Programme Type"]) || "Study mode not recorded"}{NERD_STAGES.find(s=>s===job.details["NERD assistance stage"]) ? " · "+job.details["NERD assistance stage"] : ""}</p>}
          <p className="mt-1 text-sm text-slate-500">
            {timeLabel(job.createdAt)}
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800">
          {job.status}
        </span>
      </div>
      <Link
        prefetch={false}
        href={"/staff/work/" + job.id}
        className="flex items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-3 font-bold text-white"
      >
        <ExternalLink size={18} />
        Open application workspace
      </Link>
      <div className="rounded-xl bg-[#FAF8F4] p-4">
        <h3 className="font-bold">{job.contact.name}</h3>
        <div className="mt-2 space-y-2 text-sm">
          {job.contact.phone && (
            <a
              href={"tel:" + job.contact.phone.replace(/[^+0-9]/g, "")}
              className="flex items-center gap-2 break-words"
            >
              <Phone size={16} />
              {job.contact.phone}
            </a>
          )}
          {job.contact.email && (
            <a
              href={"mailto:" + job.contact.email}
              className="flex items-center gap-2 break-all"
            >
              <Mail size={16} />
              {job.contact.email}
            </a>
          )}
        </div>
      </div>
      <StaffBusinessTools job={job} user={user} onUpdate={onUpdate}/>
      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        {Object.entries(job.details).map(([k, v]) => (
          <div key={k} className={k === "Message" ? "sm:col-span-2" : ""}>
            <dt className="font-semibold text-slate-500">{k}</dt>
            <dd className="whitespace-pre-wrap break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <section className="border-t border-slate-200 pt-4">
        <h3 className="font-bold">Customer documents</h3>
        <p className="mt-1 text-xs text-slate-600">
          Treat customer files as untrusted. Scan them before opening.
        </p>
        {job.attachments.length === 0 && (
          <p className="mt-3 text-sm text-slate-500">No documents attached.</p>
        )}
        {job.attachments.map((a) => (
          <div
            key={a.id}
            className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm"
          >
            <div className="min-w-0 flex-1">
              {a.label && <p className="font-bold">{a.label}</p>}
              <p className="break-all font-medium">{a.name}</p>
              <p className="text-xs capitalize text-slate-500">
                {a.state} · {Math.ceil(a.bytes / 1024)} KB
              </p>
            </div>
            {a.state === "ready" && (
              <>
                <button
                  disabled={!!busy}
                  onClick={() => download(a.id, a.name)}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 disabled:opacity-50"
                >
                  <FileDown size={15} />
                  Download
                </button>
                <button
                  disabled={!!busy}
                  onClick={() => remove(a.id)}
                  className="rounded-lg border border-red-200 px-3 py-2 text-red-700 disabled:opacity-50"
                >
                  Remove
                </button>
              </>
            )}
          </div>
        ))}
      </section>
      <form
        className="space-y-4 border-t border-slate-200 pt-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy("save");
          setMessage("");
          try {
            const data = await readResponse<{ job: StaffJob }>(
              await action({
                action: "update",
                status,
                quote,
                publicNote: note,
                expectedUpdatedAt: job.updatedAt,
              }),
            );
            onUpdate(data.job);
          } catch (e) {
            setMessage(
              e instanceof Error ? e.message : "Could not update request.",
            );
          } finally {
            setBusy("");
          }
        }}
      >
        <h3 className="font-bold">Update this request</h3>
        {job.quoteAcceptedAt && (
          <p className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">
            Customer accepted the current quotation on{" "}
            {timeLabel(job.quoteAcceptedAt)}. Arrange payment with the customer
            on WhatsApp and verify funds independently. This acceptance is not
            proof of payment.
          </p>
        )}
        <label>
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
          >
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {suggested !== null && (
          <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm">
            <p className="font-bold text-teal-900">
              Listed amount: {formatNaira(suggested)}
            </p>
            <p className="mt-1 text-slate-600">
              Confirm the breakdown before saving. Official university or
              government fees are paid separately through official channels.
            </p>
            {canPrefillQuote &&
              ["New", "Reviewing", "Quoted"].includes(job.status) && (
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => {
                    setQuote(suggested.toFixed(2));
                    setStatus("Quoted");
                  }}
                  className="mt-2 rounded-lg border border-teal-300 bg-white px-3 py-2 font-semibold text-teal-900"
                >
                  Use listed amount
                </button>
              )}
          </div>
        )}
        <label>
          Glorious Twins service quotation (₦)
          <input
            inputMode="decimal"
            placeholder="Leave empty until reviewed"
            maxLength={16}
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
          />
        </label>
        <label>
          Message visible to customer
          <textarea
            maxLength={800}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Your documents are ready. Please collect at Shop 1."
          />
        </label>
        <p className="text-xs text-slate-500">
          Do not include portal passwords or payment credentials. The customer
          sees this update on their tracking page.
        </p>
        <button
          className="w-full rounded-xl bg-[#102E3B] p-3 font-semibold text-white disabled:opacity-50"
          disabled={!!busy}
        >
          {busy === "save" ? "Saving…" : "Save update"}
        </button>
      </form>
      {message && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm">
          {message}
        </p>
      )}
    </article>
  );
}
export default function StaffPage() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [jobs, setJobs] = useState<StaffJob[]>([]);
  const [catalog, setCatalog] = useState<CatalogState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [paymentFilter,setPaymentFilter]=useState("All payments");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [signing, setSigning] = useState(false);
  const [staffEmail,setStaffEmail] = useState("");
  const [resetting,setResetting] = useState(false);
  const [resetMessage,setResetMessage] = useState("");
  async function resetPassword() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffEmail.trim())) {
      setResetMessage("Enter your staff email first.");
      return;
    }
    setResetting(true); setResetMessage(""); setError("");
    try {
      await sendPasswordResetEmail(getStaffAuth(),staffEmail.trim());
      setResetMessage("If an account exists for this address, check your inbox and spam folder for a password reset email.");
    } catch (e) {
      const code = (e as {code?: string})?.code;
      setResetMessage(code === "auth/user-not-found" ? "If an account exists for this address, check your inbox and spam folder for a password reset email." : "Unable to request a password reset right now. Try again later or ask your administrator.");
    } finally { setResetting(false); }
  }
  const refresh = useCallback(async (u: User) => {
    setLoading(true);
    setError("");
    try {
      const data = await getStaff(await u.getIdToken());
      setJobs(data.jobs);
      setCatalog(data.catalog);
      setAuthorized(true);
      setSelected((old) =>
        data.jobs.some((j) => j.id === old) ? old : (data.jobs[0]?.id ?? null),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load requests.");
      setAuthorized(false);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    try {
      const auth = getStaffAuth();
      return onAuthStateChanged(auth, (current) => {
        setUser(current);
        setAuthorized(false);
        setJobs([]);
        setCatalog(null);
        setSelected(null);
        setError("");
        if (current) void refresh(current);
      });
    } catch {
      setError(
        "Firebase web configuration is missing. Check your .env.local file.",
      );
      setUser(null);
    }
  }, [refresh]);
  const visible = jobs.filter(
    (j) =>
      (filter === "All" || j.status === filter) &&
      (paymentFilter==="All payments" || (paymentFilter==="Paid" ? !!j.payment : !j.payment)) &&
      (categoryFilter === "All categories" || j.category === categoryFilter) &&
      [
        j.reference,
        j.service,
        j.category,
        j.details["Transcript type"],
        j.details["Programme Type"],
        j.details["NERD assistance stage"],
        j.contact.name,
        j.contact.email,
        j.contact.phone,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const current = jobs.find((j) => j.id === selected);
  function apply(updated: StaffJob) {
    setJobs((old) => old.map((j) => (j.id === updated.id ? updated : j)));
  }
  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-screen max-w-7xl px-5 py-10 lg:px-8">
        {user === undefined ? (
          <p>Checking staff session…</p>
        ) : !user ? (
          <div className="gt mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="text-2xl font-bold">Staff sign in</h1>
            <p className="mt-2 text-sm text-slate-500">
              For Glorious Twins employees only. Customers can request services
              without an account.
            </p>
            <form
              className="mt-6 space-y-5"
              onSubmit={async (e) => {
                e.preventDefault();
                setSigning(true);
                setError("");
                const values = new FormData(e.currentTarget);
                try {
                  await signInWithEmailAndPassword(
                    getStaffAuth(),
                    String(values.get("email")).trim(),
                    String(values.get("password")),
                  );
                } catch (e) {
                  const code=(e as {code?:string})?.code;
                  const safe=typeof code==="string"&&/^auth\/[a-z0-9-]+$/.test(code)?code:"";
                  setError("Sign in failed"+(safe?" ("+safe+")":"")+". Check your staff email, password and Firebase configuration.");
                } finally {
                  setSigning(false);
                }
              }}
            >
              <label>
                Email
                <input
                  name="email"
                  value={staffEmail}
                  onChange={e => setStaffEmail(e.target.value)}
                  type="email"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button
                disabled={signing}
                className="w-full rounded-xl bg-[#102E3B] p-4 font-bold text-white disabled:opacity-50"
              >
                {signing ? "Signing in…" : "Sign in"}
              </button>
              <button type="button" disabled={signing || resetting} onClick={resetPassword} className="text-sm font-semibold text-teal-800 underline disabled:opacity-50">
                {resetting ? "Requesting reset…" : "Forgot password?"}
              </button>
            </form>
            {resetMessage && <p role="status" className="mt-3 text-sm text-slate-700">{resetMessage}</p>}
            {error && (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#A1843C]">
                  Glorious Twins Ltd
                </p>
                <h1 className="text-3xl font-bold">Service management</h1>
                <p className="mt-1 text-sm text-slate-500">{user.email}</p>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={loading}
                  onClick={() => void refresh(user)}
                  className="flex items-center gap-2 rounded-xl border bg-white p-3 text-sm font-semibold disabled:opacity-50"
                >
                  <RefreshCw size={17} />
                  Refresh
                </button>
                <button
                  onClick={() =>
                    signOut(getStaffAuth()).catch(() =>
                      setError("Could not sign out."),
                    )
                  }
                  className="flex items-center gap-2 rounded-xl bg-[#102E3B] p-3 text-sm font-semibold text-white"
                >
                  <LogOut size={17} />
                  Sign out
                </button>
              </div>
            </div>
            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl bg-red-50 p-4 text-red-800"
              >
                {error}
              </p>
            )}
            {loading && <p className="my-5 text-sm">Loading requests…</p>}
            {authorized && catalog && (
              <>
                <Link
                  href="/staff/catalog"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-3 font-bold text-white"
                >
                  <Settings2 size={19} />
                  Manage services & prices
                </Link>
                <section className="my-5 rounded-xl border bg-white p-5">
                  <h2 className="font-bold">Business overview</h2>
                  <p className="mt-1 text-xs text-slate-600">Today in Nigeria · based on the latest {jobs.length} requests loaded (maximum 100). Recorded service payments only, not official fees or profit.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {[{label:"Requests today",value:jobs.filter(j=>nigeriaDay(j.createdAt)===nigeriaDay(Date.now())).length},{label:"Active work",value:jobs.filter(j=>!["Completed","Cancelled"].includes(j.status)).length},{label:"Payments recorded today",value:money(jobs.reduce((total,j)=>total+(j.payment&&nigeriaDay(j.payment.recordedAt)===nigeriaDay(Date.now())?j.payment.amountKobo:0),0))}].map(m=><div className="rounded-lg bg-teal-50 p-3" key={m.label}><p className="text-xs text-slate-600">{m.label}</p><p className="mt-1 text-xl font-bold break-words">{m.value}</p></div>)}
                  </div>
                </section>
                <section className="my-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Latest jobs",
                      value: jobs.length,
                      Icon: ClipboardList,
                    },
                    {
                      label: "New enquiries / requests",
                      value: jobs.filter((j) => j.status === "New").length,
                      Icon: Clock,
                    },
                    {
                      label: "Completed",
                      value: jobs.filter((j) => j.status === "Completed")
                        .length,
                      Icon: CheckCircle2,
                    },
                    {
                      label: "Quoted value (not revenue)",
                      value: money(
                        jobs
                          .filter((j) => j.status !== "Cancelled")
                          .reduce((sum, j) => sum + (j.quoteKobo ?? 0), 0),
                      ),
                      Icon: Wallet,
                    },
                  ].map(({ label, value, Icon }) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <Icon className="mb-3 text-[#A1843C]" size={22} />
                      <p className="text-sm text-slate-500">{label}</p>
                      <p className="mt-2 break-words text-2xl font-bold">
                        {value}
                      </p>
                    </div>
                  ))}
                </section>
                <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
                  <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold">Latest requests</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Dashboard displays up to 100 most recent jobs.
                    </p>
                    <div className="mt-4 flex items-center gap-2 rounded-xl border p-3">
                      <Search size={19} />
                      <input
                        aria-label="Search requests"
                        placeholder="Name, service, reference…"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full min-w-0 outline-none"
                      />
                    </div>
                    <label className="mt-3 block text-sm">
                      Filter by status
                      <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="mt-1 w-full rounded-xl border p-3"
                      >
                        {["All", ...STATUSES].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label className="mt-3 block text-sm">
                      Filter by campus or category
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="mt-1 w-full rounded-xl border p-3"
                      >
                        <option>All categories</option>
                        {[...new Set(jobs.map((j) => j.category))]
                          .sort()
                          .map((category) => (
                            <option key={category}>{category}</option>
                          ))}
                      </select>
                    </label>
                    <label className="mt-3 block text-sm">
                      Filter by payment
                      <select value={paymentFilter} onChange={e=>setPaymentFilter(e.target.value)} className="mt-1 w-full rounded-xl border p-3">
                        <option>All payments</option><option>Paid</option><option>No payment recorded</option>
                      </select>
                    </label>
                    <div className="mt-4 max-h-[640px] space-y-2 overflow-y-auto">
                      {visible.length === 0 && (
                        <p className="py-6 text-center text-sm text-slate-500">
                          No matching requests.
                        </p>
                      )}
                      {visible.map((j) => (
                        <div
                          key={j.id}
                          className="rounded-xl border border-slate-200"
                        >
                          <button
                            onClick={() => setSelected(j.id)}
                            aria-pressed={selected === j.id}
                            className="w-full rounded-xl p-4 text-left hover:bg-[#FAF8F4] aria-pressed:bg-teal-50"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs text-slate-500">
                                {j.reference}
                              </span>
                              <span className="text-xs font-bold text-teal-800">
                                {j.status}
                              </span>
                            </div>
                            <p className={"mt-1 text-xs font-semibold "+(j.payment?"text-green-800":"text-slate-500")}>{j.payment?"Paid · "+money(j.payment.amountKobo):"No payment recorded"}</p>
                            <p className="mt-2 break-words font-bold">
                              {j.service}
                            </p>
                            <p className="mt-1 text-xs font-medium text-teal-800">
                              {j.category}
                            </p>
                            <p className="mt-1 break-all text-sm text-slate-600">
                              {j.contact.name}
                            </p>
                          </button>
                          <Link
                            prefetch={false}
                            href={"/staff/work/" + j.id}
                            className="mx-4 mb-3 inline-flex items-center gap-1 rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-800"
                          >
                            Open application <ExternalLink size={14} />
                          </Link>
                        </div>
                      ))}
                    </div>
                  </section>
                  {current ? (
                    <JobEditor
                      key={current.id + "-" + current.updatedAt}
                      job={current}
                      user={user}
                      catalog={catalog}
                      onUpdate={apply}
                    />
                  ) : (
                    <p className="rounded-xl border border-slate-200 bg-white p-8 text-sm">
                      Select a job to view its details.
                    </p>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
