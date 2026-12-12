"use client";

import {useState} from "react";
import {ConvexError} from "convex/values";
import {Clock3} from "lucide-react";
import {parseThaiLocalInput,previewArrival,thaiLocalInput,type ArrivalDraft} from "@/lib/arrivalSchedule";
import type {Slot,Trip} from "@/lib/trip";

export default function ArrivalEditor({trip,slots,stop,onSave}: {
  trip:Trip;slots:Slot[];stop?:Slot;onSave:(draft:ArrivalDraft)=>Promise<void>;
}) {
  const prior=stop?stop.arrival?.at:trip.actualArrivalAt;
  const [value,setValue]=useState(()=>thaiLocalInput(prior??Date.now()));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const at=parseThaiLocalInput(value);
  const valid=Number.isFinite(at)&&at<=Date.now()
    &&value.slice(0,10)>=trip.arrivalDateTime.slice(0,10)
    &&value.slice(0,10)<=trip.departureDateTime.slice(0,10);
  const preview=valid?previewArrival(trip,slots,stop?.order,at):undefined;

  async function save(at:number|null,reschedule:boolean) {
    setBusy(true);setError("");
    try{await onSave({order:stop?.order,at,reschedule});}
    catch(problem){
      setError(problem instanceof ConvexError&&typeof problem.data==="string"?problem.data:"Couldn’t save your arrival. Try again.");
    }
    finally{setBusy(false);}
  }

  return <form className="setup-form" onSubmit={event=>{event.preventDefault();if(valid)void save(at,false);}}>
    <p className="subtle">{stop?stop.options[stop.selectedOptionIndex].name:trip.destinationCity}</p>
    <label>Actual arrival (Thailand time)
      <input type="datetime-local" required value={value} max={thaiLocalInput(Date.now())} onChange={event=>{setValue(event.target.value);setError("");}}/>
    </label>
    <button className="text-button editor-action" type="button" onClick={()=>{setValue(thaiLocalInput(Date.now()));setError("");}}>
      <Clock3 size={14}/> Use current time
    </button>
    {!valid&&<p className="field-help">Choose a time on your trip dates that has already passed.</p>}
    {preview?.blocked&&<p className="field-help" role="status">{preview.blocked}</p>}
    {preview&&!preview.blocked&&!preview.changes.length&&<p className="field-help">The current schedule fits this arrival.</p>}
    {!!preview?.changes.length&&<section className="arrival-preview" aria-label="Reschedule preview">
      <h3>Same-day changes</h3>
      <ul>{preview.changes.map(change=><li key={change.order}><strong>{change.name}</strong><span>{change.from} → {change.to}</span></li>)}</ul>
    </section>}
    {error&&<p className="error-text" role="alert">{error}</p>}
    <div className="setup-actions arrival-actions">
      {prior!==undefined&&<button className="text-button danger-button" type="button" disabled={busy} onClick={()=>void save(null,false)}>Clear arrival</button>}
      <button type="submit" className="outline-button" disabled={busy||!valid}>Save arrival</button>
      <button className="dark-button" type="button" disabled={busy||!valid||!preview?.changes.length} onClick={()=>void save(at,true)}>Save and reschedule</button>
    </div>
  </form>;
}
