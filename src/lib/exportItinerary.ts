import {getDayDate,type Slot,type Trip} from "./trip";

const escapeHtml=(value:string|number)=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!));
const baht=(value:number)=>"฿"+value.toLocaleString("en-TH",{maximumFractionDigits:2});

export function exportItinerary(trip:Trip,slots:Slot[]) {
  const safe=escapeHtml;
  const days=[...new Set(slots.map(row=>row.dayNumber))].sort((a,b)=>a-b);
  const schedules=days.map(day=>{
    const rows=slots.filter(row=>row.dayNumber===day).sort((a,b)=>a.timeWindow.localeCompare(b.timeWindow));
    const total=rows.reduce((sum,row)=>{
      const stop=row.options[row.selectedOptionIndex];
      return sum+stop.budgetPerPersonTHB+stop.transportFromPrev.costPerPersonTHB;
    },0);
    return `<section><h2>Day ${day} · ${safe(getDayDate(trip.arrivalDateTime,day))}</h2><p>Estimated day total · ${baht(total)} per person</p>
    <table><thead><tr><th>Thailand time</th><th>Stop and activity</th><th>Transport</th><th>Cost per person</th></tr></thead><tbody>${rows.map(row=>{
      const current=row.options[row.selectedOptionIndex];
      const transfer=current.transportFromPrev;
      return `<tr><td>${safe(row.timeWindow)}</td><td><small>${safe(row.slotTheme)}</small><br><strong>${safe(current.name)}</strong><p>${safe(current.localContext)}</p>
      ${row.options.length>1?`<small>Alternatives · ${row.options.filter(option=>option!==current).map(option=>safe(option.name)).join(" · ")}</small>`:""}</td>
      <td>${safe(transfer.mode)} · ${transfer.durationMins} min<p>${safe(transfer.howToBookOrPay)}</p></td><td>${baht(current.budgetPerPersonTHB+transfer.costPerPersonTHB)}</td></tr>`;
    }).join("")}</tbody></table></section>`;
  }).join("");
  const suggestions=(["flights","hotels"] as const).map(kind=>{
    const items=trip.discovery?.[kind]?.items??[];
    return items.length?`<h3>${kind==="flights"?"Suggested flight routes":"Suggested hotels"}</h3><ol>${items.slice(0,3).map(item=>`<li><strong>${safe(item.name)}</strong> · ${safe(item.description)}</li>`).join("")}</ol>`:"";
  }).join("");
  const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(trip.destinationCity)} itinerary</title>
  <style>body{font:15px system-ui;max-width:950px;margin:2rem auto;padding:0 1rem;color:#211b30}h1,h2{line-height:1.15}h2{border-bottom:2px solid #b7a6d9;padding-bottom:.4rem}table{width:100%;border-collapse:collapse}th,td{padding:.6rem;text-align:left;vertical-align:top;border-bottom:1px solid #ded5eb}th{background:#ede5fa}td:first-child{white-space:nowrap}td p{margin:.25rem 0}section{margin-top:2rem}tr{break-inside:avoid}button{padding:.6rem 1rem}@media print{button{display:none}body{margin:0;padding:0}h2{break-after:avoid}}@media(max-width:540px){th,td{padding:.35rem}td:first-child{white-space:normal}}</style>
  <body><button onclick="window.print()">Print or save as PDF</button><h1>${safe(trip.destinationCity)} itinerary</h1><p>${safe(trip.arrivalDateTime.replace("T"," "))} to ${safe(trip.departureDateTime.replace("T"," "))} · Thailand time · ${safe(trip.pace??"medium")} pace</p>
  ${trip.flightNumber?`<p>Booked flight · ${safe(trip.flightNumber)}</p>`:""}${trip.hotelName?`<p>Booked hotel · ${safe(trip.hotelName)}</p>`:""}${suggestions}${schedules}</body></html>`;
  const url=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download=(trip.destinationCity.replace(/[^\w-]+/g,"-").replace(/^-|-$/g,"")||"Thailand")+"-itinerary.html";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
