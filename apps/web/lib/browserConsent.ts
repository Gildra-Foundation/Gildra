import { readStored, useStored, writeStored } from "./client/stored";

const consentKey = "gildra-consent";
type BrowserConsent = "accepted" | "declined";

const parseConsent = (value: string | null): BrowserConsent | null => value === "accepted" || value === "declined" ? value : null;

export const readBrowserConsent = () => parseConsent(readStored(consentKey));
export const useBrowserConsent = () => useStored(consentKey, parseConsent);

/** The reader has not answered, and the browser will remember the answer: one that keeps nothing is never asked. */
export const shouldAskConsent = () => !readStored(consentKey) && writeStored(consentKey, null);
