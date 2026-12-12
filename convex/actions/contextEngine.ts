"use node";
import {v} from "convex/values";
import {cityFor,rates,seasonFor} from "../../src/lib/trip";
import {internalAction} from "../functions";

export const getLiveExchangeRate=internalAction({args:{homeCurrency:v.string()},handler:async(_,{homeCurrency})=>{
  if(homeCurrency==="THB")return {rateToTHB:1,updatedAt:""};
  try{
    const response=await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(homeCurrency)}`,{signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw new Error("Exchange request failed");
    const data=await response.json();
    const rate=data.rates?.THB;
    if(typeof rate==="number"&&rate>0&&Number.isFinite(rate))return {rateToTHB:rate,updatedAt:new Date(data.time_last_update_unix*1000).toISOString().slice(0,10)};
  }catch{}
  return {rateToTHB:rates[homeCurrency]??1,updatedAt:""};
}});

export const resolveSeasonAndFlightContext=internalAction({args:{destinationCity:v.string(),arrivalDateTime:v.string(),departureDateTime:v.string(),flightNumber:v.optional(v.string())},handler:async(_,{destinationCity,arrivalDateTime,flightNumber})=>{
  const city=cityFor(destinationCity.split("+")[0]);
  const firstAvailable=new Date(Date.parse(arrivalDateTime+"+07:00")+(flightNumber?120:0)*60000);
  const firstAvailableTimeLocal=new Date(firstAvailable.getTime()+7*3600000).toISOString().slice(0,16);
  return {seasonLabel:seasonFor(destinationCity,arrivalDateTime),firstAvailableTimeLocal,airportName:flightNumber?city?.airport:undefined};
}});
