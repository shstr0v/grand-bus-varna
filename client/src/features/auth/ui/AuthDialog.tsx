"use client";

import { useState } from "react";
import { SignInForm } from "@/features/auth/ui/SignInForm";
import { SignUpForm } from "@/features/auth/ui/SignUpForm";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/dialog";

export type AuthMode = "sign-up" | "sign-in";

const emailTakenMessage = "Този имейл вече е регистриран.";

export function AuthDialog({
  open,
  mode,
  onModeChange,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [notice, setNotice] = useState("");
  const title = mode === "sign-up" ? "Регистрация" : "Вход";
  const description = mode === "sign-up"
    ? "Създайте профил, за да запазвате отметки в Моят транспорт."
    : "Влезте, за да видите отметките си в Моят транспорт.";

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setNotice("");
    onOpenChange(nextOpen);
  }

  function handleSuccess() {
    setNotice("");
    onSuccess();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[min(100dvh-2rem,40rem)] w-full max-w-[calc(100%-2rem)] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {mode === "sign-in" && notice ? <p role="alert" className="text-sm text-destructive">{notice}</p> : null}
        {mode === "sign-up" ? (
          <>
            <SignUpForm
              onSuccess={handleSuccess}
              onSwitchToSignIn={() => {
                setNotice(emailTakenMessage);
                onModeChange("sign-in");
              }}
            />
            <Button
              type="button"
              variant="link"
              className="h-auto w-full whitespace-normal"
              onClick={() => {
                setNotice("");
                onModeChange("sign-in");
              }}
            >
              Вече имате профил? Вход
            </Button>
          </>
        ) : (
          <SignInForm
            onSuccess={handleSuccess}
            onSwitchToSignUp={() => {
              setNotice("");
              onModeChange("sign-up");
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
