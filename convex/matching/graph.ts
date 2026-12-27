import {
  computeOfferEffortValue,
  type AdjacencyList,
  type Edge,
  type OfferData,
  type WantData,
} from "./types";

function isOfferOpen(offer: OfferData): boolean {
  if (offer.status !== undefined) {
    return offer.status === "open" && !offer.locked;
  }
  return !offer.locked;
}

function isWantOpen(want: WantData): boolean {
  return want.status === undefined || want.status === "open";
}

export function buildGraph(offers: OfferData[], wants: WantData[]): AdjacencyList {
  const offersBySkill = new Map<string, OfferData[]>();
  for (const offer of offers) {
    if (!isOfferOpen(offer)) continue;

    const key = offer.skillId as string;
    const existing = offersBySkill.get(key);
    if (existing) {
      existing.push(offer);
    } else {
      offersBySkill.set(key, [offer]);
    }
  }

  const adjacency: AdjacencyList = new Map();

  for (const want of wants) {
    if (!isWantOpen(want)) continue;

    const matchingOffers = offersBySkill.get(want.skillId as string);
    if (!matchingOffers) continue;

    for (const offer of matchingOffers) {
      if (offer.userId === want.userId) continue;

      const effortValue = computeOfferEffortValue(offer.effortUnits, offer.tier);

      const edge: Edge = {
        from: offer.userId,
        to: want.userId,
        skillId: offer.skillId,
        offerId: offer._id,
        wantId: want._id,
        effortValue,
      };

      const fromKey = offer.userId as string;
      const existing = adjacency.get(fromKey);
      if (existing) {
        existing.push(edge);
      } else {
        adjacency.set(fromKey, [edge]);
      }
    }
  }

  return adjacency;
}

/**
 * Indexes all directed edges in reverse direction so looking up `${u}:${v}`
 * yields every edge `v -> u` (preserving parallel edges for multi-skill pairs).
 */
export function buildReverseIndex(adjacency: AdjacencyList): Map<string, Edge[]> {
  const reverse = new Map<string, Edge[]>();
  for (const [, edges] of adjacency) {
    for (const edge of edges) {
      const key = `${edge.to}:${edge.from}`;
      const bucket = reverse.get(key);
      if (bucket) {
        bucket.push(edge);
      } else {
        reverse.set(key, [edge]);
      }
    }
  }
  return reverse;
}
