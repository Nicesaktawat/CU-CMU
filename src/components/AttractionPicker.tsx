"use client";

import {useState} from "react";
import {ArrowRight,MapPin,Plus,Search} from "lucide-react";
import {getDayDate,nearbyAttractionChoices,type AttractionChoice,type DiscoveryItem,type Trip} from "@/lib/trip";

export default function AttractionPicker({trip,cached,day,onSearch,onSelect}:{
  trip:Trip;cached?:DiscoveryItem[];day:number;onSearch:(query:string)=>Promise<AttractionChoice[]>;onSelect:(item?:AttractionChoice)=>void;
}) {
  const [query,setQuery]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [searched,setSearched]=useState(false);
  const [remote,setRemote]=useState<AttractionChoice[]>([]);
  const local=nearbyAttractionChoices([trip.destinationCity,...(trip.nearbyProvinces??[])]);
  const researched=[...(cached??[]),...(trip.discovery?.activities?.items??[])].map(item=>({
    name:item.name,lat:item.lat,lng:item.lng,localContext:item.activity??item.description,url:item.url
  }));
  const suggestions=[...new Map([...local,...researched,...remote].map(item=>[item.name.toLowerCase(),{
    ...local.find(place=>place.name.toLowerCase()===item.name.toLowerCase()),...Object.fromEntries(Object.entries(item).filter(([,value])=>value!==undefined))
  } as AttractionChoice])).values()];
  const term=query.trim().toLowerCase();
  const displayed=remote.length?remote.map(item=>suggestions.find(candidate=>candidate.name.toLowerCase()===item.name.toLowerCase())??item)
    :suggestions.filter(item=>!term||`${item.name} ${item.iconType??""} ${item.localContext??""}`.toLowerCase().includes(term));
  async function search(){
    const value=query.trim();
    if(!value||busy)return;
    setBusy(true);setError("");
    try{setRemote(await onSearch(value));setSearched(true);}
    catch{setError("Live search is unavailable. Try a suggested attraction or enter a place manually.");}
    finally{setBusy(false);}
  }
  return <div className="attraction-picker">
    <p className="field-help">Day {day} · {getDayDate(trip.arrivalDateTime,day)}</p>
    <form className="map-search" onSubmit={event=>{event.preventDefault();void search();}}>
      <Search size={17}/><input aria-label="Search tourist attractions" placeholder="Search tourist attractions" maxLength={160} value={query}
        disabled={busy} onChange={event=>{setQuery(event.target.value);setRemote([]);setError("");setSearched(false);}}/>
      <button className="dark-button" type="submit" disabled={busy||!query.trim()}>{busy?"Searching…":"Search"}</button>
    </form>
    <h3>{remote.length?"Exa search results":"Suggested attractions"}</h3>
    {(error||searched&&!remote.length)&&<p className="field-help" role="status">{error||"No live attraction matches. Try a different attraction name."}</p>}
    <div className="attraction-results">{displayed.length?displayed.slice(0,18).map(item=><button key={item.name} type="button" onClick={()=>onSelect(item)}>
      <MapPin size={16}/><span><strong>{item.name}</strong>{item.localContext&&<small>{item.localContext}</small>}</span><ArrowRight size={15}/>
    </button>):!busy&&<p className="subtle">Search Exa for a place or add one manually.</p>}</div>
    <button className="text-button" type="button" onClick={()=>onSelect()}><Plus size={15}/> Enter a place manually</button>
  </div>;
}
