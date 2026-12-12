"use client";

import {exportItinerary} from "@/lib/exportItinerary";
import dynamic from "next/dynamic";
import {useEffect, useRef, useState, type ReactNode} from "react";
import {ConvexError} from "convex/values";
import {
  ArrowRight, ArrowUpRight, AudioLines, Bike, BookOpen, Bus, CalendarDays, CarFront, Check, ChevronDown, ChevronLeft, ChevronRight, LogOut, UserRound,
  CircleHelp, Clock3, Download, Compass, Footprints, Landmark, Laptop, LoaderCircle, LocateFixed, Map as MapIcon, MapPin, MessageCircle, Pencil, Plus, Search, Send, ShoppingBag, Sparkles,
  Star, Sun, Trash2, TrainFront, Trees, Utensils, Volume2, Wallet, Waves, X
} from "lucide-react";
import TripSetup,{tripPersonas,type SuggestProvinces} from "./TripSetup";
import AttractionPicker from "./AttractionPicker";
import StopEditor,{type StopDraft} from "./StopEditor";
import ArrivalEditor from "./ArrivalEditor";
import {previewArrival,thaiLocalInput,type ArrivalDraft} from "@/lib/arrivalSchedule";
import PlaceGuidePanel from "./PlaceGuidePanel";
import Pronunciation from "./Pronunciation";
import TripDiscovery from "./TripDiscovery";
import Dropdown from "./Dropdown";
import Link from "next/link";
import type {Point} from "./TripMap";
import {
  checkProximityArrival, cityFor, calculateTripBudgetSummary, demoSetup, formatDualCurrency, getDayDate, makeLocalPlan,
  phraseKey, type AttractionChoice, type DiscoveryItem, type DiscoveryKind, type Message, type Option, type Phrase, type PlaceGuide, type Plan, type Setup, type Slot
} from "@/lib/trip";

const TripMap = dynamic(()=>import("./TripMap"), {ssr:false, loading:()=> <div className="trip-map map-loading">Loading map…</div>});
const icons = {Temple:Landmark, Market:ShoppingBag, Food:Utensils, Nature:Trees, Beach:Waves};
const demoStorageKey = "sawasdee.local.v1";
const starter = makeLocalPlan(demoSetup);
export type Spot = Partial<Point> & {name:string; localContext?:string; url?:string; recommendedTransport?:string; thaiPhrase?:string; phonetic?:string; budgetPerPersonTHB?:number};
type RoleplayReply = {vendorThaiReply:string; vendorPhonetic:string; vendorEnglishMeaning:string; coachFeedback:string};
type PlaceTarget={order?:number;optionId?:string;itemUrl?:string};
type OpenPlace={name:string; context:string; guide?:PlaceGuide; loading:boolean; error?:string};
export type Live = {
  plan?:Plan; current:boolean; grokReady:boolean; exaReady:boolean; voiceReady:boolean; account:string; selectedTrip?:string; unavailable:boolean;
  trips:{_id:string;destinationCity:string;arrivalDateTime:string;status:string}[];
  open:(id:string)=>void; signOut:()=>Promise<void>; create:(setup:Setup)=>Promise<void>; reset:()=>void;
  update:(setup:Setup,rebuildPlan?:boolean)=>Promise<void>; remove:()=>Promise<void>;
  saveStop:(draft:StopDraft)=>Promise<void>; deleteStop:(order:number)=>Promise<void>;
  saveArrival:(draft:ArrivalDraft)=>Promise<void>;
  catalogAttractions?:DiscoveryItem[];
  prefetchDestination:(city:string)=>Promise<void>; suggestProvinces:SuggestProvinces; learnAboutPlace:(target:PlaceTarget)=>Promise<PlaceGuide>;
  generateCoach:(order:number,optionId:string)=>Promise<boolean>;
  select:(slot:Slot,index:number)=>Promise<unknown>; master:(key:string,phrase:Phrase,value:boolean)=>Promise<unknown>;
  search:(query:string,point?:Point,attractionsOnly?:boolean)=>Promise<Spot[]>; refreshIdeas:()=>Promise<unknown>;
  chat:(message:string,dayNumber:number)=>Promise<unknown>; audio:(phrase:Phrase,key:string)=>Promise<string>;
  roleplay:(phrase:Phrase,attempt:string,history:Message[],order:number,optionId:string)=>Promise<RoleplayReply>;
  pronounce:(audio:string,mimeType:string,phrase:string)=>Promise<{transcribedThai:string;isMatch:boolean;feedback:string}>;
};
const actionError=(error:unknown, fallback:string)=>error instanceof ConvexError&&typeof error.data==="string"?error.data:fallback;

export function Modal({title, children, onClose, flash=false}: {title:string; children:ReactNode; onClose:()=>void; flash?:boolean}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog = ref.current; dialog?.showModal(); return ()=>dialog?.close();},[]);
  return <dialog ref={ref} className={flash ? "modal flash-modal" : "modal"} aria-label={title} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget) onClose();}}>
    <div className="modal-inner"><div className="modal-heading"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close dialog"><X size={19}/></button></div>{children}</div>
  </dialog>;
}

function TransportIcon({mode}: {mode:string}) {
  const Icon = mode === "Walk" ? Footprints : mode.toLowerCase().includes("bike") || mode.toLowerCase().includes("bicycle") ? Bike : mode.includes("MRT") ? TrainFront : mode.includes("Boat") ? Waves : mode.includes("Grab") ? CarFront : Bus;
  return <Icon size={15}/>;
}

function OptionImage({option}: {option:Option}) {
  const Icon = icons[option.iconType as keyof typeof icons] ?? MapPin;
  return option.image ? <img className="option-image" src={`/images/${option.image}.webp`} alt="" /> : <span className="option-image icon-image"><Icon size={26}/></span>;
}

function SlotCard({slot, money, onSelect, onPhrase, onLearn, onEdit, onArrival, highlighted}: {slot:Slot; money:(n:number)=>ReturnType<typeof formatDualCurrency>; onSelect:(i:number)=>void; onPhrase:()=>void; onLearn:()=>void; onEdit?:()=>void; onArrival:()=>void; highlighted:boolean}) {
  const [details,setDetails] = useState(false);
  const option = slot.options[slot.selectedOptionIndex];
  const cost = money(option.budgetPerPersonTHB);
  const transportCost = money(option.transportFromPrev.costPerPersonTHB);
  const [start,end] = slot.timeWindow.split(/\s*[–—-]\s*/);
  const [startHour,startMinute]=start.split(":").map(Number);
  const [endHour,endMinute]=(end??"").split(":").map(Number);
  const visitMinutes=(endHour-startHour)*60+endMinute-startMinute;
  return <article className="timeline-row">
    <div className="time"><span>{start}</span><small>{end}</small><i/></div>
    <div className={`slot-card tint-${(slot.order-1)%3} ${highlighted?"highlighted":""}`}>
      <div className="slot-body">
        <OptionImage option={option}/>
        <div className="slot-info">
          <div className="slot-theme">{slot.slotTheme} {option.isTopRecommendation && <span className="top-pick"><Star size={11} fill="currentColor"/> Top pick</span>}</div>
          <h3>{option.name}</h3>{option.guide?.rating&&<span className="compact-rating"><Star size={12}/> {option.guide.rating.value}/{option.guide.rating.scale}</span>}
          <div className="slot-tags">{option.hashtags.map(tag=><span key={tag}>{tag}</span>)}</div>
        </div>
        <div className="slot-cost"><strong>{cost.baht}</strong>{cost.home && <small>{cost.home}</small>}</div>
      </div>
      {(option.localContext||visitMinutes>0)&&<div className="slot-summary">
        {visitMinutes>0&&<span><Clock3 size={13}/> {visitMinutes} min visit</span>}
        {option.localContext&&<p>{option.localContext}</p>}
      </div>}
      <div className="slot-options" aria-label={`Options for ${slot.slotTheme}`}>{slot.options.map((choice,index)=><button key={choice.id} title={choice.name} aria-pressed={slot.selectedOptionIndex===index} disabled={!!slot.arrival&&slot.selectedOptionIndex!==index} onClick={()=>onSelect(index)}>{slot.options.length===1?"Selected":index===0?"Top pick":`Option ${index+1}`}</button>)}<button className="slot-expand" aria-label={details?"Hide stop details":"Show stop details"} aria-expanded={details} onClick={()=>setDetails(!details)}><ChevronDown size={17}/></button></div>
      <div className="slot-transport"><TransportIcon mode={option.transportFromPrev.mode}/><span>{option.transportFromPrev.mode} · {option.transportFromPrev.durationMins} min{option.transportFromPrev.costPerPersonTHB>0 ? ` · ${transportCost.baht}`:""}</span><button onClick={onPhrase}><MessageCircle size={14}/><span>Thai phrases</span></button></div>
      <div className="slot-actions"><button className="text-button" onClick={onArrival}><Clock3 size={14}/>{slot.arrival?`Arrived ${thaiLocalInput(slot.arrival.at).replace("T"," · ")}`:"Log arrival"}</button><button className="text-button" onClick={onLearn}><BookOpen size={14}/> Learn about this place</button>{onEdit&&<button className="text-button" onClick={onEdit}><Pencil size={14}/> Edit stop</button>}</div>
      {details && <div className="slot-details">{option.whyTopPick&&<p><strong>Why this stop</strong> {option.whyTopPick}</p>}<p><strong>Getting there</strong> {option.transportFromPrev.howToBookOrPay} {transportCost.home}</p>{option.etiquetteTip&&<p><strong>Local etiquette</strong> {option.etiquetteTip}</p>}{option.sourceUrl&&<a className="text-button" href={option.sourceUrl} target="_blank" rel="noreferrer">Attraction source <ArrowUpRight size={14}/></a>}</div>}
    </div>
  </article>;
}

export default function Workspace({live}: {live?:Live}) {
  const localId=demoStorageKey;
  const [local,setLocal] = useState<Plan>(starter);
  const [hydrated,setHydrated] = useState(false);
  const [day,setDay] = useState(1);
  const [active,setActive] = useState(0);
  const [tab,setTab] = useState<"trip"|"map"|"thai"|"budget">("trip");
  const [phraseIndex,setPhraseIndex] = useState(0);
  const [dialog,setDialog] = useState<"setup"|"editTrip"|"deleteTrip"|"pickStop"|"editStop"|"deleteStop"|"place"|"flash"|"practice"|"sources"|"chat"|"ideas"|"account"|"arrival"|null>(null);
  const [editingStop,setEditingStop]=useState<Slot>();
  const [newStopPlace,setNewStopPlace]=useState<AttractionChoice>();
  const [arrivalOrder,setArrivalOrder]=useState<number>();
  const [place,setPlace]=useState<OpenPlace>();
  const [ideasTab,setIdeasTab]=useState<DiscoveryKind>("activities");
  const [coachStatus,setCoachStatus]=useState<Record<string,"loading"|"error"|"ready">>({});
  const coachRequests=useRef(new Set<string>());
  const placeRequest=useRef(0);
  const [point,setPoint] = useState<Point>();
  const [extra,setExtra] = useState<Spot>();
  const [gps,setGps] = useState(false);
  const [query,setQuery] = useState("");
  const [results,setResults] = useState<Spot[]>();
  const [searching,setSearching] = useState(false);
  const [refreshingIdeas,setRefreshingIdeas] = useState(false);
  const [notice,setNotice] = useState("");
  const [setupError,setSetupError] = useState("");
  const [busy,setBusy] = useState(false);
  const [chatInput,setChatInput] = useState("");
  const [pendingChat,setPendingChat]=useState("");
  const chatLock=useRef(false);
  const [chatBusy,setChatBusy] = useState(false);
  const [attempt,setAttempt] = useState("");
  const [roleplay,setRoleplay] = useState<RoleplayReply>();
  const [history,setHistory] = useState<Message[]>([]);
  const [speaking,setSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement|null>(null);
  const arrived = useRef(new Set<string>());

  useEffect(()=>{try {const stored = localStorage.getItem(localId); if(stored) setLocal(JSON.parse(stored));} catch {} setHydrated(true);},[localId]);
  useEffect(()=>{if (hydrated) try {localStorage.setItem(localId,JSON.stringify(local));} catch {}},[local,hydrated,localId]);
  useEffect(()=>{
    if(!gps || !navigator.geolocation) return;
    const watch = navigator.geolocation.watchPosition(({coords})=>setPoint({lat:coords.latitude,lng:coords.longitude}),()=>{setNotice("Location is unavailable. You can try Demo GPS instead.");setGps(false);},{enableHighAccuracy:true, maximumAge:12000});
    return ()=>navigator.geolocation.clearWatch(watch);
  },[gps]);
  const {trip,slots,mastered,chatMessages} = live?.plan ?? local;
  const extraPoint=extra?.lat!==undefined&&extra.lng!==undefined?{name:extra.name,lat:extra.lat,lng:extra.lng}:undefined;
  const ready = trip.status==="ready" && !(live?.current && !live.plan);
  const tripDayCount=Math.max(1,Math.min(8,Math.round((Date.parse(trip.departureDateTime.slice(0,10))-Date.parse(trip.arrivalDateTime.slice(0,10)))/86400000)+1||1));
  const dayNumbers=live?.current?Array.from({length:tripDayCount},(_,index)=>index+1):[...new Set(slots.map(slot=>slot.dayNumber))];
  const selectedDay = dayNumbers.includes(day)?day:dayNumbers[0]??1;
  const daySlots = slots.filter(slot=>slot.dayNumber===selectedDay);
  const stops = daySlots.map(slot=>slot.options[slot.selectedOptionIndex]);
  const slot = daySlots[active] ?? daySlots[0];
  const option = slot?.options[slot.selectedOptionIndex];
  const arrivalStop=slots.find(row=>row.order===arrivalOrder);
  const savedPhrases=option?.situationalPhrases??[];
  const phrases=[...savedPhrases.filter(item=>item.phraseId!=="hello"),...savedPhrases.filter(item=>item.phraseId==="hello")];
  const coachContext=JSON.stringify([trip.learnerProfile,trip.persona,trip.workRequirements]);
  const coachKey=slot&&option?`${slot.order}:${option.id}:${coachContext}`:"";
  const contextualCoach=option?.coachSource==="grok";
  const phrase = phrases[phraseIndex] ?? phrases[0];
  const pKey = phrase && slot && option ? phraseKey(slot,option,phrase):"";
  const city = cityFor(trip.destinationCity.split("+")[0]);
  const money = (n:number)=>formatDualCurrency(n,trip.homeCurrency,trip.exchangeRateToTHB);
  const summary = calculateTripBudgetSummary(slots,trip);
  const left = money(summary.remainingTHB);
  const limit = money(trip.perPersonHomeAmount * trip.exchangeRateToTHB);
  const total = money(summary.totalSpentTHB);
  const allPhrases = slots.flatMap(row=>{const item=row.options[row.selectedOptionIndex];return item.situationalPhrases.map(p=>phraseKey(row,item,p));});
  const learned = allPhrases.filter(key=>mastered.includes(key)).length;
  const region = trip.destinationCity.includes("+") ? "Multi-city Thailand" : city?.region ?? "Thailand";
  const isChiangMai = city?.name === "Chiang Mai";

  useEffect(()=>{
    if(!point || !ready) return;
    const index = daySlots.findIndex(row=>{
      const stop=row.options[row.selectedOptionIndex];
      return checkProximityArrival(point,stop)<=120 && !arrived.current.has(`${row.order}:${stop.id}`);
    });
    if(index<0) return;
    const row=daySlots[index], stop=row.options[row.selectedOptionIndex];
    arrived.current.add(`${row.order}:${stop.id}`);
    setActive(index); setPhraseIndex(0); setNotice(`You’re near ${stop.name}.`); setDialog("flash");
  },[point, ready, daySlots]);

  async function requestCoaching(order:number,optionId:string) {
    if(!live?.current||!live.grokReady)return;
    const key=`${order}:${optionId}:${coachContext}`;
    if(coachRequests.current.has(key))return;
    coachRequests.current.add(key);
    setCoachStatus(prev=>({...prev,[key]:"loading"}));
    try{
      const saved=await live.generateCoach(order,optionId);
      setCoachStatus(prev=>({...prev,[key]:saved?"ready":"error"}));
    }catch{
      setCoachStatus(prev=>({...prev,[key]:"error"}));
    }finally{coachRequests.current.delete(key);}
  }
  useEffect(()=>{
    if(tab==="thai"&&slot&&option&&!contextualCoach&&live?.current&&live.grokReady&&!coachStatus[coachKey]){
      setPhraseIndex(0);
      void requestCoaching(slot.order,option.id);
    }
  },[tab,slot,option,contextualCoach,live,coachKey,coachStatus]);

  function openIdeas(kind:DiscoveryKind="activities") {
    setIdeasTab(kind);setNotice("");setDialog("ideas");
  }
  function showPlace(name:string,context:string,target:PlaceTarget,guide?:PlaceGuide) {
    const id=++placeRequest.current;
    const online=!!(live?.current&&live.grokReady&&live.exaReady);
    setPlace({name,context,guide,loading:online&&!guide,error:online||guide?undefined:"Live place guides require Exa and Grok."});
    setDialog("place");
    if(online&&!guide)live?.learnAboutPlace(target).then(result=>{
      if(id===placeRequest.current)setPlace({name,context,guide:result,loading:false});
    }).catch(error=>{
      if(id===placeRequest.current)setPlace({name,context,loading:false,error:actionError(error,"Couldn’t research this place. Try again shortly.")});
    });
  }
  function learnFromSlot(row:Slot) {
    const selected=row.options[row.selectedOptionIndex];
    showPlace(selected.name,selected.localContext,{order:row.order,optionId:selected.id},selected.guide);
  }
  function learnFromDiscovery(item:DiscoveryItem) {
    showPlace(item.name,item.description,{itemUrl:item.url});
  }
  function editStop(row?:Slot) {
    setEditingStop(row);setNewStopPlace(undefined);setSetupError("");setDialog(row?"editStop":"pickStop");
  }
  async function saveTrip(setup:Setup,rebuild?:boolean) {
    if(!live?.current)return;
    setSetupError("");setBusy(true);
    try{await live.update(setup,rebuild);setDialog(null);if(rebuild)selectDay(1);}
    catch(error){setSetupError(actionError(error,"Couldn’t save trip changes."));}
    finally{setBusy(false);}
  }
  function openArrival(order?:number) {
    setArrivalOrder(order);setNotice("");setDialog("arrival");
  }

  async function saveArrival(draft:ArrivalDraft) {
    if(live?.current)await live.saveArrival(draft);
    else {
      const preview=draft.reschedule&&draft.at!==null?previewArrival(trip,slots,draft.order,draft.at):undefined;
      if(preview?.blocked)throw new ConvexError(preview.blocked);
      const changes=new Map(preview?.changes.map(change=>[change.order,change.to]));
      setLocal(prev=>({
        ...prev,
        trip:draft.order===undefined?{...prev.trip,actualArrivalAt:draft.at??undefined}:prev.trip,
        slots:prev.slots.map(row=>({
          ...row,timeWindow:changes.get(row.order)??row.timeWindow,
          arrival:row.order===draft.order
            ?draft.at===null?undefined:{at:draft.at,optionId:row.options[row.selectedOptionIndex].id}
            :row.arrival
        }))
      }));
    }
    setDialog(null);
    setNotice(draft.at===null?"Arrival cleared.":draft.reschedule?"Arrival saved and itinerary rescheduled.":"Arrival saved.");
  }

  async function saveStop(draft:StopDraft) {
    if(!live?.current)return;
    setSetupError("");setBusy(true);
    try{await live.saveStop(draft);selectDay(draft.dayNumber);setDialog(null);}
    catch(error){setSetupError(actionError(error,"Couldn’t save this stop."));}
    finally{setBusy(false);}
  }
  async function confirmRemoval() {
    if(!live?.current)return;
    setSetupError("");setBusy(true);
    try{
      if(dialog==="deleteTrip")await live.remove();
      else if(editingStop){await live.deleteStop(editingStop.order);setActive(0);setPhraseIndex(0);}
      setDialog(null);
    }catch(error){setSetupError(actionError(error,"Couldn’t delete this item."));}
    finally{setBusy(false);}
  }

  function nav(destination:typeof tab) {
    setTab(destination); setNotice("");
    window.scrollTo({top:0,behavior:"instant"});
  }
  function selectDay(next:number) {setDay(next);setActive(0);setPhraseIndex(0);setExtra(undefined);}
  function resetView() {selectDay(1);setPoint(undefined);setGps(false);setQuery("");setResults(undefined);setDialog(null);arrived.current.clear();nav("trip");}
  function loadDemo() {live?.reset();setLocal(starter);resetView();}
  async function create(setup:Setup) {
    setBusy(true);setSetupError("");
    try {
      if(live) await live.create(setup);
      else {const plan=makeLocalPlan(setup);if(plan.trip.status==="error") {setSetupError(plan.trip.statusMessage??"Could not create a trip.");return;}setLocal(plan);}
      resetView();
    } catch {setSetupError("Could not create the trip. Please try again.");}
    finally {setBusy(false);}
  }
  async function choose(row:Slot,index:number,rowIndex:number) {
    setActive(rowIndex);setPhraseIndex(0);
    try {if(live?.current) await live.select(row,index);else setLocal(prev=>({...prev,slots:prev.slots.map(s=>s.order===row.order?{...s,selectedOptionIndex:index}:s)}));}
    catch {setNotice("Could not save that option. Please try again.");}
  }
  async function toggleMaster() {
    if(!phrase) return;
    const value=!mastered.includes(pKey);
    try {if(live?.current) await live.master(pKey,phrase,value);else setLocal(prev=>({...prev,mastered:value?[...new Set([...prev.mastered,pKey])]:prev.mastered.filter(key=>key!==pKey)}));}
    catch {setNotice("Could not save your progress.");}
  }
  async function speak() {
    if(!phrase) return;
    if(speaking){audioRef.current?.pause();window.speechSynthesis?.cancel();setSpeaking(false);return;}
    setSpeaking(true);
    const done=()=>setSpeaking(false);
    if(live?.current&&live.voiceReady) {
      try {const audio=new Audio(await live.audio(phrase,pKey));audioRef.current=audio;audio.onended=done;audio.onerror=done;await audio.play();return;}
      catch {setNotice("ElevenLabs audio is unavailable. Trying your browser voice.");}
    }
    const engine=window.speechSynthesis;
    if(!engine) {done();setNotice("Thai speech is unavailable in this browser.");return;}
    const voices=engine.getVoices();
    const thai=voices.find(voice=>/^th([-_]|$)/i.test(voice.lang));
    if(voices.length&&!thai) {done();setNotice("Install a Thai system voice to hear demo audio.");return;}
    const speech=new SpeechSynthesisUtterance(phrase.thaiScript);speech.lang="th-TH";speech.rate=.8;if(thai)speech.voice=thai;
    speech.onend=done;speech.onerror=()=>{done();setNotice("Thai speech is unavailable. You can use the phonetic guide.");};engine.speak(speech);
  }
  async function searchMap(event:React.FormEvent) {
    event.preventDefault();const term=query.trim();if(!term)return;
    setSearching(true); setExtra(undefined);
    try {
      const options=[...new Map(slots.flatMap(row=>row.options).map(item=>[item.name,item])).values()];
      setResults(live?.current&&live.exaReady?await live.search(term,point):options.filter(item=>[item.name,item.iconType,item.localContext,...item.hashtags].join(" ").toLowerCase().includes(term.toLowerCase())).slice(0,6));
    } catch {setResults([]);setNotice("Nearby search is unavailable. Try again in a moment.");}
    finally {setSearching(false);}
  }
  function simulate() {
    if(!stops.length) return;
    const stop=stops[active]??stops[0];
    arrived.current.delete(`${(daySlots[active]??daySlots[0]).order}:${stop.id}`);
    setGps(false); setPoint({lat:stop.lat,lng:stop.lng});
  }
  async function sendChat(message:string) {
    const input=message.trim();
    if(!input||!live?.current||!live.grokReady||chatLock.current)return;
    chatLock.current=true;
    setPendingChat(input);setChatBusy(true);setChatInput("");setNotice("");
    try{await live.chat(input,selectedDay);}
    catch(error){setNotice(actionError(error,"Grok couldn’t complete that request."));setChatInput(input);}
    finally{chatLock.current=false;setPendingChat("");setChatBusy(false);}
  }
  async function practice(event:React.FormEvent) {
    event.preventDefault();
    const input=attempt.trim();
    if(!input||!phrase||!slot||!option||!live?.current||!live.grokReady)return;
    setChatBusy(true);setNotice("");
    try{
      const result=await live.roleplay(phrase,input,history,slot.order,option.id);
      setRoleplay(result);setHistory(prev=>[...prev,{role:"user",content:input},{role:"assistant",content:result.vendorThaiReply}]);setAttempt("");
    }catch(error){setNotice(actionError(error,"Grok practice is unavailable right now."));}
    finally{setChatBusy(false);}
  }
  const navItems = [{key:"trip",label:"My trip",Icon:CalendarDays},{key:"map",label:"Explore map",Icon:MapIcon},{key:"thai",label:"Thai coach",Icon:MessageCircle},{key:"budget",label:"Budget",Icon:Wallet}] as const;

  const mapPanel = <section className="panel map-panel" aria-label="Trip map">
    <div className="panel-heading"><span className="round-icon lavender"><MapIcon size={18}/></span><div><h2>Explore map</h2><p>{trip.destinationCity} · Day {selectedDay}</p></div>{tab!=="map" && <button className="icon-btn push" aria-label="Open full map" onClick={()=>nav("map")}><ArrowUpRight size={18}/></button>}</div>
    <form className="map-search" onSubmit={searchMap}><Search size={17}/><input aria-label={live?.exaReady?"Search nearby places":"Search trip stops"} placeholder={live?.exaReady?"Search nearby places":"Search trip stops"} value={query} onChange={e=>{setQuery(e.target.value);if(!e.target.value){setResults(undefined);setExtra(undefined);}}}/>{query&&<button type="button" aria-label="Clear search" onClick={()=>{setQuery("");setResults(undefined);setExtra(undefined);}}><X size={15}/></button>}<button type="submit" className="search-submit" aria-label="Search" disabled={searching}><ArrowRight size={16}/></button></form>
    {results && <div className="results">{results.length?results.map(result=><button key={result.name} onClick={()=>{setExtra(result);setResults(undefined);}}><MapPin size={15}/>{result.name}<ChevronRight size={14}/></button>):<p>No matching places.</p>}</div>}
    <TripMap viewport={trip.mapViewport} stops={ready?stops:[]} point={point} extra={extraPoint} onSelect={index=>{setActive(index);setPhraseIndex(0);}}/>
    {extra&&<div className="map-extra"><strong>{extra.name}</strong> {extra.localContext}
      {extra.recommendedTransport&&<p>{extra.recommendedTransport} {typeof extra.budgetPerPersonTHB==="number"&&`· ${money(extra.budgetPerPersonTHB).baht}`}</p>}
      {extra.thaiPhrase&&<p><span lang="th">{extra.thaiPhrase}</span> · {extra.phonetic}</p>}
      {extra.url&&<a href={extra.url} target="_blank" rel="noreferrer">Source <ArrowUpRight size={12}/></a>}</div>}
    <div className="map-actions"><button className="text-button" aria-pressed={gps} onClick={()=>{if(!navigator.geolocation){setNotice("This browser does not offer location.");return;}setGps(!gps);if(gps)setPoint(undefined);}}><LocateFixed size={15}/>{gps?"Stop GPS":"My location"}</button><button className="text-button" disabled={!stops.length} onClick={simulate}><Sparkles size={14}/> Demo GPS</button></div>
  </section>;

  const thaiPanel = <section className="panel thai-panel" aria-label="Thai coach">
    <div className="panel-heading"><span className="round-icon peach"><MessageCircle size={18}/></span><div><h2>Thai coach</h2></div><span className="coach-tag push">{contextualCoach?"Grok":trip.learnerProfile.thaiLevel==="basic"?"Basic":"Beginner"}</span></div>
    {slot&&option&&<div className="coach-context">
      <span><MapPin size={14}/> {option.name}</span>
      <button className="text-button" onClick={()=>learnFromSlot(slot)}><BookOpen size={14}/> Learn about this place</button>
    </div>}
    {slot&&option&&live?.current&&!contextualCoach&&(live.grokReady?
      <div className="coach-generation"><button className="text-button" onClick={()=>{setPhraseIndex(0);void requestCoaching(slot.order,option.id);}} disabled={coachStatus[coachKey]==="loading"}>
        <Sparkles size={15}/> {coachStatus[coachKey]==="loading"?"Grok is preparing phrases…":coachStatus[coachKey]==="error"?"Retry Grok coaching":"Personalize with Grok"}
      </button>{coachStatus[coachKey]==="error"&&<p className="field-help" role="status">Grok couldn’t finish. You can use the saved phrases below or retry.</p>}</div>
      :<p className="field-help">Grok is unavailable. Showing saved phrases for this stop.</p>)}
    {phrase && option ? <>
      <div className="phrase-card"><div className="phrase-top"><span>{phrase.situationLabel}</span><button className="audio-btn" onClick={speak} aria-label={speaking?"Stop audio":"Play Thai audio"}><Volume2 size={19}/></button></div><div className="thai-script" lang="th">{phrase.thaiScript}</div><p className="phonetic">{phrase.phonetic}</p><p className="meaning">“{phrase.englishMeaning}”</p></div>
      <div className="phrase-controls"><button className="icon-btn" aria-label="Previous phrase" onClick={()=>setPhraseIndex((phraseIndex+phrases.length-1)%phrases.length)}><ChevronLeft size={17}/></button><span>{phraseIndex+1} / {phrases.length} <span className="divider-dot">·</span> {option.name}</span><button className="icon-btn" aria-label="Next phrase" onClick={()=>setPhraseIndex((phraseIndex+1)%phrases.length)}><ChevronRight size={17}/></button></div>
      <div className="coach-actions"><button className="outline-button" onClick={()=>setDialog("flash")}>Show local</button><button className="dark-button" disabled={!live?.current||!live.grokReady||coachStatus[coachKey]==="loading"} onClick={()=>{setNotice("");setRoleplay(undefined);setHistory([]);setAttempt("");setDialog("practice");}}><AudioLines size={15}/> Practice with Grok</button></div>
      <details className="tone"><summary>Tone guide</summary><p>{phrase.toneGuide}</p>{phrase.regionalDialectBonus&&<p>{phrase.regionalDialectBonus}</p>}</details>
      <button className="text-button learn-button" onClick={toggleMaster}><Check size={16}/> {mastered.includes(pKey)?"Learned · undo":"Mark as learned"}</button>
    </> : <p className="subtle">Choose an itinerary stop to learn phrases for it.</p>}
  </section>;

  const budgetPanel = <section className="budget-banner" aria-label="Trip budget">
    <span className="round-icon wallet-icon"><Wallet size={20}/></span><div className="budget-main"><span>{summary.isOverBudget?"Over budget":"Budget left"}</span><strong>{left.baht} <small>{left.home}</small></strong></div>
    <div className="budget-progress"><div className="progress-label"><span>{total.baht} planned</span><span>{limit.baht} total</span></div><progress max="100" value={Math.min(100,summary.percentUsed)} aria-label="Budget used"/></div>
    <button className="icon-btn" aria-label="Budget details" onClick={()=>nav("budget")}><ArrowUpRight size={18}/></button>
  </section>;

  const dayTabs = <div className="day-tabs" aria-label="Itinerary days">{dayNumbers.map(number=><button key={number} aria-pressed={number===selectedDay} onClick={()=>selectDay(number)}><strong>Day {number}</strong><span>{getDayDate(trip.arrivalDateTime,number)}</span></button>)}</div>;
  const assistantLabel="Ask Grok";
  const persona=tripPersonas.find(item=>item.value===trip.persona)?.label;
  const canChat=!!(live?.current&&live.grokReady&&ready);
  const title = tab==="trip" ? "My trip" : tab==="map" ? "Explore map" : tab==="thai" ? "Thai coach" : "Trip budget";

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={()=>nav("trip")} aria-label="TourThai home"><strong>TourThai</strong></button>
      <div className="side-menu">{navItems.map(({key,label,Icon})=><button key={key} aria-current={tab===key?"page":undefined} disabled={!!live&&!live.current&&key!=="trip"} onClick={()=>nav(key)}><Icon size={19}/><span>{label}</span>{tab===key&&<span className="nav-dot"/>}</button>)}</div>
      <button className="new-trip" onClick={()=>{setSetupError("");setDialog("setup");}}><Plus size={20}/> New trip</button>
      {(!live||live.current)&&<div className="sidebar-bottom"><div className="side-progress"><span className="round-icon lavender"><Sparkles size={17}/></span><div><strong>Learning progress</strong><p>{learned} of {allPhrases.length} phrases learned</p></div><progress max={Math.max(1,allPhrases.length)} value={learned} aria-label="Phrases learned"/></div><button className="source-button" onClick={()=>setDialog("sources")}><CircleHelp size={17}/> Trip sources</button></div>}
    </aside>
    <main className="main">
      <header className="topbar">
        <div className="crumb"><span>Workspace</span><ChevronRight size={14}/><strong>{title}</strong></div>
        <button className="mobile-brand brand" onClick={()=>nav("trip")} aria-label="TourThai home"><strong>TourThai</strong></button>
        <div className="header-actions">
          {!live&&<span className="demo-label"><span/>Demo</span>}
          <button className="icon-btn header-new" aria-label="New trip" title="New trip" onClick={()=>{setSetupError("");setDialog("setup");}}><Plus size={19}/></button>
          {live?<button className="icon-btn account-button" aria-label="Account" title="Account" onClick={()=>setDialog("account")}><UserRound size={18}/></button>
            :process.env.NEXT_PUBLIC_CONVEX_URL&&<Link href="/signin" className="icon-btn sign-in-link" aria-label="Sign in" title="Sign in"><UserRound size={18}/></Link>}
          <button className="icon-btn header-assistant" aria-label={assistantLabel} title={assistantLabel} disabled={!!live&&!live.current} onClick={()=>{setNotice("");setDialog("chat");}}><Sparkles size={18}/></button>
        </div>
      </header>
      <div className="content">
        {notice&&<div className="notice" role="status">{notice}<button className="icon-btn" aria-label="Dismiss notice" onClick={()=>setNotice("")}><X size={16}/></button></div>}
        {live&&!live.current ? <section className="panel empty-trips">
          <span className="round-icon lavender"><Compass size={19}/></span>
          <h1>My trips</h1>
          <p className="subtle" role="status">{live.unavailable?"That trip is unavailable for this account.":"Plan your first trip to Thailand."}</p>
          {live.trips.length>0&&<Dropdown label="Saved trips" placeholder="Open a saved trip" value="" items={live.trips.map(saved=>({value:saved._id,label:`${saved.destinationCity} · ${getDayDate(saved.arrivalDateTime,1)}`}))} onChange={live.open}/>}
          <div className="empty-actions"><button className="dark-button" onClick={()=>{setSetupError("");setDialog("setup");}}><Plus size={16}/> Plan a trip</button><Link href="/demo" className="outline-button">Explore demo</Link></div>
        </section> : tab==="trip" ? <>
          <div className="intro trip-intro"><h1>{live?.current?"Trip overview":"Explore Thailand"}</h1>
            {live&&live.trips.length>0&&<Dropdown label="Saved trips" placeholder="Saved trips" value={live.selectedTrip??""} items={live.trips.map(saved=>({value:saved._id,label:`${saved.destinationCity} · ${getDayDate(saved.arrivalDateTime,1)}`}))} onChange={live.open}/>}
          </div>
          <div className="dashboard">
            <div className="primary">
              <section className={`hero ${isChiangMai?"photo-hero":""}`} aria-label={`Your trip to ${trip.destinationCity}`}>
                <div className="hero-content"><span className="hero-region"><MapPin size={14}/> {region}</span><div><h2>{trip.destinationCity}</h2><p><CalendarDays size={15}/> {getDayDate(trip.arrivalDateTime,1)} – {getDayDate(trip.departureDateTime,1)}</p></div></div>
                <button className="hero-link" aria-label="Explore this trip on the map" onClick={()=>nav("map")}><ArrowUpRight size={22}/></button>
              </section>
              {live?.current&&<div className="trip-management">
                {persona&&<span className="coach-tag">{persona}</span>}
                {!!trip.nearbyProvinces?.length&&<span className="field-help">Nearby provinces · {trip.nearbyProvinces.join(", ")}</span>}
                <button className="text-button" onClick={()=>{setSetupError("");setDialog("editTrip");}}><Pencil size={15}/> Edit trip</button>
                <button className="text-button danger-button" onClick={()=>{setSetupError("");setDialog("deleteTrip");}}><Trash2 size={15}/> Delete trip</button>
              </div>}
              {(ready||trip.status==="error")&&<button className="text-button trip-arrival-button" onClick={()=>openArrival()}>
                <Clock3 size={15}/>{trip.actualArrivalAt===undefined?"Log trip arrival":`Trip arrival · ${thaiLocalInput(trip.actualArrivalAt).replace("T"," · ")}`}
              </button>}
              {budgetPanel}
              {(trip.discovery||live?.current&&live.exaReady)&&<button type="button" className="trip-ideas-button" onClick={()=>openIdeas()}><span className="round-icon lavender"><Compass size={18}/></span><strong>Trip ideas</strong><span className="ideas-categories">{[trip.discovery?.activities&&"Must-do",trip.discovery?.hotels&&"Hotels",trip.discovery?.flights&&"Flights",trip.discovery?.workspaces&&"Workspaces"].filter(Boolean).join(" · ")}</span><ChevronRight size={17}/></button>}
              {live?.current&&(trip.workRequirements||trip.persona==="working")&&<button type="button" className="trip-ideas-button" onClick={()=>openIdeas("workspaces")}><span className="round-icon peach"><Laptop size={18}/></span><strong>Find a place to work</strong><ChevronRight size={17}/></button>}
              <section className="itinerary" aria-label="Itinerary">
                <div className="itinerary-heading"><div><h2>Your itinerary</h2></div><div className="itinerary-actions">
                  {ready&&slots.length>0&&<button className="outline-button" onClick={()=>exportItinerary(trip,slots)}><Download size={15}/> Export</button>}
                  {(ready||trip.status==="error")&&live?.current&&<button className="outline-button" onClick={()=>editStop()}><Plus size={15}/> Add stop</button>}
                  <button className="outline-button season" onClick={()=>setDialog("sources")}><Sun size={16}/>{trip.seasonContext || "Trip context"}</button>
                </div></div>
                {ready?<>{dayTabs}{!daySlots.length&&<p className="panel subtle">No stops planned for this day.</p>}<div className="timeline">{daySlots.map((row,index)=><SlotCard key={row.order} slot={row} money={money} onSelect={choice=>choose(row,choice,index)} onPhrase={()=>{setActive(index);setPhraseIndex(0);nav("thai");}} onLearn={()=>learnFromSlot(row)} onArrival={()=>openArrival(row.order)} onEdit={live?.current?()=>editStop(row):undefined} highlighted={active===index}/>)}</div></>:<p className="panel trip-status" role="status">{trip.status==="error"?trip.statusMessage:trip.statusMessage??"Building your itinerary…"}</p>}
              </section>
            </div>
            <aside className="secondary">{mapPanel}<div id="coach">{thaiPanel}</div></aside>
          </div>
        </> : <div className="subpage"><div className="intro"><button className="text-button back" onClick={()=>nav("trip")}><ChevronLeft size={16}/> My trip</button><h1>{title}<span>.</span></h1><p>{trip.destinationCity} · {region}</p></div>
          {tab==="map"?<>{dayTabs}{mapPanel}</>:tab==="thai"?<>{dayTabs}{stops.length>0&&<label className="stop-select">Trip stop<Dropdown label="Trip stop" value={String(stops[active]?active:0)} items={stops.map((stop,index)=>({value:String(index),label:stop.name}))} onChange={value=>{setActive(Number(value));setPhraseIndex(0);}}/></label>}{thaiPanel}</>:<>{budgetPanel}<section className="panel budget-detail"><h2>Planned spending</h2><p className="subtle">{trip.travelersCount} {trip.travelersCount===1?"traveler":"travelers"} · {money(summary.totalSpentTHB*trip.travelersCount).baht} group total {money(summary.totalSpentTHB*trip.travelersCount).home}</p><p className="field-help">{trip.rateUpdatedAt?`Exchange rate updated ${trip.rateUpdatedAt}`:"Uses an estimated exchange rate."}</p>{slots.map(row=>{const stop=row.options[row.selectedOptionIndex], cost=money(stop.budgetPerPersonTHB+stop.transportFromPrev.costPerPersonTHB);return <div className="budget-row" key={row.order}><div><strong>{stop.name}</strong><small>Day {row.dayNumber} · {stop.transportFromPrev.mode}</small></div><div><strong>{cost.baht}</strong><small>{cost.home}</small></div></div>;})}</section></>}
        </div>}
      </div>
    </main>
    <nav className="mobile-nav" aria-label="Workspace">{navItems.map(({key,label,Icon})=><button key={key} aria-current={tab===key?"page":undefined} disabled={!!live&&!live.current&&key!=="trip"} onClick={()=>nav(key)}><Icon size={19}/><span>{label}</span></button>)}<button className="mobile-assistant" aria-label={assistantLabel} disabled={!!live&&!live.current} onClick={()=>{setNotice("");setDialog("chat");}}><Sparkles size={19}/><span>Assistant</span></button></nav>
    {dialog==="account"&&live&&<Modal title={live.account} onClose={()=>setDialog(null)}><button className="outline-button sign-out" onClick={()=>live.signOut().catch(()=>setNotice("Couldn’t sign out. Try again."))}><LogOut size={16}/> Sign out</button>{notice&&<p role="status" className="subtle">{notice}</p>}</Modal>}
    {dialog==="ideas"&&<Modal title="Trip ideas" onClose={()=>setDialog(null)}>
      {live?.current&&live.exaReady&&<button type="button" className="outline-button sign-out" disabled={refreshingIdeas} onClick={async()=>{
        setRefreshingIdeas(true);setNotice("");
        try{await live.refreshIdeas();}catch{setNotice("Couldn’t refresh trip ideas.");}finally{setRefreshingIdeas(false);}
      }}>{refreshingIdeas?"Searching Exa…":"Refresh ideas"}</button>}
      {notice&&<p className="subtle" role="status">{notice}</p>}
      {ideasTab==="workspaces"&&trip.workRequirements&&<div className="work-requirements"><strong>Work requirements</strong><p>{trip.workRequirements}</p></div>}
      {trip.discovery?<TripDiscovery data={trip.discovery} initialTab={ideasTab} onLearn={learnFromDiscovery} onMap={item=>{setDialog(null);nav("map");setExtra({name:item.name,localContext:item.description,url:item.url,lat:item.lat,lng:item.lng});}}/>:<p className="subtle">{live?.exaReady?"Search Exa for ideas for this trip.":"Live research requires Exa."}</p>}
    </Modal>}
    {dialog==="setup"&&<Modal title="Plan a new trip" onClose={()=>setDialog(null)}><TripSetup initial={trip} onSubmit={create} onDemo={loadDemo} busy={busy} error={setupError} live={!!live} prefetchDestination={live?.prefetchDestination} suggestProvinces={live?.exaReady?live.suggestProvinces:undefined}/></Modal>}
    {dialog==="editTrip"&&live?.current&&<Modal title="Edit trip" onClose={()=>{if(!busy)setDialog(null);}}><TripSetup initial={trip} onSubmit={saveTrip} busy={busy} error={setupError} live editing suggestProvinces={live.exaReady?live.suggestProvinces:undefined}/></Modal>}
    {dialog==="arrival"&&<Modal title={arrivalOrder===undefined?"Trip arrival":"Stop arrival"} onClose={()=>setDialog(null)}>
      {arrivalOrder===undefined||arrivalStop
        ?<ArrivalEditor trip={trip} slots={slots} stop={arrivalStop} onSave={saveArrival}/>
        :<p className="subtle">This stop is no longer in the itinerary.</p>}
    </Modal>}
    {dialog==="pickStop"&&live?.current&&<Modal title="Add stop" onClose={()=>setDialog(null)}>
      <AttractionPicker trip={trip} cached={live.catalogAttractions} day={selectedDay} onSearch={query=>live.search(query,undefined,true)} onSelect={item=>{setNewStopPlace(item);setDialog("editStop");}}/>
    </Modal>}
    {dialog==="editStop"&&live?.current&&<Modal title={editingStop?"Edit stop":"Schedule stop"} onClose={()=>{if(!busy)setDialog(null);}}><StopEditor trip={trip} stop={editingStop} day={selectedDay} initialPlace={newStopPlace} onSave={saveStop} onSearch={live.exaReady?live.search:undefined} busy={busy} error={setupError} onDelete={editingStop?()=>{setSetupError("");setDialog("deleteStop");}:undefined}/></Modal>}
    {(dialog==="deleteTrip"||dialog==="deleteStop")&&<Modal title={dialog==="deleteTrip"?"Delete trip?":"Delete stop?"} onClose={()=>{if(!busy)setDialog(null);}}>
      <p className="subtle">{dialog==="deleteTrip"?`Delete your trip to ${trip.destinationCity} and its saved itinerary?`:`Remove ${editingStop?.options[editingStop.selectedOptionIndex].name??"this stop"} and its alternatives from the itinerary?`}</p>
      {setupError&&<p className="error-text" role="alert">{setupError}</p>}
      <div className="setup-actions"><button className="outline-button" disabled={busy} onClick={()=>setDialog(dialog==="deleteStop"?"editStop":null)}>Cancel</button><button className="dark-button delete-confirm" disabled={busy} onClick={confirmRemoval}>{busy?"Deleting…":dialog==="deleteTrip"?"Delete trip":"Delete stop"}</button></div>
    </Modal>}
    {dialog==="place"&&place&&<Modal title={place.name} onClose={()=>{placeRequest.current++;setDialog(null);}}><PlaceGuidePanel {...place}/></Modal>}
    {dialog==="sources"&&<Modal title="Trip sources" onClose={()=>setDialog(null)}><p>{trip.seasonContext}</p>{trip.activeFestivals.length>0&&<ul>{trip.activeFestivals.map(item=><li key={item}>{item}</li>)}</ul>}{trip.exaSources.length>0?<ul className="source-list">{trip.exaSources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}<ArrowUpRight size={15}/></a></li>)}</ul>:<p className="subtle">{live?.current?"No live sources were returned for this trip.":"This sample itinerary uses curated places and estimate prices. Live research is available with a configured trip backend."}</p>}</Modal>}
    {dialog==="flash"&&phrase&&<Modal title="Show local" flash onClose={()=>setDialog(null)}><div className={`flash-content ${trip.learnerProfile.accessibilityMode?"extra-large":""}`}><span>{option?.name}</span><strong lang="th">{phrase.thaiScript}</strong><p>{phrase.englishMeaning}</p><button className="outline-button" onClick={speak}><Volume2 size={20}/>{speaking?"Stop audio":"Play Thai"}</button>{slot&&<button className="outline-button" onClick={()=>openArrival(slot.order)}><Clock3 size={17}/> Log arrival</button>}{notice&&<p className="dialog-notice" role="status">{notice}</p>}</div></Modal>}
    {dialog==="practice"&&phrase&&slot&&option&&<Modal title="Practice Thai" onClose={()=>setDialog(null)}><p className="subtle">{phrase.situationLabel} · {option?.name}</p><div className="practice-prompt"><strong lang="th">{phrase.thaiScript}</strong><span>{phrase.phonetic}</span></div>{roleplay&&<div className="role-response"><strong lang="th">{roleplay.vendorThaiReply}</strong><p>{roleplay.vendorPhonetic} · {roleplay.vendorEnglishMeaning}</p><p>{roleplay.coachFeedback}</p></div>}<form className="chat-form" onSubmit={practice}><input aria-label="Your Thai response" placeholder="Type Thai or phonetics…" value={attempt} maxLength={500} onChange={e=>setAttempt(e.target.value)}/><button className="dark-button" disabled={chatBusy||!attempt.trim()} aria-label="Send practice response"><Send size={17}/></button></form>{live?.current&&live.voiceReady&&<Pronunciation check={(audio,mimeType)=>live.pronounce(audio,mimeType,phrase.thaiScript)}/>}{notice&&<p className="dialog-notice" role="status">{notice}</p>}</Modal>}
    {dialog==="chat"&&<Modal title="Grok trip assistant" onClose={()=>setDialog(null)}>
      {canChat?<p className="subtle">Ask Grok to add stops, find local food, change your plans or check your budget.</p>:<p className="subtle" role="status">
        {!live?.current?"Open a saved trip to use Grok.":!live.grokReady?"Grok is unavailable on this deployment.":"Wait for the itinerary to finish building."}
      </p>}
      <div className="chat-history" aria-live="polite">{chatMessages.length?chatMessages.map((message,index)=><p className={message.role} key={index}>{message.content}{message.actionTaken&&<small>{message.actionTaken}</small>}</p>):canChat&&!pendingChat&&<div className="chat-examples"><p className="field-help">Try a prompt</p>{[`Add two attractions and a local lunch on day ${selectedDay}`,"Add a bar or club after dinner","Check my budget"].map(text=><button key={text} className="chip" onClick={()=>void sendChat(text)}>{text}</button>)}</div>}</div>
      {pendingChat&&<div className="chat-history"><p className="user">{pendingChat}</p><div className="chat-loading" role="status"><LoaderCircle size={17}/><div><strong>Working on your request</strong><small>Checking your itinerary and looking up places when needed.</small></div></div></div>}
      {canChat&&<form className="chat-form" onSubmit={event=>{event.preventDefault();void sendChat(chatInput);}}><input aria-label="Message to trip assistant" placeholder="Ask Grok about your trip…" disabled={chatBusy} value={chatInput} maxLength={700} onChange={e=>setChatInput(e.target.value)}/><button className="dark-button" disabled={chatBusy||!chatInput.trim()} aria-label="Send message"><Send size={17}/></button></form>}
      {notice&&<p className="dialog-notice" role="status">{notice}</p>}
    </Modal>}
  </div>;
}
