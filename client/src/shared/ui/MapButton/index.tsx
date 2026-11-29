import Image from "next/image";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/shared/lib/helpers/cn";
import styles from "./index.module.css";

type MapButtonProps = ComponentPropsWithoutRef<"button"> & {
  size?: "compact" | "regular";
  round?: boolean;
};

export function MapButton({ size = "regular", round, className, ...props }: MapButtonProps) {
  return (
    <button
      type="button"
      className={cn(styles.button, styles[size], round && styles.round, className)}
      {...props}
    />
  );
}

const iconSizes = { plus: 32, minus: 32, route: 23, bookmark: 21, location: 24 };

type MapIconButtonProps = Omit<MapButtonProps, "children"> & {
  icon: keyof typeof iconSizes;
  label: string;
};

export function MapIconButton({ icon, label, ...props }: MapIconButtonProps) {
  return (
    <MapButton aria-label={label} title={label} {...props}>
      <Image src={`/icons/${icon}.svg`} width={iconSizes[icon]} height={iconSizes[icon]} alt="" draggable={false} />
    </MapButton>
  );
}
