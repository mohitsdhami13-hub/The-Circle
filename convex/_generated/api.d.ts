/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as advisory from "../advisory.js";
import type * as assignRoles from "../assignRoles.js";
import type * as auth from "../auth.js";
import type * as chains from "../chains.js";
import type * as comments from "../comments.js";
import type * as credits from "../credits.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as matching_effortBalance from "../matching/effortBalance.js";
import type * as matching_graph from "../matching/graph.js";
import type * as matching_openChain from "../matching/openChain.js";
import type * as matching_threeCycle from "../matching/threeCycle.js";
import type * as matching_twoCycle from "../matching/twoCycle.js";
import type * as matching_types from "../matching/types.js";
import type * as network from "../network.js";
import type * as offers from "../offers.js";
import type * as ratings from "../ratings.js";
import type * as roles from "../roles.js";
import type * as seed from "../seed.js";
import type * as seedHack from "../seedHack.js";
import type * as seedMaze from "../seedMaze.js";
import type * as skills from "../skills.js";
import type * as testAuth from "../testAuth.js";
import type * as testQuery from "../testQuery.js";
import type * as tradeLoops from "../tradeLoops.js";
import type * as trust from "../trust.js";
import type * as unsent from "../unsent.js";
import type * as users from "../users.js";
import type * as wants from "../wants.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  advisory: typeof advisory;
  assignRoles: typeof assignRoles;
  auth: typeof auth;
  chains: typeof chains;
  comments: typeof comments;
  credits: typeof credits;
  crons: typeof crons;
  http: typeof http;
  "matching/effortBalance": typeof matching_effortBalance;
  "matching/graph": typeof matching_graph;
  "matching/openChain": typeof matching_openChain;
  "matching/threeCycle": typeof matching_threeCycle;
  "matching/twoCycle": typeof matching_twoCycle;
  "matching/types": typeof matching_types;
  network: typeof network;
  offers: typeof offers;
  ratings: typeof ratings;
  roles: typeof roles;
  seed: typeof seed;
  seedHack: typeof seedHack;
  seedMaze: typeof seedMaze;
  skills: typeof skills;
  testAuth: typeof testAuth;
  testQuery: typeof testQuery;
  tradeLoops: typeof tradeLoops;
  trust: typeof trust;
  unsent: typeof unsent;
  users: typeof users;
  wants: typeof wants;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
};
