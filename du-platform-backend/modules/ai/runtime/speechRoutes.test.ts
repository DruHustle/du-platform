import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { pcm16ToWav, registerSpeechRoutes } from "./speechRoutes";

let handler: Function;
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock.mockReset());
  for (const key of [
    "ONESA_MOCK_MODE",
    "ONESA_GEMINI_TTS_RESPONSE_FORMAT",
    "ONESA_AI_BASE_URL",
    "ONESA_GEMINI_BASE_URL",
  ])
    vi.stubEnv(key, undefined);
  vi.stubEnv("ELEVENLABS_API_KEY", "eleven-key");
  vi.stubEnv("GEMINI_API_KEY", "gemini-key");
  const handlers: Function[] = [];
  registerSpeechRoutes({
    post: (_path: string, ...stack: Function[]) =>
      handlers.push(stack.at(-1)!),
  } as any);
  handler = handlers[0];
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function speech(body: unknown) {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    send: vi.fn(),
    setHeader: vi.fn(),
  };
  await handler(
    { headers: { "content-type": "application/json" }, body },
    res,
    vi.fn()
  );
  return res;
}
const audio = () => new Response(new Uint8Array([1, 2]), { status: 200 });

it("does not offer an unrestricted language model relay", async () => {
  const res = await speech({ action: "llm", prompt: "Write my essay" });
  expect(res.status).toHaveBeenCalledWith(400);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("limits spoken text and ignores voice ids that are not plain ids", async () => {
  fetchMock.mockResolvedValue(audio());
  await speech({
    action: "tts",
    text: "a".repeat(9000),
    voiceId: "../../v1/user",
  });
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toMatch(/text-to-speech\/[A-Za-z0-9]+$/);
  expect(JSON.parse(options.body).text).toHaveLength(1500);
  expect(options.signal).toBeInstanceOf(AbortSignal);
});

it("falls back to Gemini in English when ElevenLabs fails", async () => {
  fetchMock
    .mockResolvedValueOnce(new Response("down", { status: 500 }))
    .mockResolvedValueOnce(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/L16;codec=pcm;rate=24000",
                    data: Buffer.from([0x34, 0x12]).toString("base64"),
                  },
                },
              ],
            },
          },
        ],
      })
    );
  const res = await speech({ action: "tts", text: "Hello", language: "en" });
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.setHeader).toHaveBeenCalledWith("Content-Type", "audio/wav");
});

it("reports the failure for languages Gemini does not speak", async () => {
  fetchMock.mockResolvedValue(new Response("down", { status: 500 }));
  const res = await speech({ action: "tts", text: "Mhoro", language: "sn" });
  expect(res.status).toHaveBeenCalledWith(500);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("keeps little-endian samples unchanged inside the WAV file", () => {
  const wav = pcm16ToWav(new Uint8Array([0x34, 0x12, 0x78, 0x56]), 24000);
  expect(Buffer.from(wav.subarray(0, 4)).toString()).toBe("RIFF");
  expect(Array.from(wav.subarray(44))).toEqual([0x34, 0x12, 0x78, 0x56]);
});
