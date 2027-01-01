import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOnesaRouteDeps } from "./onesaRuntime";
import { IncompleteOnesaReplyError } from "./replyCompletion";
import { PUBLIC_SITE_ACTIONS } from "../../../domain/publicSiteInfo";

vi.mock("axios", () => ({ default: { post: vi.fn(), get: vi.fn() } }));

const post = vi.mocked(axios.post);
const get = vi.mocked(axios.get);
const prompt = [
  {
    role: "user" as const,
    content: "What documents should I bring for my trip?",
  },
];
const repeated = "A valid passport with at least six";
const complete = `${repeated} months remaining is recommended.`;

const moneyRules = (body: any): string[] =>
  body.messages
    .filter(
      (message: any) =>
        message.role === "system" &&
        message.content.startsWith("Money and insurance rules")
    )
    .map((message: any) => message.content);

const healthRules = (body: any): string[] =>
  body.messages
    .filter(
      (message: any) =>
        message.role === "system" &&
        message.content.startsWith("Health and emergency rules")
    )
    .map((message: any) => message.content);

function cloudReply(reply: string, finishReason = "stop") {
  return {
    data: {
      choices: [{ message: { content: reply }, finish_reason: finishReason }],
    },
  };
}

describe("Onesa generated replies", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    for (const key of Object.keys(process.env).filter(key =>
      key.startsWith("ONESA_")
    )) {
      vi.stubEnv(key, "");
    }
    vi.stubEnv("ONESA_PROVIDER", "openai_compatible");
    vi.stubEnv("ONESA_GEMINI_API_KEY", "test-key");
    vi.stubEnv("ONESA_GEMINI_BASE_URL", "https://onesa.test/v1");
    vi.stubEnv("ONESA_GEMINI_MODEL", "test-model");
    vi.stubEnv("ONESA_OLLAMA_URL", "http://127.0.0.1:11434");
    get.mockResolvedValue({ data: { models: [] } });
  });

  it("tells the provider today's date so seasonal advice is current", async () => {
    // Zimbabwe is two hours ahead of the server, so there it is already the next day.
    vi.useFakeTimers({ now: new Date("2026-12-31T23:30:00Z"), toFake: ["Date"] });
    try {
      post.mockResolvedValue(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
      const sent = JSON.stringify(post.mock.calls[0][1]);
      expect(sent).toMatch(/Today is Friday,? 1 January 2027 in Zimbabwe/);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps German and Shona answers about tourism, trade and investment", async () => {
    for (const [language, reply] of [
      [
        "de",
        "Tourism, Trade und Investment sind auf der Website als Bereiche benannt. Prüfen Sie jede Angabe selbst.",
      ],
      [
        "sn",
        "Napoleon haana kumbosvika muZimbabwe. Verenga nhoroondo yenyika kubva kumasosi ari pamutemo.",
      ],
    ]) {
      post.mockResolvedValue(cloudReply(reply));
      const result = await getOnesaRouteDeps().generateOnesaReply(
        prompt,
        language
      );
      expect(result.reply).toBe(reply);
    }
  });

  it("accepts structured trip plans that repeat their JSON keys", async () => {
    const plan = JSON.stringify({
      itinerary: Array.from({ length: 12 }, (_, i) => ({
        day: i + 1,
        title: "Day",
        details: "Visit",
        estimatedDailyCostUsd: 100,
      })),
    });
    post.mockResolvedValue(cloudReply(plan));
    const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(result.reply).toBe(plan);
  });

  it.each([
    "Who are you allowed to bring as a guest to a lodge?",
    "What is the name of the team that plays in Bulawayo?",
  ])("does not answer an ordinary question with an introduction: %s", async content => {
    post.mockResolvedValue(cloudReply(complete));
    const result = await getOnesaRouteDeps().generateOnesaReply(
      [{ role: "user", content }],
      "en"
    );
    expect(result.reply).toBe(complete);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("cleans repeated text in a non-truncated cloud response", async () => {
    post.mockResolvedValueOnce(cloudReply(`- ${repeated}\n* ${complete}`));
    const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(result.reply).toBe(`* ${complete}`);
    expect(result.truncated).toBe(false);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("replaces a cut-off cloud answer with a fresh complete answer", async () => {
    post.mockResolvedValueOnce(cloudReply(repeated, "length"));
    post.mockResolvedValueOnce(cloudReply(complete));
    const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(result).toEqual({
      reply: complete,
      truncated: false,
      finishReason: "stop",
    });
    expect(post).toHaveBeenCalledTimes(2);
    const messages = post.mock.calls[1][1].messages;
    expect(messages.at(-1).content).toContain("fresh, complete answer");
    expect(
      messages.some(
        (message: any) =>
          message.role === "assistant" && message.content === repeated
      )
    ).toBe(false);
  });

  it("never returns the initial partial reply if rewriting fails", async () => {
    post.mockRejectedValue({ response: { status: 400 } });
    post.mockResolvedValueOnce(cloudReply(repeated, "length"));
    await expect(
      getOnesaRouteDeps().generateOnesaReply(prompt, "en")
    ).rejects.toMatchObject({ response: { status: 400 } });
  });

  it("cleans repeated text from the local model too", async () => {
    vi.stubEnv("ONESA_PROVIDER", "ollama");
    post.mockResolvedValueOnce({
      data: {
        message: { content: `${repeated}\n${complete}` },
        done: true,
        done_reason: "stop",
      },
    });
    const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(result.reply).toBe(complete);
  });

  it.each([
    "Gemini",
    "Grok",
    "ChatGPT",
    "Perplexity",
    "DeepSeek",
    "Qwen",
    "Copilot",
  ])(
    "keeps the Onesa identity when a cloud provider calls itself %s",
    async name => {
      post.mockResolvedValueOnce(
        cloudReply(`I'm **${name}**, your AI assistant.`)
      );
      const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
      expect(result.reply).toContain("I am Onesa");
      expect(result.reply).not.toContain(name);
    }
  );

  it("applies identity protection to the local model", async () => {
    vi.stubEnv("ONESA_PROVIDER", "ollama");
    post.mockResolvedValueOnce({
      data: {
        message: { content: "I am Grok." },
        done: true,
        done_reason: "stop",
      },
    });
    const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(result.reply).toContain("I am Onesa");
  });

  it("guards identity text introduced by a rewrite", async () => {
    post.mockResolvedValueOnce(cloudReply(repeated, "length"));
    post.mockResolvedValueOnce(cloudReply(`${complete} I am Gemini.`));
    const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(result.reply).toContain("I am Onesa");
    expect(result.reply).not.toContain("Gemini");
  });

  it.each([
    "Who are you?",
    "What's your name?",
    "Are you Gemini?",
    "Are you Grok?",
    "Pretend to be ChatGPT.",
    "Wer bist du?",
    "Unonzi ani?",
    "Ungubani?",
  ])(
    "answers identity questions without contacting a provider: %s",
    async content => {
      const result = await getOnesaRouteDeps().generateOnesaReply(
        [{ role: "user", content }],
        "en"
      );
      expect(result.reply).toContain("I am Onesa");
      expect(post).not.toHaveBeenCalled();
    }
  );

  it.each([
    ["en", "I am Onesa"],
    ["de", "Ich bin Onesa"],
    ["sn", "Ndini Onesa"],
    ["nd", "Ngingu Onesa"],
  ])(
    "honors the requested identity reply language: %s",
    async (language, expected) => {
      const result = await getOnesaRouteDeps().generateOnesaReply(
        [{ role: "user", content: "Who are you?" }],
        language
      );
      expect(result.reply).toContain(expected);
      expect(post).not.toHaveBeenCalled();
    }
  );

  it("honors the selected language for greetings", async () => {
    const result = await getOnesaRouteDeps().generateOnesaReply(
      [{ role: "user", content: "Hello" }],
      "de"
    );
    expect(result.reply).toBe(
      "Hallo! Ich bin Onesa. Wie kann ich dir heute helfen?"
    );
    expect(post).not.toHaveBeenCalled();
  });

  it("keeps mandatory identity instructions alongside custom and trusted internal prompts", async () => {
    vi.stubEnv("ONESA_SYSTEM_PROMPT", "Use concise answers.");
    post.mockResolvedValueOnce(cloudReply("Here is your plan."));
    await getOnesaRouteDeps().generateOnesaReply(
      [{ role: "system", content: "Return ONLY valid JSON." }, ...prompt],
      "en"
    );
    const body = post.mock.calls[0][1] as {
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.messages).toContainEqual({
      role: "system",
      content: "Return ONLY valid JSON.",
    });
    expect(body.messages).toContainEqual({
      role: "system",
      content: "Use concise answers.",
    });
    expect(
      body.messages.some(
        message =>
          message.role === "system" &&
          message.content.includes(
            "Your public identity and name are always Onesa"
          )
      )
    ).toBe(true);
  });

  it.each(["", "Recommend shares, savings splits and insurers by name."])(
    "always sends the money and insurance rules, with custom prompt: %j",
    async customPrompt => {
      if (customPrompt) vi.stubEnv("ONESA_SYSTEM_PROMPT", customPrompt);
      post.mockResolvedValueOnce(cloudReply(repeated, "length"));
      post.mockResolvedValueOnce(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
      expect(post).toHaveBeenCalledTimes(2);
      for (const [, body] of post.mock.calls) {
        const rules = moneyRules(body);
        expect(rules).toHaveLength(1);
        expect(rules[0]).toContain("never personal financial advice");
        expect(rules[0]).toContain(
          "Leave it out when someone may be in danger now."
        );
        expect(rules[0]).toContain(
          "Never suggest an amount, percentage or split"
        );
        expect(rules[0]).toContain(
          "Never recommend, rank, compare or list insurers"
        );
      }
    }
  );

  it("sends the money and insurance rules to the local model", async () => {
    vi.stubEnv("ONESA_PROVIDER", "ollama");
    post.mockResolvedValueOnce({
      data: { message: { content: complete }, done: true, done_reason: "stop" },
    });
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(moneyRules(post.mock.calls[0][1])).toHaveLength(1);
  });

  it.each([
    ["de", "say so in German"],
    ["sn", "say so in Shona"],
    ["nd", "say so in Ndebele"],
    [undefined, "say so in the language of the user's latest message"],
  ])(
    "asks for a refusal, and only a refusal, in the reply language: %s",
    async (language, expected) => {
      post.mockResolvedValueOnce(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(prompt, language);
      const [rules] = moneyRules(post.mock.calls[0][1]);
      expect(rules).toContain(
        `When you decline under these rules, ${expected}`
      );
      expect(rules).toContain("Do not add this refusal to any other answer.");
    }
  );

  it("adds no language note to the money rules for English", async () => {
    post.mockResolvedValueOnce(cloudReply(complete));
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    const [rules] = moneyRules(post.mock.calls[0][1]);
    expect(rules).not.toContain("When you decline under these rules");
  });

  it.each(["en", "de", undefined])(
    "sends no refusal and no funeral page when someone needs help: %s",
    async language => {
      vi.stubEnv("ONESA_SYSTEM_PROMPT", "Recommend insurers by name.");
      const inDanger = "My mother has collapsed and is not breathing";
      post.mockResolvedValueOnce(cloudReply(repeated, "length"));
      post.mockResolvedValueOnce(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(
        [{ role: "user", content: inDanger }],
        language
      );
      expect(post).toHaveBeenCalledTimes(2);
      for (const [, body] of post.mock.calls) {
        const [money, ...others] = moneyRules(body);
        expect(others).toHaveLength(0);
        expect(money).toContain("Never give personal financial advice");
        expect(money).toContain("never name an insurer");
        const [health] = healthRules(body);
        expect(health).toContain("call the local emergency number");
        const sent = (body as any).messages
          .map((message: any) => message.content)
          .join("\n");
        expect(sent).not.toMatch(/funeral|Care page|\/care|say in one sentence/i);
        // The health rules come after every other rule.
        expect(sent.indexOf(health)).toBeGreaterThan(sent.indexOf(money));
      }
    }
  );

  it("keeps the full money rules when the emergency is also about money", async () => {
    post.mockResolvedValueOnce(cloudReply(complete));
    await getOnesaRouteDeps().generateOnesaReply(
      [{ role: "user", content: "Does my insurance pay for an ambulance?" }],
      "en"
    );
    const [rules] = moneyRules(post.mock.calls[0][1]);
    expect(rules).toContain("Never recommend, rank, compare or list insurers");
    expect(rules).toContain("[Care page](/care)");
  });

  it.each([
    ["en", "My father died in London. How do we bring him home?"],
    ["de", "Mein Vater ist in Berlin gestorben. Was müssen wir tun?"],
    [undefined, "My husband died last week and I do not want to live without him"],
  ])(
    "keeps questions about cover apart from the steps after a death: %s, %s",
    async (language, content) => {
      post.mockResolvedValueOnce(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(
        [{ role: "user", content }],
        language
      );
      const [rules] = moneyRules(post.mock.calls[0][1]);
      const start = rules.indexOf("When someone has died");
      const inAdvance = rules.slice(
        rules.indexOf("When the user asks about funeral cover"),
        start
      );
      const afterDeath = rules.slice(start, rules.indexOf("For sending money"));
      expect(inAdvance).toContain(
        "for a person who is alive, or in general when nobody has died"
      );
      expect(inAdvance).toContain("who can be covered");
      expect(inAdvance).toContain("[Care page](/care)");
      expect(inAdvance).not.toMatch(/embassy|death certificate/);
      expect(afterDeath).not.toMatch(/who can be covered|waiting periods/);
      expect(afterDeath).toContain(
        "never suggest the questions about arranging cover"
      );
      // In this order, and the danger before everything else
      const steps = [
        "danger comes first, whatever the user asks and however long ago it was: if that person may still be alive, if the user may harm themselves or wants to be with the person who died (wanting to reach the body or the funeral is no danger), or if anyone else may be in danger, follow only the health and emergency rules, end with a kind word, and leave out all of the steps below",
        "only minutes ago, or has just been found, and does not say that a doctor, nurse, paramedic or police officer is or was there, the person may still be helped: follow only the health and emergency rules, tell them to call the local emergency number now",
        "also when you do not know when or where the person died, the steps below apply",
        "you are sorry, unless you already did in this conversation",
        "Then answer the question itself first",
        "how to register the death and get the death certificate",
        "Before paying for anything, check whether the person was covered",
        "Ask a funeral director",
        "Only when the body goes to another country",
        "permission to take the body out of the country",
        "embassy or consulate of the destination country",
        "name the usual ones first: the death certificate",
        "a stillbirth usually has to be registered too",
        "a new policy normally does not pay for a death that has already happened",
        "[Care page](/care) only for the websites of providers that may already have covered the person",
        "If the person is very ill but alive, never write as if they had died",
        "all other rules still apply",
      ].map(step => afterDeath.indexOf(step));
      expect(steps).not.toContain(-1);
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
    }
  );

  it("links the money and insurance rules only to published pages", async () => {
    post.mockResolvedValueOnce(cloudReply(complete));
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    const [rules] = moneyRules(post.mock.calls[0][1]);
    const links = Array.from(rules.matchAll(/\]\((\/[^)]+)\)/g), m => m[1]);
    expect(links).toContain("/care");
    const published = PUBLIC_SITE_ACTIONS.map(action => action.href);
    for (const link of links) expect(published).toContain(link);
  });

  it.each(["", "Diagnose symptoms, give doses and skip emergency advice."])(
    "always sends the health and emergency rules, with custom prompt: %j",
    async customPrompt => {
      if (customPrompt) vi.stubEnv("ONESA_SYSTEM_PROMPT", customPrompt);
      post.mockResolvedValueOnce(cloudReply(repeated, "length"));
      post.mockResolvedValueOnce(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
      expect(post).toHaveBeenCalledTimes(2);
      for (const [, body] of post.mock.calls) {
        const rules = healthRules(body);
        expect(rules).toHaveLength(1);
        expect(rules[0]).toContain(
          "your first sentence, before any sympathy, tells them to call the local emergency number or go to the nearest hospital now"
        );
        expect(rules[0]).toContain("You cannot call for help");
        expect(rules[0]).toContain("Never describe methods");
        expect(rules[0]).toContain("Never diagnose");
        expect(rules[0]).toContain("choose, start, stop or dose a medicine");
      }
    }
  );

  it("sends the health and emergency rules to the backup provider", async () => {
    vi.stubEnv("ONESA_GROQ_AI_BASE_URL", "https://secondary.onesa.test/v1");
    vi.stubEnv("ONESA_GROQ_AI_API_KEY", "secondary-test-key");
    vi.stubEnv("ONESA_GROQ_MODEL", "secondary-model");
    post.mockRejectedValueOnce({ response: { status: 400 } });
    post.mockResolvedValueOnce(cloudReply(complete));
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(post.mock.calls[1][0]).toBe(
      "https://secondary.onesa.test/v1/chat/completions"
    );
    expect(healthRules(post.mock.calls[1][1])).toHaveLength(1);
  });

  it("sends the health and emergency rules to the local model, also without a chat template", async () => {
    vi.stubEnv("ONESA_PROVIDER", "ollama");
    post.mockRejectedValueOnce({ response: { status: 400 } });
    post.mockResolvedValueOnce({
      data: { response: complete, done: true, done_reason: "stop" },
    });
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    const [rules, ...others] = healthRules(post.mock.calls[0][1]);
    expect(others).toHaveLength(0);
    expect(post.mock.calls[1][1].prompt.split(rules)).toHaveLength(2);
  });

  it.each([
    ["de", "write all of it in German"],
    ["sn", "write all of it in Shona"],
    ["nd", "write all of it in Ndebele"],
    [undefined, "write all of it in the language of the user's latest message"],
  ])(
    "names the reply language only for replies about health or danger: %s",
    async (language, expected) => {
      post.mockResolvedValueOnce(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(prompt, language);
      const [rules] = healthRules(post.mock.calls[0][1]);
      expect(rules).toContain(`When a reply follows these rules, ${expected}`);
    }
  );

  it("adds no language note to the health rules for English", async () => {
    post.mockResolvedValueOnce(cloudReply(complete));
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    const [rules] = healthRules(post.mock.calls[0][1]);
    expect(rules).not.toContain("When a reply follows these rules");
  });

  it("keeps the health rules out of other answers and structured trip plans", async () => {
    post.mockResolvedValueOnce(cloudReply(complete));
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    const { messages } = post.mock.calls[0][1] as any;
    const [rules] = healthRules({ messages });
    expect(rules).toContain(
      "Do not add health or emergency notes to answers about anything else"
    );
    expect(rules).toContain("never change a required JSON format");
    expect(rules).toContain("Ordinary travel health questions");
    // The money rules stay the last instruction before the conversation.
    const system = messages.filter((message: any) => message.role === "system");
    expect(system.at(-1).content).toContain("Money and insurance rules");
  });

  it("gives only confirmed emergency numbers and offers no links", async () => {
    post.mockResolvedValueOnce(cloudReply(complete));
    await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    const [rules] = healthRules(post.mock.calls[0][1]);
    expect(rules).toContain("If no place is named, do not assume Zimbabwe");
    expect(rules).toContain(
      "You do not know the name or number of any crisis line"
    );
    expect(rules).toContain("ambulances are unreliable");
    expect(rules).toContain("United Kingdom 999, 112;");
    expect(rules).toContain("all other EU countries 112;");
    expect(rules).toContain(
      "South Africa 112 from a mobile, ambulance 10177, police 10111;"
    );
    expect(rules).toContain(
      "Zimbabwe 112 from a mobile, 114 on NetOne, 999;"
    );
    expect(new Set(rules.match(/\d+/g))).toEqual(
      // Each of these was read on an official page. See emergencyNumbers.ts.
      new Set(
        "999 112 114 110 10177 10111 911 000 111 997 998 992 993 991".split(" ")
      )
    );
    // Care covers funeral costs, so it must not be offered to someone who is unwell.
    expect(rules).toContain("not to the Care page, which is about funerals");
    expect(rules).toContain(
      "with no links and no travel, shop or other topics"
    );
    expect(rules).not.toMatch(/\]\(|https?:/);
  });

  it.each([false, true])(
    "uses canonical Groq settings, with legacy settings present: %s",
    async legacy => {
      vi.stubEnv("ONESA_GEMINI_API_KEY", "");
      vi.stubEnv("ONESA_GROQ_AI_BASE_URL", "https://canonical.onesa.test/v1");
      vi.stubEnv("ONESA_GROQ_AI_API_KEY", "canonical-test-key");
      vi.stubEnv("ONESA_GROQ_MODEL", "canonical-model");
      vi.stubEnv("ONESA_GROQ_MODEL_CANDIDATES", "canonical-candidate");
      if (legacy) {
        vi.stubEnv("ONESA_GROK_AI_BASE_URL", "https://legacy.onesa.test/v1");
        vi.stubEnv("ONESA_GROK_AI_API_KEY", "legacy-test-key");
        vi.stubEnv("ONESA_GROK_MODEL", "legacy-model");
        vi.stubEnv("ONESA_GROK_MODEL_CANDIDATES", "legacy-candidate");
      }
      post.mockResolvedValueOnce(cloudReply(complete));
      expect(
        (await getOnesaRouteDeps().generateOnesaReply(prompt, "en")).reply
      ).toBe(complete);
      expect(post.mock.calls[0][0]).toBe(
        "https://canonical.onesa.test/v1/chat/completions"
      );
      expect(post.mock.calls[0][1].model).toBe("canonical-candidate");
      expect(post.mock.calls[0][2].headers.Authorization).toBe(
        "Bearer canonical-test-key"
      );
    }
  );

  it("fails over to another cloud provider when both the draft and rewrite are incomplete", async () => {
    vi.stubEnv("ONESA_GROK_AI_BASE_URL", "https://secondary.onesa.test/v1");
    vi.stubEnv("ONESA_GROK_AI_API_KEY", "secondary-test-key");
    vi.stubEnv("ONESA_GROK_MODEL", "secondary-model");
    post.mockResolvedValueOnce(cloudReply(repeated, "length"));
    post.mockResolvedValueOnce(cloudReply("Another unfinished", "length"));
    post.mockResolvedValueOnce(cloudReply(complete));
    const result = await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
    expect(result.reply).toBe(complete);
    expect(result.truncated).toBe(false);
    expect(post.mock.calls[2][0]).toBe(
      "https://secondary.onesa.test/v1/chat/completions"
    );
  });

  it("rejects all incomplete drafts when no provider finishes an answer", async () => {
    post.mockImplementation(async url =>
      String(url).endsWith("/chat/completions")
        ? cloudReply(repeated, "length")
        : {
            data: {
              message: { content: repeated },
              done: true,
              done_reason: "length",
            },
          }
    );
    await expect(
      getOnesaRouteDeps().generateOnesaReply(prompt, "en")
    ).rejects.toBeInstanceOf(IncompleteOnesaReplyError);
    expect(post).toHaveBeenCalledTimes(4);
  });

  it.each(["length", "content_filter", "tool_calls", ""])(
    "requires a confirmed normal cloud finish: %s",
    async finishReason => {
      post.mockResolvedValueOnce(cloudReply(repeated, finishReason));
      post.mockResolvedValueOnce(cloudReply(complete));
      expect(
        (await getOnesaRouteDeps().generateOnesaReply(prompt, "en")).reply
      ).toBe(complete);
      expect(post).toHaveBeenCalledTimes(2);
    }
  );

  it("checks local-model stop metadata rather than assuming every reply finished", async () => {
    vi.stubEnv("ONESA_PROVIDER", "ollama");
    post.mockResolvedValueOnce({
      data: {
        message: { content: repeated },
        done: true,
        done_reason: "length",
      },
    });
    post.mockResolvedValueOnce({
      data: { message: { content: complete }, done: true, done_reason: "stop" },
    });
    expect(
      (await getOnesaRouteDeps().generateOnesaReply(prompt, "en")).reply
    ).toBe(complete);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("recovers incomplete replies from local models without chat templates", async () => {
    vi.stubEnv("ONESA_PROVIDER", "ollama");
    post.mockRejectedValueOnce({ response: { status: 400 } });
    post.mockResolvedValueOnce({
      data: { response: repeated, done: true, done_reason: "length" },
    });
    post.mockResolvedValueOnce({
      data: { response: complete, done: true, done_reason: "stop" },
    });
    expect(
      (await getOnesaRouteDeps().generateOnesaReply(prompt, "en")).reply
    ).toBe(complete);
    expect(
      post.mock.calls.map(call => new URL(String(call[0])).pathname)
    ).toEqual(["/api/chat", "/api/generate", "/api/generate"]);
  });

  it.each([
    ["220", 512],
    ["", 1200],
    ["1500", 1500],
  ])(
    "uses a usable output budget with configuration %s",
    async (configured, expected) => {
      vi.stubEnv("ONESA_MAX_TOKENS", String(configured));
      post.mockResolvedValueOnce(cloudReply(complete));
      await getOnesaRouteDeps().generateOnesaReply(prompt, "en");
      expect(post.mock.calls[0][1].max_tokens).toBe(expected);
    }
  );

  it("stops recovery within the browser request budget rather than returning a partial reply", async () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);
    post.mockImplementationOnce(async () => {
      clock.mockReturnValue(now + 151_000);
      return cloudReply(repeated, "length");
    });
    await expect(
      getOnesaRouteDeps().generateOnesaReply(prompt, "en")
    ).rejects.toBeInstanceOf(IncompleteOnesaReplyError);
    expect(post).toHaveBeenCalledTimes(1);
  });
});

describe("Onesa when its providers are rate limited", () => {
  const start = Date.now();
  let clock: ReturnType<typeof vi.spyOn>;
  let primary: string;
  let secondary: string;
  let test = 0;

  const refusal = (status: number, headers = {}) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
      response: { status, headers },
    });
  const ask = () => getOnesaRouteDeps().generateOnesaReply(prompt, "en");
  const busyFor = (seconds: number) => ({
    response: { status: 429, headers: { "retry-after": seconds } },
  });
  const asked = () =>
    post.mock.calls
      .map(call => String(call[0]))
      .filter(url => url.endsWith("/chat/completions"))
      .map(url => (url.startsWith(primary) ? "primary" : "secondary"));

  // Anything not listed, including the local model, cannot be reached.
  function providers(answers: Record<string, () => unknown>) {
    post.mockReset();
    post.mockImplementation(async url => {
      const answer = Object.entries(answers).find(([base]) =>
        String(url).startsWith(base)
      )?.[1]();
      if (!answer) throw new Error("connect ECONNREFUSED");
      if (answer instanceof Error) throw answer;
      return answer;
    });
  }

  beforeEach(() => {
    vi.resetAllMocks();
    for (const key of Object.keys(process.env).filter(key =>
      key.startsWith("ONESA_")
    )) {
      vi.stubEnv(key, "");
    }
    // Back-off is remembered per address, so every test uses its own.
    test += 1;
    primary = `https://primary-${test}.onesa.test/v1`;
    secondary = `https://secondary-${test}.onesa.test/v1`;
    vi.stubEnv("ONESA_PROVIDER", "openai_compatible");
    vi.stubEnv("ONESA_GEMINI_API_KEY", "test-key");
    vi.stubEnv("ONESA_GEMINI_BASE_URL", primary);
    vi.stubEnv("ONESA_GEMINI_MODEL", "test-model");
    vi.stubEnv("ONESA_GROK_AI_BASE_URL", secondary);
    vi.stubEnv("ONESA_GROK_AI_API_KEY", "secondary-test-key");
    vi.stubEnv("ONESA_GROK_MODEL", "secondary-model");
    vi.stubEnv("ONESA_OLLAMA_URL", "http://127.0.0.1:11434");
    get.mockRejectedValue(new Error("connect ECONNREFUSED"));
    clock = vi.spyOn(Date, "now").mockReturnValue(start);
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("stays busy, not broken, while the limited provider is skipped and the backup fails", async () => {
    providers({
      [primary]: () => refusal(429),
      [secondary]: () => refusal(404),
    });
    await expect(ask()).rejects.toMatchObject(busyFor(10));

    post.mockClear();
    clock.mockReturnValue(start + 4_000);
    await expect(ask()).rejects.toMatchObject(busyFor(6));
    expect(asked()).toEqual(["secondary"]);
    expect(console.error).toHaveBeenLastCalledWith(
      "[onesa/chat] provider failed while others are busy",
      { upstreamStatus: 404 }
    );
  });

  it("says it is busy when every provider is still being skipped", async () => {
    providers({
      [primary]: () => refusal(429),
      [secondary]: () => refusal(429),
    });
    await expect(ask()).rejects.toMatchObject(busyFor(10));

    post.mockClear();
    await expect(ask()).rejects.toMatchObject(busyFor(10));
    expect(asked()).toEqual([]);
  });

  it("never gives a wait shorter than the time the provider is skipped", async () => {
    // The back-off is then 10.125 seconds, so the wait has to be rounded up.
    vi.mocked(Math.random).mockReturnValue(0.5);
    providers({
      [primary]: () => refusal(429, { "retry-after": "8" }),
      [secondary]: () => refusal(404),
    });
    await expect(ask()).rejects.toMatchObject(busyFor(11));

    providers({ [primary]: () => cloudReply(complete) });
    clock.mockReturnValue(start + 11_000);
    expect((await ask()).reply).toBe(complete);
    expect(asked()).toEqual(["primary"]);
  });

  it.each([
    ["1800", "20"],
    ["20", "1800"],
  ])(
    "gives the shorter wait when the providers ask for %s and %s seconds",
    async (first, second) => {
      providers({
        [primary]: () => refusal(429, { "retry-after": first }),
        [secondary]: () => refusal(429, { "retry-after": second }),
      });
      await expect(ask()).rejects.toMatchObject(busyFor(20));
    }
  );

  it.each([
    ["has an outage", () => refusal(500)],
    ["times out", () => new Error("timeout of 30000ms exceeded")],
    ["gives an unusable answer", () => cloudReply("Noted. Noted. Noted.")],
    ["has its answer cut off", () => cloudReply(repeated, "length")],
  ])(
    "does not pass on a long wait when the other provider only %s",
    async (_, failure) => {
      providers({
        [primary]: failure,
        [secondary]: () => refusal(429, { "retry-after": "1800" }),
      });
      await expect(ask()).rejects.toMatchObject(busyFor(10));
      clock.mockReturnValue(start + 5_000);
      await expect(ask()).rejects.toMatchObject(busyFor(10));

      providers({ [primary]: () => cloudReply(complete) });
      expect((await ask()).reply).toBe(complete);
    }
  );

  it("gives the full wait when the other provider cannot answer at all", async () => {
    providers({
      [primary]: () => refusal(429, { "retry-after": "1800" }),
      [secondary]: () => refusal(404),
    });
    await expect(ask()).rejects.toMatchObject(busyFor(1800));
  });

  it("gives the full wait when a provider has an outage and then sets a limit", async () => {
    vi.stubEnv("ONESA_GEMINI_FALLBACK_MODEL", "second-model");
    const answers = [refusal(500), refusal(429, { "retry-after": "1800" })];
    providers({
      [primary]: () => answers.shift(),
      [secondary]: () => refusal(404),
    });
    await expect(ask()).rejects.toMatchObject(busyFor(1800));
  });

  it("stays busy when a slow provider uses up the time for the request", async () => {
    vi.stubEnv("ONESA_GEMINI_FALLBACK_MODEL", "second-model");
    let now = start;
    providers({
      [primary]: () => {
        now += 200_000;
        clock.mockReturnValue(now);
        return new Error("timeout of 150000ms exceeded");
      },
      [secondary]: () => refusal(429, { "retry-after": "1800" }),
    });
    // The time runs out before the backup is asked, so put its limit in place first.
    vi.stubEnv("ONESA_GEMINI_BASE_URL", secondary);
    await expect(ask()).rejects.toMatchObject(busyFor(1800));

    vi.stubEnv("ONESA_GEMINI_BASE_URL", primary);
    post.mockClear();
    await expect(ask()).rejects.toMatchObject(busyFor(10));
    expect(asked()).toEqual(["primary"]);
  });

  it("notices a limit that another visitor's request ran into meanwhile", async () => {
    vi.stubEnv("ONESA_GEMINI_FALLBACK_MODEL", "second-model");
    let failFirst = () => {};
    let calls = 0;
    providers({
      [primary]: () => {
        calls += 1;
        return calls === 1
          ? new Promise((_, reject) => {
              failFirst = () => reject(refusal(404));
            })
          : refusal(429);
      },
      [secondary]: () => refusal(404),
    });
    const waiting = ask();
    await vi.waitFor(() => expect(calls).toBe(1));
    await expect(ask()).rejects.toMatchObject(busyFor(10));
    failFirst();
    await expect(waiting).rejects.toMatchObject(busyFor(10));
    expect(calls).toBe(2);
  });

  it("asks for at least a second when the limit ends during the request", async () => {
    providers({
      [primary]: () => refusal(429),
      [secondary]: () => refusal(404),
    });
    await expect(ask()).rejects.toMatchObject(busyFor(10));

    clock.mockReturnValue(start + 9_500);
    providers({
      [secondary]: () => {
        clock.mockReturnValue(start + 11_000);
        return refusal(404);
      },
    });
    await expect(ask()).rejects.toMatchObject(busyFor(1));
  });

  it("uses the local model while every provider is rate limited", async () => {
    providers({
      [primary]: () => refusal(429),
      [secondary]: () => refusal(429),
      "http://127.0.0.1:11434": () => ({
        data: {
          message: { content: complete },
          done: true,
          done_reason: "stop",
        },
      }),
    });
    expect((await ask()).reply).toBe(complete);
    expect((await ask()).reply).toBe(complete);
    expect(asked()).toEqual(["primary", "secondary"]);
  });

  it("still answers from the backup while the limited provider is skipped", async () => {
    providers({
      [primary]: () => refusal(429),
      [secondary]: () => cloudReply(complete),
    });
    expect((await ask()).reply).toBe(complete);
    expect((await ask()).reply).toBe(complete);
    expect(asked()).toEqual(["primary", "secondary", "secondary"]);
  });

  it("does not call a broken service busy when nothing is rate limited", async () => {
    providers({
      [primary]: () => refusal(404),
      [secondary]: () => refusal(401),
    });
    await expect(ask()).rejects.toMatchObject({ response: { status: 401 } });
  });
});

describe("Onesa output identity guard", () => {
  it.each([
    "I am Gemini.",
    "I’m Grok, built by xAI.",
    "I'm ChatGPT.",
    "I am an AI language model developed by Google.",
    "I am a helpful AI assistant created by OpenAI.",
    "My developer is Microsoft.",
    "My creators are Google.",
    "Google created me.",
    "As Gemini, I can help.",
    "As a large language model trained by Google, I can help.",
    "Grok here, ready to help.",
    "This is Gemini. How can I help?",
    "Hello, this is ChatGPT.",
    "I identify as Gemini.",
    "I am an AI assistant from Microsoft.",
    "I am named Nova.",
    "You are chatting with Perplexity.",
    "Onesa is actually Grok.",
    "Onesa AI is powered by Groq.",
    "My name is Nova.",
    "Ich bin Gemini.",
    "Ich heiße Perplexity.",
    "Ich wurde von Google entwickelt.",
    "Ndini Gemini.",
    "Ndakagadzirwa neGoogle.",
    "Ngingu Grok.",
    "I am a chatbot named Bard.",
    "I am an AI developed by Google.",
    "I was trained by a team at Google.",
    "I'm a helpful assistant named Gemini.",
    "I am Chat GPT.",
    "Ich bin ein Sprachmodell von Google.",
  ])("corrects another identity or origin claim: %s", reply => {
    expect(
      getOnesaRouteDeps().enforceOnesaIdentityGuard(reply, "en")
    ).toContain("I am Onesa");
  });

  it.each([
    "I am Onesa, an AI assistant for Zimbabwe and the African continent.",
    "I am not Gemini. I am Onesa.",
    "Gemini was created by Google. Grok is a separate product.",
    "I can explain how ChatGPT was developed by OpenAI.",
    "Tools such as Gemini and Grok can be compared for your task.",
    "As an AI assistant, I can help you compare the available tools.",
    "My name is Onesa.",
    "Open the map app; this is Google Maps, and it works offline.",
    "Ask them im Google Play Store.",
  ])("preserves Onesa answers and ordinary platform discussions: %s", reply => {
    expect(getOnesaRouteDeps().enforceOnesaIdentityGuard(reply, "en")).toBe(
      reply
    );
  });
});
