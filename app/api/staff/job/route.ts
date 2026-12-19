import {
  asStaff,
  DeskError,
  failure,
  jobRef,
  record,
  reply,
  requireStaff,
  validId,
} from "@/lib/desk-server";
import { loadCatalog } from "@/lib/catalog-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    await requireStaff(req);
    const id = validId(new URL(req.url).searchParams.get("id"));
    const [snap, catalog] = await Promise.all([
      jobRef(id).get(),
      loadCatalog(),
    ]);
    if (!snap.exists) throw new DeskError(404, "Request not found.");
    const events = await jobRef(id).collection("events").orderBy("at","desc").limit(50).get();
    return reply({ job: asStaff(id, record(snap.data())), catalog,
      events: events.docs.map(d => { const e=d.data(); return {id:d.id,at:e.at,staffUid:e.staffUid,staffEmail:e.staffEmail??"",action:e.action,...(e.status?{status:e.status}:{}),...(e.receipt?{receipt:e.receipt}:{}),...(typeof e.amountKobo==="number"?{amountKobo:e.amountKobo}:{}),...(e.reason?{reason:e.reason}:{})}; }) });
  } catch (e) {
    return failure(e);
  }
}
