import { NextResponse } from "next/server";

const SID = "sid";

export function readSidCookie(response: Response): string | null {
  for (const header of response.headers.getSetCookie()) {
    const sid = sidValue(header);
    if (sid) return sid;
  }
  return null;
}

export function applySidCookie(response: NextResponse, sid: string): void {
  response.cookies.set(SID, sid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
}

export function stripSid(body: unknown): unknown {
  if (!isRecord(body) || !Object.hasOwn(body, SID)) return body;
  const rest = { ...body };
  delete rest.sid;
  return rest;
}

function sidValue(setCookie: string): string | null {
  const pair = setCookie.split(";")[0]?.trim() ?? "";
  const eq = pair.indexOf("=");
  if (eq < 1 || pair.slice(0, eq).trim() !== SID) return null;
  let value = pair.slice(eq + 1).trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
  return value || null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
