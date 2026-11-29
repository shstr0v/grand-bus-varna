import { getLineCatalog } from "@/shared/api/line-catalog.server";
import { getBusTrip } from "@/shared/api/varna-traffic.server";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const device = query.get("device");
  const line = Number(query.get("line"));
  const side = query.get("side");
  if (!device || device.length > 128 || (side !== "0" && side !== "1") || !Object.hasOwn(await getLineCatalog(), line)) {
    return new Response(null, { status: 400, headers });
  }
  try {
    const stops = await getBusTrip(line, Number(side), device);
    if (!stops) return new Response(null, { status: 404, headers });
    return Response.json(stops, { headers });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
