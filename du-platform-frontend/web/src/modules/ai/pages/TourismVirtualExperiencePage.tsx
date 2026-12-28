import { useReducedMotion } from "framer-motion";
import { getSpeechLanguageCode } from "@/modules/ai/ar/arExperienceText";
import * as Dialog from "@radix-ui/react-dialog";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useExperienceRequests,
  experienceMediaSignal,
} from "@/modules/ai/lib/useExperienceRequests";
import { useMediaStream } from "@/modules/ai/lib/useMediaStream";
import { useVoiceSharing } from "@/modules/ai/lib/useVoiceSharing";
import {
  aiSharingSignal,
  isAiSharingAllowed,
} from "@/modules/ai/lib/aiSharing";
import AiSharingNotice from "@/modules/ai/components/AiSharingNotice";
import Layout from "@/components/Layout";
import { CSRF_HEADERS } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { animateCameraFocus } from "@/modules/ai/vr/interactionManager";
import VirtualExperienceCanvas from "@/modules/ai/vr/VirtualExperienceCanvas";
import * as THREE from "three";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CircleHelp,
  MapPin,
  Maximize,
  Minimize,
  MessageSquare,
  RotateCcw,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { sendOnesaChatMessage } from "@/modules/ai/lib/aiApi";
import {
  VR_UI_TEXT,
  buildNarrationButtonIntro,
  buildPostIntroStartGuidance,
  formatNarrationLines,
  getLanguageLabel,
  normalizeUiLanguage,
  type UiLanguage,
} from "@/modules/ai/vr/virtualExperienceText";
import { getLocalizedVirtualDestinations } from "@/modules/ai/vr/virtualExperienceContent";
import type { Point3D } from "@/modules/ai/vr/virtualExperienceTypes";
import ZimbabweInteractiveGlobeLoader from "@/modules/ai/components/ZimbabweInteractiveGlobeLoader";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
const CONVERSATION_TURN_MS = 7000;

function cancelBrowserSpeech() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}

// --- MAIN PAGE COMPONENT ---

export default function TourismVirtualExperiencePage() {
  const { i18n, t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const uiLanguage = useMemo<UiLanguage>(
    () => normalizeUiLanguage(i18n.resolvedLanguage ?? i18n.language),
    [i18n.language, i18n.resolvedLanguage]
  );
  const ui = useMemo(
    () =>
      ({ ...VR_UI_TEXT.en, ...(VR_UI_TEXT[uiLanguage] ?? {}) }) as Record<
        string,
        string
      >,
    [uiLanguage]
  );
  const selectedLanguageLabel = useMemo(
    () => getLanguageLabel(uiLanguage),
    [uiLanguage]
  );
  const backToTourismLabel = t("tourism.back_to_tourism", {
    defaultValue: `Back to ${t("nav.tourism", { defaultValue: "Travel" })}`,
  });
  const backToTourismButtonClass =
    "mb-4 inline-flex min-h-11 items-center text-sm font-semibold text-slate-300 transition-colors hover:text-zim-gold";
  const speechLanguageCode = useMemo(
    () => getSpeechLanguageCode(uiLanguage),
    [uiLanguage]
  );

  const containerRef = useRef<HTMLDivElement>(null);

  const [virtualNarrative, setVirtualNarrative] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedDestinationId, setSelectedDestinationId] = useState("");
  const [isGlobeZoomTransitioning, setIsGlobeZoomTransitioning] =
    useState(false);
  const [walkStageIndex, setWalkStageIndex] = useState(0);
  const [isConversationMode, setIsConversationMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState(false);
  const [isTtsEnabled, setIsTtsEnabled] = useState(false);
  const narrationEnabledRef = useRef(false);
  narrationEnabledRef.current = isTtsEnabled;
  const poiNarrationRequest = useRef<AbortController | null>(null);
  const poiInformationRequest = useRef<AbortController | null>(null);
  const [selectedVoiceGender, setSelectedVoiceGender] = useState<
    "male" | "female"
  >("female");
  const [isNarrationPlaying, setIsNarrationPlaying] = useState(false);
  const [conversationTranscript, setConversationTranscript] = useState("");
  const [conversationResponse, setConversationResponse] = useState("");
  // Onesa's last reply to the visitor, unlike the guide's own text about a place.
  const visitorReplyRef = useRef("");
  const [audioReady, setAudioReady] = useState(false);
  const [aiStatus, setAiStatus] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPreviewReady, setIsPreviewReady] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const stageInfoButtonRef = useRef<HTMLButtonElement>(null);
  const [showStageInfo, setShowStageInfo] = useState(false);
  const [showPoiInfo, setShowPoiInfo] = useState(false);
  const [poiInfoTitle, setPoiInfoTitle] = useState("");
  const [poiInfoText, setPoiInfoText] = useState("");
  const [poiInfoLoading, setPoiInfoLoading] = useState(false);
  const [hiddenPoiInfoIconIds, setHiddenPoiInfoIconIds] = useState<Set<string>>(
    () => new Set()
  );
  const [autoRotateEnabled, setAutoRotateEnabled] = useState(
    () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    if (prefersReducedMotion) setAutoRotateEnabled(false);
  }, [prefersReducedMotion]);
  const experienceContext = `${selectedDestinationId}:${walkStageIndex}:${uiLanguage}:${isConversationMode}`;
  const { getSignal: getGuideSignal } =
    useExperienceRequests(experienceContext);
  const { getSignal: getNarrationSignal, cancel: cancelNarration } =
    useExperienceRequests(`${experienceContext}:${selectedVoiceGender}`);

  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAudioUrlRef = useRef<string | null>(null);
  const ttsAudioContextRef = useRef<AudioContext | null>(null);
  const ttsAudioSourceNodeRef = useRef<MediaElementAudioSourceNode | null>(
    null
  );
  const ttsAudioHighShelfRef = useRef<BiquadFilterNode | null>(null);
  const ttsAudioLowPassRef = useRef<BiquadFilterNode | null>(null);
  const cloudTtsRequestInFlightRef = useRef(false);
  const queuedCloudNarrationRef = useRef<string | null>(null);
  const lastVrGuidanceAtRef = useRef(0);
  const introNarratedDestinationIdRef = useRef<string | null>(null);
  const speechUnlockedRef = useRef(false);
  const orbitControlsRef = useRef<any>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rotationAnimFrameRef = useRef<number | null>(null);
  const pinchScaleRef = useRef<number>(1);

  const microphone = useMediaStream();
  const pushToTalkHeldRef = useRef(false);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const recordingStream = useRef<MediaStream | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const recordingTurnTimerRef = useRef<number | null>(null);
  const isConversationModeRef = useRef(false);
  const isRecordingRef = useRef(false);
  const voiceSharing = useVoiceSharing(() => {
    setIsTtsEnabled(false);
    if (!isConversationModeRef.current) return;
    isConversationModeRef.current = false;
    pushToTalkHeldRef.current = false;
    stopRecording();
    setIsConversationMode(false);
    setAiStatus(ui.systemReady);
  });
  const globeTransitionTimerRef = useRef<number | null>(null);

  const localizedDestinations = useMemo(
    () => getLocalizedVirtualDestinations(uiLanguage),
    [uiLanguage]
  );

  const stopViewportMusic = useCallback(() => {
    const allAudioNodes = new Set<HTMLAudioElement>();
    const host = containerRef.current;
    if (host) {
      host.querySelectorAll("audio").forEach(audio => allAudioNodes.add(audio));
    }
    if (typeof document !== "undefined") {
      document
        .querySelectorAll<HTMLAudioElement>(
          'audio[data-onesa-globe-music="true"]'
        )
        .forEach(audio => allAudioNodes.add(audio));
      document
        .querySelectorAll<HTMLAudioElement>(
          'audio[src*="zimbabwe_a_world_of_wonders.mp3"]'
        )
        .forEach(audio => allAudioNodes.add(audio));
    }

    allAudioNodes.forEach(audio => {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = true;
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("onesa:stop-globe-music"));
    }
  }, []);

  useEffect(() => {
    if (!selectedDestinationId) return;
    stopViewportMusic();
  }, [selectedDestinationId, stopViewportMusic]);

  const currentDestination =
    localizedDestinations.find(
      destination => destination.id === selectedDestinationId
    ) ?? localizedDestinations[0];
  const walkStages = currentDestination.walkStages;
  const currentStage = walkStages[walkStageIndex];
  const stageOrder = useMemo(
    () => walkStages.map(stage => stage.id),
    [walkStages]
  );
  const sidebarNarration = useMemo(() => {
    if (!isConversationMode) {
      return [
        currentDestination.summary,
        `${ui.stageLabel}: ${currentStage.title}`,
        currentStage.caption,
      ].join(" ");
    }
    return virtualNarrative;
  }, [
    currentDestination.summary,
    currentStage.caption,
    currentStage.title,
    isConversationMode,
    ui.stageLabel,
    virtualNarrative,
  ]);
  const sidebarNarrationLines = useMemo(
    () => formatNarrationLines(sidebarNarration),
    [sidebarNarration]
  );

  const clearRecordingTurnTimer = useCallback(() => {
    if (recordingTurnTimerRef.current !== null) {
      window.clearTimeout(recordingTurnTimerRef.current);
      recordingTurnTimerRef.current = null;
    }
  }, []);

  const unlockAudio = useCallback(async (): Promise<boolean> => {
    if (speechUnlockedRef.current && audioReady) return true;
    try {
      if (ttsAudioRef.current) {
        ttsAudioRef.current.load();
      }
      const AudioCtx =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") await ctx.resume();
        const buffer = ctx.createBuffer(1, 220, 22050);
        buffer.getChannelData(0).fill(0);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        setTimeout(() => {
          void ctx.close().catch(() => {});
        }, 1000);
      }
      speechUnlockedRef.current = true;
      setAudioReady(true);
      return true;
    } catch {
      speechUnlockedRef.current = false;
      setAudioReady(false);
      return false;
    }
  }, [audioReady]);

  const ensureCloudAudioNoiseFilter = useCallback(async () => {
    if (typeof window === "undefined") return;
    const audioElement = ttsAudioRef.current;
    if (!audioElement) return;

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    if (!ttsAudioContextRef.current) {
      ttsAudioContextRef.current = new AudioCtx();
    }
    const context = ttsAudioContextRef.current;
    if (context.state === "suspended") {
      await context.resume().catch(() => undefined);
    }

    if (!ttsAudioSourceNodeRef.current) {
      const source = context.createMediaElementSource(audioElement);
      const highShelf = context.createBiquadFilter();
      highShelf.type = "highshelf";
      highShelf.frequency.value = 3400;
      highShelf.gain.value = -10;

      const lowPass = context.createBiquadFilter();
      lowPass.type = "lowpass";
      lowPass.frequency.value = 6200;
      lowPass.Q.value = 0.9;

      source.connect(highShelf);
      highShelf.connect(lowPass);
      lowPass.connect(context.destination);

      ttsAudioSourceNodeRef.current = source;
      ttsAudioHighShelfRef.current = highShelf;
      ttsAudioLowPassRef.current = lowPass;
    }
  }, []);

  useEffect(() => {
    setAiStatus(ui.systemReady);
  }, [ui.systemReady]);

  useEffect(() => {
    if (!selectedDestinationId || walkStages.length === 0) return;

    const stageIndexesToPreload = new Set([
      walkStageIndex,
      walkStageIndex + 1,
      walkStageIndex - 1,
    ]);
    stageIndexesToPreload.forEach(index => {
      const imageUrl = walkStages[index]?.image;
      if (!imageUrl) return;
      const img = new Image();
      img.decoding = "async";
      img.src = imageUrl;
    });
  }, [selectedDestinationId, walkStageIndex, walkStages]);

  useEffect(() => {
    if (walkStageIndex >= walkStages.length) {
      setWalkStageIndex(0);
    }
  }, [walkStageIndex, walkStages.length]);

  useEffect(() => {
    const getFullscreenElement = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    };
    const onFullscreenChange = () => {
      setIsFullscreen(getFullscreenElement() === containerRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener(
      "webkitfullscreenchange",
      onFullscreenChange as EventListener
    );
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        onFullscreenChange as EventListener
      );
    };
  }, []);

  useEffect(() => {
    const unlockSpeech = () => {
      void unlockAudio();
    };
    window.addEventListener("pointerdown", unlockSpeech, {
      once: true,
      passive: true,
      capture: true,
    });
    return () => window.removeEventListener("pointerdown", unlockSpeech, true);
  }, [unlockAudio]);

  useEffect(() => {
    if (!selectedDestinationId || isConversationMode) return;
    if (introNarratedDestinationIdRef.current === selectedDestinationId) return;
    introNarratedDestinationIdRef.current = selectedDestinationId;
    const destination = localizedDestinations.find(
      item => item.id === selectedDestinationId
    );
    if (!destination) {
      introNarratedDestinationIdRef.current = null;
      return;
    }
    const signal = getGuideSignal();
    const narrationSignal = getNarrationSignal();
    const runNarration = async () => {
      setLoading(true);
      setAiStatus(ui.guideThinking);
      setVirtualNarrative(destination.summary);
      try {
        const sampleCityNarrationHint =
          destination.id === "cape_town"
            ? "For Sample City, clearly explain this is a VR feature demo and that the same workflow will run for Zimbabwe destinations once their image data is uploaded. Mention location selection, hotspot movement, and narration/conversation audio."
            : "";
        const prompt = [
          "Provide a concise, visitor-friendly narration for this destination in 3-4 sentences.",
          `Response language: ${selectedLanguageLabel}.`,
          `Destination: ${destination.name}.`,
          `Summary: ${destination.summary}`,
          destination.locationHighlights?.length
            ? `Highlights: ${destination.locationHighlights.join("; ")}.`
            : "",
          sampleCityNarrationHint,
          `Use ${selectedLanguageLabel} only.`,
        ]
          .filter(Boolean)
          .join("\n");
        const { data } = await sendOnesaChatMessage({
          messages: [{ role: "user", content: prompt }],
          language: uiLanguage,
          sharing: "guide-text",
          signal,
        });
        if (signal.aborted) return;
        const reply = String(data?.reply ?? "").trim();
        const finalText = reply || destination.summary;
        const introStage =
          destination.walkStages[0] ?? destination.walkStages[walkStageIndex];
        setVirtualNarrative(finalText);
        const introFinished =
          !narrationSignal.aborted &&
          (await speakWithTts(finalText, false, true));
        if (
          !signal.aborted &&
          !narrationSignal.aborted &&
          introFinished &&
          introStage
        ) {
          const demoStartGuidance = buildPostIntroStartGuidance(
            uiLanguage,
            introStage
          );
          await speakWithTts(demoStartGuidance);
        }
      } catch {
        if (signal.aborted) return;
        const introStage =
          destination.walkStages[0] ?? destination.walkStages[walkStageIndex];
        const fallbackText = destination.summary;
        setVirtualNarrative(fallbackText);
        const introFinished =
          !narrationSignal.aborted &&
          (await speakWithTts(fallbackText, false, true));
        if (
          !signal.aborted &&
          !narrationSignal.aborted &&
          introFinished &&
          introStage
        ) {
          const demoStartGuidance = buildPostIntroStartGuidance(
            uiLanguage,
            introStage
          );
          await speakWithTts(demoStartGuidance);
        }
      } finally {
        if (!signal.aborted) {
          setAiStatus(ui.systemReady);
          setLoading(false);
        }
      }
    };
    void runNarration();
    return () => {
      introNarratedDestinationIdRef.current = null;
    };
  }, [
    localizedDestinations,
    ui.guideThinking,
    ui.systemReady,
    selectedLanguageLabel,
    isConversationMode,
    selectedDestinationId,
    uiLanguage,
  ]);

  // --- AUDIO & AI UTILITIES ---

  useEffect(() => {
    if (isConversationMode) return;
    const ctx = THREE.AudioContext.getContext() as unknown as {
      state?: string;
      resume?: () => Promise<void>;
    };
    if (ctx?.state === "suspended" && ctx.resume) {
      void ctx.resume().catch(() => undefined);
    }
  }, [isConversationMode]);

  const speakWithTts = async (
    text: string,
    force = false,
    waitForCompletion = false
  ): Promise<boolean> => {
    const isPersonal = text === visitorReplyRef.current;
    if (!text || (isPersonal && !isAiSharingAllowed("voice"))) return false;
    const signal = isPersonal
      ? aiSharingSignal("voice", getNarrationSignal())
      : getNarrationSignal();
    if (signal.aborted) return false;
    if (!force && !narrationEnabledRef.current) return false;
    let cloudFailureReason = "";

    const audio = ttsAudioRef.current;
    const cloudPlaybackActive = Boolean(
      audio &&
        !audio.paused &&
        audio.currentSrc &&
        !audio.currentSrc.startsWith("data:")
    );
    if (cloudTtsRequestInFlightRef.current || cloudPlaybackActive) {
      queuedCloudNarrationRef.current = text;
      return true;
    }

    const speakWithBrowserVoice = async () => {
      if (typeof window === "undefined" || !("speechSynthesis" in window))
        return false;
      try {
        if (ttsAudioRef.current) {
          ttsAudioRef.current.pause();
          ttsAudioRef.current.currentTime = 0;
          ttsAudioRef.current.removeAttribute("src");
          ttsAudioRef.current.load();
        }
        if (force) {
          await unlockAudio();
        }
        const synth = window.speechSynthesis;
        const voices = synth.getVoices();
        if (!voices.length) {
          await new Promise<void>(resolve => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timerId);
              synth.onvoiceschanged = prevHandler;
              resolve();
            };
            const prevHandler = synth.onvoiceschanged;
            synth.onvoiceschanged = () => finish();
            const timerId = window.setTimeout(() => finish(), 1200);
          });
        }

        const speakAttempt = async (useBestVoice: boolean) => {
          if (signal.aborted) return false;
          synth.resume();
          synth.cancel();
          setIsNarrationPlaying(false);

          const utterance = new SpeechSynthesisUtterance(text);
          utterance.volume = 0.82;
          utterance.rate = selectedVoiceGender === "male" ? 0.96 : 1.02;
          utterance.pitch = selectedVoiceGender === "male" ? 0.78 : 1.14;
          const safeLang = speechLanguageCode;
          utterance.lang = safeLang;

          const runtimeVoices = synth.getVoices();
          const localVoices = runtimeVoices.filter(v => v.localService);
          const pool = localVoices.length ? localVoices : runtimeVoices;
          const languagePrefix = safeLang.split("-")[0].toLowerCase();
          const genderPattern =
            selectedVoiceGender === "male"
              ? /(male|man|david|daniel|alex|fred|thomas|tom|michael|john|james|oliver|liam|andreas|hans|wolfgang)/i
              : /(female|woman|samantha|victoria|karen|zira|ava|susan|allison|amy|emma|olivia|sarah|sofia|anna|heidi)/i;
          const neutralQualityPattern =
            /google|natural|premium|enhanced|neural|compact|online/i;
          const languagePool = pool.filter(v =>
            v.lang.toLowerCase().startsWith(languagePrefix)
          );
          const searchPool = languagePool.length ? languagePool : pool;

          const preferred =
            (useBestVoice
              ? searchPool.find(v => genderPattern.test(v.name))
              : undefined) ??
            searchPool.find(v => genderPattern.test(v.name)) ??
            (useBestVoice
              ? searchPool.find(v => neutralQualityPattern.test(v.name))
              : undefined) ??
            searchPool.find(v => v.default) ??
            searchPool[0] ??
            pool.find(v => v.lang.toLowerCase().startsWith("en")) ??
            pool[0];

          if (preferred) {
            utterance.voice = preferred;
            utterance.lang = preferred.lang || safeLang;
          } else {
            utterance.lang = safeLang;
          }

          return await new Promise<boolean>(resolve => {
            let settled = false;
            let started = false;
            const finish = (ok: boolean) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timer);
              signal.removeEventListener("abort", abort);
              resolve(ok);
            };
            const abort = () => {
              synth.cancel();
              finish(false);
            };
            signal.addEventListener("abort", abort, { once: true });
            const timerMs = waitForCompletion
              ? Math.min(90000, Math.max(6000, text.length * 90))
              : 2300;
            const timer = window.setTimeout(() => {
              if (!waitForCompletion && synth.speaking) {
                finish(true);
                return;
              }
              if (waitForCompletion && started && !synth.speaking) {
                finish(true);
                return;
              }
              setIsNarrationPlaying(false);
              finish(false);
            }, timerMs);
            utterance.onstart = () => {
              if (signal.aborted) return finish(false);
              started = true;
              setIsNarrationPlaying(true);
              setAiStatus(ui.systemReady);
              if (!waitForCompletion) finish(true);
            };
            utterance.onend = () => {
              setIsNarrationPlaying(false);
              finish(true);
            };
            utterance.onerror = () => {
              setIsNarrationPlaying(false);
              finish(false);
            };
            try {
              synth.speak(utterance);
            } catch {
              setIsNarrationPlaying(false);
              finish(false);
            }
          });
        };

        if (signal.aborted) return false;
        let started = await speakAttempt(true);
        if (!started) started = await speakAttempt(false);
        return started;
      } catch (e) {
        console.error("TTS Error:", e);
        return false;
      }
    };

    const playCloudResponse = async (response: Response): Promise<boolean> => {
      if (!response.ok) {
        cloudFailureReason = await response.text().catch(() => "");
        return false;
      }
      if (!ttsAudioRef.current) return false;
      const headerMime = String(response.headers.get("content-type") ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const blob = await response.blob();
      if (signal.aborted || !ttsAudioRef.current) return false;
      const effectiveMime = String(blob.type || headerMime).toLowerCase();
      if (/audio\/l16|codec=pcm/.test(effectiveMime)) {
        cloudFailureReason = `Unsupported cloud audio format: ${effectiveMime || "unknown"}`;
        return false;
      }
      const playableBlob =
        !blob.type && headerMime ? blob.slice(0, blob.size, headerMime) : blob;
      const url = URL.createObjectURL(playableBlob);
      if (ttsAudioUrlRef.current) URL.revokeObjectURL(ttsAudioUrlRef.current);
      ttsAudioUrlRef.current = url;
      cancelBrowserSpeech();
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
      ttsAudioRef.current.src = url;
      ttsAudioRef.current.volume = 0.72;
      ttsAudioRef.current.playbackRate = 1;
      if ("preservesPitch" in ttsAudioRef.current) {
        (
          ttsAudioRef.current as HTMLAudioElement & { preservesPitch?: boolean }
        ).preservesPitch = true;
      }
      if ("webkitPreservesPitch" in (ttsAudioRef.current as any)) {
        (ttsAudioRef.current as any).webkitPreservesPitch = true;
      }
      await ensureCloudAudioNoiseFilter();
      if (signal.aborted || !ttsAudioRef.current) return false;
      setIsNarrationPlaying(true);
      try {
        await ttsAudioRef.current.play();
      } catch {
        setIsNarrationPlaying(false);
        throw new Error("Cloud audio playback failed");
      }
      setAiStatus(ui.systemReady);
      if (waitForCompletion) {
        const timeoutMs = Math.min(90000, Math.max(6000, text.length * 90));
        await new Promise<void>(resolve => {
          if (!ttsAudioRef.current) {
            resolve();
            return;
          }
          const audioEl = ttsAudioRef.current;
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timeoutId);
            signal.removeEventListener("abort", finish);
            audioEl.removeEventListener("ended", finish);
            audioEl.removeEventListener("error", finish);
            audioEl.removeEventListener("abort", finish);
            resolve();
          };
          signal.addEventListener("abort", finish, { once: true });
          const timeoutId = window.setTimeout(finish, timeoutMs);
          audioEl.addEventListener("ended", finish, { once: true });
          audioEl.addEventListener("error", finish, { once: true });
          audioEl.addEventListener("abort", finish, { once: true });
        });
      }
      return true;
    };

    const tryCloudTts = async (): Promise<boolean> => {
      // Prioritized by gender so "male/female" keeps working even if one voice is unavailable.
      const maleVoiceIds = [
        "ErXwobaYiN019PkySvjV",
        "pNInz6obpgDQGcFmaJgB",
        "VR6AewLTigWG4xSOukaG",
      ];
      const femaleVoiceIds = [
        "EXAVITQu4vr4xnSDxMaL",
        "MF3mGyEYCl7XYWbV9V6O",
        "XB0fDUnXU5powFXDhCwa",
      ];
      const voiceIdCandidates =
        selectedVoiceGender === "male" ? maleVoiceIds : femaleVoiceIds;

      const shouldTryNextVoice = (status: number, reason: string): boolean => {
        if (status === 400)
          return /voice|invalid|not\s*found|unsupported/i.test(reason);
        return false;
      };

      for (const selectedVoiceId of voiceIdCandidates) {
        if (signal.aborted) return false;
        try {
          setAiStatus(ui.requestingCloudNarration ?? ui.guideThinking);
          const speechRes = await fetch("/api/speech", {
            signal: experienceMediaSignal(signal),
            method: "POST",
            headers: { "Content-Type": "application/json", ...CSRF_HEADERS },
            body: JSON.stringify({
              action: "tts",
              text,
              voiceId: selectedVoiceId,
              language: uiLanguage,
            }),
          });
          if (await playCloudResponse(speechRes)) return true;
          const speechFailure = cloudFailureReason;
          if (!shouldTryNextVoice(speechRes.status, speechFailure)) {
            cloudFailureReason = speechFailure;
          }
        } catch {
          // continue to /api/tts fallback for the same voice
        }
        if (signal.aborted) return false;
        try {
          const ttsRes = await fetch("/api/tts", {
            signal: experienceMediaSignal(signal),
            method: "POST",
            headers: { "Content-Type": "application/json", ...CSRF_HEADERS },
            body: JSON.stringify({
              text,
              voiceId: selectedVoiceId,
              language: uiLanguage,
            }),
          });
          if (await playCloudResponse(ttsRes)) return true;
          const ttsFailure = cloudFailureReason;
          if (!shouldTryNextVoice(ttsRes.status, ttsFailure)) return false;
          if (!shouldTryNextVoice(ttsRes.status, ttsFailure)) {
            cloudFailureReason = ttsFailure;
          }
        } catch {
          // Transport outages are not voice-specific; use the browser fallback.
          return false;
        }
      }
      return false;
    };

    cloudTtsRequestInFlightRef.current = true;
    try {
      try {
        const cloudOk = await tryCloudTts();
        if (cloudOk) return true;
      } catch {
        // handled by browser fallback below
      }
      if (signal.aborted) return false;
      const quotaExceeded =
        /quota_exceeded|exceeds your quota|insufficient credits|credits remaining/i.test(
          cloudFailureReason
        );
      setAiStatus(quotaExceeded ? ui.cloudQuotaExceeded : ui.cloudFailed);
      const browserOk = await speakWithBrowserVoice();
      if (signal.aborted) return false;
      if (!browserOk) {
        setAiStatus(ui.browserBlocked);
        return false;
      }
      return true;
    } finally {
      if (!signal.aborted) {
        cloudTtsRequestInFlightRef.current = false;
        if (isTtsEnabled && !isConversationMode) {
          const activeAudio = ttsAudioRef.current;
          const cloudStillPlaying = Boolean(
            activeAudio &&
              !activeAudio.paused &&
              activeAudio.currentSrc &&
              !activeAudio.currentSrc.startsWith("data:")
          );
          if (!cloudStillPlaying) {
            const queued = queuedCloudNarrationRef.current;
            if (queued) {
              queuedCloudNarrationRef.current = null;
              void speakWithTts(queued, false);
            }
          }
        }
      }
    }
  };

  useEffect(() => {
    const audio = ttsAudioRef.current;
    if (!audio) return;
    const handleNarrationStarted = () => {
      setIsNarrationPlaying(true);
    };
    const handleNarrationStopped = () => {
      setIsNarrationPlaying(false);
    };
    const handleCloudNarrationEnd = () => {
      if (cloudTtsRequestInFlightRef.current) return;
      if (!isTtsEnabled || isConversationMode) return;
      const queued = queuedCloudNarrationRef.current;
      if (!queued) return;
      queuedCloudNarrationRef.current = null;
      void speakWithTts(queued, false);
    };
    audio.addEventListener("play", handleNarrationStarted);
    audio.addEventListener("playing", handleNarrationStarted);
    audio.addEventListener("ended", handleNarrationStopped);
    audio.addEventListener("error", handleNarrationStopped);
    audio.addEventListener("pause", handleNarrationStopped);
    audio.addEventListener("stalled", handleNarrationStopped);
    audio.addEventListener("abort", handleNarrationStopped);
    audio.addEventListener("ended", handleCloudNarrationEnd);
    audio.addEventListener("error", handleCloudNarrationEnd);
    audio.addEventListener("pause", handleCloudNarrationEnd);
    audio.addEventListener("stalled", handleCloudNarrationEnd);
    audio.addEventListener("abort", handleCloudNarrationEnd);
    return () => {
      audio.removeEventListener("play", handleNarrationStarted);
      audio.removeEventListener("playing", handleNarrationStarted);
      audio.removeEventListener("ended", handleNarrationStopped);
      audio.removeEventListener("error", handleNarrationStopped);
      audio.removeEventListener("pause", handleNarrationStopped);
      audio.removeEventListener("stalled", handleNarrationStopped);
      audio.removeEventListener("abort", handleNarrationStopped);
      audio.removeEventListener("ended", handleCloudNarrationEnd);
      audio.removeEventListener("error", handleCloudNarrationEnd);
      audio.removeEventListener("pause", handleCloudNarrationEnd);
      audio.removeEventListener("stalled", handleCloudNarrationEnd);
      audio.removeEventListener("abort", handleCloudNarrationEnd);
    };
  }, [isConversationMode, isTtsEnabled, speakWithTts]);

  const handleNarrationToggle = useCallback(() => {
    const forceStopConversationRecording = () => {
      if (!isRecordingRef.current) return;
      clearRecordingTurnTimer();
      try {
        mediaRecorder.current?.stop();
      } catch {
        recordingStream.current?.getTracks().forEach(track => track.stop());
        recordingStream.current = null;
      }
      isRecordingRef.current = false;
      setIsRecording(false);
    };

    if (isConversationMode) {
      isConversationModeRef.current = false;
      forceStopConversationRecording();
      setIsConversationMode(false);
      setIsTtsEnabled(false);
      setIsNarrationPlaying(false);
      return;
    }
    const nextEnabled = !isTtsEnabled;
    setIsTtsEnabled(nextEnabled);

    if (!nextEnabled) {
      cancelBrowserSpeech();
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
      }
      setIsNarrationPlaying(false);
      return;
    }

    if (!selectedDestinationId) {
      setAiStatus(ui.selectDestination);
      return;
    }
    // Narration must never activate the microphone path.
    isConversationModeRef.current = false;
    forceStopConversationRecording();
    setIsConversationMode(false);
    setIsSoundEnabled(false);

    const introText = buildNarrationButtonIntro(
      uiLanguage,
      currentDestination.name,
      currentDestination.summary
    );
    if (!introText) {
      setAiStatus(ui.narrationPending);
      return;
    }
    setVirtualNarrative(introText);
    void (async () => {
      await unlockAudio();
      void speakWithTts(introText, true);
    })();
  }, [
    clearRecordingTurnTimer,
    currentDestination.name,
    currentDestination.summary,
    isConversationMode,
    isTtsEnabled,
    setIsSoundEnabled,
    setIsConversationMode,
    selectedDestinationId,
    speakWithTts,
    uiLanguage,
    ui.narrationPending,
    ui.selectDestination,
    unlockAudio,
  ]);

  useEffect(() => {
    if (isTtsEnabled) return;
    cancelNarration();
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
    }
    cancelBrowserSpeech();
    setIsNarrationPlaying(false);
    queuedCloudNarrationRef.current = null;
    cloudTtsRequestInFlightRef.current = false;
  }, [isTtsEnabled, cancelNarration]);

  useEffect(() => {
    isConversationModeRef.current = isConversationMode;
  }, [isConversationMode]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  const extractTranscriptText = useCallback((payload: unknown): string => {
    if (!payload || typeof payload !== "object") return "";
    const source = payload as Record<string, unknown>;
    const candidates = [
      source.text,
      source.transcript,
      source.result,
      source.output,
      source.message,
      source.response,
      (source.data as Record<string, unknown> | undefined)?.text,
      (source.data as Record<string, unknown> | undefined)?.transcript,
      (source.data as Record<string, unknown> | undefined)?.result,
    ];
    for (const candidate of candidates) {
      const value = String(candidate ?? "").trim();
      if (value) return value;
    }
    return "";
  }, []);

  const transcribeWithGroq = useCallback(
    async (blob: Blob, signal: AbortSignal): Promise<string> => {
      const formData = new FormData();
      formData.append("file", blob, "audio.webm");
      formData.append("action", "stt");
      formData.append("provider", "groq");
      const res = await fetch("/api/speech", {
        method: "POST",
        headers: CSRF_HEADERS,
        body: formData,
        signal: experienceMediaSignal(aiSharingSignal("voice", signal)),
      });
      if (!res.ok) {
        const message = await res.text().catch(() => "");
        throw new Error(message || `Groq STT failed (${res.status})`);
      }
      const payload = await res.json().catch(() => ({}));
      return extractTranscriptText(payload);
    },
    [extractTranscriptText]
  );

  const transcribeWithWhisper = useCallback(
    async (blob: Blob, signal: AbortSignal): Promise<string> => {
      const res = await fetch("/api/whisper", {
        method: "POST",
        headers: CSRF_HEADERS,
        body: blob,
        signal: experienceMediaSignal(aiSharingSignal("voice", signal)),
      });
      if (!res.ok) {
        const message = await res.text().catch(() => "");
        throw new Error(message || `Whisper STT failed (${res.status})`);
      }
      const payload = await res.json().catch(() => ({}));
      return extractTranscriptText(payload);
    },
    [extractTranscriptText]
  );

  const transcribeWithBrowserSpeech = useCallback(
    async (guideSignal: AbortSignal): Promise<string> => {
      const signal = aiSharingSignal("voice", guideSignal);
      if (typeof window === "undefined") {
        throw new Error("Browser speech recognition unavailable");
      }
      const RecognitionCtor =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      if (!RecognitionCtor) {
        throw new Error("Browser speech recognition unsupported");
      }

      return await new Promise<string>((resolve, reject) => {
        signal.throwIfAborted();
        const recognition = new RecognitionCtor();
        recognition.lang = speechLanguageCode;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        let settled = false;
        const finish = (result?: string, error?: Error) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeoutId);
          signal.removeEventListener("abort", abort);
          if (result && result.trim()) {
            resolve(result.trim());
            return;
          }
          reject(error ?? new Error("No speech detected"));
        };

        const abort = () => {
          recognition.abort();
          finish(undefined, new Error("Canceled"));
        };
        signal.addEventListener("abort", abort, { once: true });
        const timeoutId = window.setTimeout(() => {
          try {
            recognition.stop();
          } catch {
            // no-op
          }
          finish(undefined, new Error("Browser speech recognition timed out"));
        }, 10000);

        recognition.onresult = (event: any) => {
          const transcript = String(
            event?.results?.[0]?.[0]?.transcript ?? ""
          ).trim();
          finish(transcript);
        };
        recognition.onerror = (event: any) => {
          finish(
            undefined,
            new Error(
              String(event?.error ?? "Browser speech recognition failed")
            )
          );
        };
        recognition.onnomatch = () => {
          finish(undefined, new Error("No matching speech recognized"));
        };
        recognition.onend = () => {
          finish(
            undefined,
            new Error("Browser speech recognition ended without text")
          );
        };

        try {
          recognition.start();
        } catch (error) {
          finish(
            undefined,
            error instanceof Error
              ? error
              : new Error("Unable to start browser speech recognition")
          );
        }
      });
    },
    [speechLanguageCode]
  );

  const processConversation = async (blob: Blob) => {
    if (!isAiSharingAllowed("voice")) return;
    const signal = aiSharingSignal("voice", getGuideSignal());
    if (signal.aborted) return;
    setLoading(true);
    setAiStatus(ui.transcribing);
    let capturedTranscript = "";
    try {
      // Prefer multipart Groq STT path used across modules, with Whisper-route fallback.
      let text = "";
      try {
        text = await transcribeWithGroq(blob, signal);
      } catch {
        if (signal.aborted) return;
        try {
          text = await transcribeWithWhisper(blob, signal);
        } catch {
          if (signal.aborted) return;
          setAiStatus(ui.whisperFallback);
          text = await transcribeWithBrowserSpeech(signal);
        }
      }
      if (signal.aborted || !isConversationModeRef.current) return;
      if (!text) {
        setConversationTranscript(
          ui.sttUnavailable ?? "Could not transcribe audio."
        );
        throw new Error("No speech detected");
      }
      capturedTranscript = text;
      setConversationTranscript(text);

      setAiStatus(ui.guideThinking);

      // 2. Send text to Onesa AI
      const { data } = await sendOnesaChatMessage({
        messages: [
          {
            role: "user",
            content: `Response language: ${selectedLanguageLabel}.\nUse ${selectedLanguageLabel} only.\n${text}`,
          },
        ],
        language: uiLanguage,
        sharing: "voice",
        signal,
      });

      if (signal.aborted || !isConversationModeRef.current) return;
      const reply = String(data?.reply ?? "").trim() || ui.guideThinking;
      visitorReplyRef.current = reply;
      setVirtualNarrative(reply);
      setConversationResponse(reply);
      await speakWithTts(reply, true);
      setAiStatus(ui.systemReady);
    } catch {
      if (signal.aborted || !isConversationModeRef.current) return;
      if (!capturedTranscript) {
        setConversationTranscript(
          ui.sttUnavailable ?? "Could not transcribe audio."
        );
      }
      setAiStatus(ui.whisperFallback);
      const fallbackPrompt = [
        "Speech transcription is temporarily unavailable. Provide a concise destination update.",
        `Response language: ${selectedLanguageLabel}.`,
        `Destination: ${currentDestination.name}.`,
        `Current stage: ${currentStage.title}.`,
        `Stage context: ${currentStage.caption}`,
        `Destination summary: ${currentDestination.summary}`,
        "Provide concise visitor guidance in 3-5 sentences.",
        `Use ${selectedLanguageLabel} only.`,
      ].join("\n");
      try {
        const { data } = await sendOnesaChatMessage({
          messages: [{ role: "user", content: fallbackPrompt }],
          language: uiLanguage,
          sharing: "voice",
          signal,
        });
        if (signal.aborted) return;
        const reply =
          String(data?.reply ?? "").trim() || currentDestination.summary;
        setVirtualNarrative(reply);
        setConversationResponse(reply);
        await speakWithTts(reply, true);
        setAiStatus(ui.onesaFallback);
      } catch {
        if (signal.aborted) return;
        const localFallback = String(
          currentDestination.summary || currentStage.caption || ""
        ).trim();
        setVirtualNarrative(localFallback);
        setConversationResponse(localFallback);
        await speakWithTts(localFallback, true);
        setAiStatus(ui.localGuidance);
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  };

  const buildClickGuidanceNarration = useCallback(() => {
    const hotspotLabels = (currentStage.hotspots ?? [])
      .map(hotspot => hotspot.label)
      .filter(Boolean);
    const poiLabels = (currentStage.pointsOfInterest ?? [])
      .map(poi => poi.label)
      .filter(Boolean);
    const hotspotText = hotspotLabels.length
      ? hotspotLabels.slice(0, 3).join(", ")
      : uiLanguage === "sn"
        ? "mhete dzegoridhe dzekufambira mberi"
        : "the glowing gold movement rings";
    const poiText = poiLabels.length
      ? poiLabels.slice(0, 2).join(", ")
      : uiLanguage === "sn"
        ? "mapoinzi ebhuruu"
        : "blue points of interest";

    if (uiLanguage === "sn") {
      return [
        `Uri pa ${currentStage.title} mu ${currentDestination.name}.`,
        `Tinya mhete dzegoridhe kuti ufambe ku ${hotspotText}.`,
        `Kuti uwane tsananguro yenzvimbo, tinya ${poiText}, wobva wadzvanya chiratidzo chefaira.`,
      ].join(" ");
    }

    return [
      `You are at ${currentStage.title} in ${currentDestination.name}.`,
      `Tap the glowing gold rings to move to ${hotspotText}.`,
      `For place details, tap ${poiText}, then tap the document icon.`,
    ].join(" ");
  }, [
    currentDestination.name,
    currentStage.hotspots,
    currentStage.pointsOfInterest,
    currentStage.title,
    uiLanguage,
  ]);

  const handleVrPointerMissed = useCallback(() => {
    if (!selectedDestinationId || isGlobeZoomTransitioning) return;
    if (isConversationMode || !isTtsEnabled) return;
    const now = Date.now();
    if (now - lastVrGuidanceAtRef.current < 2400) return;
    lastVrGuidanceAtRef.current = now;

    const guidance = buildClickGuidanceNarration();
    if (!guidance) return;
    void (async () => {
      await unlockAudio();
      await speakWithTts(guidance);
    })();
  }, [
    buildClickGuidanceNarration,
    isConversationMode,
    isGlobeZoomTransitioning,
    isTtsEnabled,
    selectedDestinationId,
    speakWithTts,
    unlockAudio,
  ]);

  const stopRecording = useCallback(() => {
    microphone.release();
    if (!isRecordingRef.current) return;
    clearRecordingTurnTimer();
    try {
      mediaRecorder.current?.stop();
    } catch {
      // no-op
    }
    isRecordingRef.current = false;
    setIsRecording(false);
  }, [clearRecordingTurnTimer, microphone]);

  const startRecording = useCallback(async () => {
    if (isRecordingRef.current || !isAiSharingAllowed("voice")) return;
    if (!isConversationModeRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setAiStatus(ui.micNotSupported);
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setAiStatus(ui.micNotSupported);
      isConversationModeRef.current = false;
      setIsConversationMode(false);
      setIsRecording(false);
      return;
    }
    try {
      const stream = await microphone.acquire({ audio: true });
      if (!stream) return;
      if (!isConversationModeRef.current || !pushToTalkHeldRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      recordingStream.current = stream;
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];
      mediaRecorder.current.ondataavailable = e =>
        audioChunks.current.push(e.data);
      mediaRecorder.current.onstop = () => {
        clearRecordingTurnTimer();
        stream.getTracks().forEach(track => track.stop());
        recordingStream.current = null;
        isRecordingRef.current = false;
        setIsRecording(false);
        const recordedBlob = new Blob(audioChunks.current, {
          type: mediaRecorder.current?.mimeType || "audio/webm",
        });
        if (!isConversationModeRef.current) return;
        void (async () => {
          await processConversation(recordedBlob);
        })();
      };
      mediaRecorder.current.start();
      clearRecordingTurnTimer();
      recordingTurnTimerRef.current = window.setTimeout(() => {
        if (!isConversationModeRef.current || !isRecordingRef.current) return;
        try {
          mediaRecorder.current?.stop();
        } catch {
          // no-op
        }
      }, CONVERSATION_TURN_MS);
      isRecordingRef.current = true;
      setIsRecording(true);
      setAiStatus(ui.listening);
    } catch {
      clearRecordingTurnTimer();
      isRecordingRef.current = false;
      setAiStatus(ui.micDenied);
      isConversationModeRef.current = false;
      setIsConversationMode(false);
      setIsRecording(false);
    }
  }, [
    clearRecordingTurnTimer,
    microphone,
    processConversation,
    ui.listening,
    ui.micDenied,
    ui.micNotSupported,
  ]);

  const rotateView = useCallback(
    (direction: "left" | "right" | "up" | "down") => {
      setAutoRotateEnabled(false);
      const controls = orbitControlsRef.current;
      if (controls) {
        controls.autoRotate = false;
      }
      if (rotationAnimFrameRef.current !== null) {
        window.cancelAnimationFrame(rotationAnimFrameRef.current);
        rotationAnimFrameRef.current = null;
      }
      const step = Math.PI / 14;
      const startAzimuth =
        typeof controls?.getAzimuthalAngle === "function"
          ? controls.getAzimuthalAngle()
          : 0;
      const startPolar =
        typeof controls?.getPolarAngle === "function"
          ? controls.getPolarAngle()
          : Math.PI / 2;
      const targetAzimuth =
        direction === "left"
          ? startAzimuth + step
          : direction === "right"
            ? startAzimuth - step
            : startAzimuth;
      const targetPolarUnclamped =
        direction === "up"
          ? startPolar - step
          : direction === "down"
            ? startPolar + step
            : startPolar;
      const targetPolar = THREE.MathUtils.clamp(
        targetPolarUnclamped,
        0.05,
        Math.PI - 0.05
      );
      const fallbackStartX = cameraRef.current?.rotation.x ?? 0;
      const fallbackStartY = cameraRef.current?.rotation.y ?? 0;
      const fallbackTargetX =
        direction === "up"
          ? fallbackStartX + step
          : direction === "down"
            ? fallbackStartX - step
            : fallbackStartX;
      const fallbackTargetY =
        direction === "left"
          ? fallbackStartY + step
          : direction === "right"
            ? fallbackStartY - step
            : fallbackStartY;
      const durationMs = 220;
      const startAt = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - startAt) / durationMs, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        if (
          typeof controls?.setAzimuthalAngle === "function" &&
          typeof controls?.setPolarAngle === "function"
        ) {
          const az = startAzimuth + (targetAzimuth - startAzimuth) * eased;
          const pol = startPolar + (targetPolar - startPolar) * eased;
          controls.setAzimuthalAngle(az);
          controls.setPolarAngle(pol);
        } else if (cameraRef.current) {
          const camera = cameraRef.current;
          camera.rotation.x =
            fallbackStartX + (fallbackTargetX - fallbackStartX) * eased;
          camera.rotation.y =
            fallbackStartY + (fallbackTargetY - fallbackStartY) * eased;
          camera.updateProjectionMatrix();
        }
        controls?.update?.();
        if (t < 1) {
          rotationAnimFrameRef.current = window.requestAnimationFrame(tick);
        } else {
          rotationAnimFrameRef.current = null;
        }
      };
      rotationAnimFrameRef.current = window.requestAnimationFrame(tick);
    },
    []
  );

  const zoomView = useCallback((direction: "in" | "out") => {
    const camera = cameraRef.current;
    if (!camera) return;
    camera.fov = THREE.MathUtils.clamp(
      camera.fov + (direction === "in" ? -6 : 6),
      28,
      100
    );
    camera.updateProjectionMatrix();
    orbitControlsRef.current?.update?.();
  }, []);

  const resetView = useCallback(() => {
    const controls = orbitControlsRef.current;
    if (controls?.reset) controls.reset();
    const camera = cameraRef.current;
    if (camera) {
      camera.position.set(0, 0, 0.1);
      camera.fov = 65;
      camera.updateProjectionMatrix();
    }
    controls?.update?.();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const applyFovDelta = (delta: number) => {
      const camera = cameraRef.current;
      if (!camera) return;
      camera.fov = THREE.MathUtils.clamp(camera.fov + delta, 28, 100);
      camera.updateProjectionMatrix();
      orbitControlsRef.current?.update?.();
    };

    const onWheel = (event: WheelEvent) => {
      if (!selectedDestinationId || isGlobeZoomTransitioning) return;
      event.preventDefault();
      const direction = Math.sign(event.deltaY || 0);
      if (direction !== 0) applyFovDelta(direction * 2.5);
    };

    const onGestureStart = (event: Event) => {
      if (!selectedDestinationId || isGlobeZoomTransitioning) return;
      event.preventDefault();
      const gestureEvent = event as Event & { scale?: number };
      pinchScaleRef.current = gestureEvent.scale ?? 1;
    };

    const onGestureChange = (event: Event) => {
      if (!selectedDestinationId || isGlobeZoomTransitioning) return;
      event.preventDefault();
      const gestureEvent = event as Event & { scale?: number };
      const currentScale = gestureEvent.scale ?? 1;
      const deltaScale = currentScale - pinchScaleRef.current;
      pinchScaleRef.current = currentScale;
      if (Math.abs(deltaScale) > 0.0005) {
        // Pinch-in/out mapped to FOV zoom for panorama readability.
        applyFovDelta(-deltaScale * 30);
      }
    };

    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener(
      "gesturestart",
      onGestureStart as EventListener,
      { passive: false }
    );
    container.addEventListener(
      "gesturechange",
      onGestureChange as EventListener,
      { passive: false }
    );

    return () => {
      container.removeEventListener("wheel", onWheel as EventListener);
      container.removeEventListener(
        "gesturestart",
        onGestureStart as EventListener
      );
      container.removeEventListener(
        "gesturechange",
        onGestureChange as EventListener
      );
    };
  }, [isGlobeZoomTransitioning, selectedDestinationId]);

  useEffect(() => {
    if (!isSoundEnabled) return;
    if (isConversationMode || isTtsEnabled) {
      setIsSoundEnabled(false);
    }
  }, [isConversationMode, isTtsEnabled, isSoundEnabled]);

  useEffect(() => {
    if (!isConversationMode || !isTtsEnabled) return;
    setIsTtsEnabled(false);
    setIsNarrationPlaying(false);
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
    }
    cancelBrowserSpeech();
  }, [isConversationMode, isTtsEnabled]);

  const handleConversationToggle = useCallback(async () => {
    if (!isConversationMode) {
      if (!isAiSharingAllowed("voice")) {
        voiceSharing.ask("conversation");
        return;
      }
      isConversationModeRef.current = true;
      setIsSoundEnabled(false);
      setIsTtsEnabled(false);
      setIsNarrationPlaying(false);
      queuedCloudNarrationRef.current = null;
      cloudTtsRequestInFlightRef.current = false;
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.currentTime = 0;
      }
      cancelBrowserSpeech();
      await unlockAudio();
      if (!isConversationModeRef.current) return;
      setIsConversationMode(true);
      setAiStatus(ui.holdToSpeakHint ?? ui.systemReady);
      return;
    }
    isConversationModeRef.current = false;
    stopRecording();
    setIsConversationMode(false);
    setAiStatus(ui.systemReady);
  }, [
    isConversationMode,
    stopRecording,
    ui.holdToSpeakHint,
    ui.systemReady,
    unlockAudio,
    voiceSharing.ask,
  ]);

  const handlePushToTalkStart = useCallback(() => {
    if (!isConversationMode || isRecordingRef.current) return;
    pushToTalkHeldRef.current = true;
    void startRecording();
  }, [isConversationMode, startRecording]);

  const handlePushToTalkEnd = useCallback(() => {
    pushToTalkHeldRef.current = false;
    if (!isConversationMode) return;
    stopRecording();
  }, [isConversationMode, stopRecording]);

  const handlePointOfInterestClick = useCallback(
    async (poiLabel: string, poiPosition: Point3D) => {
      poiNarrationRequest.current?.abort();
      poiNarrationRequest.current = new AbortController();
      const signal = AbortSignal.any([
        getGuideSignal(),
        poiNarrationRequest.current.signal,
      ]);
      const narrationSignal = getNarrationSignal();
      setAutoRotateEnabled(false);
      const camera = cameraRef.current;
      const controls = orbitControlsRef.current;
      if (camera) {
        const target = new THREE.Vector3(...poiPosition);
        animateCameraFocus({
          camera,
          controls,
          lookAt: target,
          durationMs: 620,
          targetFov: THREE.MathUtils.clamp(48, 35, 95),
        });
      }
      if (controls) controls.autoRotate = false;
      setAiStatus(`${ui.guideThinking} ${poiLabel}`);
      const localRichNarration = [
        `${currentDestination.name} - ${currentStage.title}.`,
        `${ui.pointOfInterest}: ${poiLabel}.`,
        currentStage.caption,
        currentDestination.summary,
        currentDestination.locationHighlights?.length
          ? `${ui.nearbyHighlights}: ${currentDestination.locationHighlights.join(", ")}.`
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      try {
        const prompt = [
          "You are Onesa AI local tourism guide.",
          `Response language: ${selectedLanguageLabel}.`,
          `Destination: ${currentDestination.name}.`,
          `Stage: ${currentStage.title}.`,
          `Point of interest clicked: ${poiLabel}.`,
          `Stage context: ${currentStage.caption}`,
          `Destination summary: ${currentDestination.summary}`,
          currentDestination.locationHighlights?.length
            ? `${ui.relatedHighlights}: ${currentDestination.locationHighlights.join("; ")}.`
            : "",
          "Provide 4-6 short sentences describing why this exact point matters, what visitors should notice, and one practical tip.",
          `Use ${selectedLanguageLabel} only.`,
        ]
          .filter(Boolean)
          .join("\n");
        const { data } = await sendOnesaChatMessage({
          messages: [{ role: "user", content: prompt }],
          language: uiLanguage,
          sharing: "guide-text",
          signal,
        });
        if (signal.aborted) return;
        const enrichedNarration =
          String(data?.reply ?? "").trim() || localRichNarration;
        setVirtualNarrative(enrichedNarration);
        setAiStatus(`${ui.systemReady}: ${poiLabel}`);
        if (!narrationSignal.aborted && !isConversationMode) {
          await speakWithTts(enrichedNarration);
        }
      } catch {
        if (signal.aborted) return;
        setVirtualNarrative(localRichNarration);
        setAiStatus(`${ui.systemReady}: ${poiLabel}`);
        if (!narrationSignal.aborted && !isConversationMode) {
          await speakWithTts(localRichNarration);
        }
      }
    },
    [
      currentDestination.locationHighlights,
      currentDestination.name,
      currentDestination.summary,
      currentStage.caption,
      currentStage.title,
      selectedLanguageLabel,
      isConversationMode,
      setAutoRotateEnabled,
      ui.guideThinking,
      ui.nearbyHighlights,
      ui.pointOfInterest,
      ui.relatedHighlights,
      ui.systemReady,
      uiLanguage,
    ]
  );

  const handleLandmarkClick = useCallback(
    async (landmarkPosition: Point3D) => {
      const camera = cameraRef.current;
      const controls = orbitControlsRef.current;
      if (camera) {
        animateCameraFocus({
          camera,
          controls,
          lookAt: new THREE.Vector3(...landmarkPosition),
          durationMs: 760,
          targetFov: 42,
        });
      }
      if (controls) controls.autoRotate = false;
      setAutoRotateEnabled(false);
      setShowStageInfo(true);

      const narration = [
        `${currentDestination.name} - ${currentStage.title}.`,
        "Interactive landmark selected.",
        "Camera focus moved closer to give you contextual detail.",
        currentStage.caption,
      ].join(" ");
      setVirtualNarrative(narration);

      if (!isConversationMode) {
        await speakWithTts(narration);
      }
    },
    [
      currentDestination.name,
      currentStage.caption,
      currentStage.title,
      isConversationMode,
      speakWithTts,
    ]
  );

  const handlePointOfInterestInfoClick = useCallback(
    async (poiId: string, poiLabel: string) => {
      poiInformationRequest.current?.abort();
      poiInformationRequest.current = new AbortController();
      const signal = AbortSignal.any([
        getGuideSignal(),
        poiInformationRequest.current.signal,
      ]);
      setHiddenPoiInfoIconIds(prev => {
        if (prev.has(poiId)) return prev;
        const next = new Set(prev);
        next.add(poiId);
        return next;
      });
      setShowPoiInfo(true);
      setPoiInfoTitle(`${currentDestination.name} - ${poiLabel}`);
      setPoiInfoLoading(true);
      const fallbackInfo = [
        `${ui.pointOfInterest}: ${poiLabel}.`,
        currentStage.caption,
        currentDestination.summary,
        currentDestination.locationHighlights?.length
          ? `${ui.relatedHighlights}: ${currentDestination.locationHighlights.join(", ")}.`
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      try {
        const prompt = [
          "You are Onesa AI tourism guide.",
          `Response language: ${selectedLanguageLabel}.`,
          `Destination: ${currentDestination.name}.`,
          `Stage: ${currentStage.title}.`,
          `Point of interest: ${poiLabel}.`,
          `Stage context: ${currentStage.caption}`,
          `Destination summary: ${currentDestination.summary}`,
          "Provide detailed POI information in 4-6 concise sentences: what this spot is, why it matters, what to notice, and one visitor tip.",
          `Use ${selectedLanguageLabel} only.`,
        ].join("\n");
        const { data } = await sendOnesaChatMessage({
          messages: [{ role: "user", content: prompt }],
          language: uiLanguage,
          sharing: "guide-text",
          signal,
        });
        if (signal.aborted) return;
        const info = String(data?.reply ?? "").trim() || fallbackInfo;
        setPoiInfoText(info);
      } catch {
        if (signal.aborted) return;
        setPoiInfoText(fallbackInfo);
      } finally {
        if (!signal.aborted) setPoiInfoLoading(false);
      }
    },
    [
      currentDestination.locationHighlights,
      currentDestination.name,
      currentDestination.summary,
      currentStage.caption,
      currentStage.title,
      selectedLanguageLabel,
      ui.pointOfInterest,
      ui.relatedHighlights,
      uiLanguage,
    ]
  );

  useEffect(() => {
    queuedCloudNarrationRef.current = null;
    cloudTtsRequestInFlightRef.current = false;
    ttsAudioRef.current?.pause();
    cancelBrowserSpeech();
    setIsNarrationPlaying(false);
    setLoading(false);
    setShowPoiInfo(false);
    setShowStageInfo(false);
  }, [experienceContext, selectedVoiceGender]);

  useEffect(() => {
    return () => {
      isConversationModeRef.current = false;
      cancelBrowserSpeech();
      if (globeTransitionTimerRef.current !== null) {
        window.clearTimeout(globeTransitionTimerRef.current);
        globeTransitionTimerRef.current = null;
      }
      if (rotationAnimFrameRef.current !== null) {
        window.cancelAnimationFrame(rotationAnimFrameRef.current);
        rotationAnimFrameRef.current = null;
      }
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
      }
      if (ttsAudioUrlRef.current) {
        URL.revokeObjectURL(ttsAudioUrlRef.current);
        ttsAudioUrlRef.current = null;
      }
      if (ttsAudioContextRef.current) {
        void ttsAudioContextRef.current.close().catch(() => undefined);
        ttsAudioContextRef.current = null;
      }
      ttsAudioSourceNodeRef.current = null;
      ttsAudioHighShelfRef.current = null;
      ttsAudioLowPassRef.current = null;
      clearRecordingTurnTimer();
      isRecordingRef.current = false;
      queuedCloudNarrationRef.current = null;
      cloudTtsRequestInFlightRef.current = false;
      try {
        mediaRecorder.current?.stop();
      } catch {
        // no-op
      }
      recordingStream.current?.getTracks().forEach(track => track.stop());
      recordingStream.current = null;
    };
  }, [clearRecordingTurnTimer]);

  const toggleFullscreen = async () => {
    setFullscreenError("");
    if (!containerRef.current) return;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const container = containerRef.current as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const fullscreenElement =
      doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    if (fullscreenElement === containerRef.current) {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
      return;
    }
    if (container.requestFullscreen) {
      await container.requestFullscreen();
    } else if (container.webkitRequestFullscreen) {
      await container.webkitRequestFullscreen();
    }
  };

  return (
    <Layout>
      <p role="status" aria-live="polite" className="sr-only">
        {loading ? ui.guideThinking : aiStatus}
      </p>
      <audio ref={ttsAudioRef} preload="auto" style={{ display: "none" }} />
      {/* Page shell */}
      <section className="document-section bg-slate-950 relative overflow-hidden">
        <div className="container relative z-10 px-6 mx-auto">
          <Link href="/travel" className={backToTourismButtonClass}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            {backToTourismLabel}
          </Link>
          <div className="content-panel mb-6 p-5 md:p-6">
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-zim-gold">
              {t("tourism.vr.seo.badge", { defaultValue: "Onesa AI Travel" })}
            </p>
            <h1 className="page-title mt-3">
              {t("tourism.vr.seo.title", {
                defaultValue: "360° VR Demo",
              })}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/75 md:text-base">
              {t("tourism.vr.seo.description", {
                defaultValue:
                  "Explore the Sample City panoramic demo with scene controls and optional narration. This is a demonstration, not a Zimbabwe destination tour.",
              })}
            </p>
          </div>
          {/* Main two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* NARRATION SIDEBAR */}
            <div className="lg:col-span-3 rounded-[1.5rem] border border-white/10 bg-white/[0.02] p-5 space-y-4 flex flex-col">
              {/* Destination selector */}
              <div>
                <select
                  id="vr-destination"
                  aria-label={ui.selectDestination}
                  className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-zim-gold/60"
                  value={selectedDestinationId}
                  onChange={event => {
                    const nextId = event.target.value;
                    if (nextId) {
                      isConversationModeRef.current = false;
                      stopViewportMusic();
                      stopRecording();
                      setIsConversationMode(false);
                      setConversationTranscript("");
                      setConversationResponse("");
                      setIsTtsEnabled(false);
                      setIsNarrationPlaying(false);
                      if (ttsAudioRef.current) {
                        ttsAudioRef.current.pause();
                        ttsAudioRef.current.currentTime = 0;
                      }
                      cancelBrowserSpeech();
                    }
                    if (!selectedDestinationId && nextId) {
                      setIsGlobeZoomTransitioning(true);
                      if (globeTransitionTimerRef.current !== null) {
                        window.clearTimeout(globeTransitionTimerRef.current);
                      }
                      globeTransitionTimerRef.current = window.setTimeout(
                        () => {
                          setIsGlobeZoomTransitioning(false);
                          globeTransitionTimerRef.current = null;
                        },
                        2200
                      );
                    }
                    setSelectedDestinationId(nextId);
                    setWalkStageIndex(0);
                    // On city selection: music off, ambient on.
                    setIsSoundEnabled(Boolean(nextId));
                  }}
                >
                  <option value="" disabled>
                    {ui.selectDestination}
                  </option>
                  {localizedDestinations.map(destination => (
                    <option key={destination.id} value={destination.id}>
                      {destination.name}
                    </option>
                  ))}
                </select>
              </div>

              {!isTtsEnabled && !isConversationMode ? null : (
                <div className="mt-2 border-t border-white/10 pt-3">
                  <p className="text-[10px] uppercase tracking-widest font-black text-zim-gold mb-1">
                    {isConversationMode
                      ? ui.conversation
                      : selectedDestinationId
                        ? ui.narration
                        : ui.selectLocation}
                  </p>
                  {!selectedDestinationId ? null : isConversationMode ? (
                    <div className="space-y-2">
                      <p className="text-sm text-white/75 leading-relaxed">
                        <span className="font-black">
                          {ui.sttText ?? "STT"}:
                        </span>{" "}
                        {conversationTranscript || "..."}
                      </p>
                      <p className="text-sm text-white/75 leading-relaxed">
                        <span className="font-black">
                          {ui.response ?? "Response"}:
                        </span>{" "}
                        {conversationResponse || "..."}
                      </p>
                    </div>
                  ) : sidebarNarrationLines.length > 0 ? (
                    <div className="space-y-1.5">
                      {sidebarNarrationLines.map((line, index) => (
                        <p
                          key={`${line}-${index}`}
                          className="text-sm text-white/75 leading-relaxed"
                        >
                          {line.includes(":") ? (
                            <>
                              <span className="font-black">
                                {line.split(":")[0]}:
                              </span>{" "}
                              {line.split(":").slice(1).join(":").trim()}
                            </>
                          ) : (
                            line
                          )}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-white/70 leading-relaxed">
                      {ui.narrationPending}
                    </p>
                  )}
                </div>
              )}
              <p className="m-0 mt-auto text-[11px] text-white/70 leading-relaxed">
                {ui.conversation}{" "}
                {isConversationMode
                  ? ui.conversationEnabled
                  : ui.conversationDisabled}
                . {ui.ambient} {isSoundEnabled ? ui.ambientOn : ui.ambientOff}.
              </p>
            </div>

            {/* MAIN VIEWPORT */}
            <div className="lg:col-span-9 rounded-[1.5rem] border border-white/10 bg-white/[0.02] p-6 !pb-2 space-y-5 flex flex-col">
              {/* 360 viewport */}
              <div
                ref={containerRef}
                className="rounded-2xl border border-white/15 overflow-hidden bg-black h-[500px] md:h-[600px] relative group"
              >
                {!selectedDestinationId || isGlobeZoomTransitioning ? (
                  <div
                    className={`h-full w-full transition-transform duration-[2200ms] ease-in ${
                      isGlobeZoomTransitioning ? "scale-[3.2]" : "scale-100"
                    }`}
                  >
                    <ZimbabweInteractiveGlobeLoader
                      zoomToHarare={isGlobeZoomTransitioning}
                      musicEnabled={!selectedDestinationId}
                    />
                  </div>
                ) : (
                  <VirtualExperienceCanvas
                    uiLanguage={uiLanguage}
                    stage={currentStage}
                    currentStageIndex={walkStageIndex}
                    stageOrder={stageOrder}
                    hiddenPoiInfoIconIds={hiddenPoiInfoIconIds}
                    ambientAudioEnabled={
                      !isConversationMode &&
                      isSoundEnabled &&
                      !isNarrationPlaying
                    }
                    narrationButtonLabel={ui.vrStartNarration}
                    conversationButtonLabel={ui.vrStartConversation}
                    narrationActive={isTtsEnabled}
                    conversationActive={isConversationMode}
                    autoRotateEnabled={autoRotateEnabled}
                    onPreviewReady={setIsPreviewReady}
                    cameraRef={cameraRef}
                    orbitControlsRef={orbitControlsRef}
                    onNavigate={(id: string) => {
                      const nextIndex = walkStages.findIndex(
                        stage => stage.id === id
                      );
                      if (nextIndex >= 0) setWalkStageIndex(nextIndex);
                    }}
                    onNavigatePrevious={() => {
                      setWalkStageIndex(current => Math.max(0, current - 1));
                    }}
                    onPointOfInterestClick={handlePointOfInterestClick}
                    onPointOfInterestInfoClick={handlePointOfInterestInfoClick}
                    onToggleNarration={handleNarrationToggle}
                    onToggleConversation={
                      // The sharing notice cannot be seen in a headset.
                      voiceSharing.allowed
                        ? () => void handleConversationToggle()
                        : undefined
                    }
                    onLandmarkClick={position => {
                      void handleLandmarkClick(position);
                    }}
                    onPointerMissed={handleVrPointerMissed}
                  />
                )}

                {/* Fullscreen Toggle */}
                <div className="absolute z-40 top-4 right-4 sm:top-6 sm:right-6 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
                  <Button
                    onClick={() =>
                      void toggleFullscreen().catch(() =>
                        setFullscreenError(ui.fullscreenUnavailable)
                      )
                    }
                    variant="outline"
                    className="h-11 w-11 p-0 sm:w-auto sm:px-3 rounded-full border-white/20 bg-black/40 text-white flex items-center gap-1.5"
                    aria-label={
                      isFullscreen ? ui.exitFullscreen : ui.enterFullscreen
                    }
                  >
                    <span className="hidden sm:inline text-[9px] font-black uppercase tracking-widest">
                      {isFullscreen ? ui.minimize : ui.fullscreen}
                    </span>
                    {isFullscreen ? (
                      <Minimize className="h-4 w-4" />
                    ) : (
                      <Maximize className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                {/* HUD controls (available in normal + fullscreen) */}
                {selectedDestinationId ? (
                  <>
                    <div
                      className="absolute z-30 top-4 left-4 right-20 sm:top-6 sm:left-6 sm:right-auto pointer-events-auto flex flex-wrap items-center gap-2"
                      onPointerDown={event => event.stopPropagation()}
                    >
                      <Button
                        type="button"
                        onClick={() => zoomView("in")}
                        variant="outline"
                        className="h-11 w-11 p-0 rounded-full border-white/20 bg-black/50 text-white"
                        disabled={!isPreviewReady}
                        aria-label={ui.zoomIn}
                      >
                        <ZoomIn className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        onClick={() => zoomView("out")}
                        variant="outline"
                        className="h-11 w-11 p-0 rounded-full border-white/20 bg-black/50 text-white"
                        disabled={!isPreviewReady}
                        aria-label={ui.zoomOut}
                      >
                        <ZoomOut className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        onClick={resetView}
                        variant="outline"
                        className="h-11 w-11 p-0 rounded-full border-white/20 bg-black/50 text-white"
                        disabled={!isPreviewReady}
                        aria-label={ui.resetView}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setAutoRotateEnabled(prev => !prev)}
                        variant="outline"
                        className={`h-11 px-3 rounded-full border text-[9px] font-black uppercase tracking-widest ${
                          autoRotateEnabled
                            ? "bg-zim-gold text-zim-black border-zim-gold"
                            : "border-white/20 bg-black/50 text-white"
                        }`}
                        disabled={!isPreviewReady}
                        aria-label={ui.toggleAutoRotate}
                        aria-pressed={autoRotateEnabled}
                      >
                        {autoRotateEnabled ? ui.autoOn : ui.autoOff}
                      </Button>
                      <Button
                        type="button"
                        ref={stageInfoButtonRef}
                        onClick={() => setShowStageInfo(true)}
                        variant="outline"
                        className="h-11 w-11 p-0 rounded-full border-white/20 bg-black/50 text-white"
                        aria-label={ui.showPlaceInformation}
                      >
                        <CircleHelp className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="absolute z-30 inset-x-0 bottom-4 flex flex-col items-center gap-2 pointer-events-none">
                      <div
                        className="pointer-events-auto rounded-2xl border border-zim-gold/40 bg-black/55 px-3 py-3 shadow-[0_0_30px_rgba(212,175,55,0.25)]"
                        onPointerDown={event => event.stopPropagation()}
                      >
                        <div className="grid grid-cols-3 gap-1 items-center">
                          <span />
                          <Button
                            type="button"
                            onClick={() => rotateView("up")}
                            className="h-11 w-11 p-0 rounded-full bg-white/10 hover:bg-white/20 text-white"
                            disabled={!isPreviewReady}
                            aria-label={ui.lookUp}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <span />
                          <Button
                            type="button"
                            onClick={() => rotateView("left")}
                            className="h-11 w-11 p-0 rounded-full bg-white/10 hover:bg-white/20 text-white"
                            disabled={!isPreviewReady}
                            aria-label={ui.lookLeft}
                          >
                            <ArrowLeft className="h-4 w-4" />
                          </Button>
                          <span className="h-11 w-11" />
                          <Button
                            type="button"
                            onClick={() => rotateView("right")}
                            className="h-11 w-11 p-0 rounded-full bg-white/10 hover:bg-white/20 text-white"
                            disabled={!isPreviewReady}
                            aria-label={ui.lookRight}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                          <span />
                          <Button
                            type="button"
                            onClick={() => rotateView("down")}
                            className="h-11 w-11 p-0 rounded-full bg-white/10 hover:bg-white/20 text-white"
                            disabled={!isPreviewReady}
                            aria-label={ui.lookDown}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                          <span />
                        </div>
                      </div>
                      <p className="text-[9px] uppercase tracking-widest font-black  pointer-events-none">
                        {ui.walkthrough} {walkStageIndex + 1}/
                        {walkStages.length}
                      </p>
                    </div>
                  </>
                ) : null}

                <Dialog.Root
                  open={showStageInfo && Boolean(selectedDestinationId)}
                  onOpenChange={setShowStageInfo}
                >
                  <Dialog.Content
                    onCloseAutoFocus={event => {
                      event.preventDefault();
                      stageInfoButtonRef.current?.focus();
                    }}
                    className="absolute inset-0 z-[120] flex items-center justify-center bg-black/65 p-4"
                  >
                    <div className="w-full max-w-lg max-h-full overflow-y-auto rounded-2xl border border-white/30 bg-white/[0.08] backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.45)] p-5">
                      <div className="flex items-center justify-between gap-2">
                        <Dialog.Title className="text-sm font-black uppercase tracking-widest text-zim-gold">
                          {currentDestination.name} - {currentStage.title}
                        </Dialog.Title>
                        <Button
                          onClick={() => setShowStageInfo(false)}
                          variant="outline"
                          className="min-h-11 px-4 rounded-full border-white/20 text-white bg-black/40"
                        >
                          {ui.close}
                        </Button>
                      </div>
                      <Dialog.Description className="text-sm mt-3 leading-relaxed">
                        {currentStage.caption}
                      </Dialog.Description>
                      <p className="text-sm  mt-2 leading-relaxed">
                        {currentDestination.summary}
                      </p>
                      {currentDestination.locationHighlights?.length ? (
                        <div className="mt-3">
                          <p className="text-[10px] uppercase tracking-widest font-black text-zim-gold mb-1">
                            {ui.highlights}
                          </p>
                          <div className="space-y-1">
                            {currentDestination.locationHighlights.map(item => (
                              <p
                                key={item}
                                className="text-xs  leading-relaxed"
                              >
                                - {item}
                              </p>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </Dialog.Content>
                </Dialog.Root>

                <Dialog.Root
                  open={showPoiInfo && Boolean(selectedDestinationId)}
                  onOpenChange={setShowPoiInfo}
                >
                  <Dialog.Content
                    aria-describedby="vr-poi-description"
                    onCloseAutoFocus={event => {
                      event.preventDefault();
                      stageInfoButtonRef.current?.focus();
                    }}
                    className="absolute inset-0 z-[130] flex items-center justify-center bg-black/65 p-4"
                  >
                    <div className="w-full max-w-lg max-h-full overflow-y-auto rounded-2xl border border-white/30 bg-white/[0.08] backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.45)] p-5">
                      <div className="flex items-center justify-between gap-2">
                        <Dialog.Title className="text-sm font-black uppercase tracking-widest text-zim-gold">
                          {poiInfoTitle}
                        </Dialog.Title>
                        <Button
                          type="button"
                          onClick={() => setShowPoiInfo(false)}
                          variant="outline"
                          className="min-h-11 px-4 rounded-full border-white/20 text-white bg-black/40"
                        >
                          {ui.close}
                        </Button>
                      </div>
                      <Dialog.Description id="vr-poi-description" asChild>
                        {poiInfoLoading ? (
                          <p className="text-sm  mt-3 leading-relaxed">
                            {ui.loadingPoi}
                          </p>
                        ) : (
                          <p className="text-sm  mt-3 leading-relaxed">
                            {poiInfoText}
                          </p>
                        )}
                      </Dialog.Description>
                    </div>
                  </Dialog.Content>
                </Dialog.Root>
              </div>

              {fullscreenError ? (
                <p role="status" className="text-sm text-zim-gold">
                  {fullscreenError}
                </p>
              ) : null}
              {selectedDestinationId ? (
                <nav
                  aria-label={ui.walkthrough}
                  className="flex items-center justify-between gap-3"
                >
                  <Button
                    type="button"
                    variant="outline"
                    disabled={walkStageIndex === 0}
                    onClick={() => setWalkStageIndex(index => index - 1)}
                    className="min-h-11 border-white/20 text-white"
                    aria-label={ui.previousStage}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span className="ml-2 hidden sm:inline">
                      {ui.previousStage}
                    </span>
                  </Button>
                  <span
                    role="status"
                    className="text-xs text-center text-white/75"
                  >
                    {ui.stageLabel} {walkStageIndex + 1}/{walkStages.length}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={walkStageIndex >= walkStages.length - 1}
                    onClick={() => setWalkStageIndex(index => index + 1)}
                    className="min-h-11 border-white/20 text-white"
                    aria-label={ui.nextStage}
                  >
                    <span className="mr-2 hidden sm:inline">
                      {ui.nextStage}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </nav>
              ) : null}
              {/* CONTROL PANEL (AR-style structure) */}
              <div className="space-y-3">
                <div className="rounded-xl border border-zim-gold/20 bg-zim-gold/5 p-3 mt-2">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="h-2.5 w-2.5 text-zim-gold" />
                      <p className="text-[9px] uppercase tracking-widest font-black text-zim-gold">
                        {ui.currentContext}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        onClick={handleConversationToggle}
                        variant="outline"
                        aria-pressed={isConversationMode}
                        className={`min-h-11 px-3 font-black uppercase tracking-widest text-[10px] leading-none rounded-full whitespace-nowrap shrink-0 border ${
                          isConversationMode
                            ? "bg-zim-gold text-zim-black border-zim-gold hover:bg-white"
                            : "border-white/20 text-white hover:bg-white hover:text-zim-black"
                        }`}
                      >
                        <MessageSquare className="h-3 w-3 mr-1" />
                        {isConversationMode
                          ? ui.conversationOn
                          : ui.conversationOff}
                      </Button>
                      {isConversationMode ? (
                        <Button
                          type="button"
                          onPointerDown={handlePushToTalkStart}
                          onPointerUp={handlePushToTalkEnd}
                          onPointerCancel={handlePushToTalkEnd}
                          onPointerLeave={handlePushToTalkEnd}
                          onKeyDown={event => {
                            if (event.key !== " " && event.key !== "Enter")
                              return;
                            event.preventDefault();
                            handlePushToTalkStart();
                          }}
                          onKeyUp={event => {
                            if (event.key !== " " && event.key !== "Enter")
                              return;
                            event.preventDefault();
                            handlePushToTalkEnd();
                          }}
                          variant="outline"
                          aria-label={
                            isRecording ? ui.releaseToSend : ui.pushToTalk
                          }
                          className={`min-h-11 px-3 font-black uppercase tracking-widest text-[10px] leading-none rounded-full whitespace-nowrap border ${
                            isRecording
                              ? "bg-zim-gold text-zim-black border-zim-gold"
                              : "border-white/20 text-white hover:bg-white hover:text-zim-black"
                          }`}
                        >
                          {isRecording ? ui.releaseToSend : ui.pushToTalk}
                        </Button>
                      ) : null}
                      <Button
                        onClick={() => {
                          if (!selectedDestinationId) return;
                          if (
                            isConversationMode ||
                            isTtsEnabled ||
                            isNarrationPlaying
                          ) {
                            setIsSoundEnabled(false);
                            return;
                          }
                          setIsSoundEnabled(prev => !prev);
                        }}
                        variant="outline"
                        className="min-h-11 px-3 border-white/20 text-white hover:bg-white hover:text-zim-black font-black uppercase tracking-widest text-[10px] leading-none rounded-full whitespace-nowrap"
                        aria-label={
                          isSoundEnabled
                            ? ui.muteAmbientSound
                            : ui.enableAmbientSound
                        }
                        disabled={!selectedDestinationId}
                      >
                        {isSoundEnabled ? (
                          <Volume2 className="h-3 w-3 mr-1" />
                        ) : (
                          <VolumeX className="h-3 w-3 mr-1" />
                        )}
                        {isSoundEnabled
                          ? ui.ambientOnBadge
                          : ui.ambientOffBadge}
                      </Button>
                      <Button
                        type="button"
                        onClick={handleNarrationToggle}
                        variant="outline"
                        disabled={isConversationMode}
                        className={`min-h-11 px-3 font-black uppercase tracking-widest text-[10px] leading-none rounded-full whitespace-nowrap border ${
                          isTtsEnabled
                            ? "bg-zim-gold text-zim-black border-zim-gold hover:bg-white"
                            : "border-white/20 text-white hover:bg-white hover:text-zim-black"
                        }`}
                        aria-label={isTtsEnabled ? ui.disableTts : ui.enableTts}
                      >
                        {isTtsEnabled ? ui.narrationOn : ui.narrationOff}
                      </Button>
                      {isTtsEnabled ? (
                        <div className="min-h-11 px-3 border border-white/20 text-white rounded-full flex items-center gap-2">
                          <span className="text-[8px] font-black uppercase tracking-widest text-white">
                            {ui.voice}
                          </span>
                          <select
                            id="vr-voice-gender-inline"
                            aria-label={ui.voice}
                            value={selectedVoiceGender}
                            onChange={event => {
                              const nextGender = event.target.value as
                                | "male"
                                | "female";
                              setSelectedVoiceGender(nextGender);
                              if (!isTtsEnabled || isConversationMode) return;
                              const replayText = String(
                                virtualNarrative ||
                                  currentStage.caption ||
                                  currentDestination.summary ||
                                  ""
                              ).trim();
                              if (!replayText) return;
                              void (async () => {
                                await unlockAudio();
                                await speakWithTts(replayText, true);
                              })();
                            }}
                            className="bg-transparent text-[8px] font-black uppercase tracking-widest text-zim-gold focus:outline-none"
                          >
                            <option
                              className="text-zim-gold bg-slate-950"
                              value="male"
                            >
                              {ui.male}
                            </option>
                            <option
                              className="text-zim-gold bg-slate-950"
                              value="female"
                            >
                              {ui.female}
                            </option>
                          </select>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {voiceSharing.noticeShown ? (
                    <AiSharingNotice
                      kind="voice"
                      ref={voiceSharing.noticeRef}
                      className="mt-3 scroll-my-24"
                      onAllow={() => {
                        if (voiceSharing.takeWaitingAction())
                          void handleConversationToggle();
                      }}
                    />
                  ) : null}
                  <div className="mt-2 border-t border-white/15" />
                  {selectedDestinationId ? (
                    <>
                      <h2 className="!text-lg font-black text-white leading-tight mt-2">
                        {currentDestination.name}
                      </h2>
                      <p className="text-[11px]  mt-1 leading-snug">
                        {currentStage.caption}
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
