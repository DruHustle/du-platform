import { useId, type MouseEvent, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAiSharing, type AiSharingKind } from "@/modules/ai/lib/aiSharing";

interface AiSharingNoticeProps {
  kind: AiSharingKind;
  /** Runs after the visitor allows sharing here. */
  onAllow?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const buttonClass =
  "h-auto min-h-11 max-w-full whitespace-normal rounded-full px-5 text-sm font-bold sm:min-w-0";

/** Says what goes to the AI companies and why, and lets the visitor allow or stop it. */
export default function AiSharingNotice({
  kind,
  onAllow,
  className,
  ref,
}: AiSharingNoticeProps) {
  const { t } = useTranslation();
  const { allowed, allow, withdraw } = useAiSharing(kind);
  const id = useId();

  // The pressed button disappears, so keep focus here and have the new state read out.
  const change = (event: MouseEvent<HTMLElement>, save: () => void) => {
    event.currentTarget
      .closest<HTMLElement>("[data-ai-sharing]")
      ?.focus({ preventScroll: true });
    save();
  };

  return (
    <div
      ref={ref}
      role="group"
      tabIndex={-1}
      data-ai-sharing={kind}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      className={cn(
        "rounded-2xl border border-zim-gold/40 bg-slate-900/90 text-left text-sm leading-relaxed text-white outline-none focus-visible:ring-2 focus-visible:ring-zim-gold",
        allowed
          ? "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2"
          : "p-4",
        className
      )}
    >
      <div
        id={`${id}-title`}
        className={allowed ? "sr-only" : "font-semibold text-zim-gold"}
      >
        {t(`ai_sharing.${kind}.title`)}
      </div>
      {allowed ? (
        <>
          <p id={`${id}-text`} className="flex-1 basis-40 text-white/85">
            {t("ai_sharing.on")}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={event => change(event, withdraw)}
            className={cn(
              buttonClass,
              "border-white/40 text-white hover:bg-white/10 hover:text-white"
            )}
          >
            {t("ai_sharing.stop")}
          </Button>
        </>
      ) : (
        <>
          <div id={`${id}-text`} className="mt-1 space-y-1.5 text-white/85">
            {t(`ai_sharing.${kind}.text`)
              .split("\n")
              .map(line => (
                <p key={line}>{line}</p>
              ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button
              type="button"
              onClick={event => {
                change(event, allow);
                onAllow?.();
              }}
              className={cn(
                buttonClass,
                "bg-zim-gold text-zim-black hover:bg-white"
              )}
            >
              {t("ai_sharing.allow")}
            </Button>
            {/* A new tab keeps the message, trip details or guide on this page. */}
            <a
              href="/privacy-policy"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center text-zim-gold underline underline-offset-4"
            >
              {t("privacy_policy")}
            </a>
          </div>
        </>
      )}
    </div>
  );
}
