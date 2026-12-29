"use client";
import { useEffect, useState } from "react";
import { ADSENSE } from "@/lib/site";

interface Consent {
  callbackQueue?: unknown[];
  showRevocationMessage?: () => void;
}
declare global {
  interface Window {
    googlefc?: Consent;
  }
}
const queue = () => ((window.googlefc ??= {}).callbackQueue ??= []);

/* opens Google's cookie message again; appears only once that message is available */
export function PrivacyChoices() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ADSENSE) queue().push({ CONSENT_API_READY: () => setReady(true) });
  }, []);
  if (!ready) return null;
  return <button type="button" className="py-1 underline decoration-line underline-offset-4 hover:decoration-current" onClick={() => queue().push(() => window.googlefc?.showRevocationMessage?.())}>Cookie choices</button>;
}
