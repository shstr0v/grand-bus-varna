"use client";

const actionClass = "mt-3 cursor-pointer rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/80";

export function BookmarkAccessPrompt({
  reason,
  onRegister,
  onSignIn,
}: {
  reason: "missing_session" | "rejected_session";
  onRegister: () => void;
  onSignIn: () => void;
}) {
  if (reason === "missing_session") {
    return (
      <div className="py-6">
        <p role="status">Влезте или създайте профил, за да видите запазените си линии.</p>
        <button type="button" onClick={onSignIn} className={actionClass}>
          Вход
        </button>
        <button type="button" onClick={onRegister} className={`${actionClass} ml-2`}>
          Регистрирай се
        </button>
      </div>
    );
  }

  return (
    <div className="py-6">
      <p role="status">Влезте, за да видите отметките си.</p>
      <button type="button" onClick={onSignIn} className={actionClass}>
        Вход
      </button>
    </div>
  );
}
