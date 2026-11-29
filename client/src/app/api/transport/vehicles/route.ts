import { getLineCatalog } from "@/shared/api/line-catalog.server";
import { getVehicleSnapshot } from "@/shared/api/varna-traffic.server";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const catalog = await getLineCatalog();
  const supported = Object.keys(catalog).map(Number);
  const value = new URL(request.url).searchParams.get("lines");
  const lines = value === null ? supported : [...new Set(value.split(",").map(Number))];
  if (!lines.length || lines.some(line => !Object.hasOwn(catalog, line))) {
    return Response.json({ error: "Unknown bus line", supported }, { status: 400, headers });
  }

  const snapshot = await getVehicleSnapshot(lines);
  const status = snapshot.unavailable.length === lines.length * 2 ? 502 : 200;
  return Response.json({ ...snapshot, labels: catalog }, { status, headers });
}
