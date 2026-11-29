"use client";

import { useId, useState, type FormEvent } from "react";
import { signIn } from "@/features/auth/api/auth-client";
import { validateSignIn, type SignInErrors, type SignInInput } from "@/features/auth/model/sign-in";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldSet } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

const emptyInput: SignInInput = { email: "", password: "" };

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

export function SignInForm({ onSuccess, onSwitchToSignUp }: { onSuccess: () => void; onSwitchToSignUp: () => void }) {
  const baseId = useId();
  const [values, setValues] = useState<SignInInput>(emptyInput);
  const [errors, setErrors] = useState<SignInErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);

  function update(key: keyof SignInInput, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const result = validateSignIn(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setPending(true);
    setErrors({});
    setFormError("");
    try {
      const response = await signIn(result.body);
      if (response.ok) {
        onSuccess();
        return;
      }
      if (response.reason === "invalidCredentials") {
        setFormError("Грешен имейл или парола");
        return;
      }
      setFormError(response.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={pending}>
      <FieldSet disabled={pending} className="gap-4">
        <FieldGroup>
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
            autoComplete="current-password"
            value={values.password}
            error={errors.password}
            onChange={(event) => update("password", event.target.value)}
          />
        </FieldGroup>
        {formError ? <p role="alert" className="text-sm text-destructive">{formError}</p> : null}
        <Button type="submit" className="w-full" disabled={pending}>Вход</Button>
        <Button type="button" variant="link" className="w-full" onClick={onSwitchToSignUp}>
          Регистрирай се
        </Button>
      </FieldSet>
    </form>
  );
}
