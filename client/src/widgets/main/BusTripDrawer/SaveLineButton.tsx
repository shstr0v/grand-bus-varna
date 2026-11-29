"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check } from "lucide-react";
import { AuthDialog, type AuthMode } from "@/features/auth/ui/AuthDialog";

import { favoriteLinesChanged, getFavoriteLines } from "@/shared/api/favorite-lines";

export function SaveLineButton({ line }: { line: number }) {
  const [status, setStatus] = useState<"checking" | "ready" | "saving" | "saved" | "error">("checking");
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("sign-in");

  useEffect(() => {
    const controller = new AbortController();
    getFavoriteLines(controller.signal).catch(() => null).then(lines => {
      if (!controller.signal.aborted) setStatus(lines?.has(line) ? "saved" : "ready");
    });
    return () => controller.abort();
  }, [line]);

  async function save() {
    setStatus("saving");
    try {
      const response = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "ROUTE", target_id: String(line) }),
      });
      if (response.status === 401) {
        setStatus("ready");
        setAuthOpen(true);
      } else {
        if (response.ok) window.dispatchEvent(new Event(favoriteLinesChanged));
        setStatus(response.ok ? "saved" : "error");
      }
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <button type="button" disabled={["checking", "saving", "saved"].includes(status)} onClick={save}>
        {status === "saved" ? <Check size={18} /> : <Bookmark size={18} />}
        {status === "saved" ? "Запазено" : status === "saving" ? "Запазване…" : status === "error" ? "Опитай отново" : "Запази"}
      </button>
      {status === "error" && <span role="alert" className="sr-only">Неуспешно запазване.</span>}
      <AuthDialog open={authOpen} mode={mode} onOpenChange={setAuthOpen} onModeChange={setMode}
        onSuccess={() => { setAuthOpen(false); void save(); }} />
    </>
  );
}
