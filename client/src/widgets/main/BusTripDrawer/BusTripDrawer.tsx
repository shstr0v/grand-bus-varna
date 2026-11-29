"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { BusFront, Check, ChevronDown, X } from "lucide-react";
import type { SelectedBus, TripStop } from "@/shared/transport/bus-trip";
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle } from "@/shared/ui/Drawer";
import { Skeleton } from "@/shared/ui/skeleton";
import { SaveLineButton } from "./SaveLineButton";
import styles from "./index.module.css";

const compact = "16rem";
const full = 0.94;
const snapPoints = [compact, full];

function Stops({ stops }: { stops: TripStop[] }) {
  return (
    <ol className={styles.stops}>
      {stops.map((stop, index) => (
        <li key={`${index}-${stop.id}`} data-status={stop.status} className={styles.row}>
          <span className={styles.dot} aria-hidden="true">{stop.status === "passed" && <Check size={10} />}</span>
          <div>
            {stop.status === "next" && <span className={styles.status}>Следваща спирка</span>}
            {stop.status === "current" && <span className={styles.status}>На спирката</span>}
            {stop.name}
          </div>
          {stop.time && <time className={styles.time}>{stop.time}</time>}
        </li>
      ))}
    </ol>
  );
}

export function BusTripDrawer({ bus, onClosed }: { bus: SelectedBus; onClosed: () => void }) {
  const [snap, setSnap] = useState<string | number | null>(compact);
  const scroll = useRef<HTMLDivElement>(null);
  const expanded = snap === full;
  const [open, setOpen] = useState(true);
  const [stops, setStops] = useState<TripStop[] | null>(null);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { line, side, device } = bus;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let timer: number;
    const query = new URLSearchParams({ line: String(line), side: String(side), device });
    async function refresh() {
      try {
        const response = await fetch(`/api/transport/trip?${query}`, { cache: "no-store", signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setStops(null);
          setMessage("Няма актуални данни за този автобус.");
        } else {
          if (!response.ok) throw new Error("Trip unavailable");
          const data: TripStop[] = await response.json();
          if (controller.signal.aborted) return;
          setStops(data);
          setMessage("");
        }
      } catch {
        if (controller.signal.aborted) return;
        setMessage("Не успяхме да обновим разписанието.");
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, 10_000);
    }
    void refresh();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [open, line, side, device, attempt]);

  const passed = stops?.filter(stop => stop.status === "passed") ?? [];
  const remaining = stops?.filter(stop => stop.status !== "passed") ?? [];
  const nearest = remaining.find(stop => stop.status === "next") ?? remaining.find(stop => stop.status === "current");
  function showSchedule() {
    if (!expanded) setSnap(full);
    else if (nearest) scroll.current?.querySelector(`[data-status="${nearest.status}"]`)?.scrollIntoView({ block: "nearest" });
  }
  return (
    <Drawer open={open} onOpenChange={setOpen} onOpenChangeComplete={value => { if (!value) onClosed(); }}
      snapPoints={snapPoints} snapPoint={snap} onSnapPointChange={setSnap} showSwipeHandle>
      <DrawerContent className={styles.sheet} data-compact={!expanded || undefined}
        style={{ "--compact-height": compact } as CSSProperties} overlayClassName="bg-black/10 supports-backdrop-filter:backdrop-blur-none">
        <div ref={scroll} className={styles.scroll}>
          <DrawerHeader className={styles.header}>
            <div className={styles.heading}>
              <DrawerTitle className="text-xl font-semibold text-white">Автобус {bus.label}</DrawerTitle>
              <DrawerClose aria-label="Затвори разписанието" className={styles.close}><X size={18} /></DrawerClose>
            </div>
            {!!stops?.length && <p className={styles.destination}>{stops[0].name} <span aria-label="към">→</span> {stops[stops.length - 1].name}</p>}
          </DrawerHeader>
          {nearest && <div className={styles.preview}>
            <BusFront size={22} aria-hidden="true" />
            <div><span className={styles.status}>{nearest.status === "next" ? "Следваща спирка" : "На спирката"}</span>{nearest.name}</div>
            {nearest.time && <time className={styles.time}>{nearest.time}</time>}
          </div>}
          <div className={styles.body}>
            {!stops && !message && <Skeleton aria-label="Зареждане на разписанието" className="my-4 h-5 w-2/3" />}
            {message && <p role="status" className={styles.notice}>{message} <button onClick={() => setAttempt(n => n + 1)}>Опитай отново</button></p>}
            {stops?.length === 0 && <p className={styles.notice}>Няма данни за спирките по тази линия.</p>}
            {!!stops?.length && !nearest && !expanded && <p className={styles.notice}>Няма данни за следващата спирка.</p>}
            {expanded && !!stops?.length && <>
              <h3 className={styles.count}>{stops.length} спирки</h3>
              {passed.length > 0 && <details className={styles.history}>
                <summary>Преминати спирки ({passed.length}) <ChevronDown size={15} aria-hidden="true" /></summary>
                <Stops stops={passed} />
              </details>}
              {remaining.length > 0 && <>
                {remaining.every(stop => stop.status === "unknown") && <p className={styles.notice}>Текущата спирка е неизвестна.</p>}
                <Stops stops={remaining} />
              </>}
            </>}
          </div>
        </div>
        <footer className={styles.footer}>
          <div><SaveLineButton line={line} /><button type="button" aria-expanded={expanded} onClick={showSchedule}>Разписание</button></div>
        </footer>
      </DrawerContent>
    </Drawer>
  );
}
