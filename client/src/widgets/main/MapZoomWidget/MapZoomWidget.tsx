import type { Map as MapboxMap } from "mapbox-gl";
import { MapIconButton } from "@/shared/ui/MapButton";
import styles from "./index.module.css";

export function MapZoomWidget({ map }: { map: MapboxMap | null }) {
  return (
    <div className={styles.zoom} role="group" aria-label="Мащаб на картата">
      <MapIconButton icon="plus" label="Увеличи" disabled={!map} onClick={() => map?.zoomIn()} />
      <MapIconButton icon="minus" label="Намали" disabled={!map} onClick={() => map?.zoomOut()} />
    </div>
  );
}
