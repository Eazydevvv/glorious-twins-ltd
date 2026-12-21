import {
  asGuest,
  codeId,
  database,
  failure,
  jobRef,
  jsonBody,
  limit,
  record,
  reply,
  uploadsEnabled,
  validateNew,
  verifyOrigin,
  DeskError,
} from "@/lib/desk-server";
import { catalogFromSnapshot, catalogRef } from "@/lib/catalog-server";
import { liveGroups, catalogGroup, getCatalogItem } from "@/lib/catalog-model";
import { profileFor, profileChecklist } from "@/lib/application-profiles";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    verifyOrigin(req);
    const data = await jsonBody(req);
    if (data.action === "track") {
      const id = codeId(data.code);
      await limit(req, "track");
      const snap = await jobRef(id).get();
      if (!snap.exists)
        throw new DeskError(404, "No request matches this tracking code.");
      return reply({
        job: asGuest(record(snap.data())),
        uploadsEnabled: uploadsEnabled(),
      });
    }
    if (data.action === "acceptQuote") {
      const id = codeId(data.code);
      await limit(req, "track");
      const job = await database().runTransaction(async (tx) => {
        const ref = jobRef(id),
          snap = await tx.get(ref);
        if (!snap.exists) throw new DeskError(404, "Request not found.");
        const job = record(snap.data());
        if (
          job.status !== "Quoted" ||
          job.quoteKobo === null ||
          data.quoteKobo !== job.quoteKobo
        )
          throw new DeskError(
            409,
            "The quotation changed. Refresh and review the latest price.",
          );
        if (job.quoteAcceptedAt) return job;
        const now = Date.now();
        tx.update(ref, { quoteAcceptedAt: now, updatedAt: now });
        return { ...job, quoteAcceptedAt: now, updatedAt: now };
      });
      return reply({ job: asGuest(job), uploadsEnabled: uploadsEnabled() });
    }
    if (data.action !== "create")
      throw new DeskError(400, "Unknown request action.");
    const id = codeId(data.code);
    await limit(req, "create");
    // The browser creates a high-entropy private code. A retry with the same code
    // retrieves the existing job and cannot overwrite its contents.
    const job = await database().runTransaction(async (tx) => {
      const ref = jobRef(id);
      const snap = await tx.get(ref);
      if (snap.exists) return record(snap.data());
      const catalog = catalogFromSnapshot(await tx.get(catalogRef()));
      const { id: validatedId, ...values } = validateNew(
        data,
        liveGroups(catalog),
      );
      if (validatedId !== id) throw new DeskError(400, "Invalid request.");
      const now = Date.now();
      const entry = getCatalogItem(
        catalog,
        catalogGroup(values.category) ?? "",
        values.service,
      );
      const profile = values.kind === "request" ? profileFor(catalogGroup(values.category) ?? "", values.service, values.details) : null;
      const created = {
        ...values,
        requirements: profile ? profileChecklist(profile) : (entry?.requirements ?? []),
        servicePortal: entry?.portal ?? null,
        reference: "GT-" + id.slice(0, 10).toUpperCase(),
        status: "New" as const,
        createdAt: now,
        updatedAt: now,
        quoteKobo: null,
        quoteAcceptedAt: null,
        consentAt: now,
        publicNote: "",
        attachments: [],
        uploadAttempts: 0,
      };
      tx.create(ref, created);
      return created;
    });
    return reply({ job: asGuest(job), uploadsEnabled: uploadsEnabled() });
  } catch (e) {
    return failure(e);
  }
}
