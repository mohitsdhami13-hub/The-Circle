

import { Id } from "../_generated/dataModel";


export interface Edge {
  from: Id<"users">;
  to: Id<"users">;
  skillId: Id<"skills">;
  offerId: Id<"offers">;
  wantId: Id<"wants">;
  
  effortValue: number;
}


export interface LoopMember {
  giverId: Id<"users">;
  receiverId: Id<"users">;
  skillId: Id<"skills">;
  offerId: Id<"offers">;
  wantId: Id<"wants">;
  
  givenEffort: number;
}


export interface CandidateLoop {
  members: LoopMember[];
  type: "2-cycle" | "3-cycle";
  
  balanceScore: number;
}


export type AdjacencyList = Map<string, Edge[]>;
