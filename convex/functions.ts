import {
  queryGeneric, mutationGeneric, internalQueryGeneric, internalMutationGeneric, actionGeneric, internalActionGeneric,
  type QueryBuilder, type MutationBuilder, type GenericQueryCtx, type DataModelFromSchemaDefinition
} from "convex/server";
import type {GenericId} from "convex/values";
import schema from "./schema";

type Model = DataModelFromSchemaDefinition<typeof schema>;
export const query: QueryBuilder<Model,"public"> = queryGeneric;
export const mutation: MutationBuilder<Model,"public"> = mutationGeneric;
export const internalQuery: QueryBuilder<Model,"internal"> = internalQueryGeneric;
export const internalMutation: MutationBuilder<Model,"internal"> = internalMutationGeneric;
export const action = actionGeneric;
export const internalAction = internalActionGeneric;
export type Reader = GenericQueryCtx<Model>;
export type TripId = GenericId<"trips">;
