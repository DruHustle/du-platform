import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAiSharing } from "./aiSharing";

type WaitingAction = "conversation" | "narration";

/**
 * Shared by the two voice guides. Decides when the sharing notice is on the page,
 * and runs `stop` as soon as the visitor stops sharing.
 */
export function useVoiceSharing(stop: () => void) {
  const { allowed } = useAiSharing("voice");
  // Once shown, the notice stays, so that the choice can always be changed.
  const [noticeShown, setNoticeShown] = useState(allowed);
  const noticeRef = useRef<HTMLDivElement | null>(null);
  const waitingAction = useRef<WaitingAction | null>(null);
  const latestStop = useRef(stop);
  const wasAllowed = useRef(allowed);

  useEffect(() => {
    latestStop.current = stop;
  });
  useEffect(() => {
    if (wasAllowed.current && !allowed) latestStop.current();
    wasAllowed.current = allowed;
  }, [allowed]);

  /** Shows the notice for something else, so an earlier press no longer waits for it. */
  const showNotice = useCallback(() => {
    waitingAction.current = null;
    setNoticeShown(true);
  }, []);

  /** Shows the notice and moves to it. The action can go ahead once sharing is allowed. */
  const ask = useCallback((action: WaitingAction) => {
    waitingAction.current = action;
    flushSync(() => setNoticeShown(true));
    noticeRef.current?.focus({ preventScroll: true });
    // Shows the first line even where the notice is taller than the screen.
    noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, []);

  const takeWaitingAction = useCallback(() => {
    const action = waitingAction.current;
    waitingAction.current = null;
    return action;
  }, []);

  return {
    allowed,
    noticeShown: noticeShown || allowed,
    noticeRef,
    showNotice,
    ask,
    takeWaitingAction,
  };
}
