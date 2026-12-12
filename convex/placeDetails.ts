import {maxTripStops} from "../src/lib/trip";
import {v} from "convex/values";
import {internalMutation} from "./_generated/server";
import {phrase,placeGuide} from "./schema";
import {placeContext} from "./lib/placeContext";

export const saveOptionDetails=internalMutation({
  args:{
    tripId:v.id("trips"),order:v.number(),optionId:v.string(),expectedContext:v.string(),guide:v.optional(placeGuide),phrases:v.optional(v.array(phrase))
  },
  handler:async(ctx,args)=>{
    const trip=await ctx.db.get(args.tripId);
    if(!trip)return false;
    const rows=await ctx.db.query("slots").withIndex("by_trip",q=>q.eq("tripId",args.tripId)).take(maxTripStops);
    const row=rows.find(item=>item.order===args.order);
    const selected=row?.options.find(option=>option.id===args.optionId);
    if(!row||!selected||placeContext(trip,selected,!!args.phrases)!==args.expectedContext)return false;
    await ctx.db.patch(row._id,{options:row.options.map(option=>option.id!==selected.id?option:{
      ...option,...(args.guide?{guide:args.guide}:{}),...(args.phrases?{situationalPhrases:args.phrases,coachSource:"grok" as const}:{})
    })});
    return true;
  }
});
