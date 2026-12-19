import { groups, serviceGuide, type Guide, type Price } from "./catalog";
import { profileFor, profileChecklist } from "./application-profiles";
import { portalFor, type PortalId } from "./portals";
export type CatalogItem = {
  groupId: string;
  name: string;
  active: boolean;
  description: string;
  requirements: string[];
  notes: string[];
  price: number | null;
  prices: Price[] | null;
  portal: PortalId | null;
};
export type CatalogState = { revision: number; items: CatalogItem[] };
export const MAX_SERVICES = 180;
export function defaultCatalog(): CatalogState {
  return {
    revision: 0,
    items: groups.flatMap(([groupId, , ...items]) =>
      items.map((name): CatalogItem => {
        const g = serviceGuide(groupId, name);
        const profile = profileFor(groupId,name);
        return {
          groupId,
          name,
          active: true,
          description: g.description,
          requirements: profile ? profileChecklist(profile) : g.requirements,
          notes: profile ? [profile.intro, "Official identity, health and sensitive information must be completed by the applicant on the official platform."] : (g.notes ?? []),
          price: g.price ?? null,
          prices: g.prices ?? null,
          portal: portalFor(groupId, name),
        };
      }),
    ).concat([
      {
        groupId: "digital-services",
        name: "Affidavit assistance",
        active: true,
        description: "Change-of-name affidavit assistance: prepare the deponent and name-change information for review. The appropriate court issues the affidavit.",
        requirements: ["Deponent details, origin, residence and occupation", "Old name, new name, reason and date of event", "Applicant email, phone number and preferred court", "Deponent NIN and religion: supply personally on the official court portal"],
        notes: ["The applicant completes official identity and oath steps personally. Do not send NIN, religious affiliation, signatures or passwords through our website or WhatsApp."],
        price: null,
        prices: null,
        portal: "oyo-affidavit" as PortalId,
      },
      {
        groupId: "digital-services",
        name: "I Am Alive confirmation",
        active: true,
        description: "Assistance for pensioners using PTAD's official I Am Alive confirmation service.",
        requirements: ["Confirm that you need PTAD pensioner confirmation", "The pensioner must personally complete verification"],
        notes: ["Do not send bank details, pension numbers, credentials or biometric information through this form."],
        price: null,
        prices: null,
        portal: "ptad-alive" as PortalId,
      },
    ]),
  };
}
export function publicCatalog(state: CatalogState): CatalogState {
  return {
    revision: state.revision,
    items: state.items.filter((i) => i.active).map(item => {
      const profile = profileFor(item.groupId,item.name);
      return profile ? {...item, requirements: profileChecklist(profile), notes: [profile.intro]} : item;
    }),
  };
}
export function liveGroups(state: CatalogState): string[][] {
  return groups
    .map(([id, title]) => [
      id,
      title,
      ...state.items
        .filter((i) => i.groupId === id && i.active)
        .map((i) => i.name),
    ])
    .filter((g) => g.length > 2);
}
export function getCatalogItem(
  state: CatalogState,
  groupId: string,
  name: string,
) {
  return (
    state.items.find((i) => i.groupId === groupId && i.name === name) ?? null
  );
}
export function liveGuide(
  state: CatalogState,
  groupId: string,
  name: string,
): Guide {
  const item = getCatalogItem(state, groupId, name);
  if (!item) return serviceGuide(groupId, name);
  const profile = profileFor(groupId,name);
  return {
    description: item.description,
    requirements: profile ? profileChecklist(profile) : item.requirements,
    notes: profile ? [profile.intro] : item.notes,
    ...(item.price !== null ? { price: item.price } : {}),
    ...(item.prices !== null ? { prices: item.prices } : {}),
  };
}
export function catalogGroup(category: string) {
  const found = groups.find((g) => g[1] === category);
  // Keep older jobs visible without guessing their university/portal.
  return found?.[0] ?? null;
}
export function currentListedAmount(
  state: CatalogState,
  category: string,
  name: string,
  details: Record<string, string>,
) {
  const groupId = catalogGroup(category);
  if (!groupId) return null;
  const item = getCatalogItem(state, groupId, name);
  if (!item || !item.active) return null;
  return item.prices
    ? (item.prices.find((p) => p.label === details["Transcript type"])?.naira ??
        null)
    : item.price;
}
export function isBuiltin(group: string, name: string) {
  return groups.some((g) => g[0] === group && g.slice(2).includes(name));
}
export function resolveLiveGroup(state: CatalogState, id: string | null) {
  const alias: Record<string, string> = {
    "student-services": "ui-main",
    transcripts: "ui-main",
    "nerd-nysc": "ui-main",
  };
  const active = liveGroups(state);
  return (
    active.find((g) => g[0] === (id ? (alias[id] ?? id) : "")) ??
    active[0] ??
    null
  );
}
export function requiresOfficialFeeReview(item: CatalogItem | null) {
  return !!item?.portal;
}
