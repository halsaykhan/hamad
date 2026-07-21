"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Mode = "hidden" | "ios" | "android";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function InstallPrompt() {
  const [mode, setMode] = useState<Mode>("hidden");
  const [dismissed, setDismissed] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Feature detection (matchMedia, sessionStorage, UA) only exists on the
    // client, so this can't be resolved during the initial render — it's a
    // one-time sync against the browser environment after mount.
    if (isStandalone() || window.sessionStorage.getItem("installPromptDismissed") === "1") {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client capability detection, cannot be known during SSR/initial render
    setMode(isIos() ? "ios" : "android");

    const handler = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  function dismiss() {
    window.sessionStorage.setItem("installPromptDismissed", "1");
    setDismissed(true);
  }

  async function handleAndroidInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    dismiss();
  }

  if (dismissed || mode === "hidden" || (mode === "android" && !deferredPrompt)) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-teal-800 bg-teal-900 px-4 py-3 text-sm text-white shadow-lg">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        {mode === "ios" ? (
          <p>
            Install this app: tap <span className="font-semibold">Share</span> then{" "}
            <span className="font-semibold">Add to Home Screen</span>.
          </p>
        ) : (
          <p>Install this app on your device for quick access.</p>
        )}
        <div className="flex shrink-0 items-center gap-2">
          {mode === "android" && deferredPrompt ? (
            <button
              onClick={handleAndroidInstall}
              className="rounded-md bg-white px-3 py-1.5 font-medium text-teal-900"
            >
              Install
            </button>
          ) : null}
          <button onClick={dismiss} className="px-2 py-1.5 text-teal-200" aria-label="Dismiss">
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
