import TripApp from "@/components/TripApp";
export default async function TripPage({params}:{params:Promise<{tripId:string}>}) {
  const {tripId}=await params;
  return <TripApp routeId={tripId}/>;
}
