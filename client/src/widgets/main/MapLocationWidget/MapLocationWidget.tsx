import { useEffect, useRef, useState } from "react";
import { Marker, type Map as MapboxMap } from "mapbox-gl";
import { MapIconButton } from "@/shared/ui/MapButton";
import styles from "./index.module.css";

export function MapLocationWidget({ map }: { map: MapboxMap | null }) {
  const [pendingMap, setPendingMap] = useState<MapboxMap | null>(null);
  const pending = map !== null && pendingMap === map;
  const [message, setMessage] = useState("");

  const marker = useRef<Marker | null>(null);
  const requestId = useRef<symbol | null>(null);

  useEffect(() => {
    return () => {
      requestId.current = null;
      marker.current?.remove();
      marker.current = null;
    };
  }, [map]);

  function locate() {
    if (!map) return;
    if (!navigator.geolocation) {
      setMessage("Местоположението не е налично.");
      return;
    }

    const id = Symbol();
    requestId.current = id;
    setPendingMap(map);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== requestId.current) return;
        const center: [number, number] = [coords.longitude, coords.latitude];
        if (!marker.current) {
          const element = document.createElement("div");
          element.className = styles.marker;
          element.setAttribute("role", "img");
          element.setAttribute("aria-label", "Вашето местоположение");
          marker.current = new Marker({ element }).setLngLat(center).addTo(map);
        } else {
          marker.current.setLngLat(center);
        }
        map.easeTo({ center });
        setPendingMap(null);
      },
      error => {
        if (id !== requestId.current) return;
        setMessage(error.code === error.PERMISSION_DENIED ? "Достъпът до местоположението е отказан." : "Местоположението не е налично.");
        setPendingMap(null);
      },
      { timeout: 10000 },
    );
  }

  return (
    <div className={styles.location}>
      <span role="status" className={styles.status}>{message}</span>
      <MapIconButton icon="location" label="Моето местоположение" round disabled={!map || pending} aria-busy={pending} onClick={locate} />
    </div>
  );
}
