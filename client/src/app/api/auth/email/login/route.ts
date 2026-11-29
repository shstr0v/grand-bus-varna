import { NextResponse } from "next/server";
import { applySidCookie, readSidCookie, stripSid } from "@/shared/api/session-cookie";

const headers = { "Cache-Control": "private, no-store" };

async function parseJson(response: Response) {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400, headers });
  }

  try {
    const response = await fetch(new URL("/auth/email/login", process.env.BACKEND_URL || "http://localhost:8080"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": request.headers.get("user-agent") ?? "",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    });
    const parsed = await parseJson(response);
    if (response.status !== 200 && response.status !== 201) {
      if (parsed === undefined) return new Response(null, { status: response.status, headers });
      return Response.json(parsed, { status: response.status, headers });
    }
    const next =
      parsed === undefined
        ? new NextResponse(null, { status: response.status, headers })
        : NextResponse.json(stripSid(parsed), { status: response.status, headers });
    const sid = readSidCookie(response);
    if (sid) applySidCookie(next, sid);
    return next;
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
