"use client";

import { useId, useState, type FormEvent } from "react";
import { signUp } from "@/features/auth/api/auth-client";
import { validateSignUp, type SignUpErrors, type SignUpField, type SignUpInput } from "@/features/auth/model/sign-up";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldSet } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

const stepOneFields = ["email", "password", "confirmPassword"] as const satisfies readonly SignUpField[];
const stepTwoFields = ["firstName", "lastName", "phone", "age", "gender"] as const satisfies readonly SignUpField[];

const genderItems = [
  { value: "male", label: "Мъж" },
  { value: "female", label: "Жена" },
  { value: "other", label: "Друго" },
];

const emptyInput: SignUpInput = {
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  firstName: "",
  lastName: "",
  age: "",
  gender: "",
};

const emailTakenMessage = "Този имейл вече е регистриран.";

function pickErrors(errors: SignUpErrors, keys: readonly SignUpField[]): SignUpErrors {
  const picked: SignUpErrors = {};
  for (const key of keys) {
    const message = errors[key];
    if (message) picked[key] = message;
  }
  return picked;
}

function TextControl({
  id,
  label,
  error,
  ...props
}: {
  id: string;
  label: string;
  error?: string;
} & React.ComponentProps<"input">) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  );
}

export function SignUpForm({ onSuccess, onSwitchToSignIn }: { onSuccess: () => void; onSwitchToSignIn: () => void }) {
  const baseId = useId();
  const [step, setStep] = useState<1 | 2>(1);
  const [values, setValues] = useState<SignUpInput>(emptyInput);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);

  function update(key: keyof SignUpInput, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError("");
  }

  async function register() {
    const result = validateSignUp(values);
    if (!result.ok) {
      const earlier = pickErrors(result.errors, stepOneFields);
      if (Object.keys(earlier).length > 0) {
        setStep(1);
        setErrors(earlier);
        return;
      }
      setErrors(pickErrors(result.errors, stepTwoFields));
      return;
    }

    setPending(true);
    setFormError("");
    try {
      const response = await signUp(result.body);
      if (response.ok) {
        onSuccess();
        return;
      }
      if (response.reason === "emailTaken") {
        setStep(1);
        setErrors({ email: emailTakenMessage });
        setFormError(emailTakenMessage);
        onSwitchToSignIn();
        return;
      }
      setFormError(response.message);
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (step === 1) {
      const result = validateSignUp(values);
      if (!result.ok) {
        const stepErrors = pickErrors(result.errors, stepOneFields);
        if (Object.keys(stepErrors).length > 0) {
          setErrors(stepErrors);
          return;
        }
      }
      setErrors({});
      setFormError("");
      setStep(2);
      return;
    }
    void register();
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={pending}>
      <FieldSet disabled={pending} className="gap-4">
        <FieldGroup>
          {step === 1 ? (
            <>
              <TextControl
                id={`${baseId}-email`}
                label="Имейл"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={values.email}
                error={errors.email}
                onChange={(event) => update("email", event.target.value)}
              />
              <TextControl
                id={`${baseId}-password`}
                label="Парола"
                type="password"
                autoComplete="new-password"
                value={values.password}
                error={errors.password}
                onChange={(event) => update("password", event.target.value)}
              />
              <TextControl
                id={`${baseId}-confirm`}
                label="Повтори паролата"
                type="password"
                autoComplete="new-password"
                value={values.confirmPassword}
                error={errors.confirmPassword}
                onChange={(event) => update("confirmPassword", event.target.value)}
              />
            </>
          ) : (
            <>
              <TextControl
                id={`${baseId}-first-name`}
                label="Име"
                autoComplete="given-name"
                value={values.firstName}
                error={errors.firstName}
                onChange={(event) => update("firstName", event.target.value)}
              />
              <TextControl
                id={`${baseId}-last-name`}
                label="Фамилия"
                autoComplete="family-name"
                value={values.lastName}
                error={errors.lastName}
                onChange={(event) => update("lastName", event.target.value)}
              />
              <TextControl
                id={`${baseId}-phone`}
                label="Телефон"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+359..."
                value={values.phone}
                error={errors.phone}
                onChange={(event) => update("phone", event.target.value)}
              />
              <TextControl
                id={`${baseId}-age`}
                label="Възраст"
                inputMode="numeric"
                value={values.age}
                error={errors.age}
                onChange={(event) => update("age", event.target.value)}
              />
              <Field data-invalid={errors.gender ? true : undefined}>
                <FieldLabel htmlFor={`${baseId}-gender`}>Пол</FieldLabel>
                <Select
                  value={values.gender === "" ? null : values.gender}
                  onValueChange={(value) => update("gender", value ?? "")}
                  items={genderItems}
                >
                  <SelectTrigger
                    id={`${baseId}-gender`}
                    className="w-full"
                    aria-invalid={errors.gender ? true : undefined}
                    aria-describedby={errors.gender ? `${baseId}-gender-error` : undefined}
                  >
                    <SelectValue placeholder="Изберете" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Мъж</SelectItem>
                    <SelectItem value="female">Жена</SelectItem>
                    <SelectItem value="other">Друго</SelectItem>
                  </SelectContent>
                </Select>
                {errors.gender ? <FieldError id={`${baseId}-gender-error`}>{errors.gender}</FieldError> : null}
              </Field>
            </>
          )}
        </FieldGroup>
        {formError ? <p role="alert" className="text-sm text-destructive">{formError}</p> : null}
        {step === 1 ? (
          <Button type="submit" className="w-full">Напред</Button>
        ) : (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => {
                setStep(1);
                setErrors({});
                setFormError("");
              }}
            >
              Назад
            </Button>
            <Button type="submit" className="flex-1" disabled={pending}>Регистрирай се</Button>
          </div>
        )}
      </FieldSet>
    </form>
  );
}
