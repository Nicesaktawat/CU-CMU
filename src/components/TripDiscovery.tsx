"use client";

import {ArrowUpRight,BedDouble,BookOpen,Compass,Laptop,MapPin,Plane} from "lucide-react";
import {useState} from "react";
import type {DiscoveryItem,DiscoveryKind,TripDiscovery as Suggestions} from "@/lib/trip";

const labels={activities:"Must-do",hotels:"Hotels",flights:"Flights",workspaces:"Workspaces"};
const icons={activities:Compass,hotels:BedDouble,flights:Plane,workspaces:Laptop};
export default function TripDiscovery({data,onMap,onLearn,initialTab="activities"}: {data:Suggestions;onMap:(item:DiscoveryItem)=>void;onLearn:(item:DiscoveryItem)=>void;initialTab?:DiscoveryKind}) {
  const [tab,setTab]=useState<DiscoveryKind>(initialTab);
  const categories=(Object.keys(labels) as DiscoveryKind[]).filter(kind=>data[kind]);
  const selected=categories.includes(tab)?tab:categories[0];
  if(!selected)return null;
  const section=data[selected]!;
  return <div className="discovery">
    <div className="discovery-tabs" aria-label="Trip ideas">{categories.map(kind=>{
      const Icon=icons[kind];
      return <button key={kind} type="button" aria-pressed={selected===kind} onClick={()=>setTab(kind)}><Icon size={16}/>{labels[kind]}</button>;
    })}</div>
    {selected==="flights"&&<p className="field-help">Route suggestions. Check dates and fares with the airline.</p>}
    {section.status==="unavailable" ? <p className="subtle" role="status">Live Exa results are unavailable for this trip.</p> :
      !section.items.length?<p className="subtle">No matching results for this trip.</p>:
      <ul className="discovery-list">{section.items.map((item,index)=><li key={item.url}>
        <h3>{(selected==="flights"||selected==="hotels")&&`${index+1}. `}{item.name}</h3>
        {selected==="activities"&&item.activity&&<strong>{item.activity}</strong>}
        <p>{item.description}</p>
        <div className="discovery-actions">
          <a href={item.url} target="_blank" rel="noreferrer">{item.sourceTitle}<ArrowUpRight size={14}/></a>
          {selected!=="flights"&&<button type="button" className="text-button" onClick={()=>onLearn(item)}><BookOpen size={14}/> Learn</button>}
          {item.lat!==undefined&&item.lng!==undefined&&selected!=="flights"&&<button type="button" className="text-button" onClick={()=>onMap(item)}><MapPin size={14}/> Map</button>}
        </div>
      </li>)}</ul>}
  </div>;
}
