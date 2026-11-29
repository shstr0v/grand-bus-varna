import type { SignInBody } from "@/features/auth/model/sign-in";
import type { SignUpBody } from "@/features/auth/model/sign-up";

type AuthFailure = { ok: false; reason: "failure"; message: string };

export type SignUpResult =
  | { ok: true }
  | { ok: false; reason: "emailTaken" }
  | AuthFailure;

export type SignInResult =
  | { ok: true }
  | { ok: false; reason: "invalidCredentials" }
  | AuthFailure;

const networkMessage = "Няма връзка. Опитайте отново.";

async function postJson(path: string, body: SignUpBody | SignInBody): Promise<Response> {
  return fetch(path, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function failure(message: string): AuthFailure {
  return { ok: false, reason: "failure", message };
}

export async function signUp(body: SignUpBody): Promise<SignUpResult> {
  try {
    const response = await postJson("/api/auth/signup", body);
    if (response.status === 200 || response.status === 201) return { ok: true };
    if (response.status === 401) return { ok: false, reason: "emailTaken" };
    return failure("Регистрацията не успя. Опитайте отново.");
  } catch {
    return failure(networkMessage);
  }
}

export async function signIn(body: SignInBody): Promise<SignInResult> {
  try {
    const response = await postJson("/api/auth/email/login", body);
    if (response.status === 200 || response.status === 201) return { ok: true };
    if (response.status === 400 || response.status === 404) return { ok: false, reason: "invalidCredentials" };
    return failure("Входът не успя. Опитайте отново.");
  } catch {
    return failure(networkMessage);
  }
}
