export type Politeness = "khrap" | "kha";
export type Profile = {genderPoliteness: Politeness; thaiLevel: "zero" | "basic"; accessibilityMode: boolean};
export const tripPersonas = ["family","dating","working","solo"] as const;
export type TripPersona = typeof tripPersonas[number];
export type ProvinceSuggestion = {name:string;reason:string;url?:string};
export type PlaceGuide = {
  history?:string; mustDo:string[]; menu:string[]; workNotes?:string;
  rating?:{value:number;scale:number;count?:number;sourceUrl:string};
  sources:{title:string;url:string}[];
};
export type Setup = {
  persona?:TripPersona; nearbyProvinces?:string[]; workRequirements?:string;
  destinationCity: string; arrivalDateTime: string; departureDateTime: string; flightNumber?: string;
  pace?: "light"|"medium"|"heavy"; hotelName?:string;
  suggestHotels?: boolean; flightOrigin?: string;
  travelersCount: number; homeCurrency: string; perPersonHomeAmount: number; interests: string[]; learnerProfile: Profile;
};
export type City = {name: string; region: string; lat: number; lng: number; airport: string; style: string};
export const cities: City[] = [
  {name: "Chiang Mai", region: "Northern Thailand", lat: 18.7883, lng: 98.9853, airport: "Chiang Mai International (CNX)", style: "northern_mountains"},
  {name: "Bangkok", region: "Central Thailand", lat: 13.7563, lng: 100.5018, airport: "Suvarnabhumi (BKK)", style: "bangkok_river"},
  {name: "Phuket", region: "Southern Thailand", lat: 7.8804, lng: 98.3923, airport: "Phuket International (HKT)", style: "southern_islands"},
  {name: "Ayutthaya", region: "Central Thailand", lat: 14.3532, lng: 100.5689, airport: "Don Mueang (DMK)", style: "central_heritage"},
  {name: "Krabi", region: "Southern Thailand", lat: 8.0863, lng: 98.9063, airport: "Krabi International (KBV)", style: "southern_islands"},
  {name: "Pattaya", region: "Eastern Thailand", lat: 12.9236, lng: 100.8825, airport: "U-Tapao (UTP)", style: "eastern_coast"}
];
const northernSources="https://www.tatnews.org/2019/11/northern-thailand-offers-many-great-add-on-destinations-to-chiang-mai/";
const officialClusters="https://secretary.mots.go.th/policy/download/article/article_20240704102546.pdf";
const provinceOptions:Record<string,[string,string][]>={
  "Chiang Mai":[["Lamphun","Old-town temples and local markets"],["Lampang","Historic temples and riverside streets"],["Chiang Rai","Art, temples and northern landscapes"],["Mae Hong Son","Mountain towns and scenic drives"],["Tak","Mountain scenery and a longer regional extension"]],
  "Bangkok":[["Nonthaburi","Riverside communities and markets"],["Pathum Thani","Canal towns and museums"],["Samut Prakan","Coastal attractions and cultural sites"],["Samut Sakhon","Fishing communities and seafood"],["Ayutthaya","Historic temples and ruins"],["Chachoengsao","Riverside temples and markets"],["Nakhon Pathom","Cultural sites and riverside food"]],
  "Phuket":[["Phang Nga","Limestone bays and coastal parks"],["Krabi","Beaches and climbing scenery"],["Trang","Coastal food and quieter islands"]],
  "Krabi":[["Phang Nga","Limestone landscapes and coastal parks"],["Phuket","Old Town, food and beaches"],["Trang","Coastal food and island trips"],["Satun","A longer Andaman coast extension"]],
  "Ayutthaya":[["Nonthaburi","Riverside walks and market stops"],["Pathum Thani","Canal communities and museums"],["Ang Thong","Temples and local crafts"],["Sing Buri","Riverside towns and history"]],
  "Pattaya":[["Rayong","Coastal towns and beaches"],["Chanthaburi","Riverside heritage and orchards"],["Chachoengsao","Temples and markets along the Bang Pakong"]]
};
export function nearbyProvinceSuggestions(primary:string):ProvinceSuggestion[] {
  const entry=Object.entries(provinceOptions).find(([name])=>name.toLowerCase()===primary.split("+")[0].trim().toLowerCase());
  return (entry?.[1]??[]).map(([name,reason])=>({
    name,reason,url:entry?.[0]==="Chiang Mai"?northernSources:officialClusters
  }));
}
export const rates: Record<string, number> = {USD: 34.2, EUR: 36.8, GBP: 43, JPY: .225, CNY: 4.72, SGD: 25.4, KRW: .0245, THB: 1};
export const vibes = ["Culture", "Street food", "Nature", "Cafés", "Night markets", "Beaches"];
export type Phrase = {phraseId: string; situationLabel: string; thaiScript: string; phonetic: string; toneGuide: string; englishMeaning: string; regionalDialectBonus?: string};
export type Transport = {mode: string; durationMins: number; costPerPersonTHB: number; howToBookOrPay: string; appOrBookingHint?: string; driverThaiPhrase: string; driverPhonetic: string};
export type Option = {id: string; name: string; lat: number; lng: number; iconType: string; hashtags: string[]; budgetPerPersonTHB: number; localContext: string; etiquetteTip: string; transportFromPrev: Transport; situationalPhrases: Phrase[]; isTopRecommendation: boolean; whyTopPick?: string; image?: string; guide?:PlaceGuide; coachSource?:"grok"; sourceUrl?:string};
export type Slot = {arrival?:{at:number;optionId:string}; dayNumber: number; order: number; timeWindow: string; slotTheme: string; selectedOptionIndex: number; options: Option[]};
export type Message = {role: "user" | "assistant"; content: string; actionTaken?: string};
export type DiscoveryKind = "activities" | "hotels" | "flights" | "workspaces";
export type DiscoveryItem = {name:string; description:string; url:string; sourceTitle:string; activity?:string; lat?:number; lng?:number};
export type TripDiscovery = Partial<Record<DiscoveryKind,{status:"ready"|"unavailable"; items:DiscoveryItem[]}>>;
export type Trip = Setup & {actualArrivalAt?:number;planRevision?:number;mapViewport: {centerLat: number; centerLng: number; zoom: number; regionStyle: string}; exchangeRateToTHB: number; rateUpdatedAt: string; seasonContext: string; activeFestivals: string[]; discovery?:TripDiscovery; exaSources: {title: string; url: string}[]; status: "researching" | "generating" | "ready" | "error"; statusMessage?: string};
export type Plan = {trip: Trip; slots: Slot[]; mastered: string[]; chatMessages: Message[]};

type Place = [name: string, lat: number, lng: number, kind: string, cost: number, context: string, image?: string];
const places: Record<string, Place[]> = {
  "Chiang Mai": [
    ["Wat Phra Singh",18.7885,98.9812,"Temple",50,"A golden chedi and traditional Lanna architecture in the heart of the Old City.","temple"],
    ["Wat Chedi Luang",18.7869,98.9864,"Temple",50,"Explore the grounds of a monumental brick chedi."],
    ["Buak Hard Park",18.7818,98.9799,"Nature",0,"Take a slow walk through an Old City public garden."],
    ["Khao Soi Khun Yai",18.7958,98.9838,"Food",80,"Try Northern Thai coconut curry noodles with crispy noodles and lime.","food"],
    ["Warorot Market",18.7907,99.0002,"Market",100,"Browse fruit, northern sausage and pantry staples near the river."],
    ["Jing Jai Market",18.8045,98.9932,"Market",120,"Browse crafts and food stalls. Check market hours before visiting."],
    ["Chiang Mai Night Bazaar",18.7854,99.0003,"Market",150,"Browse crafts, souvenirs and street food after dark.","market"],
    ["Wua Lai Walking Street",18.7806,98.9835,"Market",100,"The Saturday walking street is known for crafts and snacks."],
    ["Tha Phae Gate",18.7877,98.9932,"Culture",0,"See the brick gate and public square at the edge of the moat."]
  ],
  Bangkok: [
    ["Wat Arun",13.7437,100.4889,"Temple",200,"See the riverside prang across the Chao Phraya."],
    ["Wat Pho",13.7465,100.4933,"Temple",300,"Visit the reclining Buddha and temple courtyards."],
    ["Lumphini Park",13.7314,100.5414,"Nature",0,"Walk the shady paths beside the lake."],
    ["Yaowarat Road",13.7397,100.5101,"Food",150,"Explore Chinatown food stalls and shops."],
    ["Talat Noi",13.7327,100.5136,"Culture",0,"Wander narrow lanes lined with shophouses and murals."],
    ["Pak Khlong Talat",13.7411,100.4965,"Market",80,"Browse Thailand’s colourful flower market."]
  ],
  Phuket: [
    ["Phuket Old Town",7.8849,98.3890,"Culture",0,"Walk past colourful Sino-Portuguese shophouses."],
    ["Wat Chalong",7.8468,98.3375,"Temple",0,"Visit the ornate temple grounds."],
    ["Kata Beach",7.8197,98.2974,"Beach",0,"Walk the sandy bay and follow posted beach flags."],
    ["Lock Tien Food Court",7.8863,98.3886,"Food",100,"Sample regional noodle dishes in Old Town."],
    ["Chillva Market",7.9072,98.3785,"Market",120,"Browse open-air stalls when the market is running."],
    ["Saphan Hin",7.8637,98.4035,"Nature",0,"Stroll beside the water at the end of Phuket Road."]
  ],
  Ayutthaya: [
    ["Wat Mahathat",14.3569,100.5679,"Temple",50,"Explore the historic ruins and famous Buddha head in tree roots."],
    ["Wat Ratchaburana",14.3592,100.5677,"Temple",50,"See preserved prang architecture in the historic island."],
    ["Wat Chaiwatthanaram",14.3447,100.5418,"Temple",50,"See Khmer-influenced towers beside the river."],
    ["Hua Ro Market",14.3668,100.5696,"Market",90,"Browse local dishes and snacks near the old city wall."],
    ["Ayutthaya Boat Noodles",14.3613,100.5672,"Food",100,"Try small bowls of rich noodle soup near the historical park."],
    ["Chao Phrom Market",14.3596,100.5829,"Market",80,"Browse a neighbourhood market near the ferry crossing."]
  ],
  Krabi: [
    ["Ao Nang Beach",8.0310,98.8222,"Beach",0,"Take a waterfront walk beneath the limestone hills."],
    ["Nopparat Thara Beach",8.0482,98.8107,"Beach",0,"Explore the shore and follow the local tide and safety signs."],
    ["Wat Kaew Korawaram",8.0634,98.9135,"Temple",0,"Climb the staircase to a white temple above town."],
    ["Krabi Walking Street",8.0641,98.9160,"Market",120,"Look for weekend food and craft stalls in town."],
    ["Maharaj Market",8.0695,98.9153,"Food",90,"Explore the morning fresh market and its breakfast stalls."],
    ["Thara Park",8.0525,98.9193,"Nature",0,"Find a quiet riverside path just south of town."]
  ],
  Pattaya: [
    ["Pattaya Beach",12.9363,100.8831,"Beach",0,"Walk the promenade along the bay."],
    ["Jomtien Beach",12.8858,100.8807,"Beach",0,"Spend time on a long stretch of waterfront."],
    ["Wat Phra Yai",12.9114,100.8667,"Temple",0,"Visit a hillside temple overlooking the area."],
    ["Lan Pho Na Kluea Market",12.9740,100.9034,"Market",150,"Browse fresh seafood near the waterfront."],
    ["Thepprasit Night Market",12.9026,100.8924,"Market",120,"Browse food and clothes stalls when the market is running."],
    ["Pratumnak Viewpoint",12.9242,100.8662,"Nature",0,"Look out over the city and the Gulf of Thailand."]
  ]
};

export const maxTripStops=72;

export type AttractionChoice={
  name:string; lat?:number; lng?:number; iconType?:string; budgetPerPersonTHB?:number; localContext?:string; url?:string;
};

export function nearbyAttractionChoices(destinations:string[]):AttractionChoice[] {
  return [...new Set(destinations.flatMap(item=>item.split("+").map(name=>name.trim())))].flatMap(name=>{
    const city=cityFor(name);
    return (city?places[city.name]??[]:[]).map(([name,lat,lng,iconType,budgetPerPersonTHB,localContext])=>({
      name,lat,lng,iconType,budgetPerPersonTHB,localContext
    }));
  });
}
export const demoSetup: Setup = {
  destinationCity: "Chiang Mai", arrivalDateTime: "2026-12-12T08:00", departureDateTime: "2026-12-14T21:30",
  travelersCount: 1, homeCurrency: "USD", perPersonHomeAmount: 120, interests: ["Culture","Street food","Night markets"],
  learnerProfile: {genderPoliteness: "khrap", thaiLevel: "zero", accessibilityMode: false}
};
export const cityFor = (name: string) => cities.find(city => city.name.toLowerCase() === name.toLowerCase().trim());
export function getCityIllustrationConfig(name: string) {
  const city = cityFor(name.split("+")[0]);
  return {centerLat: city?.lat ?? 13.7563, centerLng: city?.lng ?? 100.5018, zoom: city ? 14 : 6, regionStyle: city?.style ?? "thailand"};
}

export function formatDualCurrency(amount: number, currency: string, rate: number) {
  const home = new Intl.NumberFormat("en", {style: "currency", currency, maximumFractionDigits: ["JPY","KRW"].includes(currency) ? 0 : 2}).format(amount / rate);
  return {baht: `฿${amount.toLocaleString("en", {maximumFractionDigits: 0})}`, home: currency === "THB" ? "" : `≈ ${home} ${currency}`};
}
export function calculateTripBudgetSummary(slots: Slot[], trip: Trip) {
  const totalSpentTHB = slots.reduce((total, slot) => {
    const option = slot.options[slot.selectedOptionIndex];
    return total + option.budgetPerPersonTHB + option.transportFromPrev.costPerPersonTHB;
  }, 0);
  const limit = trip.perPersonHomeAmount * trip.exchangeRateToTHB;
  return {totalSpentTHB, remainingTHB: limit - totalSpentTHB, percentUsed: limit > 0 ? totalSpentTHB / limit * 100 : 0, isOverBudget: totalSpentTHB > limit};
}

export function checkProximityArrival(a: {lat: number; lng: number}, b: {lat: number; lng: number}) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const transportInfo: Record<string, {cost: number; duration: number; hint: string; guide: string}> = {
  "Walk": {cost: 0, duration: 8, hint: "On foot", guide: "Follow the map and use marked crossings."},
  "Red Songthaew": {cost: 40, duration: 12, hint: "Ask the fare", guide: "Flag down a red truck, show the destination and agree on the fare before climbing in. Carry cash."},
  "Anywheel Bicycle": {cost: 20, duration: 12, hint: "Scan QR", guide: "Check service and parking zones in the app, scan the lock QR and return the bike to an approved area."},
  "MuvMi EV Tuk-Tuk": {cost: 35, duration: 15, hint: "Hop-spot app", guide: "Check the service zone, select pickup and drop-off hop-spots in the app and show your ride code."},
  "Tuk-Tuk": {cost: 100, duration: 15, hint: "Agree on fare", guide: "Show the destination and agree on a total fare before boarding. Carry cash."},
  "BTS / MRT": {cost: 45, duration: 22, hint: "Buy a ticket", guide: "Check the operator and nearest station. Buy a ticket or use a payment method marked at the gate."},
  "Chao Phraya Boat": {cost: 30, duration: 25, hint: "Check pier signs", guide: "Check your pier and boat flag. Buy a fare at the booth or from the conductor as directed."},
  "Rental bicycle": {cost: 50, duration: 16, hint: "Rent locally", guide: "Ask the rental shop for its deposit and return rules. Use a helmet and a lock."},
  "Songthaew": {cost: 30, duration: 22, hint: "Ask the route", guide: "Confirm the route and price with the driver. Carry small cash."},
  "Longtail Boat": {cost: 150, duration: 25, hint: "Ask at the pier", guide: "Check the route, fare and return time at the booth. Follow the operator’s conditions."},
  "Grab / Bolt": {cost: 120, duration: 20, hint: "Book in app", guide: "Pin the exact pickup point, check the fare and match the vehicle plate before boarding."},
  "Intercity train": {cost: 800, duration: 360, hint: "Check SRT", guide: "Check SRT D-Ticket for routes, dates, transfers and ticket availability."},
  "Intercity bus": {cost: 650, duration: 420, hint: "Check routes", guide: "Confirm the bus terminal, route, departure and duration with the operator before buying a fare."},
  "Domestic flight": {cost: 1700, duration: 240, hint: "Check airlines", guide: "Confirm there is a direct or connecting flight and budget for airport transfers."}
};
export function getTransportVisualMeta(mode: string) {
  return transportInfo[mode] ?? {cost: 0, duration: 0, hint: "Travel details", guide: "Check departure and ticket instructions with the operator."};
}

function polite(profile: Profile) {
  return profile.genderPoliteness === "kha" ? {script: "ค่ะ", question: "คะ", latin: "khâ", ask: "khá"} : {script: "ครับ", question: "ครับ", latin: "khráp", ask: "khráp"};
}
export function makePhrases(kind: string, name: string, profile: Profile, city: string): Phrase[] {
  const p = polite(profile);
  const greeting: Phrase = {phraseId:"hello", situationLabel:"Say hello", thaiScript:`สวัสดี${p.script}`, phonetic:`sà-wàt-dee ${p.latin}`, englishMeaning:"Hello", toneGuide:"Start low, then hold dee steady."};
  if (profile.thaiLevel === "basic" && city === "Chiang Mai") greeting.regionalDialectBonus = "สวัสดีเจ้า · sà-wàt-dee jâo (Northern Thai greeting, commonly used by women)";
  const phrase = kind === "Food"
    ? {phraseId:"order", situationLabel:"Order food", thaiScript:`ขออันนี้หนึ่งที่${p.script}`, phonetic:`khǎw an-níi nùeng thîi ${p.latin}`, englishMeaning:"One of this, please.", toneGuide:"Let khǎw rise, then say níi with a high tone."}
    : kind === "Cafe" || kind === "Workspace"
      ? {phraseId:"wifi",situationLabel:"Ask about Wi-Fi",thaiScript:`ที่นี่มีไวไฟไหม${p.question}`,phonetic:`thîi nîi mii wai-fai mái ${p.ask}`,englishMeaning:"Is there Wi-Fi here?",toneGuide:"Use falling tones on thîi and nîi, and a high tone on mái."}
    : kind === "Market"
      ? {phraseId:"price", situationLabel:"Ask the price", thaiScript:`อันนี้เท่าไหร่${p.question}`, phonetic:`an-níi thâo-rài ${p.ask}`, englishMeaning:"How much is this?", toneGuide:"Raise the tone on níi and let thâo fall."}
      : {phraseId:"photo", situationLabel:"Ask to take a photo", thaiScript:`ขอถ่ายรูปได้ไหม${p.question}`, phonetic:`khǎw thàai rûup dâai mái ${p.ask}`, englishMeaning:"May I take a photo?", toneGuide:"Let khǎw rise and rûup fall."};
  return [phrase, makeDriverPhrase(name, profile), greeting];
}
export function makeDriverPhrase(name: string, profile: Profile): Phrase {
  const p = polite(profile);
  return {phraseId:"driver", situationLabel:"Show your driver", thaiScript:`ไปที่นี่${p.script} · ${name}`, phonetic:`bpai thîi nîi ${p.latin}`, englishMeaning:`Please take me to ${name}.`, toneGuide:"Both thîi and nîi fall. Point to the destination on the card."};
}
export function makeTransport(mode: string, name: string, profile: Profile): Transport {
  const meta = getTransportVisualMeta(mode), phrase = makeDriverPhrase(name, profile);
  return {mode, durationMins: meta.duration, costPerPersonTHB: meta.cost, howToBookOrPay: meta.guide, appOrBookingHint: meta.hint, driverThaiPhrase: phrase.thaiScript, driverPhonetic: phrase.phonetic};
}
export function getDayDate(arrival: string, day: number) {
  const date = new Date(arrival.slice(0,10) + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + day - 1);
  return new Intl.DateTimeFormat("en", {weekday: "short", month:"short", day:"numeric", timeZone:"UTC"}).format(date);
}
export const phraseKey = (slot: Slot, option: Option, phrase: Phrase) => `${slot.order}:${option.id}:${phrase.phraseId}`;
export function seasonFor(city: string, arrival: string) {
  const month = Number(arrival.slice(5,7));
  return cityFor(city)?.style === "southern_islands"
    ? month >= 5 && month <= 10 ? "Andaman rainy season" : "Andaman dry season"
    : month >= 11 || month <= 2 ? "Cool season" : month <= 4 ? "Hot season" : "Rainy season";
}
export function makeLocalPlan(setup: Setup): Plan {
  const destinationNames = setup.destinationCity.split("+").map(name => name.trim());
  const supported = destinationNames.every(name => cityFor(name));
  const trip: Trip = {...setup, mapViewport: getCityIllustrationConfig(setup.destinationCity), exchangeRateToTHB: rates[setup.homeCurrency] ?? 1,
    rateUpdatedAt: "", seasonContext: seasonFor(destinationNames[0], setup.arrivalDateTime), activeFestivals: [], exaSources: [], status: supported ? "ready" : "error",
    ...(!supported && {statusMessage:"This destination needs live planning. For an offline itinerary, choose one of the listed cities."})};
  const slots: Slot[] = [];
  let previousCity:City | undefined;
  if (!supported) return {trip, slots, mastered: [], chatMessages: []};
  const arrival = new Date(setup.arrivalDateTime + "+07:00");
  const departure = new Date(setup.departureDateTime + "+07:00");
  const firstDay = Date.parse(setup.arrivalDateTime.slice(0,10));
  const days = Math.round((Date.parse(setup.departureDateTime.slice(0,10)) - firstDay) / 86400000) + 1;
  const clock = (date: Date) => new Intl.DateTimeFormat("en-GB", {hour:"2-digit", minute:"2-digit", timeZone:"Asia/Bangkok"}).format(date);
  for (let day = 1; day <= days; day++) {
    const city = cityFor(destinationNames[Math.min(destinationNames.length - 1, Math.floor((day - 1) * destinationNames.length / days))])!;
    const choices = places[city.name];
    const cityModes: Record<string, string> = {"Chiang Mai":"Red Songthaew",Bangkok:"BTS / MRT",Phuket:"Songthaew",Ayutthaya:"Rental bicycle",Krabi:"Songthaew",Pattaya:"Songthaew"};
    const dayDate = new Date(firstDay + (day - 1) * 86400000).toISOString().slice(0,10);
    let transferEnds = 0;
    if (previousCity && previousCity.name !== city.name) {
      const start = new Date(dayDate + "T08:00:00+07:00");
      const finish = new Date(dayDate + "T16:00:00+07:00");
      const origin = previousCity.name;
      if (finish > departure) break;
      transferEnds = finish.getTime();
      const modes = origin === "Krabi" || origin === "Phuket" || city.name === "Krabi" || city.name === "Phuket"
        ? ["Intercity bus","Domestic flight","Intercity train"]
        : ["Intercity train","Intercity bus","Domestic flight"];
      slots.push({dayNumber:day,order:slots.length+1,timeWindow:`${clock(start)} – ${clock(finish)}`,slotTheme:"Intercity transfer",selectedOptionIndex:0,
        options:modes.map((mode,index)=>({id:`opt_${index}`,name:`${origin} to ${city.name}`,lat:city.lat,lng:city.lng,iconType:"City",hashtags:["Transfer","Time buffer"],budgetPerPersonTHB:0,
          localContext:"This sample reserves time for a transfer. Routes, connections, fares and availability depend on your dates.",
          etiquetteTip:"Have your booking details available at boarding.",transportFromPrev:makeTransport(mode,city.name,setup.learnerProfile),
          situationalPhrases:makePhrases("City",city.name,setup.learnerProfile,city.name),isTopRecommendation:index===0,whyTopPick:index===0?"A starting point for comparing intercity fares.":undefined}))});
    }
    previousCity = city;
    const arrivalDayEnd=Date.parse(dayDate + "T23:59:00+07:00");
    if (day === 1 && setup.flightNumber && arrival.getTime()<arrivalDayEnd) {
      const modeOptions = city.name === "Bangkok" ? ["Grab / Bolt", "BTS / MRT", "Tuk-Tuk"] : ["Grab / Bolt", cityModes[city.name] === "Rental bicycle" ? "Songthaew" : cityModes[city.name], "Tuk-Tuk"];
      slots.push({dayNumber:day, order:1, timeWindow:`${clock(arrival)} – ${clock(new Date(Math.min(departure.getTime(), arrivalDayEnd, arrival.getTime() + 7200000)))}`, slotTheme:"Airport transfer", selectedOptionIndex:0,
        options: modeOptions.map((mode, index) => ({id:`opt_${index}`, name:`${city.name} transfer`, lat:city.lat, lng:city.lng, iconType:"Airport", hashtags:["Airport","Arrival"], budgetPerPersonTHB:0,
          localContext:`Planning placeholder after flight ${setup.flightNumber}. Check the actual airport and pickup point for your booking.`, etiquetteTip:"Keep your ticket and pickup details handy.",
          transportFromPrev:makeTransport(mode, city.name, setup.learnerProfile), situationalPhrases:makePhrases("Airport",city.name,setup.learnerProfile,city.name), isTopRecommendation:index===0, whyTopPick:index===0?"Direct pickup at the airport.":undefined}))});
    }
    for (const [block, hour, duration] of [[0,9,120],[1,12,90],[2,17,120]]) {
      const start = new Date(`${dayDate}T${String(hour).padStart(2, "0")}:00:00+07:00`);
      const finish = new Date(start.getTime() + duration * 60000);
      if (start.getTime() < transferEnds || start.getTime() < arrival.getTime() + (setup.flightNumber ? 7200000 : 0) || finish > departure) continue;
      const order = slots.length + 1;
      const offset = (block * 3 + (day - 1) * 2) % choices.length;
      const window = [choices[offset], choices[(offset + 1) % choices.length], choices[(offset + 2) % choices.length]];
      const room = (setup.perPersonHomeAmount * trip.exchangeRateToTHB) / Math.max(1, days * 3);
      const matchingKinds:Record<string,string> = {"Street food":"Food","Night markets":"Market","Culture":"Temple","Nature":"Nature","Beaches":"Beach","Cafés":"Cafe"};
      const score = (place:Place) => Number(place[4] <= room) * 2 + Number(setup.interests.some(interest=>matchingKinds[interest]===place[3]));
      window.sort((a,b)=>score(b)-score(a));
      const options = window.map(([name,lat,lng,kind,cost,context,image], index): Option => ({
        id:`opt_${index}`, name, lat, lng, iconType:kind, hashtags:[kind, cost <= 100 ? "Under ฿100" : "Local favourite"], budgetPerPersonTHB:cost,
        localContext:context, etiquetteTip:kind === "Temple" ? "Cover your shoulders and knees. Remove shoes where indicated." : "Ask permission before photographing people.",
        transportFromPrev:makeTransport(index === 0 ? (day === 1 && block === 0 && city.name === "Chiang Mai" ? "Walk" : cityModes[city.name]) : index === 1 ? cityModes[city.name] : "Grab / Bolt", name, setup.learnerProfile),
        situationalPhrases:makePhrases(kind, name, setup.learnerProfile, city.name), isTopRecommendation:index === 0,
        whyTopPick:index === 0 ? "A local stop to anchor this part of your day." : undefined, image
      }));
      slots.push({dayNumber:day, order, timeWindow:`${clock(start)} – ${clock(finish)}`, slotTheme:["Morning explore","Lunch break","Evening out"][block], selectedOptionIndex:0, options});
    }
  }
  if (!slots.length) {trip.status = "error"; trip.statusMessage = "There’s no full activity window in these dates. Choose a longer stay to generate a plan.";}
  return {trip, slots, mastered: [], chatMessages: []};
}
