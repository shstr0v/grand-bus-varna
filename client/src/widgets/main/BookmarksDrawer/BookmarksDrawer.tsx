"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, BusFront, MapPin, X } from "lucide-react";
import { favoriteLinesChanged } from "@/shared/api/favorite-lines";
import { AuthDialog, type AuthMode } from "@/features/auth/ui/AuthDialog";
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/shared/ui/Drawer";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { MapIconButton } from "@/shared/ui/MapButton";
import { Skeleton } from "@/shared/ui/skeleton";
import { BookmarkAccessPrompt } from "./BookmarkAccessPrompt";

interface BookmarkItem {
  id: string;
  type: "BUS_STOP" | "ROUTE";
  label: string;
}

interface BookmarkPage {
  items: BookmarkItem[];
  limit: number;
  offset: number;
}

type Status = "loading" | "ready" | "missing_session" | "rejected_session" | "error";
const pageSize = 50;

async function refusalFromUnauthorized(response: Response): Promise<"missing_session" | "rejected_session"> {
  try {
    const body: unknown = await response.json();
    if (body !== null && typeof body === "object" && "code" in body && body.code === "missing_session") {
      return "missing_session";
    }
  } catch {
    return "rejected_session";
  }
  return "rejected_session";
}

function LoadingRows() {
  return (
    <div role="status" className="space-y-3 py-2">
      <span className="sr-only">Зареждане на отметките</span>
      {[0, 1, 2].map(row => (
        <div key={row} className="flex items-center gap-3" aria-hidden="true">
          <Skeleton className="size-9 bg-white/10" />
          <Skeleton className="h-4 w-32 bg-white/10" />
        </div>
      ))}
    </div>
  );
}

export function BookmarksDrawer() {
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [nextOffset, setNextOffset] = useState<number | null>(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("sign-up");
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function loadPage(offset: number) {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setStatus("loading");
    if (offset === 0) {
      setItems([]);
      setNextOffset(0);
    }

    try {
      const response = await fetch(`/api/bookmarks?limit=${pageSize}&offset=${offset}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        const refusal = await refusalFromUnauthorized(response);
        if (controller.signal.aborted) return;
        setItems([]);
        setStatus(refusal);
        return;
      }
      if (!response.ok) throw new Error("Bookmark request failed");
      const page: BookmarkPage = await response.json();
      if (controller.signal.aborted) return;
      setItems(previous => {
        const merged = new Map(previous.map(item => [item.id, item]));
        for (const item of page.items) merged.set(item.id, item);
        return [...merged.values()];
      });
      setNextOffset(page.items.length === page.limit ? page.offset + page.limit : null);
      setStatus("ready");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    }
  }

  return (
    <Drawer showSwipeHandle onOpenChange={open => {
      if (open) void loadPage(0);
      else activeRequest.current?.abort();
    }}>
      <DrawerTrigger render={<MapIconButton icon="bookmark" size="compact" label="Моят Транспорт" />} />
      <DrawerContent>
        <DrawerHeader className="flex-row items-center justify-between">
          <DrawerTitle className="text-xl text-white">Моят Транспорт</DrawerTitle>
          <DrawerClose aria-label="Затвори отметките" className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-muted">
            <X size={18} />
          </DrawerClose>
        </DrawerHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {items.length > 0 && (
            <ul aria-label="Запазен транспорт" className="divide-y divide-border">
              {items.map(item => {
                const Icon = item.type === "ROUTE" ? BusFront : MapPin;
                return (
                  <li key={item.id} className="flex items-center gap-3 py-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 wrap-anywhere">{item.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {status === "loading" && <LoadingRows />}
          {(status === "missing_session" || status === "rejected_session") && (
            <BookmarkAccessPrompt
              reason={status}
              onRegister={() => {
                setAuthMode("sign-up");
                setAuthOpen(true);
              }}
              onSignIn={() => {
                setAuthMode("sign-in");
                setAuthOpen(true);
              }}
            />
          )}
          {status === "ready" && items.length === 0 && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><Bookmark /></EmptyMedia>
                <EmptyTitle>Все още няма отметки</EmptyTitle>
              </EmptyHeader>
            </Empty>
          )}
          {status === "error" && <p role="alert" className="py-2">Отметките не можаха да се заредят.</p>}
          {(status === "error" || status === "ready") && nextOffset !== null && (
            <button type="button" onClick={() => void loadPage(nextOffset)}
              className="my-2 cursor-pointer rounded-lg bg-muted px-4 py-2 hover:bg-accent">
              {status === "error" ? "Опитай отново" : "Зареди още"}
            </button>
          )}
        </div>
      </DrawerContent>
      <AuthDialog
        open={authOpen}
        mode={authMode}
        onModeChange={setAuthMode}
        onOpenChange={setAuthOpen}
        onSuccess={() => {
          window.dispatchEvent(new Event(favoriteLinesChanged));
          setAuthOpen(false);
          void loadPage(0);
        }}
      />
    </Drawer>
  );
}
