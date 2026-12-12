import {z} from "zod";

export const phraseSchema=z.object({phraseId:z.string(),situationLabel:z.string(),thaiScript:z.string(),phonetic:z.string(),toneGuide:z.string(),englishMeaning:z.string(),regionalDialectBonus:z.string().nullable()});
export const transportSchema=z.object({mode:z.string(),durationMins:z.number(),costPerPersonTHB:z.number(),howToBookOrPay:z.string(),appOrBookingHint:z.string().nullable(),driverThaiPhrase:z.string(),driverPhonetic:z.string()});
export const optionSchema=z.object({id:z.string(),name:z.string(),lat:z.number(),lng:z.number(),iconType:z.enum(["Temple","Food","Market","Nature","Beach","Culture","Airport","Cafe","Workspace","City"]),hashtags:z.array(z.string()),budgetPerPersonTHB:z.number(),localContext:z.string(),etiquetteTip:z.string(),transportFromPrev:transportSchema,situationalPhrases:z.array(phraseSchema),isTopRecommendation:z.boolean(),whyTopPick:z.string().nullable()});
const itineraryPlace=optionSchema.pick({
  name:true,lat:true,lng:true,iconType:true,budgetPerPersonTHB:true,localContext:true,whyTopPick:true
}).extend({
  transportFromPrev:transportSchema.pick({mode:true,durationMins:true,costPerPersonTHB:true})
});
export const planSchema=z.object({
  seasonContext:z.string(),
  activeFestivals:z.array(z.string()),
  mapViewport:z.object({centerLat:z.number(),centerLng:z.number(),zoom:z.number(),regionStyle:z.string()}),
  slots:z.array(z.object({dayNumber:z.number(),timeWindow:z.string(),slotTheme:z.string(),options:z.array(itineraryPlace)}))
});
export const spotSchema=z.object({spots:z.array(z.object({name:z.string(),lat:z.number(),lng:z.number(),localContext:z.string(),iconType:z.string(),hashtags:z.array(z.string()),budgetPerPersonTHB:z.number(),recommendedTransport:z.string(),thaiPhrase:z.string(),phonetic:z.string(),sourceIndex:z.number()}))});
export const roleplaySchema=z.object({vendorThaiReply:z.string(),vendorPhonetic:z.string(),vendorEnglishMeaning:z.string(),coachFeedback:z.string()});

export function cleanPhrase(item:z.infer<typeof phraseSchema>) {return {...item,regionalDialectBonus:item.regionalDialectBonus??undefined};}
export function cleanTransport(item:z.infer<typeof transportSchema>) {return {...item,appOrBookingHint:item.appOrBookingHint??undefined};}
export function cleanOption(item:z.infer<typeof optionSchema>) {
  return {...item,whyTopPick:item.whyTopPick??undefined,transportFromPrev:cleanTransport(item.transportFromPrev),situationalPhrases:item.situationalPhrases.map(cleanPhrase)};
}
