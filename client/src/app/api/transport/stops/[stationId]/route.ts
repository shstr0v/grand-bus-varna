import { getStopSchedule } from "@/shared/api/varna-traffic.server";

const headers = { "Cache-Control": "no-store" };

export async function GET(_request: Request, context: { params: Promise<{ stationId: string }> }) {
  const { stationId } = await context.params;
  const id = typeof stationId === "string" && /^[1-9]\d*$/.test(stationId) ? Number(stationId) : Number.NaN;
  if (!Number.isSafeInteger(id)) {
    return Response.json({ error: "Invalid station" }, { status: 400, headers });
  }

  try {
    return Response.json(await getStopSchedule(id), { status: 200, headers });
  } catch {
    return Response.json({ error: "Varna Traffic unavailable" }, { status: 502, headers });
  }
}
