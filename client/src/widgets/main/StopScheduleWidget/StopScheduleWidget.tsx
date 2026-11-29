"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  type StopDeparture,
  type StopSchedule,
  VarnaTrafficApi,
} from "@/shared/api/varna-traffic";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/shared/ui/Drawer";
import styles from "./index.module.css";

const api = new VarnaTrafficApi();

export interface SelectedStop {
  id: number;
  name: string;
}

type ScheduleState =
  | { status: "idle" }
  | { status: "loading"; stationId: number }
  | { status: "error"; stationId: number; message: string }
  | { status: "ready"; schedule: StopSchedule };

function clockSeconds(value: string): number | null {
  const match = value.trim().match(/^(-)?(\d+):(\d{2})$/);
  if (!match) return null;
  const seconds = Number(match[2]) * 60 + Number(match[3]);
  return match[1] ? -seconds : seconds;
}

function arrivalStatus(arriveIn: string | undefined): string | null {
  if (!arriveIn) return null;
  const trimmed = arriveIn.trim();
  if (!trimmed || trimmed === "-") return null;

  const seconds = clockSeconds(trimmed);
  if (seconds == null) {
    const text = trimmed.replace(/^через\s+/i, "");
    return /^прибывает$/i.test(text) ? "пристига" : text;
  }
  if (seconds <= 60) return "пристига";
  return `${Math.max(1, Math.round(seconds / 60))} мин`;
}

function usableDistance(distance: string | undefined): string | null {
  if (!distance) return null;
  const trimmed = distance.trim().replace(/\.+$/, "");
  if (!trimmed || trimmed === "-" || trimmed.startsWith("-")) return null;
  return trimmed.replace(/(\d)(км|м)$/i, "$1 $2");
}

function soonestLive(departures: StopDeparture[]): StopDeparture | null {
  let best: StopDeparture | null = null;
  let bestRank = Number.POSITIVE_INFINITY;

  for (const departure of departures) {
    if (!arrivalStatus(departure.arriveIn)) continue;
    const seconds = clockSeconds(departure.arriveIn ?? "");
    const rank = seconds == null ? 0 : Math.max(0, seconds);
    if (rank < bestRank) {
      best = departure;
      bestRank = rank;
    }
  }

  return best;
}

function secondaryLine(
  departures: StopDeparture[],
  live: StopDeparture | null,
): string | null {
  if (live) return usableDistance(live.distance) ?? live.time;

  for (const departure of departures) {
    const distance = usableDistance(departure.distance);
    if (distance) return distance;
  }

  return null;
}

function ScheduleBody({
  state,
}: {
  state: Exclude<ScheduleState, { status: "idle" }>;
}) {
  if (state.status === "loading") {
    return <p className={styles.status}>Зареждане…</p>;
  }

  if (state.status === "error") {
    return <p className={styles.error}>{state.message}</p>;
  }

  if (state.schedule.lines.length === 0) {
    return <p className={styles.status}>Няма заминавания</p>;
  }

  return (
    <ul className={styles.lines}>
      {state.schedule.lines.map((line, index) => {
        const live = soonestLive(line.departures);
        const status = live ? arrivalStatus(live.arriveIn) : null;
        const secondary = secondaryLine(line.departures, live);
        const times = line.departures
          .slice(0, 4)
          .map((departure) => departure.time)
          .join(", ");

        return (
          <li key={`${line.line}-${index}`} className={styles.row}>
            <span className={styles.badge} aria-hidden="true">
              <Image unoptimized
                className={styles.bus}
                src="/icons/bus.svg"
                alt=""
                width={24}
                height={24}
              />
            </span>
            <div className={styles.identity}>
              <span className={styles.number}>{line.line}</span>
              {secondary ? (
                <span className={styles.secondary}>{secondary}</span>
              ) : null}
            </div>
            <div className={styles.aside}>
              {status ? (
                <span className={styles.live}>
                  <span className={styles.dot} aria-hidden="true" />
                  {status}
                </span>
              ) : null}
              {times ? <span className={styles.times}>{times}</span> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function StopScheduleWidget({
  stop,
  onClose,
}: {
  stop: SelectedStop | null;
  onClose: () => void;
}) {
  const [shown, setShown] = useState<SelectedStop | null>(stop);
  const [state, setState] = useState<ScheduleState>({ status: "idle" });

  if (stop && stop !== shown) {
    setShown(stop);
    if (stop.id !== shown?.id) setState({ status: "loading", stationId: stop.id });
  }

  const stopId = stop?.id;

  useEffect(() => {
    if (stopId == null) return;

    const controller = new AbortController();
    let ignore = false;

    api.getStopSchedule(stopId, controller.signal).then(
      (schedule) => {
        if (ignore) return;
        setState({ status: "ready", schedule });
      },
      () => {
        if (ignore) return;
        setState({
          status: "error",
          stationId: stopId,
          message: "Не успяхме да заредим разписанието",
        });
      },
    );

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [stopId]);

  const view: ScheduleState = !shown
    ? { status: "idle" }
    : state.status === "ready" && state.schedule.stationId === shown.id
      ? state
      : (state.status === "loading" || state.status === "error") &&
          state.stationId === shown.id
        ? state
        : { status: "loading", stationId: shown.id };

  return (
    <Drawer
      open={stop !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) setShown(null);
      }}
      swipeDirection="down"
      showSwipeHandle
    >
      <DrawerContent className="border-white/10 bg-[#111111] text-[#bbbbbb]">
        {shown && (
          <>
            <DrawerHeader className={`${styles.header} items-start !text-left`}>
              <DrawerTitle className={`${styles.title} text-[#f0f0f0]`}>
                {shown.name}
              </DrawerTitle>
            </DrawerHeader>
            <div className={styles.body} aria-live="polite">
              {view.status !== "idle" && <ScheduleBody state={view} />}
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
