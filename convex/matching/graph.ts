

import { Id } from "../_generated/dataModel";
import type { AdjacencyList, Edge } from "./types";


const TIER_MULTIPLIERS: Record<string, number> = {
  general: 1.0,
  skilled: 1.5,
  custom: 2.0,
};


interface OfferData {
  _id: Id<"offers">;
  userId: Id<"users">;
  skillId: Id<"skills">;
  effortUnits: number;
  tier: string;
  locked: boolean;
}

interface WantData {
  _id: Id<"wants">;
  userId: Id<"users">;
  skillId: Id<"skills">;
  effortUnits: number;
  tier: string;
}


export function buildGraph(offers: OfferData[], wants: WantData[]): AdjacencyList {
  
  const offersBySkill = new Map<string, OfferData[]>();
  for (const offer of offers) {
    if (offer.locked) continue; 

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
    const matchingOffers = offersBySkill.get(want.skillId as string);
    if (!matchingOffers) continue;

    for (const offer of matchingOffers) {
      
      if (offer.userId === want.userId) continue;

      const effortValue =
        offer.effortUnits * 0.5 * (TIER_MULTIPLIERS[offer.tier] ?? 1.0);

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


export function buildReverseIndex(adjacency: AdjacencyList): Map<string, Edge> {
  const reverse = new Map<string, Edge>();
  for (const [, edges] of adjacency) {
    for (const edge of edges) {
      
      const key = `${edge.to}:${edge.from}`;
      
      if (!reverse.has(key)) {
        reverse.set(key, edge);
      }
    }
  }
  return reverse;
}
