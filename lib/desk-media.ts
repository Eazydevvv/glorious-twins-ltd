import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { DeskError } from "./desk-server";
import { MAX_FILE_BYTES, type Attachment } from "./desk-types";

export function media() {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  )
    throw new DeskError(
      503,
      "Document uploads are not enabled. Please contact our team.",
    );
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}
// Structural checks only: do not extract archives or treat them as malware-scanned.
function looksLikeDocx(b: Buffer) {
  for (let end = b.length - 22; end >= Math.max(0, b.length - 65557); end--) {
    if (b.readUInt32LE(end) !== 0x06054b50 ||
        end + 22 + b.readUInt16LE(end + 20) !== b.length) continue;
    const count = b.readUInt16LE(end + 10), size = b.readUInt32LE(end + 12), start = b.readUInt32LE(end + 16);
    if (b.readUInt16LE(end + 4) || b.readUInt16LE(end + 6) ||
        b.readUInt16LE(end + 8) !== count || count < 2 || count > 500 || start + size !== end) return false;
    let pos = start, total = 0;
    const names = new Set<string>();
    for (let n = 0; n < count; n++) {
      if (pos + 46 > end || b.readUInt32LE(pos) !== 0x02014b50) return false;
      const flags = b.readUInt16LE(pos + 8), method = b.readUInt16LE(pos + 10);
      const compressed = b.readUInt32LE(pos + 20), expanded = b.readUInt32LE(pos + 24);
      const lengths = b.readUInt16LE(pos + 28) + b.readUInt16LE(pos + 30) + b.readUInt16LE(pos + 32);
      const offset = b.readUInt32LE(pos + 42);
      if ((flags & 1) || ![0,8].includes(method) || pos + 46 + lengths > end ||
          offset + 30 > start || b.readUInt32LE(offset) !== 0x04034b50 ||
          offset + 30 + b.readUInt16LE(offset + 26) + b.readUInt16LE(offset + 28) + compressed > start) return false;
      total += expanded;
      if (total > 30 * 1024 * 1024) return false;
      const name = b.subarray(pos + 46, pos + 46 + b.readUInt16LE(pos + 28)).toString("utf8");
      const lower = name.toLowerCase();
      if (!name || name.startsWith("/") || name.includes("\\") || name.includes(":") ||
          name.split("/").includes("..") || names.has(name) ||
          /vbaproject|(^|\/)embeddings\/|\.(exe|dll|bat|cmd|ps1|js|vbs|bin|docm)$/.test(lower)) return false;
      names.add(name);
      pos += 46 + lengths;
    }
    return pos === end && names.has("[Content_Types].xml") && names.has("word/document.xml");
  }
  return false;
}
export function detectFile(data: Uint8Array, name: string) {
  if (!data.length || data.length > MAX_FILE_BYTES)
    throw new DeskError(413, "Each file must be between 1 byte and 3 MB.");
  const b = Buffer.from(data);
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf") && b.subarray(0, 5).toString("ascii") === "%PDF-")
    return "pdf";
  if (/\.jpe?g$/.test(lower) && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
    return "jpg";
  if (
    lower.endsWith(".png") &&
    b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "png";
  if (lower.endsWith(".docx") && looksLikeDocx(b)) return "docx";
  throw new DeskError(
    415,
    "Choose a valid PDF, JPG or PNG, or a DOCX for an eligible project document.",
  );
}
export async function uploadPrivate(
  data: Uint8Array,
  id: string,
): Promise<void> {
  const cld = media();
  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cld.uploader.upload_stream(
      {
        public_id: id,
        resource_type: "raw",
        type: "authenticated",
        overwrite: false,
        timeout: 30000,
      },
      (error, result) => {
        if (error || !result)
          reject(new Error("Upload provider rejected the file."));
        else resolve(result);
      },
    );
    stream.on("error", reject);
    stream.end(Buffer.from(data));
  });
  if (
    result.public_id !== id ||
    result.resource_type !== "raw" ||
    result.type !== "authenticated"
  )
    throw new Error("Unexpected asset delivery type.");
}
export async function destroyPrivate(id: string) {
  const result = await media().uploader.destroy(id, {
    resource_type: "raw",
    type: "authenticated",
    invalidate: true,
  });
  if (!["ok", "not found"].includes(result.result))
    throw new Error("Could not remove file.");
}
export async function downloadPrivate(file: Attachment) {
  // The signing secret and short-lived download URL never go to the browser.
  const url = media().utils.private_download_url(file.publicId, "", {
    resource_type: "raw",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 90,
    attachment: true,
  });
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw new DeskError(
      502,
      "The document could not be downloaded. Check the Cloudinary configuration.",
    );
  const data = await response.arrayBuffer();
  if (data.byteLength > MAX_FILE_BYTES || data.byteLength !== file.bytes)
    throw new DeskError(502, "The returned file was unexpected.");
  const filename = file.name.replace(/[^\w. -]/g, "_").slice(0, 100);
  return new Response(data, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": 'attachment; filename="' + filename + '"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
