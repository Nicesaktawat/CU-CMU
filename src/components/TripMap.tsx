"use client";

import {useEffect} from "react";
import {CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap} from "react-leaflet";
import type {Option, Trip} from "@/lib/trip";
export type Point = {lat: number; lng: number};

function FitStops({viewport, stops}: {viewport: Trip["mapViewport"]; stops: Point[]}) {
  const map = useMap();
  const coordinates = stops.map(stop => [stop.lat, stop.lng] as [number, number]);
  const key = JSON.stringify(coordinates);
  useEffect(() => {
    const points = JSON.parse(key) as [number, number][];
    if (points.length > 1) map.fitBounds(points, {padding:[38,30], maxZoom:15});
    else map.setView(points[0] ?? [viewport.centerLat, viewport.centerLng], viewport.zoom);
  }, [map, key, viewport.centerLat, viewport.centerLng, viewport.zoom]);
  useEffect(() => {
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(map.getContainer());
    return () => resize.disconnect();
  }, [map]);
  return null;
}

export default function TripMap({viewport, stops, point, extra, onSelect}: {
  viewport: Trip["mapViewport"]; stops: Option[]; point?: Point; extra?: Point & {name:string}; onSelect: (index:number) => void
}) {
  const coordinates = stops.map(stop => [stop.lat, stop.lng] as [number, number]);
  return <MapContainer center={[viewport.centerLat,viewport.centerLng]} zoom={viewport.zoom} scrollWheelZoom={false} className="trip-map" attributionControl>
    <TileLayer url={process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png"} attribution={process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'} />
    <FitStops viewport={viewport} stops={extra ? [extra] : stops}/>
    <Polyline positions={coordinates} pathOptions={{color:"#795cbb", dashArray:"5 7", weight:3}}/>
    {stops.map((stop,index) => <CircleMarker key={index} center={[stop.lat,stop.lng]} radius={10} pathOptions={{color:"white",weight:3,fillColor:["#7655b9","#c18416","#bc665b"][index % 3],fillOpacity:1}} eventHandlers={{click:()=>onSelect(index)}}><Tooltip direction="top">{stop.name}</Tooltip></CircleMarker>)}
    {extra && <CircleMarker center={[extra.lat,extra.lng]} radius={11} pathOptions={{color:"white",weight:3,fillColor:"#4a3975",fillOpacity:1}}><Tooltip permanent direction="top">{extra.name}</Tooltip></CircleMarker>}
    {point && <CircleMarker center={[point.lat,point.lng]} radius={9} pathOptions={{className:"gps-dot",color:"white",weight:3,fillColor:"#3a69d9",fillOpacity:1}}><Tooltip>Your position</Tooltip></CircleMarker>}
  </MapContainer>;
}
