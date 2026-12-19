import type { GuestJob, StaffJob } from "./desk-types";
import type { CatalogState } from "./catalog-model";
export function newTrackingCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return (
    "GT-" +
    Array.from(bytes, (x) => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}
export async function readResponse<T>(response: Response): Promise<T> {
  if (response.status === 413)
    throw new Error("The file or request is too large.");
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : "Could not complete the request. Try again.",
    );
  if (data === null)
    throw new Error("The server returned an unreadable response.");
  return data as T;
}
export async function postGuest(data: Record<string, unknown>) {
  return readResponse<{ job: GuestJob; uploadsEnabled: boolean }>(
    await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
    }),
  );
}
export async function getStaff(token: string) {
  return readResponse<{ jobs: StaffJob[]; catalog: CatalogState }>(
    await fetch("/api/staff", {
      headers: { Authorization: "Bearer " + token },
      cache: "no-store",
    }),
  );
}
