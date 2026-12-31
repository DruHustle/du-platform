import { useSyncExternalStore } from "react";
import { safeSessionStorage } from "@/lib/browserStorage";

/**
 * What the visitor is asked to share with the AI companies. Each is asked for separately.
 * The typed chat does not ask: the visitor writes a question and sends it.
 */
export type AiSharingKind = "planner" | "voice";

const ALLOWED = "allowed";
const storageKey = (kind: AiSharingKind) => `du_ai_sharing_${kind}_v1`;

// Holds a choice only while the browser refuses to store it.
const unsaved = new Map<AiSharingKind, boolean>();
const withdrawals = new Map<AiSharingKind, AbortController>();
const listeners = new Set<() => void>();

const isStored = (kind: AiSharingKind) =>
  safeSessionStorage.getItem(storageKey(kind)) === ALLOWED;

export function isAiSharingAllowed(kind: AiSharingKind): boolean {
  return unsaved.get(kind) ?? isStored(kind);
}

function save(kind: AiSharingKind, allowed: boolean) {
  if (allowed) safeSessionStorage.setItem(storageKey(kind), ALLOWED);
  else safeSessionStorage.removeItem(storageKey(kind));
  if (isStored(kind) === allowed) unsaved.delete(kind);
  else unsaved.set(kind, allowed);
  listeners.forEach(listener => listener());
}

export function allowAiSharing(kind: AiSharingKind) {
  save(kind, true);
}

/** Also cancels every request of this kind that is still under way. */
export function withdrawAiSharing(kind: AiSharingKind) {
  save(kind, false);
  withdrawals.get(kind)?.abort();
  withdrawals.delete(kind);
}

/**
 * Call at the moment of sending. Throws without permission, and returns a signal
 * that ends when the visitor stops sharing or when the caller's own signal ends.
 */
export function aiSharingSignal(
  kind: AiSharingKind,
  signal?: AbortSignal
): AbortSignal {
  if (!isAiSharingAllowed(kind))
    throw new Error("The visitor has not allowed sharing with AI companies.");
  const withdrawal = withdrawals.get(kind) ?? new AbortController();
  withdrawals.set(kind, withdrawal);
  if (!signal) return withdrawal.signal;

  // AbortSignal.any is missing from Safari before version 17.4.
  const either = new AbortController();
  for (const source of [signal, withdrawal.signal]) {
    const stop = () => either.abort(source.reason);
    if (source.aborted) stop();
    else source.addEventListener("abort", stop, { once: true });
  }
  return either.signal;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // The Back button can restore a page that missed a choice made on a later one.
  window.addEventListener("pageshow", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("pageshow", listener);
  };
}

export function useAiSharing(kind: AiSharingKind) {
  const allowed = useSyncExternalStore(
    subscribe,
    () => isAiSharingAllowed(kind),
    () => false
  );
  return {
    allowed,
    allow: () => allowAiSharing(kind),
    withdraw: () => withdrawAiSharing(kind),
  };
}
