import {
  bytes,
  codeId,
  database,
  DeskError,
  failure,
  jobRef,
  limit,
  randomId,
  record,
  reply,
  uploadsEnabled,
  verifyOrigin,
  asGuest,
} from "@/lib/desk-server";
import { destroyPrivate, detectFile, uploadPrivate } from "@/lib/desk-media";
import {
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_UPLOAD_ATTEMPTS,
  type Attachment,
} from "@/lib/desk-types";
import { catalogGroup } from "@/lib/catalog-model";
import { uploadDocuments } from "@/lib/application-profiles";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(req: Request) {
  try {
    verifyOrigin(req);
    if (!uploadsEnabled())
      throw new DeskError(503, "Document uploads are awaiting setup.");
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.startsWith("multipart/form-data;"))
      throw new DeskError(415, "Select a document to upload.");
    const payload = await bytes(req, MAX_FILE_BYTES + 65536);
    let form: FormData;
    try {
      form = await new Response(payload, {
        headers: { "content-type": contentType },
      }).formData();
    } catch {
      throw new DeskError(400, "Invalid upload.");
    }
    if (form.getAll("file").length !== 1 || form.getAll("code").length !== 1)
      throw new DeskError(400, "Upload one file at a time.");
    const labelInput = form.get("label");
    if (form.getAll("label").length > 1 || (labelInput !== null && typeof labelInput !== "string")) throw new DeskError(400, "Select one document type.");
    const requestedLabel = labelInput || "Supporting document";
    const file = form.get("file");
    if (!(file instanceof File))
      throw new DeskError(400, "Select a file first.");
    const id = codeId(form.get("code"));
    if (file.size > MAX_FILE_BYTES)
      throw new DeskError(413, "Maximum file size is 3 MB.");
    const data = new Uint8Array(await file.arrayBuffer());
    const ext = detectFile(data, file.name);
    const name =
      file.name.replace(/[^\w. -]/g, "_").slice(0, 100) || "document." + ext;
    await limit(req, "upload");
    const ref = jobRef(id),
      db = database(),
      fileId = randomId();
    const attachment: Attachment = {
      id: fileId,
      name,
      bytes: data.length,
      state: "uploading",
      publicId: "glorious-twins/requests/" + id + "/" + fileId + "." + ext,
    };
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new DeskError(404, "Request not found.");
      const job = record(snap.data());
      if (
        job.kind !== "request" ||
        ["Completed", "Cancelled"].includes(job.status)
      )
        throw new DeskError(409, "Files cannot be added to this request.");
      const allowed = uploadDocuments(catalogGroup(job.category) ?? "", job.service, job.details);
      const spec = allowed.find(d => d.label === requestedLabel);
      if (!spec || !spec.types.includes(ext)) throw new DeskError(415, "Choose an allowed document type and file format for this service.");
      attachment.label = spec.label;
      if (
        job.attachments.filter(
          (a) => a.state === "ready" || a.state === "uploading",
        ).length >= MAX_FILES
      )
        throw new DeskError(
          400,
          "The " + MAX_FILES + "-file limit for this request has been reached.",
        );
      if (job.uploadAttempts >= MAX_UPLOAD_ATTEMPTS)
        throw new DeskError(
          429,
          "The upload attempt limit has been reached. Please contact us.",
        );
      tx.update(ref, {
        attachments: [...job.attachments, attachment],
        uploadAttempts: job.uploadAttempts + 1,
        updatedAt: Date.now(),
      });
    });
    const finish = (state: Attachment["state"]) =>
      db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw new Error("Job no longer exists");
        const job = record(snap.data());
        if (
          !job.attachments.some(
            (a) => a.id === fileId && a.state === "uploading",
          )
        )
          throw new Error("Upload slot not available");
        if (
          state === "ready" &&
          ["Completed", "Cancelled"].includes(job.status)
        )
          throw new DeskError(409, "This job has closed.");
        const updated = {
          ...job,
          updatedAt: Date.now(),
          attachments: job.attachments.map((a) =>
            a.id === fileId ? { ...a, state } : a,
          ),
        };
        tx.update(ref, {
          attachments: updated.attachments,
          updatedAt: updated.updatedAt,
        });
        return updated;
      });
    try {
      await uploadPrivate(data, attachment.publicId);
      const job = await finish("ready");
      return reply({ job: asGuest(job), uploadsEnabled: true });
    } catch {
      try {
        await destroyPrivate(attachment.publicId);
      } catch {
        console.error("Upload cleanup requires review", fileId);
      }
      try {
        await finish("failed");
      } catch {
        console.error("Upload status requires review", fileId);
      }
      throw new DeskError(
        502,
        "Upload failed. Your request is safe; try another file or contact us.",
      );
    }
  } catch (e) {
    return failure(e);
  }
}
