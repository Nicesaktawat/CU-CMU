import {defineSchema,defineTable} from "convex/server";
import {v} from "convex/values";

export const profile = v.object({genderPoliteness:v.union(v.literal("khrap"),v.literal("kha")),thaiLevel:v.union(v.literal("zero"),v.literal("basic")),accessibilityMode:v.boolean()});
export const persona=v.union(v.literal("family"),v.literal("dating"),v.literal("working"),v.literal("solo"));
export const setupFields = {destinationCity:v.string(),pace:v.optional(v.union(v.literal("light"),v.literal("medium"),v.literal("heavy"))),hotelName:v.optional(v.string()),persona:v.optional(persona),nearbyProvinces:v.optional(v.array(v.string())),workRequirements:v.optional(v.string()),arrivalDateTime:v.string(),departureDateTime:v.string(),flightNumber:v.optional(v.string()), suggestHotels:v.optional(v.boolean()),flightOrigin:v.optional(v.string()),travelersCount:v.number(), homeCurrency:v.string(),perPersonHomeAmount:v.number(),interests:v.array(v.string()),learnerProfile:profile};
export const viewport = v.object({centerLat:v.number(),centerLng:v.number(),zoom:v.number(),regionStyle:v.string()});
export const source = v.object({title:v.string(),url:v.string()});
export const phrase = v.object({phraseId:v.string(),situationLabel:v.string(),thaiScript:v.string(),phonetic:v.string(),toneGuide:v.string(),englishMeaning:v.string(),regionalDialectBonus:v.optional(v.string())});
export const transport = v.object({mode:v.string(),durationMins:v.number(),costPerPersonTHB:v.number(),howToBookOrPay:v.string(),appOrBookingHint:v.optional(v.string()),driverThaiPhrase:v.string(),driverPhonetic:v.string()});
export const placeGuide=v.object({
  history:v.optional(v.string()),mustDo:v.array(v.string()),menu:v.array(v.string()),workNotes:v.optional(v.string()),
  rating:v.optional(v.object({value:v.number(),scale:v.number(),count:v.optional(v.number()),sourceUrl:v.string()})),
  sources:v.array(source)
});
export const option = v.object({id:v.string(),name:v.string(),lat:v.number(),lng:v.number(),iconType:v.string(),hashtags:v.array(v.string()),budgetPerPersonTHB:v.number(),localContext:v.string(),etiquetteTip:v.string(),transportFromPrev:transport,situationalPhrases:v.array(phrase),isTopRecommendation:v.boolean(),whyTopPick:v.optional(v.string()),image:v.optional(v.string()),guide:v.optional(placeGuide),coachSource:v.optional(v.literal("grok")),sourceUrl:v.optional(v.string())});
export const slotFields = {dayNumber:v.number(),order:v.number(),timeWindow:v.string(),slotTheme:v.string(),selectedOptionIndex:v.number(),options:v.array(option)};
export const role = v.union(v.literal("user"),v.literal("assistant"));
export const access = {tripId:v.id("trips")};
export const discoveryItem=v.object({name:v.string(),description:v.string(),url:v.string(),sourceTitle:v.string(),activity:v.optional(v.string()),lat:v.optional(v.number()),lng:v.optional(v.number())});
const discoveryList=v.object({status:v.union(v.literal("ready"),v.literal("unavailable")),items:v.array(discoveryItem)});
export const discovery=v.object({activities:v.optional(discoveryList),hotels:v.optional(discoveryList),flights:v.optional(discoveryList),workspaces:v.optional(discoveryList)});
export default defineSchema({
  users:defineTable({}),
  destinationCatalog:defineTable({city:v.string(),category:v.string(),updatedAt:v.number(),items:v.array(discoveryItem)}).index("by_city_category",["city","category"]),
  trips:defineTable({...setupFields,actualArrivalAt:v.optional(v.number()),nextSlotOrder:v.optional(v.number()),planRevision:v.optional(v.number()),ownerId:v.optional(v.id("users")),accessKey:v.optional(v.string()),discovery:v.optional(discovery),mapViewport:viewport,exchangeRateToTHB:v.number(),rateUpdatedAt:v.string(),seasonContext:v.string(),activeFestivals:v.array(v.string()),exaSources:v.array(source),status:v.union(v.literal("researching"),v.literal("generating"),v.literal("ready"),v.literal("error")),statusMessage:v.optional(v.string())}).index("by_owner",["ownerId"]),
  slots:defineTable({...slotFields,arrival:v.optional(v.object({at:v.number(),optionId:v.string()})),tripId:v.id("trips")}).index("by_trip",["tripId"]),
  phraseProgress:defineTable({tripId:v.id("trips"),phraseKey:v.string(),thaiScript:v.string(),audioStorageId:v.optional(v.id("_storage")),mastered:v.boolean()}).index("by_trip_and_key",["tripId","phraseKey"]),
  chatMessages:defineTable({tripId:v.id("trips"),role,content:v.string(),actionTaken:v.optional(v.string())}).index("by_trip",["tripId"])
});
