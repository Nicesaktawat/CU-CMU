import {maxTripStops} from "../src/lib/trip";
import {getAuthUserId} from "@convex-dev/auth/server";
import {ConvexError,v,type Infer} from "convex/values";
import {env,query,mutation,internalQuery,internalMutation,type QueryCtx} from "./_generated/server";
import {internal} from "./_generated/api";
import type {Id} from "./_generated/dataModel";
import {getCityIllustrationConfig,rates} from "../src/lib/trip";
import {access,discovery,option,phrase,setupFields,slotFields,source,transport,viewport} from "./schema";

type TripId=Id<"trips">;
const setupValidator=v.object(setupFields);
type TripSetup=Infer<typeof setupValidator>;

async function ownedTrip(ctx:QueryCtx,tripId:TripId) {
  const userId=await getAuthUserId(ctx);
  const trip=await ctx.db.get(tripId);
  return userId&&trip?.ownerId===userId?trip:null;
}

export async function authorize(ctx:QueryCtx,tripId:TripId) {
  const trip=await ownedTrip(ctx,tripId);
  if(!trip)throw new ConvexError("Trip access denied");
  return trip;
}

function publicTrip<T extends {accessKey?:string;ownerId?:unknown}>(trip:T) {
  const {accessKey,ownerId,...value}=trip;
  return value;
}

export const listMyTrips=query({args:{},handler:async ctx=>{
  const ownerId=await getAuthUserId(ctx);
  if(!ownerId)return [];
  const trips=await ctx.db.query("trips").withIndex("by_owner",q=>q.eq("ownerId",ownerId)).order("desc").take(40);
  return trips.map(({_id,destinationCity,arrivalDateTime,status})=>({_id,destinationCity,arrivalDateTime,status}));
}});

export const claimLegacyTrip=mutation({args:{...access,accessKey:v.string()},handler:async(ctx,{tripId,accessKey})=>{
  const ownerId=await getAuthUserId(ctx);
  if(!ownerId||!/^[a-f0-9]{64}$/.test(accessKey))return false;
  const row=await ctx.db.get(tripId);
  if(!row)return false;
  if(row.ownerId)return row.ownerId===ownerId;
  if(row.accessKey!==accessKey)return false;
  await ctx.db.patch(tripId,{ownerId,accessKey:undefined});
  return true;
}});

function localTimestamp(value:string) {
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value))return NaN;
  const time=Date.parse(value+"+07:00");
  return Number.isFinite(time)&&new Date(time+7*60*60_000).toISOString().slice(0,value.length)===value?time:NaN;
}

export function validateTripSetup(setup:TripSetup):TripSetup {
  const destinationCity=setup.destinationCity.trim();
  const start=localTimestamp(setup.arrivalDateTime),end=localTimestamp(setup.departureDateTime);
  const provinces=setup.nearbyProvinces?.map(name=>name.trim());
  if(!destinationCity||destinationCity.length>100||
    !Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>604_800_000||
    !Number.isInteger(setup.travelersCount)||setup.travelersCount<1||setup.travelersCount>50||
    !Object.prototype.hasOwnProperty.call(rates,setup.homeCurrency)||!Number.isFinite(setup.perPersonHomeAmount)||
    setup.perPersonHomeAmount<1||setup.perPersonHomeAmount>1e7||
    (setup.hotelName?.length??0)>100||(setup.flightNumber?.length??0)>12||(setup.flightOrigin?.length??0)>70||
    setup.interests.length>12||setup.interests.some(item=>item.length>40)||
    (provinces?.length??0)>12||provinces?.some(name=>!name||name.length>70)||(setup.workRequirements?.length??0)>400){
    throw new ConvexError("Enter a valid destination, Thai-local trip dates, traveler count and budget.");
  }
  const chosen=new Set(destinationCity.toLocaleLowerCase("en").split("+").map(name=>name.trim()));
  const nearbyProvinces=provinces?.filter(name=>{
    const key=name.toLocaleLowerCase("en");
    if(chosen.has(key))return false;
    chosen.add(key);
    return true;
  });
  return {...setup,destinationCity,nearbyProvinces,workRequirements:setup.workRequirements?.trim()||undefined};
}

type TripDates={arrivalDateTime:string;departureDateTime:string};
type StopWindow={dayNumber:number;timeWindow:string};
export function parseWindow(trip:TripDates,stop:StopWindow) {
  const times=/^([01]\d|2[0-3]):([0-5]\d)\s*[–—-]\s*([01]\d|2[0-3]):([0-5]\d)$/.exec(stop.timeWindow.trim());
  if(!times||!Number.isSafeInteger(stop.dayNumber)||stop.dayNumber<1||stop.dayNumber>8){
    throw new ConvexError("Choose a trip day and a 24-hour time range, such as 09:00 – 10:30.");
  }
  const [,startHour,startMinute,endHour,endMinute]=times;
  const midnight=Date.parse(trip.arrivalDateTime.slice(0,10)+"T00:00+07:00")+(stop.dayNumber-1)*86_400_000;
  const start=midnight+(Number(startHour)*60+Number(startMinute))*60_000;
  const end=midnight+(Number(endHour)*60+Number(endMinute))*60_000;
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||
    start<Date.parse(trip.arrivalDateTime+"+07:00")||end>Date.parse(trip.departureDateTime+"+07:00")){
    throw new ConvexError("The stop must start and finish within the trip dates, with the end after the start.");
  }
  return {start,end,timeWindow:`${startHour}:${startMinute} – ${endHour}:${endMinute}`};
}

export function windowWithoutConflict(trip:TripDates,stop:StopWindow,otherStops:StopWindow[]) {
  const window=parseWindow(trip,stop);
  for(const other of otherStops){
    if(other.dayNumber!==stop.dayNumber)continue;
    const known=parseWindow(trip,other);
    if(window.start<known.end&&known.start<window.end){
      throw new ConvexError("That time overlaps another stop on this day.");
    }
  }
  return window.timeWindow;
}

export async function readTripSlots(ctx:QueryCtx,tripId:TripId) {
  return ctx.db.query("slots").withIndex("by_trip",q=>q.eq("tripId",tripId)).take(maxTripStops);
}

export const createTrip=mutation({
  args:setupFields,
  handler: async(ctx,input):Promise<TripId>=>{
    const ownerId=await getAuthUserId(ctx);
    if(!ownerId)throw new ConvexError("Sign in to create a trip.");
    const setup=validateTripSetup(input);
    const tripId=await ctx.db.insert("trips",{...setup,ownerId,nextSlotOrder:1,planRevision:0,mapViewport:getCityIllustrationConfig(setup.destinationCity), exchangeRateToTHB:rates[setup.homeCurrency],rateUpdatedAt:"",seasonContext:"",activeFestivals:[],exaSources:[],status:"researching"});
    await ctx.scheduler.runAfter(0,internal.actions.grokAgent.generateFullTrip,{tripId,expectedRevision:0});
    return tripId;
  }
});

async function dashboard(ctx:QueryCtx,tripId:TripId) {
  const trip=await ownedTrip(ctx,tripId);
  if(!trip)return null;
  const [slots,progress,chatMessages]=await Promise.all([
    readTripSlots(ctx,tripId),
    ctx.db.query("phraseProgress").withIndex("by_trip_and_key",q=>q.eq("tripId",tripId)).take(4096),
    ctx.db.query("chatMessages").withIndex("by_trip",q=>q.eq("tripId",tripId)).order("desc").take(80)
  ]);
  return {trip:publicTrip(trip),slots:slots.sort((a,b)=>a.dayNumber-b.dayNumber||a.timeWindow.localeCompare(b.timeWindow)||a.order-b.order),mastered:progress.filter(p=>p.mastered).map(p=>p.phraseKey),chatMessages:chatMessages.reverse()};
}

export const getTripDashboard=query({args:{tripId:v.string()},handler:(ctx,{tripId})=>{
  const id=ctx.db.normalizeId("trips",tripId);
  return id?dashboard(ctx,id):null;
}});

export const serviceStatus=query({args:{},handler:async ctx=>{
  const userId=await getAuthUserId(ctx);
  return {
    grok:!!(userId&&env.GROK_API_KEY),
    exa:!!userId,
    voice:!!(userId&&env.ELEVENLABS_API_KEY&&env.ELEVENLABS_THAI_VOICE_ID)
  };
}});
export const getPrivateDashboard=internalQuery({args:access,handler:async(ctx,args)=>{const result=await dashboard(ctx,args.tripId);if(!result)throw new Error("Trip access denied");return result;}});
export const getTrip=internalQuery({args:{tripId:v.id("trips")},handler:async(ctx,{tripId})=>{
  const trip=await ctx.db.get(tripId);return trip?publicTrip(trip):null;
}});
function matchesRevision(trip:{planRevision?:number}|null,expectedRevision?:number) {
  return !!trip&&(expectedRevision===undefined||expectedRevision===(trip.planRevision??0));
}

export const setTripStatus=internalMutation({
  args:{...access,expectedRevision:v.optional(v.number()),status:v.union(v.literal("generating"),v.literal("error")),statusMessage:v.string()},
  handler:async(ctx,{tripId,expectedRevision,...patch})=>{
    const current=await ctx.db.get(tripId);
    if(matchesRevision(current,expectedRevision)&&current?.status!=="ready")await ctx.db.patch(tripId,patch);
  }
});
export const selectSlotOption=mutation({args:{...access,order:v.number(),optionIndex:v.number()},handler:async(ctx,{tripId,order,optionIndex})=>{
  const trip=await authorize(ctx,tripId);
  const rows=await readTripSlots(ctx,tripId);
  const slot=rows.find(row=>row.order===order);
  if(!slot||!Number.isInteger(optionIndex)||!slot.options[optionIndex]) throw new Error("Invalid slot option");
  if(slot.selectedOptionIndex===optionIndex)return;
  if(slot.arrival)throw new ConvexError("Clear the recorded arrival before changing this stop.");
  await ctx.db.patch(slot._id,{selectedOptionIndex:optionIndex});
  await ctx.db.patch(tripId,{planRevision:(trip.planRevision??0)+1});
}});

export const saveTripDiscovery=internalMutation({
  args:{...access,expectedRevision:v.optional(v.number()),discovery,exaSources:v.array(source)},
  handler:async(ctx,{tripId,expectedRevision,...patch})=>{
    const current=await ctx.db.get(tripId);
    if(matchesRevision(current,expectedRevision))await ctx.db.patch(tripId,patch);
  }
});

export const saveGeneratedPlan=internalMutation({args:{...access,expectedRevision:v.optional(v.number()),mapViewport:viewport,exchangeRateToTHB:v.number(),rateUpdatedAt:v.string(),seasonContext:v.string(),activeFestivals:v.array(v.string()),discovery:v.optional(discovery),exaSources:v.array(source),slots:v.array(v.object(slotFields))},handler:async(ctx,{tripId,expectedRevision,slots,...patch})=>{
  const current=await ctx.db.get(tripId);
  if(!current||!matchesRevision(current,expectedRevision)||current.status==="ready")return;
  const ordered=[...slots].sort((a,b)=>a.order-b.order);
  const maxDay=current.departureDateTime.slice(0,10);
  const dayLimit=(Date.parse(maxDay)-Date.parse(current.arrivalDateTime.slice(0,10)))/86400000+1;
  if(!ordered.length||ordered.length>maxTripStops||ordered.some((row,i)=>row.order!==i+1||!Number.isInteger(row.dayNumber)||row.dayNumber<1||row.dayNumber>dayLimit||!/^[0-2]\d:[0-5]\d [–—-] [0-2]\d:[0-5]\d$/.test(row.timeWindow)||row.options.length!==3||new Set(row.options.map(item=>item.id)).size!==3||row.options.some((item,index)=>item.isTopRecommendation!==(index===0)||!Number.isFinite(item.lat)||!Number.isFinite(item.lng)||item.lat<5||item.lat>21||item.lng<97||item.lng>106||!Number.isFinite(item.budgetPerPersonTHB)||item.budgetPerPersonTHB<0||!Number.isFinite(item.transportFromPrev.costPerPersonTHB)||item.transportFromPrev.costPerPersonTHB<0||item.situationalPhrases.length<2))) throw new Error("Planner returned invalid itinerary");
  const checked:StopWindow[]=[];
  const firstOrder=current.nextSlotOrder??1;
  for(const [index,row] of ordered.entries()){
    const timeWindow=windowWithoutConflict(current,row,checked);
    checked.push({dayNumber:row.dayNumber,timeWindow});
    await ctx.db.insert("slots",{...row,order:firstOrder+index,timeWindow,selectedOptionIndex:0,tripId});
  }
  await ctx.db.patch(tripId,{...patch,status:"ready",statusMessage:undefined,nextSlotOrder:firstOrder+ordered.length,planRevision:(current.planRevision??0)+1});
}});

export const applyChatPlanMutation=internalMutation({args:{...access,expectedRevision:v.optional(v.number()),userMessage:v.string(),assistantReply:v.string(),actionSummary:v.optional(v.string()),targetSlotOrder:v.optional(v.number()),expectedOptionId:v.optional(v.string()),newSelectedOptionIndex:v.optional(v.number()),newWindow:v.optional(v.object({dayNumber:v.number(),timeWindow:v.string()})),removeStop:v.optional(v.boolean()),newOptionData:v.optional(option),newTransportData:v.optional(transport),newPhraseData:v.optional(phrase)},handler:async(ctx,{tripId,expectedRevision,userMessage,assistantReply,actionSummary,targetSlotOrder,expectedOptionId,newSelectedOptionIndex,newWindow,removeStop,newOptionData,newTransportData,newPhraseData})=>{
  const trip=await ctx.db.get(tripId);
  if(!trip||!matchesRevision(trip,expectedRevision)||trip.status!=="ready")throw new ConvexError("The itinerary changed. Ask again so the assistant uses the current plan.");
  if(targetSlotOrder!==undefined){
    const rows=await readTripSlots(ctx,tripId);
    const row=rows.find(item=>item.order===targetSlotOrder);
    if(!row||row.options[row.selectedOptionIndex].id!==expectedOptionId) throw new Error("The slot selection changed. Try again.");
    if(row.arrival&&(newWindow||removeStop||newOptionData||(newSelectedOptionIndex!==undefined&&newSelectedOptionIndex!==row.selectedOptionIndex)))throw new ConvexError("Clear the recorded arrival before changing this stop.");
    if(removeStop){
      await ctx.db.delete("slots",row._id);
      await ctx.scheduler.runAfter(0,internal.tripManagement.purgeStopProgress,{tripId,prefix:`${row.order}:`});
    }else if(newWindow){
      const timeWindow=windowWithoutConflict(trip,newWindow,rows.filter(other=>other.order!==row.order));
      await ctx.db.patch(row._id,{dayNumber:newWindow.dayNumber,timeWindow});
    }else if(newSelectedOptionIndex!==undefined){
      if(!Number.isInteger(newSelectedOptionIndex)||!row.options[newSelectedOptionIndex])throw new Error("Invalid slot option");
      await ctx.db.patch(row._id,{selectedOptionIndex:newSelectedOptionIndex});
    }else{
      const selected=row.options[row.selectedOptionIndex];
      const next=newOptionData??{...selected,transportFromPrev:newTransportData??selected.transportFromPrev,situationalPhrases:newPhraseData?[...selected.situationalPhrases,newPhraseData]:selected.situationalPhrases};
      await ctx.db.patch(row._id,{options:row.options.map((item,index)=>index===row.selectedOptionIndex?next:item)});
    }
    await ctx.db.patch(tripId,{planRevision:(trip.planRevision??0)+1});
  }
  await ctx.db.insert("chatMessages",{tripId,role:"user",content:userMessage});
  await ctx.db.insert("chatMessages",{tripId,role:"assistant",content:assistantReply,actionTaken:actionSummary});
}});

async function findPhrase(ctx:QueryCtx,tripId:TripId,key:string,script:string) {
  if(!await ctx.db.get(tripId))throw new ConvexError("Trip not found.");
  const rows=await readTripSlots(ctx,tripId);
  const exists=rows.some(row=>row.options.some(item=>item.situationalPhrases.some(p=>`${row.order}:${item.id}:${p.phraseId}`===key&&p.thaiScript===script)));
  if(!exists) throw new Error("Phrase not found");
  return ctx.db.query("phraseProgress").withIndex("by_trip_and_key",q=>q.eq("tripId",tripId).eq("phraseKey",key)).unique();
}

export const togglePhraseMastered=mutation({args:{...access,phraseKey:v.string(),thaiScript:v.string(),mastered:v.boolean()},handler:async(ctx,{tripId,phraseKey,thaiScript,mastered})=>{
  await authorize(ctx,tripId);
  const old=await findPhrase(ctx,tripId,phraseKey,thaiScript);
  if(old) await ctx.db.patch(old._id,{mastered});else await ctx.db.insert("phraseProgress",{tripId,phraseKey,thaiScript,mastered});
}});
export const getPhraseAudio=internalQuery({args:{...access,phraseKey:v.string(),thaiScript:v.string()},handler:async(ctx,{tripId,phraseKey,thaiScript})=>{
  await authorize(ctx,tripId);
  const row=await findPhrase(ctx,tripId,phraseKey,thaiScript);
  return row?.audioStorageId&&row.thaiScript===thaiScript ? ctx.storage.getUrl(row.audioStorageId) : null;
}});
export const savePhraseAudioId=internalMutation({args:{tripId:v.id("trips"),phraseKey:v.string(),thaiScript:v.string(),audioStorageId:v.id("_storage")},handler:async(ctx,{tripId,phraseKey,thaiScript,audioStorageId})=>{
  const previous=await findPhrase(ctx,tripId,phraseKey,thaiScript);
  if(previous?.audioStorageId && previous.thaiScript===thaiScript) return previous.audioStorageId;
  if(previous) await ctx.db.patch(previous._id,{thaiScript,audioStorageId});else await ctx.db.insert("phraseProgress",{tripId,phraseKey,thaiScript,audioStorageId,mastered:false});
  return audioStorageId;
}});
