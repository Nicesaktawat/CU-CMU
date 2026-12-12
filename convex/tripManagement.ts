import {maxTripStops} from "../src/lib/trip";
import {ConvexError, v} from "convex/values";
import {internal} from "./_generated/api";
import {internalMutation, mutation, type MutationCtx} from "./_generated/server";
import {access, option, setupFields} from "./schema";
import {previewArrival} from "../src/lib/arrivalSchedule";
import {authorize, parseWindow, readTripSlots, validateTripSetup, windowWithoutConflict} from "./trips";
import {
  getCityIllustrationConfig, makePhrases, makeTransport, rates, type Option,
} from "../src/lib/trip";

const cleanupBatchSize=64;
const maxSlots=maxTripStops;
const stopKinds=new Set(["Temple","Food","Market","Nature","Beach","Culture","Airport","Cafe","City","Workspace"]);

type StopWindow={dayNumber:number;timeWindow:string};
type SlotRow=Awaited<ReturnType<typeof readTripSlots>>[number];
type TripRow=Awaited<ReturnType<typeof authorize>>;

function validatePlace(place:Pick<Option,"name"|"lat"|"lng"|"iconType"|"budgetPerPersonTHB">) {
  if(!place.name.trim()||place.name.trim().length>120||!stopKinds.has(place.iconType)||
    !Number.isFinite(place.lat)||place.lat<5||place.lat>21||!Number.isFinite(place.lng)||place.lng<97||place.lng>106||
    !Number.isFinite(place.budgetPerPersonTHB)||place.budgetPerPersonTHB<0||place.budgetPerPersonTHB>1e7){
    throw new ConvexError("Enter a valid place name, category, coordinates in Thailand and an estimated cost.");
  }
}

function nextOrder(trip:TripRow,rows:SlotRow[]) {
  return Math.max(trip.nextSlotOrder??1,1,...rows.map(row=>row.order+1));
}

function validateEditable(trip:TripRow) {
  if(trip.status==="researching"||trip.status==="generating"){
    throw new ConvexError("Wait for itinerary generation to finish before editing stops.");
  }
}

async function clearProgress(ctx:MutationCtx,tripId:TripRow["_id"],prefix?:string) {
  const query=ctx.db.query("phraseProgress").withIndex("by_trip_and_key",q=>{
    const scoped=q.eq("tripId",tripId);
    // Each prefix ends in a colon, which is immediately before a semicolon.
    return prefix?scoped.gte("phraseKey",prefix).lt("phraseKey",prefix.slice(0,-1)+";"):scoped;
  });
  const progress=await query.take(cleanupBatchSize);
  const files=new Set(progress.flatMap(item=>item.audioStorageId?[item.audioStorageId]:[]));
  await Promise.all([
    ...progress.map(item=>ctx.db.delete("phraseProgress",item._id)),
    ...[...files].map(id=>ctx.storage.delete(id))
  ]);
  return progress.length===cleanupBatchSize;
}

export const purgeStopProgress=internalMutation({
  args:{...access,prefix:v.string()},
  handler:async(ctx,{tripId,prefix}):Promise<void>=>{
    if(await clearProgress(ctx,tripId,prefix)){
      await ctx.scheduler.runAfter(0,internal.tripManagement.purgeStopProgress,{tripId,prefix});
    }
  }
});

async function purgeDeletedTripBatch(ctx:MutationCtx,tripId:TripRow["_id"]) {
  const [slots,messages,hasMoreProgress]=await Promise.all([
    ctx.db.query("slots").withIndex("by_trip",q=>q.eq("tripId",tripId)).take(cleanupBatchSize),
    ctx.db.query("chatMessages").withIndex("by_trip",q=>q.eq("tripId",tripId)).take(cleanupBatchSize),
    clearProgress(ctx,tripId)
  ]);
  await Promise.all([
    ...slots.map(row=>ctx.db.delete("slots",row._id)),
    ...messages.map(row=>ctx.db.delete("chatMessages",row._id))
  ]);
  if(hasMoreProgress||slots.length===cleanupBatchSize||messages.length===cleanupBatchSize){
    await ctx.scheduler.runAfter(0,internal.tripManagement.purgeDeletedTrip,{tripId});
  }
}

export const purgeDeletedTrip=internalMutation({
  args:access,
  handler:async(ctx,{tripId}):Promise<void>=>{
    if(await ctx.db.get("trips",tripId))return;
    await purgeDeletedTripBatch(ctx,tripId);
  }
});

export const deleteTrip=mutation({
  args:access,
  handler:async(ctx,{tripId}):Promise<void>=>{
    await authorize(ctx,tripId);
    await ctx.db.delete("trips",tripId);
    await purgeDeletedTripBatch(ctx,tripId);
  }
});

export const updateTrip=mutation({
  args:{...access,...setupFields,rebuildPlan:v.optional(v.boolean())},
  handler:async(ctx,{tripId,rebuildPlan,...args}):Promise<void>=>{
    const current=await authorize(ctx,tripId);
    const setup=validateTripSetup(args);
    const rows=await readTripSlots(ctx,tripId);
    const planRevision=(current.planRevision??0)+1;
    const routeChanged=setup.destinationCity!==current.destinationCity
      ||JSON.stringify(setup.nearbyProvinces??[])!==JSON.stringify(current.nearbyProvinces??[]);
    const datesChanged=setup.arrivalDateTime!==current.arrivalDateTime||setup.departureDateTime!==current.departureDateTime;
    if(!rebuildPlan){
      validateEditable(current);
      if(rows.length&&routeChanged)throw new ConvexError("Rebuild the itinerary to change its destinations.");
      if(setup.flightNumber!==current.flightNumber&&rows.some(row=>row.options.some(item=>item.iconType==="Airport"))){
        throw new ConvexError("Rebuild the itinerary to change the flight used for a planned airport transfer.");
      }
      if(rows.length&&datesChanged){
        if(setup.arrivalDateTime.slice(0,10)!==current.arrivalDateTime.slice(0,10)){
          throw new ConvexError("Rebuild the itinerary to change its first date.");
        }
        try{
          for(const row of rows)parseWindow(setup,row);
        }catch{
          throw new ConvexError("These dates exclude an existing stop. Rebuild the itinerary or reschedule the stop first.");
        }
      }
    }
    const mapViewport=routeChanged||rebuildPlan?getCityIllustrationConfig(setup.destinationCity):current.mapViewport;
    const exchangeRateToTHB=setup.homeCurrency===current.homeCurrency?current.exchangeRateToTHB:rates[setup.homeCurrency];
    const rateUpdatedAt=setup.homeCurrency===current.homeCurrency?current.rateUpdatedAt:"";
    const resetDiscovery=setup.hotelName!==current.hotelName||setup.flightNumber!==current.flightNumber||routeChanged||datesChanged||rebuildPlan||setup.flightOrigin!==current.flightOrigin
      ||setup.suggestHotels!==current.suggestHotels||setup.persona!==current.persona
      ||setup.workRequirements!==current.workRequirements||setup.perPersonHomeAmount!==current.perPersonHomeAmount
      ||setup.homeCurrency!==current.homeCurrency||JSON.stringify(setup.interests)!==JSON.stringify(current.interests);
    await ctx.db.patch("trips",tripId,{
      ...setup,mapViewport,exchangeRateToTHB,rateUpdatedAt,planRevision,
      ...(resetDiscovery?{discovery:undefined,exaSources:[],activeFestivals:[],seasonContext:""}:{}),
      ...(rebuildPlan?{status:"researching" as const,statusMessage:undefined,nextSlotOrder:nextOrder(current,rows)}:{})
    });
    const languageChanged=setup.learnerProfile.genderPoliteness!==current.learnerProfile.genderPoliteness
      ||setup.learnerProfile.thaiLevel!==current.learnerProfile.thaiLevel;
    const coachChanged=languageChanged||setup.persona!==current.persona||setup.workRequirements!==current.workRequirements;
    if(!rebuildPlan&&coachChanged){
      const workChanged=setup.workRequirements!==current.workRequirements;
      for(const row of rows){
        await ctx.db.patch(row._id,{options:row.options.map(item=>({
          ...item,coachSource:undefined,guide:workChanged&&item.guide?.workNotes?undefined:item.guide,
          situationalPhrases:languageChanged?makePhrases(item.iconType,item.name,setup.learnerProfile,setup.destinationCity):item.situationalPhrases
        }))});
      }
    }
    if(rebuildPlan){
      for(const row of rows){
        await ctx.db.delete("slots",row._id);
        await ctx.scheduler.runAfter(0,internal.tripManagement.purgeStopProgress,{tripId,prefix:`${row.order}:`});
      }
      await ctx.scheduler.runAfter(0,internal.actions.grokAgent.generateFullTrip,{tripId,expectedRevision:planRevision});
    }
  }
});

export const saveStop=mutation({
  args:{...access,order:v.optional(v.number()),dayNumber:v.number(),timeWindow:v.string(),name:v.string(),
    lat:v.number(),lng:v.number(),iconType:v.string(),budgetPerPersonTHB:v.number(),
    localContext:v.optional(v.string()),sourceUrl:v.optional(v.string())},
  handler:async(ctx,{tripId,order,dayNumber,timeWindow,localContext,sourceUrl,...place}):Promise<number>=>{
    const trip=await authorize(ctx,tripId);
    validateEditable(trip);
    validatePlace(place);
    const rows=await readTripSlots(ctx,tripId);
    const row=order===undefined?undefined:rows.find(item=>item.order===order);
    if(order!==undefined&&!row)throw new ConvexError("That stop is no longer in the itinerary.");
    if(!row&&rows.length>=maxSlots)throw new ConvexError("This trip can hold up to 72 stops.");
    const window=windowWithoutConflict(trip,{dayNumber,timeWindow},rows.filter(item=>item.order!==order));
    const name=place.name.trim();
    if((localContext?.length??0)>500||(sourceUrl!==undefined&&(!/^https?:\/\/[^\s]+$/i.test(sourceUrl)||sourceUrl.length>1500))){
      throw new ConvexError("Choose a valid attraction result.");
    }
    const selected=row?.options[row.selectedOptionIndex];
    const samePlace=selected?.name===name&&selected.lat===place.lat&&selected.lng===place.lng&&selected.iconType===place.iconType;
    if(row?.arrival&&(!samePlace||row.dayNumber!==dayNumber)){
      throw new ConvexError("Clear the recorded arrival before changing this stop’s place or day.");
    }
    const currentOrder=order??nextOrder(trip,rows);
    const details=localContext!==undefined||sourceUrl!==undefined?{localContext:localContext??"",sourceUrl}:{};
    const manualOption:Option=samePlace?{...selected,...place,...details,name}:{
      ...place,name,id:`manual_${(trip.planRevision??0)+1}_${currentOrder}`,
      hashtags:[],localContext:"",...details,etiquetteTip:place.iconType==="Temple"?"Dress respectfully and follow posted visitor rules.":"",
      transportFromPrev:makeTransport(selected?.transportFromPrev.mode??"Walk",name,trip.learnerProfile),
      situationalPhrases:makePhrases(place.iconType,name,trip.learnerProfile,trip.destinationCity),
      isTopRecommendation:selected?.isTopRecommendation??false
    };
    if(row){
      await ctx.db.patch("slots",row._id,{
        dayNumber,timeWindow:window,
        options:row.options.map((item,index)=>index===row.selectedOptionIndex?manualOption:item)
      });
      if(selected&&!samePlace){
        await ctx.scheduler.runAfter(0,internal.tripManagement.purgeStopProgress,{tripId,prefix:`${row.order}:${selected.id}:`});
      }
    }else{
      await ctx.db.insert("slots",{tripId,order:currentOrder,dayNumber,timeWindow:window,slotTheme:"Planned stop",selectedOptionIndex:0,options:[manualOption]});
    }
    await ctx.db.patch("trips",tripId,{
      status:"ready",statusMessage:undefined,planRevision:(trip.planRevision??0)+1,
      nextSlotOrder:row?nextOrder(trip,rows):currentOrder+1
    });
    return currentOrder;
  }
});

export const deleteStop=mutation({
  args:{...access,order:v.number()},
  handler:async(ctx,{tripId,order}):Promise<void>=>{
    const trip=await authorize(ctx,tripId);
    validateEditable(trip);
    const rows=await readTripSlots(ctx,tripId);
    const row=rows.find(item=>item.order===order);
    if(!row)return;
    await ctx.db.delete("slots",row._id);
    await ctx.db.patch("trips",tripId,{planRevision:(trip.planRevision??0)+1,nextSlotOrder:nextOrder(trip,rows)});
    await ctx.scheduler.runAfter(0,internal.tripManagement.purgeStopProgress,{tripId,prefix:`${order}:`});
  }
});

export const appendGrokStops=internalMutation({
  args:{...access,expectedRevision:v.optional(v.number()),userMessage:v.string(),assistantReply:v.string(),
    stops:v.array(v.object({dayNumber:v.number(),timeWindow:v.string(),slotTheme:v.string(),option}))},
  handler:async(ctx,{tripId,expectedRevision,userMessage,assistantReply,stops}):Promise<number[]>=>{
    const trip=await ctx.db.get("trips",tripId);
    if(!trip||trip.status!=="ready"||(expectedRevision!==undefined&&expectedRevision!==(trip.planRevision??0))){
      throw new ConvexError("The itinerary changed. Ask again so the assistant uses the current plan.");
    }
    const rows=await readTripSlots(ctx,tripId);
    if(!stops.length||stops.length>8||rows.length+stops.length>maxSlots){
      throw new ConvexError("Add up to eight stops at a time, with at most 72 stops in the itinerary.");
    }
    const checked:StopWindow[]=[...rows];
    let order=nextOrder(trip,rows);
    const orders:number[]=[];
    for(const stop of stops){
      validatePlace(stop.option);
      const timeWindow=windowWithoutConflict(trip,stop,checked);
      checked.push({dayNumber:stop.dayNumber,timeWindow});
      const phraseIds=new Set(stop.option.situationalPhrases.map(phrase=>phrase.phraseId));
      if(phraseIds.size!==stop.option.situationalPhrases.length||phraseIds.size<2||phraseIds.size>8){
        throw new ConvexError("A suggested stop needs distinct Thai phrases.");
      }
      const {whyTopPick,...fields}=stop.option;
      const optionForSlot={...fields,id:`suggested_${order}`,name:fields.name.trim(),isTopRecommendation:false};
      await ctx.db.insert("slots",{tripId,order,dayNumber:stop.dayNumber,timeWindow,
        slotTheme:stop.slotTheme.trim().slice(0,80)||"Suggested stop",selectedOptionIndex:0,options:[optionForSlot]});
      orders.push(order++);
    }
    await ctx.db.patch("trips",tripId,{nextSlotOrder:order,planRevision:(trip.planRevision??0)+1});
    await ctx.db.insert("chatMessages",{tripId,role:"user",content:userMessage});
    await ctx.db.insert("chatMessages",{tripId,role:"assistant",content:assistantReply,actionTaken:`Added ${orders.length} ${orders.length===1?"stop":"stops"}`});
    return orders;
  }
});

export const saveArrival=mutation({
  args:{...access,order:v.optional(v.number()),at:v.union(v.number(),v.null()),reschedule:v.boolean(),expectedRevision:v.number()},
  handler:async(ctx,{tripId,order,at,reschedule,expectedRevision})=>{
    const trip=await authorize(ctx,tripId);
    validateEditable(trip);
    if((trip.planRevision??0)!==expectedRevision)throw new ConvexError("The itinerary changed. Reopen the arrival form to see the current times.");
    const rows=await readTripSlots(ctx,tripId);
    const slot=order===undefined?undefined:rows.find(row=>row.order===order);
    if(order!==undefined&&!slot)throw new ConvexError("This stop is no longer in the itinerary.");
    if(at!==null){
      const firstDate=Date.parse(trip.arrivalDateTime.slice(0,10)+"T00:00+07:00");
      const lastDate=Date.parse(trip.departureDateTime.slice(0,10)+"T00:00+07:00")+86_400_000;
      if(!Number.isSafeInteger(at)||at%60_000!==0||at>Date.now()||at<firstDate||at>=lastDate){
        throw new ConvexError("Choose a past or current Thai time on one of your trip dates.");
      }
      if(reschedule){
        const preview=previewArrival(trip,rows,order,at);
        if(preview.blocked)throw new ConvexError(preview.blocked);
        for(const change of preview.changes){
          const row=rows.find(item=>item.order===change.order);
          if(!row)throw new ConvexError("A stop is no longer in the itinerary.");
          await ctx.db.patch(row._id,{timeWindow:change.to});
        }
      }
    }
    if(slot)await ctx.db.patch(slot._id,{arrival:at===null?undefined:{at,optionId:slot.options[slot.selectedOptionIndex].id}});
    await ctx.db.patch(tripId,{
      planRevision:expectedRevision+1,
      ...(order===undefined?{actualArrivalAt:at??undefined}:{})
    });
  }
});
