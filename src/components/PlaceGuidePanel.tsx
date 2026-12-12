import {ArrowUpRight,Star} from "lucide-react";
import type {PlaceGuide} from "@/lib/trip";

export default function PlaceGuidePanel({guide,context,loading,error}: {
  guide?:PlaceGuide; context?:string; loading:boolean; error?:string
}) {
  if(loading)return <p className="subtle" role="status">Researching this place with Exa and Grok…</p>;
  if(!guide)return <div className="place-guide">{context&&<p>{context}</p>}{error&&<p className="subtle" role="status">{error}</p>}</div>;
  const {history,mustDo,menu,rating,workNotes,sources}=guide;
  return <div className="place-guide">
    <section><h3>History</h3><p>{history||"No sourced history found."}</p></section>
    <section><h3>Must-do</h3>{mustDo.length?<ul>{mustDo.map((item,index)=><li key={index}>{item}</li>)}</ul>:<p>No confirmed highlights found.</p>}</section>
    {workNotes&&<section><h3>Working here</h3><p>{workNotes}</p></section>}
    <section><h3>Menu</h3>{menu.length?<ul>{menu.map((item,index)=><li key={index}>{item}</li>)}</ul>:<p>No published menu found.</p>}</section>
    <section><h3>Rating</h3>{rating?<a className="rating-detail" href={rating.sourceUrl} target="_blank" rel="noreferrer">
      <Star size={16}/> {rating.value} / {rating.scale}{rating.count!==undefined&&` · ${rating.count.toLocaleString()} reviews`} <ArrowUpRight size={14}/>
    </a>:<p>No sourced rating found.</p>}</section>
    {sources.length>0&&<section><h3>Sources</h3><ul className="source-list">{sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title} <ArrowUpRight size={14}/></a></li>)}</ul></section>}
  </div>;
}
