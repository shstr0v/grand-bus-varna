export type SignInInput = {
  email: string;
  password: string;
};

export type SignInBody = {
  email: string;
  password: string;
};

export type SignInField = "email" | "password";

export type SignInErrors = Partial<Record<SignInField, string>>;

export type SignInValidation =
  | { ok: true; body: SignInBody }
  | { ok: false; errors: SignInErrors };

const emailPattern =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~\-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~\-]+)*@(?:[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?$/;

export function validateSignIn(input: SignInInput): SignInValidation {
  const errors: SignInErrors = {};
  const email = input.email.trim().toLowerCase();
  if (!emailPattern.test(email)) errors.email = "Невалиден имейл.";
  if (input.password.length === 0) errors.password = "Въведете парола.";
  if (errors.email || errors.password) return { ok: false, errors };
  return { ok: true, body: { email, password: input.password } };
}
