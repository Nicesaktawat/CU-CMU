"use client";
import {ArrowRight, Check, MapPin, Search, Sparkles} from "lucide-react";
import {useEffect,useRef,useState} from "react";
import Dropdown from "./Dropdown";
import {cities, demoSetup, nearbyProvinceSuggestions, rates, vibes, type Setup} from "@/lib/trip";

export type ProvinceSuggestion={name:string;reason:string;url?:string};
export const tripPersonas=[
  {value:"family",label:"Family"},{value:"dating",label:"Dating"},{value:"working",label:"Working"},{value:"solo",label:"Solo"}
] as const;
export type SuggestProvinces=(primary:string,persona?:Setup["persona"])=>Promise<ProvinceSuggestion[]>;

export default function TripSetup({initial,onSubmit,onDemo,busy,live,error,suggestProvinces,prefetchDestination,editing=false}: {
  initial:Setup; onSubmit:(setup:Setup,rebuild?:boolean)=>void; onDemo?:()=>void; busy:boolean; live:boolean; error?:string;
  prefetchDestination?:(city:string)=>Promise<void>; suggestProvinces?:SuggestProvinces; editing?:boolean
}) {
  const [setup,setSetup] = useState<Setup>(()=>({
    destinationCity:initial.destinationCity,
    arrivalDateTime:initial.arrivalDateTime,
    departureDateTime:initial.departureDateTime,
    flightNumber:initial.flightNumber,
    pace:initial.pace??"medium",
    hotelName:initial.hotelName,
    flightOrigin:initial.flightOrigin,
    suggestHotels:initial.suggestHotels??true,
    travelersCount:initial.travelersCount,
    homeCurrency:initial.homeCurrency,
    perPersonHomeAmount:initial.perPersonHomeAmount,
    interests:initial.interests,
    learnerProfile:initial.learnerProfile,
    persona:initial.persona??"solo",
    nearbyProvinces:initial.nearbyProvinces??[],
    workRequirements:initial.workRequirements
  }));
  const [invalid,setInvalid] = useState("");
  const warm=useRef(prefetchDestination);
  useEffect(()=>{if(initial.destinationCity)void warm.current?.(initial.destinationCity).catch(()=>{});},[initial.destinationCity]);
  const [preset,setPreset]=useState(cities.some(city=>city.name===initial.destinationCity)?initial.destinationCity:"custom");
  const [provinceInput,setProvinceInput]=useState("");
  const [rebuild,setRebuild]=useState(false);
  const [workspace,setWorkspace]=useState(!!initial.workRequirements);
  const [provinceState,setProvinceState]=useState<{key:string;items:ProvinceSuggestion[];status:"loading"|"ready"|"error"}>();
  const provinceRequest=useRef(0);
  const primary=setup.destinationCity.split("+")[0].trim();
  const provinceKey=`${primary.toLowerCase()}:${setup.persona}`;
  const provinceResult=provinceState?.key===provinceKey?provinceState:undefined;
  const savedProvinces=setup.nearbyProvinces??[];
  const selectedDestinations=setup.destinationCity.toLowerCase().split("+").map(name=>name.trim());
  const canAddProvince=!!provinceInput.trim()&&savedProvinces.length<12
    &&![...selectedDestinations,...savedProvinces.map(name=>name.toLowerCase())].includes(provinceInput.trim().toLowerCase());
  const suggested=[...nearbyProvinceSuggestions(primary),...(provinceResult?.items??[])];
  const provinceChoices=[...new Map([
    ...savedProvinces.map(name=>[name.toLowerCase(),{name,reason:""} as ProvinceSuggestion] as const),
    ...suggested.map(item=>[item.name.toLowerCase(),item] as const)
  ]).values()].filter(item=>!selectedDestinations.includes(item.name.toLowerCase()));
  const update = <K extends keyof Setup>(key:K, value:Setup[K]) => setSetup(prev=>({...prev,[key]:value}));
  return <form className="setup-form" onSubmit={event=>{
    event.preventDefault();
    const start = Date.parse(setup.arrivalDateTime + "+07:00");
    const end = Date.parse(setup.departureDateTime + "+07:00");
    if (end <= start) return setInvalid("Departure must come after arrival.");
    if (end - start > 7 * 86400000) return setInvalid("Choose a stay of up to seven nights.");
    if (!setup.destinationCity.trim()||!Number.isFinite(start)||!Number.isFinite(end)) return setInvalid("Enter a destination and valid travel dates.");
    setInvalid(""); onSubmit({...setup,destinationCity:setup.destinationCity.trim(),hotelName:setup.hotelName?.trim()||undefined,flightOrigin:setup.flightOrigin?.trim()||undefined,flightNumber:setup.flightNumber?.trim()||undefined,workRequirements:workspace||setup.persona==="working"?setup.workRequirements?.trim()||"Wi-Fi, power outlets and laptop-friendly seating":undefined},editing&&rebuild);
  }}>
    <label>Destination<Dropdown label="Destination" value={preset} items={[...cities.map(city=>({value:city.name,label:city.name})),{value:"custom",label:"Other or multiple cities"}]} onChange={value=>{setPreset(value);if(value!=="custom")void prefetchDestination?.(value).catch(()=>{});setSetup(prev=>({...prev,destinationCity:value==="custom"?"":value,nearbyProvinces:[]}));}}/></label>
    {preset==="custom"&&<label>City or route<span className="input-icon"><MapPin size={17}/><input required maxLength={100} value={setup.destinationCity} onChange={e=>setSetup(prev=>({...prev,destinationCity:e.target.value,nearbyProvinces:[]}))} onBlur={e=>{const value=e.target.value.trim();if(value)void prefetchDestination?.(value).catch(()=>{});}} placeholder="Bangkok + Chiang Mai"/></span></label>}
    <fieldset><legend>Trip style</legend><div className="chips">
      {tripPersonas.map(persona=><button type="button" className="chip" aria-pressed={setup.persona===persona.value} key={persona.value} onClick={()=>update("persona",persona.value)}>{persona.label}</button>)}
    </div></fieldset>
    {primary&&<fieldset className="province-fieldset">
      <legend>Nearby provinces</legend>
      <div className="province-toolbar">
        <p className="field-help">Choose provinces for side trips.</p>
        {suggestProvinces&&<button type="button" className="text-button" disabled={provinceResult?.status==="loading"} onClick={async()=>{
          const id=++provinceRequest.current;
          setProvinceState({key:provinceKey,items:provinceResult?.items??[],status:"loading"});
          try {
            const items=await suggestProvinces(primary,setup.persona);
            if(id===provinceRequest.current)setProvinceState({key:provinceKey,items,status:"ready"});
          } catch {if(id===provinceRequest.current)setProvinceState({key:provinceKey,items:provinceResult?.items??[],status:"error"});}
        }}><Search size={14}/> {provinceResult?.status==="loading"?"Finding provinces…":"Find provinces"}</button>}
      </div>
      {live&&!suggestProvinces&&<p className="field-help">Live province suggestions require Exa.</p>}
      {provinceResult?.status==="error"&&<p className="field-help" role="status">Live province suggestions are unavailable.</p>}
      {provinceResult?.status==="ready"&&!provinceChoices.length&&<p className="field-help" role="status">No nearby provinces were found.</p>}
      <div className="province-list">{provinceChoices.map(item=>{
        const selected=savedProvinces.some(name=>name.toLowerCase()===item.name.toLowerCase());
        return <div className="province-option" key={item.name.toLowerCase()}>
          <button type="button" className="province-choice" aria-pressed={selected} disabled={!selected&&savedProvinces.length>=12}
            onClick={()=>update("nearbyProvinces",selected?savedProvinces.filter(name=>name.toLowerCase()!==item.name.toLowerCase()):[...savedProvinces,item.name])}>
            <span><strong>{item.name}</strong>{item.reason&&<small>{item.reason}</small>}</span>{selected&&<Check size={16}/>}
          </button>
          {item.url&&<a href={item.url} target="_blank" rel="noreferrer" aria-label={`Source for ${item.name}`}>Source</a>}
        </div>;
      })}</div>
      <div className="province-add"><input aria-label="Another nearby province" maxLength={70} placeholder="Another province" value={provinceInput} onChange={event=>setProvinceInput(event.target.value)}/>
        <button className="outline-button" type="button" disabled={!canAddProvince} onClick={()=>{update("nearbyProvinces",[...savedProvinces,provinceInput.trim()]);setProvinceInput("");}}>Add province</button>
      </div>
    </fieldset>}
    <fieldset className="travel-extra">
      <legend>Workspaces</legend>
      {setup.persona!=="working"&&<label className="check-label"><input type="checkbox" checked={workspace} onChange={event=>setWorkspace(event.target.checked)}/> Find a place to work</label>}
      {(workspace||setup.persona==="working")&&<label>Work requirements<textarea maxLength={300} rows={2} value={setup.workRequirements??""} placeholder="Reliable Wi-Fi, quiet calls, outlets, ฿350/day" onChange={event=>update("workRequirements",event.target.value)}/></label>}
    </fieldset>
    <div className="form-grid">
      <label>Arrival (Thai time)<input type="datetime-local" required value={setup.arrivalDateTime} onChange={e=>update("arrivalDateTime",e.target.value)}/></label>
      <label>Departure (Thai time)<input type="datetime-local" required value={setup.departureDateTime} onChange={e=>update("departureDateTime",e.target.value)}/></label>
      <label>Flight number <small>Optional</small><input value={setup.flightNumber ?? ""} maxLength={12} placeholder="e.g. TG104" onChange={e=>update("flightNumber",e.target.value.toUpperCase())}/></label>
      <label>Travelers<input type="number" required min="1" max="50" value={setup.travelersCount || ""} onChange={e=>update("travelersCount",e.target.valueAsNumber)}/></label>
      <label>Budget per person<input type="number" required min="1" max="10000000" step=".01" value={setup.perPersonHomeAmount || ""} onChange={e=>update("perPersonHomeAmount",e.target.valueAsNumber)}/></label>
      <label>Currency<Dropdown label="Currency" value={setup.homeCurrency} items={Object.keys(rates).map(currency=>({value:currency,label:currency}))} onChange={value=>update("homeCurrency",value)}/></label>
    </div>
    {live&&<fieldset className="travel-extras"><legend>Hotels and flights</legend>
      <label>Itinerary pace<Dropdown label="Itinerary pace" value={setup.pace??"medium"} items={[{value:"light",label:"Light · more downtime"},{value:"medium",label:"Medium · balanced days"},{value:"heavy",label:"Heavy · more stops"}]} onChange={value=>{update("pace",value as Setup["pace"]);if(editing)setRebuild(true);}}/></label>
      <label>Booked hotel <small>Optional</small><input maxLength={100} value={setup.hotelName??""} onChange={e=>update("hotelName",e.target.value)}/></label>
      <label className="check-label"><input type="checkbox" disabled={!!setup.hotelName?.trim()} checked={!setup.hotelName?.trim()&&(setup.suggestHotels??true)} onChange={e=>update("suggestHotels",e.target.checked)}/> Suggest places to stay</label>
      <label>Flying from <small>Optional</small><input value={setup.flightOrigin??""} maxLength={70} placeholder="City or airport code" onChange={e=>update("flightOrigin",e.target.value)}/></label>
    </fieldset>}
    <fieldset><legend>Interests</legend><div className="chips">{vibes.map(vibe=><button type="button" key={vibe} className="chip" aria-pressed={setup.interests.includes(vibe)} onClick={()=>update("interests",setup.interests.includes(vibe)?setup.interests.filter(x=>x!==vibe):[...setup.interests,vibe])}>{vibe}</button>)}</div></fieldset>
    <div className="form-grid">
      <label>Thai level<Dropdown label="Thai level" value={setup.learnerProfile.thaiLevel} items={[{value:"zero",label:"Beginner"},{value:"basic",label:"Basic Thai"}]} onChange={value=>update("learnerProfile",{...setup.learnerProfile,thaiLevel:value as Setup["learnerProfile"]["thaiLevel"]})}/></label>
      <label>Polite ending<Dropdown label="Polite ending" value={setup.learnerProfile.genderPoliteness} items={[{value:"khrap",label:"ครับ (khrap)"},{value:"kha",label:"ค่ะ / คะ (kha)"}]} onChange={value=>update("learnerProfile",{...setup.learnerProfile,genderPoliteness:value as Setup["learnerProfile"]["genderPoliteness"]})}/></label>
    </div>
    <label className="check-label"><input type="checkbox" checked={setup.learnerProfile.accessibilityMode} onChange={e=>update("learnerProfile",{...setup.learnerProfile,accessibilityMode:e.target.checked})}/> Extra-large text in Show Local cards</label>
    {editing&&<label className="check-label"><input type="checkbox" checked={rebuild} onChange={e=>setRebuild(e.target.checked)}/> Rebuild itinerary and replace saved stops</label>}
    {(invalid || error) && <p className="error-text" role="alert">{invalid || error}</p>}
    <div className="setup-actions">{onDemo&&<button className="outline-button" type="button" onClick={()=>{setSetup(demoSetup);onDemo();}} disabled={busy}><Sparkles size={16}/> Load demo</button>}<button className="dark-button" type="submit" disabled={busy}>{busy?"Saving…":editing?"Save changes":"Create itinerary"} <ArrowRight size={16}/></button></div>
  </form>;
}
