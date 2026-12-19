import { loadCatalog } from "@/lib/catalog-server";
import { publicCatalog } from "@/lib/catalog-model";
import { failure, reply, uploadsEnabled } from "@/lib/desk-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return reply({ catalog: publicCatalog(await loadCatalog()), uploadsEnabled: uploadsEnabled() });
  } catch (e) {
    return failure(e);
  }
}
