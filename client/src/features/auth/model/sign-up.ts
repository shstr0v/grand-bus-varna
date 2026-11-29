export type Gender = "male" | "female" | "other";

export type SignUpField =
  | "email"
  | "password"
  | "confirmPassword"
  | "phone"
  | "firstName"
  | "lastName"
  | "age"
  | "gender";

export type SignUpInput = {
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  firstName: string;
  lastName: string;
  age: string;
  gender: string;
};

export type SignUpBody = {
  email: string;
  password: string;
  phone: string;
  first_name: string;
  last_name: string;
  age: number;
  gender: Gender;
  username: string;
};

export type SignUpErrors = Partial<Record<SignUpField, string>>;

export type SignUpValidation =
  | { ok: true; body: SignUpBody }
  | { ok: false; errors: SignUpErrors };

const emailPattern =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~\-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~\-]+)*@(?:[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?$/;

const genders: readonly Gender[] = ["male", "female", "other"];

function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return emailPattern.test(email) ? email : null;
}

function isStrongPassword(password: string): boolean {
  if (password.length < 8) return false;
  let hasDigit = false;
  let hasUpper = false;
  let hasSymbol = false;
  for (const char of password) {
    if (/\p{N}/u.test(char)) hasDigit = true;
    if (char !== char.toLowerCase() && char === char.toUpperCase()) hasUpper = true;
    if (!/[\p{L}\p{N}]/u.test(char)) hasSymbol = true;
  }
  return hasDigit && hasUpper && hasSymbol;
}

function normalizePhone(value: string): string | null {
  const compact = value.replace(/ /g, "");
  const phone = compact.startsWith("+") ? compact : `+${compact}`;
  if (!/^\+\d+$/.test(phone) || phone.length < 2 || phone.length > 15) return null;
  return phone;
}

function normalizeName(value: string): string | null {
  const name = value.trim();
  if (name.length < 1 || name.length > 50) return null;
  return name;
}

function nameError(value: string, emptyMessage: string): string {
  return value.trim().length > 50 ? "Най-много 50 символа." : emptyMessage;
}

function parseAge(value: string): number | null {
  const trimmed = value.trim();
  if (!/^(?:[1-9]\d?|100)$/.test(trimmed)) return null;
  return Number(trimmed);
}

function parseGender(value: string): Gender | null {
  return genders.find((gender) => gender === value) ?? null;
}

function usernameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  let name = local.replace(/[^a-z0-9]/g, "");
  if (name.length === 0) name = "user";
  if (/^\d/.test(name)) name = `u${name}`;
  if (name.length < 3) name = `${name}usr`.slice(0, 3);
  return name.slice(0, 50);
}

export function validateSignUp(input: SignUpInput): SignUpValidation {
  const errors: SignUpErrors = {};
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  const firstName = normalizeName(input.firstName);
  const lastName = normalizeName(input.lastName);
  const age = parseAge(input.age);
  const gender = parseGender(input.gender);

  if (!email) errors.email = "Невалиден имейл.";
  if (!isStrongPassword(input.password)) {
    errors.password = "Минимум 8 символа, цифра, главна буква и специален знак.";
  }
  if (input.password !== input.confirmPassword) errors.confirmPassword = "Паролите не съвпадат.";
  if (!phone) errors.phone = "Невалиден телефон.";
  if (!firstName) errors.firstName = nameError(input.firstName, "Въведете име.");
  if (!lastName) errors.lastName = nameError(input.lastName, "Въведете фамилия.");
  if (age === null) errors.age = "Възраст от 1 до 100.";
  if (!gender) errors.gender = "Изберете пол.";

  if (!email || !phone || !firstName || !lastName || age === null || !gender || errors.password || errors.confirmPassword) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    body: {
      email,
      password: input.password,
      phone,
      first_name: firstName,
      last_name: lastName,
      age,
      gender,
      username: usernameFromEmail(email),
    },
  };
}
