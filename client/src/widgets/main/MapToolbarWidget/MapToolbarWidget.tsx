import { useEffect, useState } from "react";
import { favoriteLinesChanged, getFavoriteLines } from "@/shared/api/favorite-lines";
import { Checkbox } from "@/shared/ui/checkbox";
import { BookmarksDrawer } from "../BookmarksDrawer/BookmarksDrawer";
import styles from "./index.module.css";


const empty = new Set<number>();

export function MapToolbarWidget({ onFilter }: { onFilter: (lines: ReadonlySet<number> | null) => void }) {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!enabled) return;
    let controller: AbortController;
    function reload() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      onFilter(empty);
      setMessage("Зареждане…");
      getFavoriteLines(signal).then(lines => {
        if (signal.aborted) return;
        onFilter(lines ?? empty);
        setMessage(lines === null ? "Влезте, за да видите запазените линии." : lines.size ? "" : "Няма запазени линии.");
      }).catch(() => {
        if (!signal.aborted) setMessage("Неуспешно зареждане на запазените линии.");
      });
    }
    reload();
    window.addEventListener(favoriteLinesChanged, reload);
    return () => {
      controller.abort();
      window.removeEventListener(favoriteLinesChanged, reload);
    };
  }, [enabled, onFilter]);

  function toggle(checked: boolean) {
    onFilter(checked ? empty : null);
    setEnabled(checked);
  }
  return (
    <div className={styles.toolbar} role="group" aria-label="Управление на транспорта">
      <label className={styles.transport}>
        <Checkbox checked={enabled} onCheckedChange={toggle} className="size-[18px] rounded-[5px] border-white/35" />
        Моят транспорт
      </label>
      {enabled && message && <span role="status" className={styles.status}>{message}</span>}
      <BookmarksDrawer />
    </div>
  );
}
