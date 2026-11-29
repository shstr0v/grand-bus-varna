import type { MouseEventHandler } from "react";
import { cn } from "@/shared/lib/helpers/cn";
import styles from "./index.module.css";

export interface BusPinProps {
  /** Номер маршрута, включая буквы и ведущие нули. */
  number: string | number;
  /** Курс автобуса в градусах от севера по часовой стрелке. Без курса остриё направлено вверх. */
  direction?: number | null;
  /** Поворот камеры Mapbox для маркера с rotationAlignment="viewport". */
  mapBearing?: number;
  /** Диаметр значка в пикселях. */
  size?: number;
  className?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

export function BusPin({ number, direction, mapBearing = 0, size = 32, className, onClick }: BusPinProps) {
  const hasDirection = typeof direction === "number" && Number.isFinite(direction);
  const angle = hasDirection ? direction - (Number.isFinite(mapBearing) ? mapBearing : 0) : 0;
  const label = `Автобус № ${number}`;
  const rootProps = {
    className: cn(styles.pin, className),
    style: { fontSize: Number.isFinite(size) && size > 0 ? size : 32 },
    "aria-label": label,
    title: label,
  };

  const content = <>
    <span className={styles.badge} aria-hidden="true"><span>{number}</span></span>
    <span className={styles.heading} style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
      <span className={styles.bus} />
    </span>
  </>;

  return onClick
    ? <button type="button" {...rootProps} onClick={onClick}>{content}</button>
    : <span role="img" {...rootProps}>{content}</span>;
}
