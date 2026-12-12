"use client";

import {MapPin,Search,Trash2} from "lucide-react";
import {useState} from "react";
import type {AttractionChoice,Setup,Slot} from "@/lib/trip";
import {getDayDate} from "@/lib/trip";
import Dropdown from "./Dropdown";
import type {Spot} from "./Workspace";

export type StopDraft={
  order?:number; dayNumber:number; timeWindow:string; name:string; lat:number; lng:number; iconType:string; budgetPerPersonTHB:number;
  localContext?:string; sourceUrl?:string;
};

export default function StopEditor({trip,stop,day,initialPlace,onSave,onDelete,onSearch,busy,error}: {
  trip:Setup; stop?:Slot; day:number; initialPlace?:AttractionChoice; onSave:(draft:StopDraft)=>void; onDelete?:()=>void;
  onSearch?:(query:string)=>Promise<Spot[]>; busy:boolean; error:string
}) {
  const selected=stop?.options[stop.selectedOptionIndex];
  const [startValue,endValue]=(stop?.timeWindow??"").split(/\s*[–—-]\s*/);
  const [place,setPlace]=useState(initialPlace);
  const [draft,setDraft]=useState({
    dayNumber:stop?.dayNumber??day,
    name:selected?.name??initialPlace?.name??"",
    start:startValue??"",
    end:endValue??"",
    lat:selected?.lat.toString()??initialPlace?.lat?.toString()??"",
    lng:selected?.lng.toString()??initialPlace?.lng?.toString()??"",
    iconType:selected?.iconType??initialPlace?.iconType??"Culture",
    cost:selected?.budgetPerPersonTHB.toString()??initialPlace?.budgetPerPersonTHB?.toString()??"0"
  });
  const [invalid,setInvalid]=useState("");
  const [results,setResults]=useState<Spot[]>();
  const [searching,setSearching]=useState(false);
  const dayCount=Math.max(1,Math.min(8,Math.round((Date.parse(trip.departureDateTime.slice(0,10))-Date.parse(trip.arrivalDateTime.slice(0,10)))/86400000)+1||1));
  const categories=["Temple","Culture","Food","Cafe","Market","Nature","Beach","Workspace","Airport","City"];
  if(!categories.includes(draft.iconType))categories.push(draft.iconType);
  async function searchPlaces(){
    if(!onSearch||!draft.name.trim())return;
    setSearching(true);setInvalid("");setResults(undefined);
    try{setResults(await onSearch(draft.name.trim()));}
    catch{setInvalid("Couldn’t search for places. Try again or enter coordinates.");}
    finally{setSearching(false);}
  }
  return <form className="setup-form" onSubmit={event=>{
    event.preventDefault();
    if(!draft.name.trim())return setInvalid("Enter a place name.");
    if(draft.start>=draft.end)return setInvalid("End time must be after the start time.");
    setInvalid("");
    const details=place?.name===draft.name.trim()?{localContext:place.localContext?.slice(0,500),sourceUrl:place.url}:{};
    onSave({...details,order:stop?.order,dayNumber:draft.dayNumber,name:draft.name.trim(),timeWindow:`${draft.start} – ${draft.end}`,lat:Number(draft.lat),lng:Number(draft.lng),iconType:draft.iconType,budgetPerPersonTHB:Number(draft.cost)});
  }}>
    <label>Place name<input required maxLength={100} value={draft.name} onChange={e=>setDraft(prev=>({...prev,name:e.target.value}))}/></label>
    {place?.name===draft.name.trim()&&place.localContext&&<p className="field-help">{place.localContext}</p>}
    {onSearch&&<button className="text-button editor-action" type="button" disabled={searching||!draft.name.trim()} onClick={searchPlaces}><Search size={15}/> {searching?"Searching Exa…":"Find on Exa"}</button>}
    {results&&(results.some(result=>result.lat!==undefined&&result.lng!==undefined)?
      <ul className="stop-search-results">{results.filter(result=>result.lat!==undefined&&result.lng!==undefined).map((result,index)=><li key={index}><button className="text-button" type="button" onClick={()=>{
        setPlace(result);setDraft(prev=>({...prev,name:result.name,lat:String(result.lat),lng:String(result.lng)}));setResults(undefined);
      }}><MapPin size={14}/> {result.name}</button></li>)}</ul>:<p className="field-help" role="status">No matching places with coordinates.</p>)}
    <div className="form-grid">
      <label>Day<Dropdown label="Stop day" value={String(draft.dayNumber)} items={Array.from({length:dayCount},(_,index)=>({value:String(index+1),label:`Day ${index+1} · ${getDayDate(trip.arrivalDateTime,index+1)}`}))} onChange={value=>setDraft(prev=>({...prev,dayNumber:Number(value)}))}/></label>
      <label>Category<Dropdown label="Stop category" value={draft.iconType} items={categories.map(value=>({value,label:value}))} onChange={iconType=>setDraft(prev=>({...prev,iconType}))}/></label>
      <label>Start time<input required type="time" value={draft.start} onChange={e=>setDraft(prev=>({...prev,start:e.target.value}))}/></label>
      <label>End time<input required type="time" value={draft.end} onChange={e=>setDraft(prev=>({...prev,end:e.target.value}))}/></label>
      <label>Latitude<input required type="number" min={5} max={21} step="any" value={draft.lat} onChange={e=>setDraft(prev=>({...prev,lat:e.target.value}))}/></label>
      <label>Longitude<input required type="number" min={97} max={106} step="any" value={draft.lng} onChange={e=>setDraft(prev=>({...prev,lng:e.target.value}))}/></label>
    </div>
    {(!draft.lat||!draft.lng)&&<p className="field-help">Add coordinates to show this stop on your trip map. {place?.url&&<a href={place.url} target="_blank" rel="noreferrer">Open the attraction’s source</a>}</p>}
    <label>Cost per person (THB)<input required type="number" min={0} max={1000000} step=".01" value={draft.cost} onChange={e=>setDraft(prev=>({...prev,cost:e.target.value}))}/></label>
    {(invalid||error)&&<p className="error-text" role="alert">{invalid||error}</p>}
    <div className="setup-actions">
      {onDelete&&<button className="outline-button danger-button" disabled={busy} type="button" onClick={onDelete}><Trash2 size={15}/> Delete stop</button>}
      <button className="dark-button" disabled={busy} type="submit">{busy?"Saving…":"Save stop"}</button>
    </div>
  </form>;
}
