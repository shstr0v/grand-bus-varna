import { getLineCatalog } from "@/shared/api/line-catalog.server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";

interface Bookmark {
  id: string;
  type: "ROUTE" | "BUS_STOP";
  target_id: string;
  created_at: string;
}

let stopNames: Map<string, string> | undefined;

async function getStopNames() {
  if (!stopNames) {
    const data = await readFile(
      path.join(process.cwd(), "src/shared/assets/data/stops.geojson"),
      "utf8",
    );
    const { features } = JSON.parse(data) as {
      features: { properties: { id: number; name: string } }[];
    };
    stopNames = new Map(
      features.map(({ properties }) => [
        String(properties.id),
        properties.name,
      ]),
    );
  }
  return stopNames;
}

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const sid = request.cookies.get("sid")?.value;
  if (!sid)
    return Response.json({ code: "missing_session" }, { status: 401, headers });

  try {
    const url = new URL(
      "/bookmarks",
      process.env.BACKEND_URL || "http://localhost:8080",
    );
    for (const key of ["limit", "offset", "type"]) {
      const value = request.nextUrl.searchParams.get(key);
      if (value !== null) url.searchParams.set(key, value);
    }
    const response = await fetch(url, {
      headers: { Cookie: `sid=${encodeURIComponent(sid)}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    });
    if (response.status === 401)
      return Response.json(
        { code: "rejected_session" },
        { status: 401, headers },
      );
    if (!response.ok)
      return new Response(null, { status: response.status, headers });

    const page: { items: Bookmark[]; offset: number; limit: number } =
      await response.json();
    const names = page.items.some((item) => item.type === "BUS_STOP")
      ? await getStopNames()
      : null;
    const lines = page.items.some((item) => item.type === "ROUTE")
      ? await getLineCatalog()
      : {};
    const items = page.items.map((item) => ({
      ...item,
      label:
        item.type === "ROUTE"
          ? `${lines[Number(item.target_id)] ?? item.target_id}`
          : (names?.get(item.target_id) ?? `Спирка ${item.target_id}`),
    }));
    return Response.json({ ...page, items }, { headers });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}

export async function POST(request: NextRequest) {
  const sid = request.cookies.get("sid")?.value;
  if (!sid)
    return Response.json({ code: "missing_session" }, { status: 401, headers });
  const body = await request.json().catch(() => null);
  if (
    body?.type !== "ROUTE" ||
    typeof body.target_id !== "string" ||
    !/^[1-9]\d{0,9}$/.test(body.target_id)
  ) {
    return new Response(null, { status: 400, headers });
  }
  try {
    const response = await fetch(
      new URL("/bookmarks", process.env.BACKEND_URL || "http://localhost:8080"),
      {
        method: "POST",
        headers: {
          Cookie: `sid=${encodeURIComponent(sid)}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: "ROUTE", target_id: body.target_id }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
      },
    );
    return new Response(null, { status: response.status, headers });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
