export const favoriteLinesChanged = "favorite-lines-changed";

export async function getFavoriteLines(signal: AbortSignal): Promise<Set<number> | null> {
  const lines = new Set<number>();
  let offset = 0;
  for (;;) {
    const response = await fetch(`/api/bookmarks?type=ROUTE&limit=200&offset=${offset}`, {
      cache: "no-store", signal,
    });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error("Could not load favorite routes");
    const page: { items: { type: string; target_id: string }[]; limit: number } = await response.json();
    for (const item of page.items) {
      if (item.type === "ROUTE" && /^[1-9]\d*$/.test(item.target_id)) lines.add(Number(item.target_id));
    }
    if (!page.items.length || page.items.length < page.limit) return lines;
    offset += page.items.length;
  }
}
