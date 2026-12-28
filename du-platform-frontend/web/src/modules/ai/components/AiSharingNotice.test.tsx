import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import de from "../../../../public/locales/de/translation.json";
import en from "../../../../public/locales/en/translation.json";
import nd from "../../../../public/locales/nd/translation.json";
import sn from "../../../../public/locales/sn/translation.json";
import AiSharingNotice from "./AiSharingNotice";

const sharing = vi.hoisted(() => ({ allowed: false }));
vi.mock("@/modules/ai/lib/aiSharing", () => ({
  useAiSharing: () => ({ ...sharing, allow: vi.fn(), withdraw: vi.fn() }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      key.split(".").reduce<any>((value, part) => value?.[part], en) as string,
  }),
}));

const kinds = ["chat", "planner", "voice"] as const;
const render = (kind: (typeof kinds)[number]) =>
  renderToStaticMarkup(
    <Router ssrPath="/">
      <AiSharingNotice kind={kind} />
    </Router>
  );

afterEach(() => {
  sharing.allowed = false;
});

describe("the notice about sharing with the AI companies", () => {
  it.each(kinds)(
    "asks for %s with one real button and a privacy link",
    kind => {
      const html = render(kind);
      expect(html.match(/<button/g)).toHaveLength(1);
      expect(html).toMatch(/<button[^>]*type="button"[^>]*>Allow sharing</);
      expect(html).toContain("min-h-11");
      expect(html).toContain('href="/privacy-policy"');
      expect(html).toContain(en.ai_sharing[kind].title);
      expect(html).not.toContain("Stop sharing");
    }
  );

  it("says that sharing is on and offers to stop it", () => {
    sharing.allowed = true;
    const html = render("chat");
    expect(html).toContain(en.ai_sharing.on);
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Stop sharing</);
    expect(html).not.toContain("Allow sharing");
  });

  it("names every company that receives the data, in every language", () => {
    for (const { ai_sharing: text } of [en, de, sn, nd]) {
      for (const kind of kinds)
        for (const company of ["Google Gemini", "Groq", "Cerebras"])
          expect(text[kind].text).toContain(company);
      expect(text.voice.text).toContain("ElevenLabs");
    }
  });
});
