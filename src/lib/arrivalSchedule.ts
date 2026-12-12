import type {Slot,Trip} from "./trip";

const minute=60_000;
const day=1_440*minute;
const thaiOffset=7*60*minute;
type TripDates=Pick<Trip,"arrivalDateTime"|"departureDateTime">;
export type ArrivalDraft={order?:number;at:number|null;reschedule:boolean};
export type ArrivalChange={order:number;name:string;from:string;to:string};

export function thaiLocalInput(at:number) {
  return new Date(at+thaiOffset).toISOString().slice(0,16);
}

export function parseThaiLocalInput(value:string) {
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return NaN;
  const at=Date.parse(value+"+07:00");
  return Number.isFinite(at)&&thaiLocalInput(at)===value?at:NaN;
}

export function previewArrival(
  trip:TripDates, slots:Slot[], order:number|undefined, at:number
):{changes:ArrivalChange[];blocked?:string} {
  const firstDay=Date.parse(trip.arrivalDateTime.slice(0,10)+"T00:00+07:00");
  const departure=Date.parse(trip.departureDateTime+"+07:00");
  const anchor=slots.find(slot=>slot.order===order);
  const dayNumber=anchor?.dayNumber??1;
  const midnight=firstDay+(dayNumber-1)*day;
  if(at<midnight||at>=midnight+day) {
    return {changes:[],blocked:"Automatic rescheduling is available on the planned arrival day. You can save this arrival and edit stops individually."};
  }
  const windows=slots.filter(slot=>slot.dayNumber===dayNumber).map(slot=>{
    const [start,end]=slot.timeWindow.split(/\s*[–—-]\s*/);
    const date=thaiLocalInput(midnight).slice(0,10);
    return {slot, start:parseThaiLocalInput(`${date}T${start}`),end:parseThaiLocalInput(`${date}T${end}`)};
  }).sort((a,b)=>a.start-b.start);
  const first=anchor?windows.findIndex(item=>item.slot.order===order):0;
  const changes:ArrivalChange[]=[];
  let previousEnd=0;
  for(let index=first;index>=0&&index<windows.length;index++){
    const {slot,start,end}=windows[index];
    const item=slot.options[slot.selectedOptionIndex];
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start){
      return {changes:[],blocked:"A stop has an invalid time. Edit it before rescheduling."};
    }
    if(slot.arrival&&slot.order!==order){
      if(previousEnd>Math.min(start,slot.arrival.at))return {changes:[],blocked:`The change would overlap your recorded visit to ${item.name}.`};
      previousEnd=end;
      continue;
    }
    const travel=index>first
      ? Math.min(Math.max(0,start-windows[index-1].end), Math.max(0,Math.ceil(item.transportFromPrev.durationMins))*minute)
      : 0;
    const nextStart=Math.max(start,Math.ceil(at/minute)*minute,index===first?0:previousEnd+travel);
    const nextEnd=nextStart+end-start;
    if(nextEnd>departure||nextEnd>=midnight+day){
      return {changes:[],blocked:`${item.name} would run past the end of the day or your departure time. Edit its time manually or save the arrival only.`};
    }
    if(nextStart!==start){
      changes.push({order:slot.order,name:item.name,from:slot.timeWindow,to:`${thaiLocalInput(nextStart).slice(11)} – ${thaiLocalInput(nextEnd).slice(11)}`});
    }
    previousEnd=nextEnd;
  }
  return {changes};
}
