"use client";

import {useAction,useConvexAuth,useMutation,useQuery} from "convex/react";
import {useAuthActions} from "@convex-dev/auth/react";
import {useRouter} from "next/navigation";
import {useEffect,useState} from "react";
import {api} from "../../convex/_generated/api";
import type {Id} from "../../convex/_generated/dataModel";
import Workspace,{type Live} from "./Workspace";
import type {Plan} from "@/lib/trip";

const legacyStorage="sawasdee.live.v1";
const legacyRead=()=>{
  try{
    const saved=JSON.parse(localStorage.getItem(legacyStorage)??"null");
    if(saved&&typeof saved.tripId==="string"&&/^[a-f0-9]{64}$/.test(saved.accessKey))return saved as {tripId:Id<"trips">;accessKey:string};
  }catch{}
  return null;
};

function ConnectedWorkspace({routeId}:{routeId?:string}) {
  const router=useRouter();
  const {isAuthenticated,isLoading}=useConvexAuth();
  const {signOut}=useAuthActions();
  const [imported,setImported]=useState(false);
  const [recentId,setRecentId]=useState<Id<"trips">>();
  const trips=useQuery(api.trips.listMyTrips,isAuthenticated?{}:"skip");
  const account=useQuery(api.users.account,isAuthenticated?{}:"skip");
  const claim=useMutation(api.trips.claimLegacyTrip);
  const createTrip=useMutation(api.trips.createTrip);
  const updateTrip=useMutation(api.tripManagement.updateTrip);
  const deleteTrip=useMutation(api.tripManagement.deleteTrip);
  const saveStop=useMutation(api.tripManagement.saveStop);
  const deleteStop=useMutation(api.tripManagement.deleteStop);
  const saveArrival=useMutation(api.tripManagement.saveArrival);
  const nearbyProvinces=useAction(api.actions.exaSearch.suggestNearbyProvinces);
  const learnAboutPlace=useAction(api.actions.placeIntelligence.learnAboutPlace);
  const generateCoach=useAction(api.actions.placeIntelligence.generateStopCoaching);
  const selectSlot=useMutation(api.trips.selectSlotOption);
  const togglePhrase=useMutation(api.trips.togglePhraseMastered);
  const search=useAction(api.actions.exaSearch.searchNearbySpots);
  const prefetch=useAction(api.actions.exaSearch.prefetchDestination);
  const refreshIdeas=useAction(api.actions.exaSearch.refreshTripIdeas);
  const chat=useAction(api.actions.grokAgent.editTripWithGrokChat);
  const audio=useAction(api.actions.voice.getOrGenerateAudio);
  const roleplay=useAction(api.actions.grokAgent.runVendorRoleplay);
  const pronounce=useAction(api.actions.voice.checkPronunciation);
  const service=useQuery(api.trips.serviceStatus,isAuthenticated?{}:"skip");

  useEffect(()=>{
    if(!isAuthenticated)return;
    const legacy=legacyRead();
    if(!legacy){setImported(true);return;}
    let active=true;
    claim(legacy).then(claimed=>{
      if(claimed&&active){localStorage.removeItem(legacyStorage);if(!routeId)setRecentId(legacy.tripId);}
    }).catch(()=>{}).finally(()=>{if(active)setImported(true);});
    return ()=>{active=false;};
  },[claim,isAuthenticated,routeId]);

  const selectedId=(routeId as Id<"trips">|undefined)??recentId??trips?.[0]?._id;
  const tripId=selectedId;
  const result=useQuery(api.trips.getTripDashboard,tripId&&imported?{tripId}:"skip") as Plan|null|undefined;
  const catalog=useQuery(api.destinationCatalog.browse,isAuthenticated&&result?.trip.destinationCity?{destination:result.trip.destinationCity}:"skip");
  if(isLoading||(isAuthenticated&&(!imported||trips===undefined)))return <p className="app-loading">Loading your trips…</p>;
  if(!isAuthenticated)return <main className="app-loading"><a href="/signin">Sign in to open your trips</a></main>;
  if(tripId&&result===undefined)return <p className="app-loading">Loading trip…</p>;
  const requireTrip=()=>{if(!tripId||!result)throw new Error("Open a saved trip first");return {tripId};};

  const live:Live={
    current:!!result,plan:result??undefined,
    account:account?.username??"Account",trips:trips??[],selectedTrip:result?tripId:undefined,
    unavailable:!!tripId&&result===null,grokReady:service?.grok??false,exaReady:service?.exa??false,voiceReady:service?.voice??false,
    open:id=>{setRecentId(id as Id<"trips">);router.push(`/trip/${id}`);},
    signOut:async()=>{await signOut();router.replace("/signin");router.refresh();},
    create:async setup=>{
      const id=await createTrip(setup);
      setRecentId(id);router.push(`/trip/${id}`);
    },
    update:async(setup,rebuildPlan)=>{await updateTrip({...setup,...requireTrip(),rebuildPlan});},
    remove:async()=>{await deleteTrip(requireTrip());setRecentId(undefined);router.replace("/");},
    saveStop:async draft=>{await saveStop({...draft,...requireTrip()});},
    deleteStop:async order=>{await deleteStop({...requireTrip(),order});},
    saveArrival:async draft=>{await saveArrival({...requireTrip(),...draft,expectedRevision:result?.trip.planRevision??0});},
    suggestProvinces:(primary,persona)=>nearbyProvinces({primary,persona}),
    learnAboutPlace:target=>learnAboutPlace({...requireTrip(),...target}),
    generateCoach:(order,optionId)=>generateCoach({...requireTrip(),order,optionId}),
    reset:()=>router.push("/demo"),
    select:(slot,index)=>selectSlot({...requireTrip(),order:slot.order,optionIndex:index}),
    master:(key,phrase,mastered)=>togglePhrase({...requireTrip(),phraseKey:key,thaiScript:phrase.thaiScript,mastered}),
    prefetchDestination:async city=>{await prefetch({city});},
    catalogAttractions:catalog,
    refreshIdeas:()=>refreshIdeas(requireTrip()),
    search:(query,point,attractionsOnly)=>search({...requireTrip(),searchQuery:query,userLat:point?.lat,userLng:point?.lng,attractionsOnly}),
    chat:(message,dayNumber)=>chat({...requireTrip(),userMessage:message,dayNumber}),
    audio:async(phrase,key)=>{
      const result=await audio({...requireTrip(),phraseKey:key,thaiScript:phrase.thaiScript});
      if(!result.audioUrl)throw new Error("Audio is unavailable");
      return result.audioUrl;
    },
    roleplay:(phrase,userAttempt,history,order,optionId)=>roleplay({...requireTrip(),thaiScript:phrase.thaiScript,situationLabel:phrase.situationLabel,phraseId:phrase.phraseId,order,optionId,userAttempt,history:history.slice(-20)}),
    pronounce:(audioBase64,mimeType,expectedThaiScript)=>pronounce({...requireTrip(),audioBase64,mimeType,expectedThaiScript})
  };
  return <Workspace key={result?tripId:"preview"} live={live}/>;
}

export default function TripApp({routeId}:{routeId?:string}) {
  return process.env.NEXT_PUBLIC_CONVEX_URL?<ConnectedWorkspace routeId={routeId}/>:<Workspace/>;
}
