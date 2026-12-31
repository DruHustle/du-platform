import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { allowAiSharing, withdrawAiSharing } from "./aiSharing";
import {
  checkOnesaHealth,
  invalidateOfflineOnesaHealth,
  clearOnesaHealthCache,
  sendOnesaChatMessage,
  requestOnesaTripPlan,
} from "./aiApi";

vi.mock("@/lib/api", () => ({ api: { post: vi.fn(), get: vi.fn() } }));
const post = vi.mocked(api.post);
const get = vi.mocked(api.get);
const input = {
  messages: [{ role: "user" as const, content: "Hello" }],
  language: "en",
  sharing: "chat" as const,
};

beforeEach(() => {
  vi.resetAllMocks();
  clearOnesaHealthCache();
  allowAiSharing("planner");
  withdrawAiSharing("voice");
});

describe("Onesa chat requests", () => {
  it("allows time for generation and strips display metadata", async () => {
    post.mockResolvedValueOnce({
      data: { reply: "  I am Onesa.  ", truncated: false },
    });
    const response = await sendOnesaChatMessage({
      messages: [
        { role: "assistant", content: "A previous answer", truncated: true },
        ...input.messages,
      ],
      language: "en",
      sharing: "guide-text",
    });
    expect(post).toHaveBeenCalledWith(
      "/ai/chat",
      {
        messages: [
          { role: "assistant", content: "A previous answer" },
          ...input.messages,
        ],
        language: "en",
        currency: "EUR",
      },
      { timeout: 180_000 }
    );
    expect(response.data).toEqual({ reply: "I am Onesa.", truncated: false });
  });

  it("keeps the visible conversation intact and sends only the server's context window", async () => {
    const messages = Array.from({ length: 29 }, (_, index) => ({
      role: index % 2 === 0 ? "user" as const : "assistant" as const,
      content: String(index),
    }));
    post.mockResolvedValueOnce({ data: { reply: "Next answer" } });
    await sendOnesaChatMessage({ ...input, messages });
    expect(post.mock.calls[0][1]).toMatchObject({ messages: messages.slice(-20) });
    expect(messages).toHaveLength(29);
  });

  it("forwards cancellation and ignores a response arriving after cancellation", async () => {
    const controller = new AbortController();
    let finish!: (response: unknown) => void;
    post.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          finish = resolve;
        })
    );
    const pending = sendOnesaChatMessage({
      ...input,
      signal: controller.signal,
    });
    const signal = post.mock.calls[0][2]?.signal;
    expect(signal?.aborted).toBe(false);
    controller.abort();
    expect(signal?.aborted).toBe(true);
    finish({ data: { reply: "Stale guidance" } });
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("sends a typed question straight away, without asking anything first", async () => {
    withdrawAiSharing("planner");
    post.mockResolvedValueOnce({ data: { reply: "I am Onesa." } });
    expect((await sendOnesaChatMessage(input)).data.reply).toBe("I am Onesa.");
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("sends nothing a visitor said aloud without permission, whatever else is allowed", async () => {
    await expect(
      sendOnesaChatMessage({ ...input, sharing: "voice" })
    ).rejects.toThrow("has not allowed sharing");
    expect(post).not.toHaveBeenCalled();
  });

  it("cancels the request and hides a late reply when sharing is withdrawn", async () => {
    let finish!: (response: unknown) => void;
    post.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          finish = resolve;
        })
    );
    allowAiSharing("voice");
    const pending = sendOnesaChatMessage({ ...input, sharing: "voice" });
    withdrawAiSharing("voice");
    expect(post.mock.calls[0][2]?.signal?.aborted).toBe(true);
    finish({ data: { reply: "Late answer" } });
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("rejects a cut-off reply even if an older backend returns HTTP 200", async () => {
    post.mockResolvedValueOnce({
      data: { reply: "An unfinished sentence with", truncated: true },
    });
    await expect(sendOnesaChatMessage(input)).rejects.toThrow(
      "Onesa could not finish a complete response."
    );
  });

  it.each([
    null,
    "not JSON",
    {},
    { reply: "  " },
    { reply: {} },
    { reply: 123 },
  ])("rejects malformed replies: %j", async data => {
    post.mockResolvedValueOnce({ data });
    await expect(sendOnesaChatMessage(input)).rejects.toThrow(
      "Onesa returned an empty or invalid response."
    );
  });

  it("accepts a JSON string response", async () => {
    post.mockResolvedValueOnce({
      data: JSON.stringify({ reply: "I am Onesa." }),
    });
    expect((await sendOnesaChatMessage(input)).data).toEqual({
      reply: "I am Onesa.",
      truncated: false,
    });
  });

  it("surfaces request failures to the chat for retry", async () => {
    const error = { response: { status: 429, data: { retryAfterMs: 5000 } } };
    post.mockRejectedValueOnce(error);
    await expect(sendOnesaChatMessage(input)).rejects.toBe(error);
  });
});

describe("Onesa availability", () => {
  it("shares a readiness request between both chat views", async () => {
    get.mockResolvedValueOnce({ data: { ready: true } });
    const results = await Promise.all([
      checkOnesaHealth("Unavailable"),
      checkOnesaHealth("Offline"),
    ]);
    expect(get).toHaveBeenCalledTimes(1);
    expect(results.map(result => result.online)).toEqual([true, true]);
  });

  it("does not mistake a healthy server for an available model", async () => {
    get.mockRejectedValueOnce(new Error("Readiness unavailable"));
    get.mockResolvedValueOnce({ data: { ok: true, modelAvailable: false } });
    expect(await checkOnesaHealth("Unavailable")).toEqual({
      online: false,
      statusText: "Unavailable",
    });
  });

  it("rejects string booleans in readiness and health payloads", async () => {
    get.mockRejectedValueOnce(new Error("Readiness unavailable"));
    get.mockResolvedValueOnce({ data: { ok: "false" } });
    expect((await checkOnesaHealth("Unavailable")).online).toBe(false);
  });

  it("does not let a stale offline check overwrite a successful chat", async () => {
    let resolve!: (value: any) => void;
    get.mockImplementationOnce(
      () =>
        new Promise(done => {
          resolve = done;
        })
    );
    const pending = checkOnesaHealth("Unavailable");
    post.mockResolvedValueOnce({ data: { reply: "I am Onesa." } });
    await sendOnesaChatMessage(input);
    resolve({ data: { ready: false } });
    expect((await pending).online).toBe(true);
    expect((await checkOnesaHealth("Unavailable")).online).toBe(true);
  });
});

describe("trip request cancellation", () => {
  it("passes the caller's cancellation signal and generation timeout", async () => {
    const request = new AbortController();
    post.mockResolvedValueOnce({ data: { plan: {} } });
    await requestOnesaTripPlan(
      { days: 3 },
      { signal: request.signal, timeout: 240000 }
    );
    expect(post).toHaveBeenCalledWith(
      "/ai/trip-plan",
      { days: 3 },
      { signal: expect.any(AbortSignal), timeout: 240000 }
    );
    const signal = post.mock.calls[0][2]?.signal;
    expect(signal?.aborted).toBe(false);
    request.abort();
    expect(signal?.aborted).toBe(true);
  });

  it("needs the planner's own permission and stops when it is withdrawn", async () => {
    post.mockResolvedValueOnce({ data: { plan: {} } });
    await requestOnesaTripPlan({ days: 3 });
    withdrawAiSharing("planner");
    expect(post.mock.calls[0][2]?.signal?.aborted).toBe(true);
    await expect(requestOnesaTripPlan({ days: 3 })).rejects.toThrow(
      "has not allowed sharing"
    );
    expect(post).toHaveBeenCalledTimes(1);
  });
});

it("retries cached offline status immediately after reconnect without discarding a healthy result", async () => {
  get
    .mockResolvedValueOnce({ data: { ready: false } })
    .mockResolvedValueOnce({ data: { ready: true } });
  expect((await checkOnesaHealth("Offline")).online).toBe(false);
  invalidateOfflineOnesaHealth();
  expect((await checkOnesaHealth("Offline")).online).toBe(true);
  invalidateOfflineOnesaHealth();
  expect((await checkOnesaHealth("Offline")).online).toBe(true);
  expect(get).toHaveBeenCalledTimes(2);
});
