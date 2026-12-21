"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { User } from "firebase/auth";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import StaffBusinessTools from "@/components/StaffBusinessTools";
import { useStaffSession } from "@/lib/use-staff-session";
import { readResponse } from "@/lib/desk-client";
import {
  getCatalogItem,
  catalogGroup,
  type CatalogState,
} from "@/lib/catalog-model";
import { academicFields, isUiGroup } from "@/lib/catalog";
import { affidavitFields, isAffidavitService } from "@/lib/affidavit";
import { profileFor, profileFields, profileChecklist, THIRD_PARTY_PERMISSION } from "@/lib/application-profiles";
import { portals } from "@/lib/portals";
import { STATUSES, money, type StaffJob, type Status } from "@/lib/desk-types";
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  FileDown,
  ClipboardCheck,
} from "lucide-react";

function Field({
  label,
  value,
  required,
}: {
  label: string;
  value: string;
  required?: boolean;
}) {
  const [feedback, setFeedback] = useState("");
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 p-3">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
        {!value && required && (
          <span className="ml-2 text-xs text-amber-700">
            Needs confirmation
          </span>
        )}
        <textarea
          aria-label={label}
          readOnly
          value={value}
          placeholder="Not supplied"
          rows={value.length > 70 ? 3 : 1}
          className="mt-2 block w-full resize-y rounded-lg border bg-slate-50 p-2 text-sm text-[#102E3B]"
        />
      </label>
      <button
        type="button"
        disabled={!value}
        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-800 disabled:text-slate-400"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setFeedback("Copied");
          } catch {
            setFeedback("Select and copy the field manually.");
          }
        }}
      >
        <Copy size={14} />
        Copy field
      </button>
      {feedback && (
        <span role="status" className="ml-2 text-xs text-slate-600">
          {feedback}
        </span>
      )}
    </div>
  );
}
function Worksheet({
  job,
  catalog,
  user,
  onUpdate,
}: {
  job: StaffJob;
  catalog: CatalogState;
  user: User;
  onUpdate: (job: StaffJob) => void;
}) {
  const group = catalogGroup(job.category);
  const entry = group ? getCatalogItem(catalog, group, job.service) : null;
  const portalId =
    job.servicePortal !== undefined ? job.servicePortal : entry?.portal;
  const portal =
    portalId && Object.hasOwn(portals, portalId) ? portals[portalId] : null;
  const affidavit = !!group && job.kind === "request" && isAffidavitService(group, job.service);
  const profile = group && job.kind === "request" ? profileFor(group,job.service,job.details) : null;
  const specs = profile ? profileFields(profile) :
    group && isUiGroup(group) && job.kind === "request"
      ? academicFields(group, job.service, job.details)
      : affidavit ? affidavitFields : [];
  const data = [
    ...specs.map((f) => ({
      label: f.name,
      value: job.details[f.name] ?? "",
      required: f.required,
    })),
    ...Object.entries(job.details)
      .filter(([key]) => key !== THIRD_PARTY_PERMISSION && !specs.some((f) => f.name === key))
      .map(([label, value]) => ({ label, value, required: false })),
  ];
  const [status, setStatus] = useState<Status>(job.status);
  const [note, setNote] = useState(job.publicNote);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  async function action(payload: Record<string, unknown>) {
    return fetch("/api/staff", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (await user.getIdToken()),
      },
      body: JSON.stringify({ id: job.id, ...payload }),
      cache: "no-store",
    });
  }
  async function download(fileId: string, name: string) {
    setBusy(fileId);
    setError("");
    try {
      const res = await action({ action: "download", fileId });
      if (!res.ok) {
        await readResponse(res);
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not download.");
    } finally {
      setBusy("");
    }
  }
  async function save() {
    setBusy("save");
    setError("");
    setFeedback("");
    try {
      const data = await readResponse<{ job: StaffJob }>(
        await action({
          action: "update",
          status,
          publicNote: note,
          quote: job.quoteKobo === null ? "" : (job.quoteKobo / 100).toFixed(2),
          expectedUpdatedAt: job.updatedAt,
        }),
      );
      onUpdate(data.job);
      setFeedback("Request updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update.");
    } finally {
      setBusy("");
    }
  }
  return (
    <main className="mx-auto max-w-7xl px-5 py-9">
      <Link
        href="/staff"
        className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800"
      >
        <ArrowLeft size={17} />
        Back to requests
      </Link>
      <div className="my-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#A1843C]">
            {job.reference} · {job.kind}
          </p>
          <h1 className="mt-1 text-3xl font-bold">{job.service}</h1>
          <p className="mt-1 font-semibold text-slate-600">
            {job.category}
            {job.serviceOption ? " · " + job.serviceOption : ""}
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-4 py-2 text-sm font-bold text-teal-800">
          {job.status}
        </span>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_.85fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <ClipboardCheck size={20} />
              Prefilled application details
            </h2>
            {profile && <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-slate-700"><p className="font-bold">{profile.title}</p><p>Applicant completes these personally on the official portal:</p><ul className="ml-5 list-disc">{profile.officialOnly.map(v=><li key={v}>{v}</li>)}</ul>{profile.thirdParty && <p className="mt-2">Permission to share professional/referee contacts: {job.details[THIRD_PARTY_PERMISSION] === "yes" ? "Confirmed" : "Confirm with the applicant"}</p>}</div>}
            {affidavit && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-slate-700">Change-of-name affidavit: confirm the appropriate court and use its official portal. The applicant supplies NIN, religion and identity/oath details personally there. These fields are not collected by Glorious Twins.</p>}
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Loaded from the selected customer request. Review accuracy with
              the applicant. Copy each field into the appropriate external form
              yourself. Missing information must be confirmed; this worksheet is
              not an official application.
            </p>
            {job.kind === "enquiry" && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                This is an enquiry, not an application. Confirm the customer's
                instructions before processing.
              </p>
            )}
            <h3 className="mb-3 mt-5 font-bold">Contact details</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" value={job.contact.name} />
              <Field label="Phone number" value={job.contact.phone} />
              <Field label="Email address" value={job.contact.email} />
            </div>
            {data.length > 0 && (
              <>
                <h3 className="my-4 font-bold">Service details</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {data.map((f) => (
                    <Field key={f.label} {...f} />
                  ))}
                </div>
              </>
            )}
            <p className="mt-4 text-xs text-slate-500">
              For corrections, verify with the customer. Never create passwords,
              ask for OTPs, or invent missing values.
            </p>
          </section>
          <section className="rounded-2xl border bg-white p-5 sm:p-6">
            <h2 className="font-bold">Customer documents</h2>
            <p className="mt-1 text-xs text-slate-600">
              Download only necessary files. Treat documents as untrusted and
              scan before opening.
            </p>
            {!job.attachments.some((a) => a.state === "ready") && (
              <p className="mt-3 text-sm text-slate-500">
                No ready attachments.
              </p>
            )}
            {job.attachments
              .filter((a) => a.state === "ready")
              .map((a) => (
                <div
                  key={a.id}
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                >
                  <span className="break-all text-sm">{a.label && <strong className="block">{a.label}</strong>}{a.name}</span>
                  <button
                    disabled={!!busy}
                    onClick={() => void download(a.id, a.name)}
                    className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-bold"
                  >
                    <FileDown size={16} />
                    Download
                  </button>
                </div>
              ))}
          </section>
        </div>
        <div className="space-y-5">
          <div className="gt rounded-2xl border bg-white p-5"><StaffBusinessTools job={job} user={user} onUpdate={onUpdate}/></div>
          <section className="rounded-2xl border border-teal-200 bg-[#F5FAF8] p-5">
            <h2 className="font-bold text-[#102E3B]">
              Official application destination
            </h2>
            {portal ? (
              <>
                <p className="mt-3 font-bold">{portal.title}</p>
                <p className="break-all text-xs text-slate-600">{portal.url}</p>
                <p className="mt-3 text-sm leading-6">{portal.note}</p>
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-teal-800 p-3 font-bold text-white"
                >
                  Open official portal <ExternalLink size={17} />
                </a>
                <a
                  href={portal.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-xs font-semibold text-teal-800 underline"
                >
                  Official source / instructions
                </a>
              </>
            ) : (
              <p className="mt-2 text-sm leading-6 text-slate-600">
                No verified external portal is mapped for this service. Process
                it at the shop or confirm the correct institution-specific
                destination before sending any information.
              </p>
            )}
            <p className="mt-3 border-t border-teal-100 pt-3 text-xs leading-5 text-slate-600">
              The portal opens in a new tab without any customer data in the
              URL. No external form is submitted or autofilled automatically.
              Use the applicant's authorization; the applicant enters their own
              login credentials, OTPs and official payment details. Pay official
              fees at the institution's designated channel.
            </p>
          </section>
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="font-bold">Requirements checklist</h2>
            {(profile ? profileChecklist(profile) : (job.requirements ?? entry?.requirements ?? [])).length > 0 ? (
              <ul className="ml-5 mt-3 list-disc space-y-2 text-sm text-slate-700">
                {(profile ? profileChecklist(profile) : (job.requirements ?? entry?.requirements ?? [])).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                Confirm requirements with the customer and institution.
              </p>
            )}
            {entry?.notes.map((n) => (
              <p
                key={n}
                className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-5"
              >
                {n}
              </p>
            ))}
            {entry && !entry.active && (
              <p className="mt-3 text-sm font-semibold text-amber-800">
                Service archived. Existing request remains accessible.
              </p>
            )}
          </section>
          <form
            className="gt space-y-3 rounded-2xl border bg-white p-5"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <h2 className="font-bold">Update request progress</h2>
            <p className="text-sm text-slate-600">
              Saved quotation:{" "}
              {job.quoteKobo === null ? "Not quoted" : money(job.quoteKobo)}.
              Edit the quotation from the staff dashboard.
            </p>
            <label>
              Status
              <select
                aria-label="Status"
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as Status)}
                disabled={!!busy}
              >
                {STATUSES.map((s) => (
                  <option
                    key={s}
                    disabled={s === "Quoted" && job.quoteKobo === null}
                  >
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Message visible to customer
              <textarea
                maxLength={800}
                value={note}
                disabled={!!busy}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Update the customer on progress"
              />
            </label>
            <button
              disabled={!!busy}
              className="w-full rounded-xl bg-[#102E3B] p-3 font-bold text-white disabled:opacity-50"
            >
              {busy === "save" ? "Saving…" : "Save progress"}
            </button>
            {error && (
              <p role="alert" className="text-sm text-red-800">
                {error}
              </p>
            )}
            {feedback && (
              <p role="status" className="text-sm text-teal-800">
                {feedback}
              </p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
function Work({ user, id }: { user: User; id: string }) {
  const [data, setData] = useState<{
    job: StaffJob;
    catalog: CatalogState;
  } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    (async () => {
      try {
        const result = await readResponse<{
          job: StaffJob;
          catalog: CatalogState;
        }>(
          await fetch("/api/staff/job?id=" + encodeURIComponent(id), {
            headers: { Authorization: "Bearer " + (await user.getIdToken()) },
            cache: "no-store",
            signal: controller.signal,
          }),
        );
        if (live) setData(result);
      } catch (e) {
        if (live)
          setError(e instanceof Error ? e.message : "Could not load request.");
      }
    })();
    return () => {
      live = false;
      controller.abort();
    };
  }, [id, user]);
  if (!data)
    return (
      <main className="mx-auto max-w-xl px-5 py-12">
        <p role="status">{error || "Loading customer application…"}</p>
        <Link
          href="/staff"
          className="mt-4 inline-block font-bold text-teal-800 underline"
        >
          Back to requests
        </Link>
      </main>
    );
  return (
    <Worksheet
      job={data.job}
      catalog={data.catalog}
      user={user}
      onUpdate={(job) => setData((prev) => (prev ? { ...prev, job } : null))}
    />
  );
}
export default function Page() {
  const { user, error } = useStaffSession();
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <Navbar />
      {user ? (
        <Work key={user.uid + "|" + id} user={user} id={id} />
      ) : (
        <main className="mx-auto max-w-xl px-5 py-12">
          <p>
            {error ||
              (user === undefined
                ? "Checking staff session…"
                : "Sign in as an authorized staff member to view this application.")}
          </p>
          {user === null && (
            <Link
              href="/staff"
              className="mt-4 inline-block font-bold text-teal-800 underline"
            >
              Staff sign in
            </Link>
          )}
        </main>
      )}
    </>
  );
}
