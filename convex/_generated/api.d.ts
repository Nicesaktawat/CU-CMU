/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as actions_contextEngine from "../actions/contextEngine.js";
import type * as actions_exaSearch from "../actions/exaSearch.js";
import type * as actions_grokAgent from "../actions/grokAgent.js";
import type * as actions_placeIntelligence from "../actions/placeIntelligence.js";
import type * as actions_voice from "../actions/voice.js";
import type * as auth from "../auth.js";
import type * as destinationCatalog from "../destinationCatalog.js";
import type * as functions from "../functions.js";
import type * as lib_grok from "../lib/grok.js";
import type * as lib_placeContext from "../lib/placeContext.js";
import type * as lib_plannerSchemas from "../lib/plannerSchemas.js";
import type * as placeDetails from "../placeDetails.js";
import type * as tripManagement from "../tripManagement.js";
import type * as trips from "../trips.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "actions/contextEngine": typeof actions_contextEngine;
  "actions/exaSearch": typeof actions_exaSearch;
  "actions/grokAgent": typeof actions_grokAgent;
  "actions/placeIntelligence": typeof actions_placeIntelligence;
  "actions/voice": typeof actions_voice;
  auth: typeof auth;
  destinationCatalog: typeof destinationCatalog;
  functions: typeof functions;
  "lib/grok": typeof lib_grok;
  "lib/placeContext": typeof lib_placeContext;
  "lib/plannerSchemas": typeof lib_plannerSchemas;
  placeDetails: typeof placeDetails;
  tripManagement: typeof tripManagement;
  trips: typeof trips;
  users: typeof users;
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
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
