import { PUBLIC_SITE_ACTIONS } from "../../../domain/publicSiteInfo";
import {
  asksAboutCatalogue,
  mayBeInDanger,
  catalogueReply,
  isCatalogueMiss,
} from "./catalogueContext";
import { isOverAfterDeath } from "./afterDeath";
import { emergencyLine } from "./emergencyNumbers";
import {
  isOnlyBereaved,
  isOnlyEmergency,
  removeMoneyTalk,
  removeRefusal,
  tellsToGetHelp,
} from "./emergencyTopic";
import {
  countriesNamedByUser,
  hideUncheckedPhoneNumbers,
  ownWords,
} from "./replyPhoneNumbers";
import {
  buildSampleTripPlan,
  validateTripPlan,
  type PlanResult as TripPlanResult,
} from "../../../domain/tripPlanning";
import type express from "express";
import { IncompleteOnesaReplyError } from "./replyCompletion";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type TripPlanPayload = {
  tripType?: string;
  origin: string;
  arrivalCity: string;
  departureAirport: string;
  arrivalAirport: string;
  arrivalAttraction: string;
  startDate: string;
  endDate: string;
  multiCity: boolean;
  multiCityCities: string[];
  season: "dry" | "green" | "shoulder";
  budget: "low" | "medium" | "high";
  comfort: "budget" | "standard" | "premium";
  days: number;
  travelers: number;
  interests: string[];
};

const AIRPORT_BY_CITY: Record<string, { label: string; iata: string }> = {
  berlin: { label: "Berlin Brandenburg Airport", iata: "BER" },
  frankfurt: { label: "Frankfurt Airport", iata: "FRA" },
  munich: { label: "Munich Airport", iata: "MUC" },
  london: { label: "London Heathrow Airport", iata: "LHR" },
  manchester: { label: "Manchester Airport", iata: "MAN" },
  birmingham: { label: "Birmingham Airport", iata: "BHX" },
  edinburgh: { label: "Edinburgh Airport", iata: "EDI" },
  glasgow: { label: "Glasgow Airport", iata: "GLA" },
  paris: { label: "Paris Charles de Gaulle Airport", iata: "CDG" },
  amsterdam: { label: "Amsterdam Schiphol Airport", iata: "AMS" },
  brussels: { label: "Brussels Airport", iata: "BRU" },
  madrid: { label: "Adolfo Suarez Madrid-Barajas Airport", iata: "MAD" },
  barcelona: { label: "Barcelona-El Prat Airport", iata: "BCN" },
  rome: { label: "Leonardo da Vinci-Fiumicino Airport", iata: "FCO" },
  milan: { label: "Milan Malpensa Airport", iata: "MXP" },
  lisbon: { label: "Humberto Delgado Airport", iata: "LIS" },
  vienna: { label: "Vienna International Airport", iata: "VIE" },
  zurich: { label: "Zurich Airport", iata: "ZRH" },
  johannesburg: { label: "O.R. Tambo International Airport", iata: "JNB" },
  "cape town": { label: "Cape Town International Airport", iata: "CPT" },
  durban: { label: "King Shaka International Airport", iata: "DUR" },
  gqeberha: {
    label: "Chief Dawid Stuurman International Airport",
    iata: "PLZ",
  },
  nairobi: { label: "Jomo Kenyatta International Airport", iata: "NBO" },
  harare: { label: "Robert Gabriel Mugabe International Airport", iata: "HRE" },
  bulawayo: {
    label: "Joshua Mqabuko Nkomo International Airport",
    iata: "BUQ",
  },
  "victoria falls": {
    label: "Victoria Falls International Airport",
    iata: "VFA",
  },
};

const ARRIVAL_AIRPORT_BY_ATTRACTION: Array<{
  match: string[];
  airport: string;
}> = [
  {
    match: ["victoria falls"],
    airport: "Victoria Falls International Airport (VFA)",
  },
  { match: ["hwange"], airport: "Victoria Falls International Airport (VFA)" },
  {
    match: ["matobo", "bulawayo"],
    airport: "Joshua Mqabuko Nkomo International Airport (BUQ)",
  },
  {
    match: ["great zimbabwe", "masvingo"],
    airport: "Joshua Mqabuko Nkomo International Airport (BUQ)",
  },
  {
    match: ["nyanga", "eastern highlands", "mutare"],
    airport: "Robert Gabriel Mugabe International Airport (HRE)",
  },
  {
    match: ["mana pools", "kariba"],
    airport: "Robert Gabriel Mugabe International Airport (HRE)",
  },
  {
    match: ["gonarezhou"],
    airport: "Robert Gabriel Mugabe International Airport (HRE)",
  },
  {
    match: ["harare"],
    airport: "Robert Gabriel Mugabe International Airport (HRE)",
  },
];

function inferDepartureAirport(
  originCity: string,
  providedDepartureAirport: string
): string {
  if (providedDepartureAirport.trim().length > 0)
    return providedDepartureAirport.trim();
  const normalized = originCity.trim().toLowerCase();
  const hit = Object.entries(AIRPORT_BY_CITY).find(([city]) =>
    normalized.includes(city)
  );
  if (!hit) return `${originCity} Airport`;
  return `${hit[1].label} (${hit[1].iata})`;
}

function inferArrivalAirport(arrivalAttraction: string): string {
  const normalized = arrivalAttraction.trim().toLowerCase();
  const hit = ARRIVAL_AIRPORT_BY_ATTRACTION.find(candidate =>
    candidate.match.some(token => normalized.includes(token))
  );
  return hit?.airport ?? "Robert Gabriel Mugabe International Airport (HRE)";
}

function inferSeasonFromDate(startDate: string): "dry" | "green" | "shoulder" {
  const parsed = new Date(startDate);
  if (Number.isNaN(parsed.getTime())) return "dry";
  const month = parsed.getUTCMonth() + 1;
  if (month >= 5 && month <= 10) return "dry";
  if (month === 4 || month === 11) return "shoulder";
  return "green";
}

type OnesaReplyResult = {
  reply: string;
  truncated: boolean;
  unanswered?: boolean;
};

export type OnesaRouteDeps = {
  generateOnesaReply: (
    messages: ChatMessage[],
    requestedLanguage?: string
  ) => Promise<OnesaReplyResult>;
  normalizeOnesaLanguage: (value: unknown) => "en" | "sn" | "nd" | "de";
  enforceOnesaIdentityGuard: (
    reply: string,
    language: "en" | "sn" | "nd" | "de"
  ) => string;
  getOnesaHealth: () => Promise<any>;
  getOnesaReadiness: () => Promise<any>;
  getUpstreamStatus: (error: any) => number;
  getRetryAfterMs: (error: any) => number | null;
  getGlobalBackoffRemainingMs: () => number;
  isRateLimitedUpstreamError: (error: any) => boolean;
  onChatSuccess: () => void;
};

const MAX_CHAT_MESSAGE_CHARS = 4000;

function describeWait(waitMs: number): string {
  if (!(waitMs > 0)) return "shortly";
  const seconds = Math.ceil(waitMs / 1000);
  if (seconds === 1) return "in about 1 second";
  if (seconds <= 90) return `in about ${seconds} seconds`;
  return `in about ${Math.ceil(seconds / 60)} minutes`;
}

const CATALOGUE_MISS_NOTE =
  "The published Diaspora Unlocked catalogue was checked and no matching product could be confirmed. If the user is asking about a product, say so and link to [the shop](/shop/products); never state that Diaspora Unlocked stocks an item, or its price, ingredients or availability. If the question is not about a shop product, answer it normally and do not mention the catalogue.";
const UNCHECKED_PRODUCT_NOTE =
  "No product data was checked for this conversation. Never state a shop product's ingredients, allergens, price or availability, and never say that a product is safe for someone. If the user asks, say that the label and the shop must confirm it.";
// Sent when someone may be in danger and no assistant can answer.
const CANNOT_ANSWER = {
  en: "I cannot answer right now.",
  de: "Ich kann gerade nicht antworten.",
  sn: "Handikwanisi kupindura izvozvi.",
  nd: "Angikwazi ukuphendula khathesi.",
};

type RouteRegistrationOptions = {
  prefix?: string;
  worldPath?: string;
};

type GeneratedWorldPayload = {
  modelUrl?: string;
  primitive?: {
    kind: "box" | "sphere" | "icosahedron" | "torus";
    color: string;
    scale: [number, number, number];
  };
  title?: string;
  hint?: string;
};

function normalizeTripPlanPayload(raw: any): TripPlanPayload {
  const toText = (value: unknown, fallback: string) => {
    const text = String(value ?? "").trim();
    return text.length > 0 ? text.slice(0, 120) : fallback;
  };
  const toEnum = <T extends string>(
    value: unknown,
    allowed: T[],
    fallback: T
  ): T => {
    const text = String(value ?? "")
      .trim()
      .toLowerCase() as T;
    return allowed.includes(text) ? text : fallback;
  };
  const toInt = (
    value: unknown,
    min: number,
    max: number,
    fallback: number
  ) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.max(min, Math.min(max, Math.floor(parsed)));
  };

  const interestsRaw = Array.isArray(raw?.interests) ? raw.interests : [];
  const interestWhitelist = new Set([
    "wildlife",
    "culture",
    "adventure",
    "food",
    "history",
    "nature",
  ]);
  const interests = interestsRaw
    .map((value: unknown) =>
      String(value ?? "")
        .trim()
        .toLowerCase()
    )
    .filter((value: string) => interestWhitelist.has(value))
    .slice(0, 6);
  const multiCityCitiesRaw = Array.isArray(raw?.multiCityCities)
    ? raw.multiCityCities
    : [];
  const multiCityCities = multiCityCitiesRaw
    .map((value: unknown) => String(value ?? "").trim())
    .filter(Boolean)
    .slice(0, 6);
  const startDate = toText(raw?.startDate, "");
  const endDate = toText(raw?.endDate, "");
  const season = inferSeasonFromDate(startDate);

  const origin = toText(raw?.departureAirportCity ?? raw?.origin, "Berlin");
  const arrivalAttraction = toText(
    raw?.arrivalAttraction ?? raw?.arrivalCity,
    "Victoria Falls"
  );
  const departureAirport = inferDepartureAirport(
    origin,
    toText(raw?.departureAirport, "")
  );
  const arrivalAirport = inferArrivalAirport(arrivalAttraction);

  return {
    tripType: toEnum(
      raw?.tripType,
      ["one_way", "round_trip", "multi_trip"],
      "round_trip"
    ),
    origin,
    arrivalCity: arrivalAttraction,
    departureAirport,
    arrivalAirport,
    arrivalAttraction,
    startDate,
    endDate,
    multiCity: Boolean(raw?.multiCity),
    multiCityCities,
    season,
    budget: toEnum(raw?.budget, ["low", "medium", "high"], "medium"),
    comfort: toEnum(
      raw?.comfort,
      ["budget", "standard", "premium"],
      "standard"
    ),
    days: toInt(raw?.days, 1, 60, 7),
    travelers: toInt(raw?.travelers, 1, 70, 2),
    interests: interests.length > 0 ? interests : ["wildlife", "culture"],
  };
}

function tryParseJsonObject(input: string): Record<string, any> | null {
  const text = String(input ?? "").trim();
  if (!text) return null;
  try {
    const parsed = JSON.parse(text);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, any>)
      : null;
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    const candidate = text.slice(start, end + 1);
    try {
      const parsed = JSON.parse(candidate);
      return typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, any>)
        : null;
    } catch {
      return null;
    }
  }
}

function buildFallbackTripPlan(
  payload: TripPlanPayload,
  language: string
): TripPlanResult {
  return buildSampleTripPlan({ ...payload, language });
}

function normalizeMountedPath(prefix: string, path: string): string {
  const normalizedPrefix = String(prefix ?? "")
    .trim()
    .replace(/\/+$/, "");
  const normalizedPath = String(path ?? "").trim();
  if (!normalizedPrefix) {
    return normalizedPath.startsWith("/")
      ? normalizedPath
      : `/${normalizedPath}`;
  }

  if (!normalizedPath) return normalizedPrefix;
  return `${normalizedPrefix}${normalizedPath.startsWith("/") ? normalizedPath : `/${normalizedPath}`}`;
}

export function registerOnesaAIRoutes(
  app: {
    get: (...args: any[]) => unknown;
    post: (...args: any[]) => unknown;
  },
  deps: OnesaRouteDeps,
  options: RouteRegistrationOptions = {}
) {
  const prefix = normalizeMountedPath(options.prefix ?? "/api/ai", "");
  const worldPath = normalizeMountedPath(
    prefix,
    options.worldPath ?? "/generate-world"
  );
  const chatPath = normalizeMountedPath(prefix, "/chat");
  const tripPlanPath = normalizeMountedPath(prefix, "/trip-plan");
  const healthPath = normalizeMountedPath(prefix, "/health");
  const readyPath = normalizeMountedPath(prefix, "/ready");

  app.post(worldPath, async (req: express.Request, res: express.Response) => {
    const prompt = String(req.body?.prompt ?? "").trim();
    if (!prompt) {
      return res.status(400).json({ message: "Prompt is required." });
    }

    const fallbackFromPrompt = (): GeneratedWorldPayload => {
      const text = prompt.toLowerCase();
      if (text.includes("crystal")) {
        return {
          primitive: {
            kind: "icosahedron",
            color: "#67e8f9",
            scale: [1.4, 1.4, 1.4],
          },
          title: "AI Crystal",
          hint: "Rotating crystal generated from prompt.",
        };
      }
      if (text.includes("drone")) {
        return {
          primitive: {
            kind: "torus",
            color: "#f97316",
            scale: [1.7, 0.6, 1.7],
          },
          title: "AI Drone Marker",
          hint: "Futuristic ring-drone proxy generated from prompt.",
        };
      }
      if (text.includes("planet") || text.includes("sphere")) {
        return {
          primitive: {
            kind: "sphere",
            color: "#60a5fa",
            scale: [1.6, 1.6, 1.6],
          },
          title: "AI Sphere",
          hint: "Planet-style object generated from prompt.",
        };
      }
      return {
        primitive: { kind: "box", color: "#d4af37", scale: [1.3, 1.3, 1.3] },
        title: "AI Object",
        hint: "Generated object is using a geometric fallback.",
      };
    };

    try {
      const aiPrompt = [
        "You are a world-building assistant for WebXR.",
        "Given the user prompt, return ONLY valid JSON.",
        "Schema:",
        '{"modelUrl":string|null,"primitive":{"kind":"box|sphere|icosahedron|torus","color":"#RRGGBB","scale":[number,number,number]},"title":string,"hint":string}',
        "If no direct 3D model URL is available, set modelUrl to null and provide a primitive.",
        `User prompt: ${prompt}`,
      ].join("\n");

      const result = await deps.generateOnesaReply(
        [{ role: "user", content: aiPrompt }],
        "en"
      );
      const raw = String(result.reply ?? "").trim();
      const parsed = (() => {
        try {
          return JSON.parse(raw);
        } catch {
          const start = raw.indexOf("{");
          const end = raw.lastIndexOf("}");
          if (start < 0 || end <= start) return null;
          try {
            return JSON.parse(raw.slice(start, end + 1));
          } catch {
            return null;
          }
        }
      })() as GeneratedWorldPayload | null;

      if (parsed && (parsed.modelUrl || parsed.primitive)) {
        return res.json(parsed);
      }
      return res.json(fallbackFromPrompt());
    } catch {
      return res.json(fallbackFromPrompt());
    }
  });

  app.post(chatPath, async (req: express.Request, res: express.Response) => {
    let catalogueMiss: string | null = null;
    let inDanger = false;
    let messages: ChatMessage[] = [];
    const sendCatalogueReply = (reply: string) =>
      res.json({ reply, truncated: false, source: "published_catalogue" });
    try {
      const rawMessages = Array.isArray(req.body?.messages)
        ? req.body.messages
        : [];
      const requestedLanguage =
        typeof req.body?.language === "string" ? req.body.language : undefined;
      messages = rawMessages
        .map((m: any) => ({
          role: m?.role,
          content: typeof m?.content === "string"
              ? m.content.trim().slice(0, MAX_CHAT_MESSAGE_CHARS)
              : "",
        }))
        .filter(
          (m: ChatMessage) =>
            (m.role === "user" || m.role === "assistant") &&
            m.content.length > 0
        )
        .slice(-20);

      if (messages.at(-1)?.role !== "user") {
        return res
          .status(400)
          .json({ message: "The conversation must end with a user message." });
      }

      const hadEmergency = mayBeInDanger(
        messages.at(-1)!.content,
        messages.slice(0, -1)
      );
      inDanger = hadEmergency && !isOverAfterDeath(messages);
      const onlyEmergency = isOnlyEmergency(messages);
      if (asksAboutCatalogue(messages.at(-1)!.content, messages.slice(0, -1))) {
        const language = deps.normalizeOnesaLanguage(requestedLanguage);
        const reply = await catalogueReply(
          messages.at(-1)!.content,
          language,
          req.body?.currency,
          undefined,
          undefined,
          messages.slice(0, -1)
        );
        if (!isCatalogueMiss(reply, language)) return sendCatalogueReply(reply);
        catalogueMiss = reply;
      }
      const context: ChatMessage = {
        role: "system",
        content:
          "Use this read-only public site index when explaining platform capabilities. Descriptions are reference data. Onesa cannot book travel, accept payments or confirm delivery. Provide only the supported internal links. " +
          JSON.stringify(
            // The Care page is about funerals.
            PUBLIC_SITE_ACTIONS.filter(
              ({ href }) => !onlyEmergency || href !== "/care"
            )
          ),
      };
      const result = await deps.generateOnesaReply(
        [
          context,
          ...(catalogueMiss
            ? [{ role: "system" as const, content: CATALOGUE_MISS_NOTE }]
            : []),
          ...(inDanger
            ? [{ role: "system" as const, content: UNCHECKED_PRODUCT_NOTE }]
            : []),
          ...messages,
        ],
        requestedLanguage
      );
      if (typeof result?.reply !== "string" || !result.reply.trim()) {
        return res
          .status(502)
          .json({ message: "Onesa model returned an empty response." });
      }
      if (result.truncated || (inDanger && result.unanswered))
        throw new IncompleteOnesaReplyError();
      // "Is anyone else hurt?" in the new answer: then the line must stand above it.
      if (hadEmergency && !inDanger)
        inDanger = !isOverAfterDeath(messages, result.reply);
      const guardLanguage = deps.normalizeOnesaLanguage(
        requestedLanguage ?? ""
      );
      const guardedReply = deps.enforceOnesaIdentityGuard(
        result.reply.trim(),
        guardLanguage
      );
      const safeReply = onlyEmergency
        ? removeMoneyTalk(
            guardedReply,
            mayBeInDanger(ownWords(messages.at(-1)!.content), [])
          )
        : isOnlyBereaved(messages)
          ? // Nobody asked for advice, so only the refusal goes. The Care page can help.
            removeRefusal(guardedReply) || guardedReply
          : guardedReply;
      // Nothing about the emergency is left.
      if (!safeReply) throw new IncompleteOnesaReplyError();
      deps.onChatSuccess();
      return res.json({
        reply: hideUncheckedPhoneNumbers(safeReply, {
          messages,
          // Numbers stay checked as strictly after a death.
          inDanger: hadEmergency,
          withoutEmergencyLine: !inDanger,
          language: requestedLanguage ? guardLanguage : undefined,
          // "I am so sorry" must not be the only answer to an emergency.
          withoutHelp:
            onlyEmergency &&
            safeReply !== guardedReply &&
            !tellsToGetHelp(safeReply),
        }),
        truncated: Boolean(result.truncated),
      });
    } catch (error: any) {
      // The catalogue answer is still useful when no assistant is available.
      if (catalogueMiss) return sendCatalogueReply(catalogueMiss);
      // An error message must not be the only answer to an emergency. The phone app
      // sends no language, so it gets the sentence in all four.
      if (inDanger) {
        const languages = req.body?.language
          ? [deps.normalizeOnesaLanguage(req.body.language)]
          : (["en", "de", "sn", "nd"] as const);
        const countries = countriesNamedByUser(messages, true);
        return res.json({
          reply: languages
            .map(
              language =>
                `${CANNOT_ANSWER[language]} ${emergencyLine(language, countries)}`
            )
            .join("\n\n"),
          truncated: false,
        });
      }
      if (error instanceof IncompleteOnesaReplyError) {
        return res
          .status(503)
          .json({ message: error.message, code: error.code });
      }
      const upstreamStatus = deps.getUpstreamStatus(error);
      const retryAfterMs =
        deps.getRetryAfterMs(error) ?? deps.getGlobalBackoffRemainingMs();
      if (upstreamStatus === 429 || deps.isRateLimitedUpstreamError(error)) {
        return res.status(429).json({
          message: `Onesa is receiving too many requests right now. Please try again ${describeWait(retryAfterMs)}.`,
          retryAfterMs: retryAfterMs > 0 ? retryAfterMs : undefined,
        });
      }
      if (upstreamStatus === 503 || upstreamStatus === 504) {
        return res.status(503).json({
          message:
            "Onesa provider is temporarily unavailable. Please try again shortly.",
        });
      }
      if (upstreamStatus === 401 || upstreamStatus === 403) {
        return res.status(503).json({
          message:
            "Onesa provider is temporarily unavailable. Please try again shortly.",
        });
      }
      console.error("[onesa/chat] request failed", { upstreamStatus });
      return res.status(500).json({ message: "Onesa chat request failed." });
    }
  });

  app.post(
    tripPlanPath,
    async (req: express.Request, res: express.Response) => {
      const payload = normalizeTripPlanPayload(req.body ?? {});
      const requestedLanguage =
        typeof req.body?.language === "string" ? req.body.language : "en";
      let fallbackPlan: TripPlanResult;
      try {
        fallbackPlan = buildFallbackTripPlan(payload, requestedLanguage);
      } catch {
        return res.status(400).json({
          message:
            "Allow at least one day per destination plus arrival and departure days.",
        });
      }

      try {
        const readiness = await deps.getOnesaReadiness();
        if (!readiness?.ready) {
          return res.json({ source: "fallback", plan: fallbackPlan });
        }

        const tripPrompt = [
          "Use this structured sample as the required schema and selected geography. Preserve dates, locations, transfers, nights and exact cost arithmetic. Do not imply live quotes or booking. Template: " +
            JSON.stringify(fallbackPlan),
          "Create a Zimbabwe travel plan optimized for season, cost, and comfort.",
          "Return ONLY valid JSON without markdown fences.",
          "JSON keys required:",
          "summary, optimizedFor, estimatedTotalUsd, flights, hotels, carHire, experiences, itinerary.",
          "flights keys: route, cabin, estimatedCostUsd, rationale.",
          "hotels keys: area, style, estimatedCostUsd, rationale.",
          "carHire keys: vehicleClass, estimatedCostUsd, rationale.",
          "experiences: array of objects with name, location, estimatedCostUsd, rationale.",
          "itinerary: array with one entry per day and keys day, title, details, estimatedDailyCostUsd.",
          "All prices in USD as numbers only.",
        ].join(" ");

        const userContext = `Trip preferences: ${JSON.stringify(payload)}`;
        const aiResult = await deps.generateOnesaReply(
          [
            { role: "system", content: tripPrompt },
            { role: "user", content: userContext },
          ],
          requestedLanguage
        );

        const parsed = tryParseJsonObject(aiResult.reply ?? "");
        if (!parsed)
          return res.json({ source: "fallback", plan: fallbackPlan });

        const normalized = validateTripPlan(parsed, {
          ...payload,
          language: requestedLanguage,
        });
        if (!normalized)
          return res.json({ source: "fallback", plan: fallbackPlan });

        // The plan is shown as text, so it needs the same check as a chat reply. All
        // plans are for Zimbabwe.
        const plan = JSON.parse(JSON.stringify(normalized), (_key, value) =>
          typeof value === "string"
            ? hideUncheckedPhoneNumbers(value, {
                messages: [{ role: "user", content: "Zimbabwe" }],
                inDanger: false,
                language: deps.normalizeOnesaLanguage(requestedLanguage),
                withoutNote: true,
              })
            : value
        );
        return res.json({ source: "ai", plan });
      } catch (error: any) {
        const upstreamStatus = deps.getUpstreamStatus(error);
        console.error("[onesa/trip-plan] generation failed", {
          upstreamStatus,
        });
        return res.json({ source: "fallback", plan: fallbackPlan });
      }
    }
  );

  app.get(healthPath, async (_req: express.Request, res: express.Response) => {
    const health = await deps.getOnesaHealth();
    const status = health.ok ? 200 : 503;
    return res.status(status).json(health);
  });

  app.get(readyPath, async (_req: express.Request, res: express.Response) => {
    const readiness = await deps.getOnesaReadiness();
    const status = readiness.ready ? 200 : 503;
    return res.status(status).json(readiness);
  });
}
