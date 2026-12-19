import "server-only";
import { database, DeskError, string } from "./desk-server";
import {
  defaultCatalog,
  getCatalogItem,
  isBuiltin,
  MAX_SERVICES,
  type CatalogItem,
  type CatalogState,
} from "./catalog-model";
import { groups } from "./catalog";
import { allowedPortals, type PortalId } from "./portals";
import type { DocumentSnapshot } from "firebase-admin/firestore";
export const catalogRef = () =>
  database().collection("gtConfiguration").doc("catalog");
export function catalogFromSnapshot(snap: DocumentSnapshot): CatalogState {
  if (!snap.exists) return defaultCatalog();
  const data = snap.data();
  if (
    !data ||
    !Number.isSafeInteger(data.revision) ||
    data.revision < 1 ||
    !Array.isArray(data.items) ||
    data.items.length > MAX_SERVICES
  )
    throw new DeskError(503, "The catalogue needs staff review.");
  // Only this server-controlled collection can write the catalogue.
  return { revision: data.revision, items: data.items as CatalogItem[] };
}
export async function loadCatalog(): Promise<CatalogState> {
  return catalogFromSnapshot(await catalogRef().get());
}
function amount(value: unknown): number | null {
  if (value === null) return null;
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 9999999 ||
    !Number.isSafeInteger(Math.round(value * 100)) ||
    Math.abs(value * 100 - Math.round(value * 100)) > 0.00001
  )
    throw new DeskError(
      400,
      "Prices must be non-negative Naira amounts with at most two decimal places.",
    );
  return Math.round(value * 100) / 100;
}
function requirements(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 10)
    throw new DeskError(400, "Enter up to 10 requirements.");
  return [...new Set(value.map((v) => string(v, 180, 1)))];
}
export function applyCatalogEdit(
  state: CatalogState,
  data: Record<string, unknown>,
): { next: CatalogState; before: CatalogItem | null; after: CatalogItem } {
  if (data.expectedRevision !== state.revision)
    throw new DeskError(409, "The catalogue changed. Refresh before saving.");
  const groupId = string(data.groupId, 40, 1),
    name = string(data.name, 100, 2);
  if (!groups.some((g) => g[0] === groupId))
    throw new DeskError(400, "Choose a valid category.");
  const before = getCatalogItem(state, groupId, name);
  const create = data.action === "create";
  if (!create && data.action !== "edit")
    throw new DeskError(400, "Unknown catalogue action.");
  if (create) {
    if (state.items.length >= MAX_SERVICES)
      throw new DeskError(400, "The service limit has been reached.");
    if (!/^[\p{L}\p{N}][\p{L}\p{N} ()&'.,+\-]{1,99}$/u.test(name))
      throw new DeskError(400, "Enter a simple service name.");
    if (
      state.items.some(
        (i) =>
          i.groupId === groupId && i.name.toLowerCase() === name.toLowerCase(),
      ) ||
      groups.some((g) =>
        g.slice(2).some((n) => n.toLowerCase() === name.toLowerCase()),
      )
    )
      throw new DeskError(
        409,
        "That service name is already reserved or in use. Edit its existing entry instead.",
      );
  } else if (!before) throw new DeskError(404, "Service not found.");
  if (typeof data.active !== "boolean")
    throw new DeskError(400, "Choose whether the service is visible.");
  const description = string(data.description, 400, 3);
  const reqs = requirements(data.requirements);
  const builtIn = !!before && isBuiltin(groupId, name);
  let portal: PortalId | null = before?.portal ?? null;
  if (!builtIn) {
    if (data.portal === null) portal = null;
    else if (
      typeof data.portal === "string" &&
      allowedPortals(groupId).includes(data.portal as PortalId)
    )
      portal = data.portal as PortalId;
    else
      throw new DeskError(400, "Choose an approved portal for this category.");
  } else if (data.portal !== portal)
    throw new DeskError(
      400,
      "The official destination of an existing service is fixed.",
    );
  const options = before?.prices ?? null;
  let prices: CatalogItem["prices"] = null,
    price: number | null = null;
  if (options) {
    if (
      !Array.isArray(data.prices) ||
      data.prices.length !== options.length ||
      data.price !== null
    )
      throw new DeskError(
        400,
        "Keep all transcript options and set a price for each.",
      );
    prices = options.map((p, index) => {
      const row = data.prices as unknown[];
      const v = row[index];
      if (
        !v ||
        typeof v !== "object" ||
        Array.isArray(v) ||
        (v as Record<string, unknown>).label !== p.label
      )
        throw new DeskError(400, "Transcript option names cannot be changed.");
      return {
        label: p.label,
        naira: amount((v as Record<string, unknown>).naira),
      };
    });
  } else {
    if (data.prices !== null)
      throw new DeskError(
        400,
        "This service has one indicative price or is subject to quotation.",
      );
    price = amount(data.price);
  }
  const after: CatalogItem = {
    groupId,
    name,
    active: data.active,
    description,
    requirements: reqs,
    notes: before?.notes ?? [],
    price,
    prices,
    portal,
  };
  // No hard deletion: archived entries still support existing requests.
  const items = create
    ? [...state.items, after]
    : state.items.map((i) =>
        i.groupId === groupId && i.name === name ? after : i,
      );
  if (!items.some((i) => i.active))
    throw new DeskError(400, "Keep at least one service visible.");
  const next = { revision: state.revision + 1, items };
  if (Buffer.byteLength(JSON.stringify(next), "utf8") > 750000)
    throw new DeskError(400, "The catalogue is too large.");
  return { next, before, after };
}
