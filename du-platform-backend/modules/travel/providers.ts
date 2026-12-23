import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { z } from "../../domain/validation";
import {
  travelLocations,
  validateTravel,
  isTravelNationality,
  travelQuoteSchema,
  type TravelCriteria,
  type TravelQuote,
  type TravelResults,
} from "../../domain/travel";
import { resolveJwtSecret } from "../../utils/jwtSecret";

const endpoints = {
  "Kiwi.com": "https://mcp.kiwi.com",
  Pilot: "https://mcp.pilotplans.com/mcp",
} as const;
const maxSupplierRows = 100;
// Hotel searches need a city; an airport name would return only airport hotels
// or nothing at all.
const hotelAreas: Record<string, string> = {
  LGW: "London",
  CDG: "Paris",
  FCO: "Rome",
  MXP: "Milan",
  ARN: "Stockholm",
  JFK: "New York",
  IAD: "Washington DC",
  ORD: "Chicago",
  DFW: "Dallas",
};
export class TravelProviderError extends Error {
  constructor(
    public code:
      | "TRAVEL_PROVIDER_UNAVAILABLE"
      | "TRAVEL_PROVIDER_INVALID"
      | "TRAVEL_BUSY"
      | "TRAVEL_INVALID"
      | "TRAVEL_OFFER_EXPIRED"
  ) {
    super(code);
  }
}
/** `retryAfterMs` is set when the same search may succeed if sent again. */
class SupplierFailure extends TravelProviderError {
  constructor(
    public reason: string,
    public retryAfterMs?: number,
    public attempts = 2
  ) {
    super("TRAVEL_PROVIDER_UNAVAILABLE");
  }
}
const temporaryStatuses = [408, 425, 429, 500, 502, 503, 504];
const retryDelayMs = 400;
// Kiwi.com answers more than half of the requests from Render with "Something
// went wrong." within a fraction of a second. The same search then often works.
// Eight quick attempts still failed for 1 of 13 live searches. Twelve that are
// further apart need under 15 seconds of pauses, inside the 25-second limit.
const supplierErrorAttempts = { "Kiwi.com": 12, Pilot: 2 } as const;
const maxBackoffMs = 1500;
const maxRetryDelayMs = 3000;
function retryDelay(response: Response) {
  const seconds = Number(response.headers.get("Retry-After") ?? "");
  return Number.isFinite(seconds) && seconds > 0
    ? seconds * 1000
    : retryDelayMs;
}
/** The supplier's own message, without the values the visitor searched for. */
function supplierMessage(error: unknown, args: object) {
  if (typeof error !== "string") return "";
  let text = error;
  for (const value of Object.values(args))
    if (typeof value === "string" && value.length > 2)
      text = text.replaceAll(value, "[search]");
  text = text
    .replace(/[^\x20-\x7e]+/g, " ")
    .replace(/\d{1,4}[-/]\d{1,2}[-/]\d{1,4}/g, "[date]")
    .trim()
    .slice(0, 200);
  return text && `: ${text}`;
}
function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    if (signal.aborted) return resolve();
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener("abort", finish, { once: true });
  });
}
function networkReason(error: any) {
  const code = error?.cause?.code ?? error?.code;
  return typeof code === "string" && /^[A-Z_0-9]{1,40}$/.test(code)
    ? `network ${code}`
    : "network error";
}
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.entries(value)
      .filter(([, value]) => value !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(",")}}`;
  return JSON.stringify(value) ?? "null";
}
function signature(quote: Omit<TravelQuote, "signature">) {
  return createHmac("sha256", resolveJwtSecret())
    .update("du-travel-quote-v1\n" + canonical(quote))
    .digest("hex");
}
export function verifyTravelQuote(value: unknown): value is TravelQuote {
  const parsed = travelQuoteSchema.safeParse(value);
  if (!parsed.success) return false;
  const { signature: received, ...quote } = parsed.data;
  return timingSafeEqual(
    Buffer.from(signature(quote), "hex"),
    Buffer.from(received, "hex")
  );
}
const text = z.string().max(12000);
const amount = z.number().finite().nonnegative().max(10000000);
const count = z.number().int().nonnegative().max(100);
const rawLeg = z.object({
  route: z.array(z.string()).min(2).max(12),
  departureTime: text,
  arrivalTime: text,
  durationSeconds: z.number().int().nonnegative(),
  stops: count,
  cabinClass: text.nullish(),
  segments: z
    .array(
      z.object({
        carrierName: text.nullish(),
        carrier: text.nullish(),
        flightNumber: text.nullish(),
      })
    )
    .max(12),
});
const flight = z.object({
  id: text.min(1),
  price: amount,
  bookingUrl: text,
  outbound: rawLeg,
  inbound: rawLeg.nullish(),
  baggage: z
    .object({
      personalItem: count.nullish(),
      cabinBag: count.nullish(),
      checkedBag: count.nullish(),
    })
    .nullish(),
});
const hotel = z.object({
  id: text.min(1),
  name: z.string().min(1).max(250),
  price: amount,
  currency: z.string(),
  url: text,
  address: z.string().max(500).nullish(),
  country: z.string().nullish(),
  rating: z.number().min(0).max(10).nullish(),
  reviewCount: z.number().int().nonnegative().max(10000000).nullish(),
});
function parseProviderJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
  }
}

function eventEnvelope(frame: string, requestId: number) {
  const lines = frame
    .split(/\r\n|\r|\n/)
    .filter(line => line.startsWith("data:"));
  if (!lines.length) return;
  const event = parseProviderJson(
    lines.map(line => line.slice(5).trimStart()).join("\n")
  );
  if (event?.id === requestId) return event;
}

async function readEnvelope(response: Response, requestId: number) {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  const eventStream =
    response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() ===
    "text/event-stream";
  const eventEnd = /\r?\n\r?\n|\r\r/g;
  let pending = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1048576)
        throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
      // A frame delimiter can be split across reads.
      eventEnd.lastIndex = Math.max(0, pending.length - 3);
      pending += decoder.decode(value, { stream: true });
      if (eventStream) {
        for (let end; (end = eventEnd.exec(pending)); ) {
          const envelope = eventEnvelope(
            pending.slice(0, end.index),
            requestId
          );
          if (envelope) return envelope;
          pending = pending.slice(eventEnd.lastIndex);
          eventEnd.lastIndex = 0;
        }
      }
    }
    pending += decoder.decode();
    if (!eventStream && pending.trimStart().startsWith("{"))
      return parseProviderJson(pending);
    // Some providers return SSE without a content type, or end the final frame at EOF.
    for (const frame of pending.split(eventEnd)) {
      const envelope = eventEnvelope(frame, requestId);
      if (envelope) return envelope;
    }
    throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function payload(envelope: any, requestId: number): unknown {
  if (
    !envelope ||
    envelope.id !== requestId ||
    envelope.error ||
    envelope.result?.isError
  )
    throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
  const result = envelope.result;
  if (result?.structuredContent) return result.structuredContent;
  const block = Array.isArray(result?.content)
    ? result.content.find((item: any) => typeof item?.text === "string")
    : undefined;
  if (!block) throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
  return parseProviderJson(block.text);
}

// Fixed, read-only tools on explicitly public vendor endpoints. No generic MCP
// proxy, arbitrary URL, booking tool, feedback tool, polling or paid API access.
export class PublicTravelSearch {
  private active = 0;
  private dailyCount = 0;
  private day = "";
  constructor(
    private fetcher: typeof fetch = fetch,
    private clock = Date.now
  ) {}
  private async call(
    provider: keyof typeof endpoints,
    name: string,
    args: object,
    signal?: AbortSignal
  ) {
    const today = new Date(this.clock()).toISOString().slice(0, 10);
    if (this.day !== today) {
      this.day = today;
      this.dailyCount = 0;
    }
    if (this.active >= 2 || this.dailyCount >= 500)
      throw new TravelProviderError("TRAVEL_BUSY");
    this.active++;
    const deadline = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(25000)])
      : AbortSignal.timeout(25000);
    try {
      for (let attempt = 1; ; attempt++) {
        this.dailyCount++;
        try {
          return await this.request(provider, name, args, deadline);
        } catch (e) {
          // The visitor left, so there is nothing to report or repeat.
          if (signal?.aborted) throw e;
          const failure = e instanceof SupplierFailure ? e : undefined;
          // Our own pause grows from 0.4 to 1.5 seconds. A supplier's
          // Retry-After is only used once, so it is never shortened.
          const wait =
            failure?.retryAfterMs === retryDelayMs
              ? Math.min(retryDelayMs * attempt, maxBackoffMs)
              : failure?.retryAfterMs;
          const retry =
            attempt < (failure?.attempts ?? 1) &&
            wait !== undefined &&
            wait <= maxRetryDelayMs &&
            !deadline.aborted &&
            this.dailyCount < 500;
          const reason = deadline.aborted
            ? "timeout"
            : (failure?.reason ?? "invalid response");
          // Names the supplier's fault only. Search details stay out of the log.
          console.warn(
            `[travel] ${provider} search failed: ${reason}${retry ? "; retrying" : ""}`
          );
          if (!retry) throw e;
          await pause(wait, deadline);
          if (deadline.aborted) throw e;
        }
      }
    } finally {
      this.active--;
    }
  }
  private async request(
    provider: keyof typeof endpoints,
    name: string,
    args: object,
    signal: AbortSignal
  ) {
    let response: Response;
    try {
      response = await this.fetcher(endpoints[provider], {
        method: "POST",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "MCP-Protocol-Version": "2025-06-18",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name, arguments: args },
        }),
        signal,
      });
    } catch (e) {
      throw new SupplierFailure(networkReason(e), retryDelayMs);
    }
    if (!response.ok || !response.body) {
      await response.body?.cancel().catch(() => {});
      // Other statuses are a refusal. Repeating the request would not help.
      const temporary =
        response.ok || temporaryStatuses.includes(response.status);
      throw new SupplierFailure(
        `HTTP ${response.status}`,
        temporary ? retryDelay(response) : undefined
      );
    }
    let data: any;
    try {
      data = payload(await readEnvelope(response, 1), 1);
    } catch (e) {
      if (e instanceof TravelProviderError) throw e;
      throw new SupplierFailure(networkReason(e), retryDelayMs);
    }
    if (!data || data.error)
      throw new SupplierFailure(
        `supplier reported an error${supplierMessage(data?.error, args)}`,
        retryDelayMs,
        supplierErrorAttempts[provider]
      );
    return data;
  }
  async search(
    category: "flights" | "stays",
    criteria: TravelCriteria,
    signal?: AbortSignal
  ): Promise<TravelResults> {
    const page = await this.fetchOffers(category, criteria, "search", signal);
    return page.results;
  }
  private async fetchOffers(
    category: "flights" | "stays",
    criteria: TravelCriteria,
    purpose: "search" | "revalidate",
    signal?: AbortSignal,
    hotelOffset?: number
  ): Promise<{
    results: TravelResults;
    moreHotels: boolean;
    nextHotelOffset?: number;
  }> {
    if (
      !validateTravel(
        criteria,
        category,
        new Date(this.clock()).toISOString().slice(0, 10)
      ).success
    )
      throw new TravelProviderError("TRAVEL_INVALID");
    const retrievedAt = new Date(this.clock()).toISOString();
    const reviewAfter = new Date(this.clock() + 300000).toISOString();
    const provider = category === "flights" ? "Kiwi.com" : "Pilot";
    let data: any, rows: unknown[];
    const adults =
      criteria.adults + criteria.childAges.filter(age => age >= 12).length;
    const children = criteria.childAges.filter(
      age => age >= 2 && age < 12
    ).length;
    const infants = criteria.childAges.filter(age => age < 2).length;
    if (category === "flights") {
      if (adults > 9 || infants > 4 || infants > adults)
        throw new TravelProviderError("TRAVEL_INVALID");
      const date = (iso: string) => iso.split("-").reverse().join("/");
      data = await this.call(
        provider,
        "search-flight",
        {
          flyFrom: criteria.origin,
          flyTo: criteria.destination,
          departureDate: date(criteria.departure),
          ...(criteria.tripType === "return"
            ? { returnDate: date(criteria.returnDate) }
            : {}),
          adults,
          children,
          infants,
          currency: criteria.currency,
          locale: "en",
          sort: "price",
          allow_self_transfer: false,
          allow_diff_airport_connection: false,
          departureDateFlexDays: criteria.flightFlexDays ?? 0,
          returnDateFlexDays:
            criteria.tripType === "return" ? (criteria.flightFlexDays ?? 0) : 0,
        },
        signal
      );
      if (
        data.currency !== criteria.currency ||
        data.passengers?.adults !== adults ||
        data.passengers?.children !== children ||
        data.passengers?.infants !== infants
      )
        throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
      rows = data.itineraries;
    } else {
      if (
        !criteria.guestNationality ||
        !isTravelNationality(criteria.guestNationality)
      )
        throw new TravelProviderError("TRAVEL_INVALID");
      const location = travelLocations.find(
        l => l.id === criteria.destination
      )!;
      const country = new Intl.DisplayNames(["en"], { type: "region" }).of(
        location.country
      );
      data = await this.call(
        provider,
        "search_hotels",
        {
          location: `${hotelAreas[location.id] ?? location.name}, ${country}`,
          check_in: criteria.departure,
          check_out: criteria.returnDate,
          guests: criteria.adults,
          rooms: criteria.rooms,
          children_ages: criteria.childAges,
          currency: criteria.currency,
          guest_nationality: criteria.guestNationality,
          // Preserve the original query on recheck. Changing its limit can
          // change which properties Pilot returns on the first page.
          limit: hotelOffset === undefined ? 10 : 40,
          ...(hotelOffset !== undefined && { offset: hotelOffset }),
        },
        signal
      );
      rows = data.hotels;
    }
    if (!Array.isArray(rows) || rows.length > maxSupplierRows)
      throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
    const quotes: TravelQuote[] = [];
    const identities = new Set<string>();
    for (const row of rows) {
      if (purpose === "search" && quotes.length === 20) break;
      try {
        let base: Omit<TravelQuote, "signature" | "identity" | "id">,
          identityData: unknown;
        if (category === "flights") {
          const f = flight.parse(row);
          if ((criteria.tripType === "return") !== Boolean(f.inbound))
            throw new Error();
          const legs = [f.outbound, ...(f.inbound ? [f.inbound] : [])];
          const withinRange = (actual: string, expected: string) => {
            const distance =
              Math.abs(
                Date.parse(actual.slice(0, 10) + "T00:00:00Z") -
                  Date.parse(expected + "T00:00:00Z")
              ) / 86400000;
            return (
              distance <= (criteria.flightFlexDays ?? 0) &&
              actual.slice(0, 10) >=
                new Date(this.clock()).toISOString().slice(0, 10)
            );
          };
          for (const [i, leg] of Array.from(legs.entries()))
            if (
              leg.route[0] !== (i ? criteria.destination : criteria.origin) ||
              leg.route.at(-1) !==
                (i ? criteria.origin : criteria.destination) ||
              !withinRange(
                leg.departureTime,
                i ? criteria.returnDate : criteria.departure
              )
            )
              throw new Error();
          identityData = legs.map(l => ({
            route: l.route,
            departure: l.departureTime,
            arrival: l.arrivalTime,
            cabin: l.cabinClass ?? null,
            flights: l.segments.map(s => [s.carrier, s.flightNumber]),
          }));
          base = {
            provider,
            category,
            providerReference: f.id,
            criteria,
            title: `${criteria.origin} → ${criteria.destination}`,
            price: f.price,
            currency: criteria.currency,
            priceBasis: "party-total",
            retrievedAt,
            reviewAfter,
            bookingUrl: f.bookingUrl,
            legs: legs.map(l => ({
              route: l.route,
              departureTime: l.departureTime,
              arrivalTime: l.arrivalTime,
              durationSeconds: l.durationSeconds,
              stops: l.stops,
              cabin: l.cabinClass ?? null,
              airlines: Array.from(
                new Set(
                  l.segments
                    .map(s => s.carrierName || s.carrier)
                    .filter((v): v is string => Boolean(v))
                )
              ),
            })),
            baggage: f.baggage
              ? {
                  personalItem: f.baggage.personalItem ?? null,
                  cabinBag: f.baggage.cabinBag ?? null,
                  checkedBag: f.baggage.checkedBag ?? null,
                }
              : null,
            address: null,
            reviewRating: null,
            reviewCount: null,
          };
        } else {
          const h = hotel.parse(row);
          const country = travelLocations.find(
            l => l.id === criteria.destination
          )!.country;
          if (
            !(["EUR", "GBP", "USD", "ZAR"] as string[]).includes(h.currency) ||
            h.country?.trim().toUpperCase() !== country
          )
            throw new Error();
          identityData = [h.name, h.address ?? null, country, criteria];
          base = {
            provider,
            category,
            providerReference: h.id,
            criteria,
            title: h.name,
            price: h.price,
            currency: h.currency as TravelQuote["currency"],
            priceBasis: "unspecified",
            retrievedAt,
            reviewAfter,
            bookingUrl: h.url,
            legs: [],
            baggage: null,
            address: h.address ?? null,
            reviewRating: h.rating ?? null,
            reviewCount: h.reviewCount ?? null,
          };
        }
        const identity = createHash("sha256")
          .update(canonical(identityData))
          .digest("hex");
        if (identities.has(identity)) continue;
        const unsigned = { ...base, id: randomUUID(), identity };
        const quote = travelQuoteSchema.parse({
          ...unsigned,
          signature: signature(unsigned),
        });
        identities.add(identity);
        quotes.push(quote);
      } catch {
        continue;
      }
    }
    if (rows.length && !quotes.length)
      throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
    const results: TravelResults = {
      provider,
      category,
      retrievedAt,
      quotes,
      rejectedCount: rows.length - quotes.length,
    };
    const moreHotels = category === "stays" && data.has_more === true;
    const nextHotelOffset =
      moreHotels &&
      Number.isSafeInteger(data.next_offset) &&
      data.next_offset > (hotelOffset ?? 0)
        ? (data.next_offset as number)
        : undefined;
    return { results, moreHotels, nextHotelOffset };
  }
  async revalidate(quote: TravelQuote, signal?: AbortSignal) {
    if (!verifyTravelQuote(quote))
      throw new TravelProviderError("TRAVEL_INVALID");
    // Share the original request deadline if a hotel moves to a later page.
    const timeout = AbortSignal.timeout(25000);
    const deadline = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const first = await this.fetchOffers(
      quote.category,
      quote.criteria,
      "revalidate",
      deadline
    );
    const sameOffer = (item: TravelQuote) => item.identity === quote.identity;
    let match = first.results.quotes.find(sameOffer);
    if (!match && first.moreHotels) {
      if (first.nextHotelOffset === undefined)
        throw new TravelProviderError("TRAVEL_PROVIDER_INVALID");
      const next = await this.fetchOffers(
        "stays",
        quote.criteria,
        "revalidate",
        deadline,
        first.nextHotelOffset
      );
      match = next.results.quotes.find(sameOffer);
      if (!match && next.moreHotels)
        throw new TravelProviderError("TRAVEL_PROVIDER_UNAVAILABLE");
    }
    if (!match) throw new TravelProviderError("TRAVEL_OFFER_EXPIRED");
    return {
      quote: match,
      changed: match.price !== quote.price || match.currency !== quote.currency,
    };
  }
}
export const publicTravelSearch = new PublicTravelSearch();
