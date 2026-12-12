import {v} from "convex/values";
import {internalMutation,internalQuery,query} from "./_generated/server";
import {discoveryItem} from "./schema";

const key=(value:string)=>value.toLowerCase().trim();
export const read=internalQuery({
  args:{city:v.string(),category:v.string()},
  handler:async(ctx,{city,category})=>ctx.db.query("destinationCatalog").withIndex("by_city_category",q=>q.eq("city",key(city)).eq("category",category)).unique()
});

export const save=internalMutation({
  args:{city:v.string(),category:v.string(),items:v.array(discoveryItem)},
  handler:async(ctx,{city,category,items})=>{
    const existing=await ctx.db.query("destinationCatalog").withIndex("by_city_category",q=>q.eq("city",key(city)).eq("category",category)).unique();
    if(!items.length&&existing?.items.length)return;
    const data={items:items.slice(0,12),updatedAt:Date.now()};
    if(existing)await ctx.db.patch(existing._id,data);
    else await ctx.db.insert("destinationCatalog",{city:key(city),category,...data});
  }
});


export const browse=query({
  args:{destination:v.string()},
  handler:async(ctx,{destination})=>{
    if(!await ctx.auth.getUserIdentity()||destination.length>100)return [];
    const names=[...new Set(key(destination).split("+").map(name=>name.trim()).filter(Boolean))].slice(0,3);
    const rows=await Promise.all(names.map(city=>ctx.db.query("destinationCatalog").withIndex("by_city_category",q=>q.eq("city",city).eq("category","activities")).unique()));
    return rows.flatMap(row=>row?.items??[]);
  }
});
