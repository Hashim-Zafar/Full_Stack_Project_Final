import { useEffect, useRef, useState } from "react";
import { Map, Marker, NavigationControl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ErrorBox } from "./ui";

type Props = {
  latitude: number;
  longitude: number;
  onPick: (latitude: number, longitude: number) => void;
};
export default function LocationMap({ latitude, longitude, onPick }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Map | null>(null);
  const marker = useRef<Marker | null>(null);
  const pick = useRef(onPick);
  const initial = useRef<[number, number]>([longitude, latitude]);
  const [failed, setFailed] = useState(false);
  pick.current = onPick;

  useEffect(() => {
    const el = container.current;
    if (!el || failed) return;
    let instance: Map | undefined;
    let observer: ResizeObserver | undefined;
    try {
      instance = new Map({
        container: el,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: initial.current,
        zoom: 13,
        attributionControl: { compact: false },
      });
      map.current = instance;
      instance.addControl(
        new NavigationControl({ showCompass: false }),
        "top-left",
      );
      marker.current = new Marker({ color: "#9ccf36" })
        .setLngLat(initial.current)
        .addTo(instance);
      instance.on("click", (event) => {
        pick.current(event.lngLat.lat, event.lngLat.lng);
      });
      instance.on("error", () => setFailed(true));
      observer = new ResizeObserver(() => instance?.resize());
      observer.observe(el);
    } catch {
      setFailed(true);
    }
    return () => {
      observer?.disconnect();
      marker.current?.remove();
      instance?.remove();
      marker.current = null;
      map.current = null;
    };
  }, [failed]);

  useEffect(() => {
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      return;
    marker.current?.setLngLat([longitude, latitude]);
    if (map.current) {
      const center = map.current.getCenter();
      if (
        Math.abs(center.lat - latitude) > 0.00001 ||
        Math.abs(center.lng - longitude) > 0.00001
      ) {
        map.current.jumpTo({ center: [longitude, latitude] });
      }
    }
  }, [latitude, longitude]);

  return failed ? (
    <ErrorBox message="Map unavailable. Use your location or enter the coordinates below. Close and reopen the map to retry." />
  ) : (
    <div
      ref={container}
      aria-label="Interactive service location map"
      style={{ height: 260, borderRadius: 14, overflow: "hidden" }}
    />
  );
}
