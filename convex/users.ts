import {getAuthUserId} from "@convex-dev/auth/server";
import {v} from "convex/values";
import {components} from "./_generated/api";
import {internalMutation,query} from "./_generated/server";

export const createUser=internalMutation({
  args:{method:v.object({name:v.literal("usernamePassword"),profile:v.object({})})},
  returns:v.id("users"),
  handler:ctx=>ctx.db.insert("users",{})
});

export const account=query({
  args:{},
  handler:async ctx=>{
    const userId=await getAuthUserId(ctx);
    if(!userId)return null;
    const username=await ctx.runQuery(components.authUsername.public.getUsername,{userId});
    return {username};
  }
});
