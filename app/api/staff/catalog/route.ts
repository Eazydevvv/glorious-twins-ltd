import {
  applyCatalogEdit,
  catalogFromSnapshot,
  catalogRef,
  loadCatalog,
} from "@/lib/catalog-server";
import {
  database,
  failure,
  jsonBody,
  reply,
  requireStaff,
  verifyOrigin,
} from "@/lib/desk-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    await requireStaff(req);
    return reply({ catalog: await loadCatalog() });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    verifyOrigin(req);
    const staffUid = await requireStaff(req);
    const data = await jsonBody(req);
    const ref = catalogRef();
    const result = await database().runTransaction(async (tx) => {
      const current = catalogFromSnapshot(await tx.get(ref));
      const { next, before, after } = applyCatalogEdit(current, data);
      tx.set(ref, next);
      tx.create(ref.collection("events").doc(String(next.revision)), {
        staffUid,
        action: data.action,
        at: Date.now(),
        before,
        after,
      });
      return next;
    });
    return reply({ catalog: result });
  } catch (e) {
    return failure(e);
  }
}
