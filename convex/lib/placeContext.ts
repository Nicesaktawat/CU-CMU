import type {Option,Trip} from "../../src/lib/trip";

export function placeContext(trip:Pick<Trip,"destinationCity"|"nearbyProvinces"|"persona"|"learnerProfile"|"workRequirements">,place:Option,coaching:boolean) {
  return JSON.stringify([
    trip.destinationCity,trip.nearbyProvinces??[],trip.persona??null,trip.workRequirements??null,
    place.name,place.lat,place.lng,place.iconType,place.localContext,place.sourceUrl??null,
    coaching?[trip.learnerProfile.genderPoliteness,trip.learnerProfile.thaiLevel,place.etiquetteTip,place.situationalPhrases]:null
  ]);
}
