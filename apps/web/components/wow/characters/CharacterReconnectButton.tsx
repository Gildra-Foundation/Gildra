"use client";

import { LogIn } from "lucide-react";
import { signIn } from "next-auth/react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { battleNetActionsCopy } from "@/components/auth/battleNetActionsCopy";

/** Battle.net sign-in with a fresh consent screen; returns to the characters of the account. */
export function CharacterReconnectButton({ locale }: { locale: "en" | "ru" }) {
  const redirectTo = `${locale === "ru" ? "/ru" : ""}/wow/characters`;
  return <AtlasButton variant="primary" icon={<LogIn size={16} aria-hidden="true" />} data-battlenet-signin onClick={() => void signIn("battlenet", { redirectTo }, { prompt: "consent" })}>
    {battleNetActionsCopy[locale].reconnect}
  </AtlasButton>;
}
