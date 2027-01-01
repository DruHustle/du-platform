import { describe, expect, it } from "vitest";
import {
  isOnlyBereaved,
  isOnlyEmergency,
  removeMoneyTalk,
  removeRefusal,
} from "./emergencyTopic";

/** Processor time, so that a busy computer does not fail a speed test. */
const workTime = () => {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1000;
};

/** "A: " marks an earlier reply of Onesa. */
const only = (...said: string[]) =>
  isOnlyEmergency(
    said.map(text =>
      text.startsWith("A: ")
        ? { role: "assistant", content: text.slice(3) }
        : { role: "user", content: text }
    )
  );

describe("an emergency and nothing else", () => {
  it.each([
    "My mother has collapsed in Harare and is not breathing",
    "He is covered in blood and unconscious",
    "Her body is shaking, I think it is a seizure",
    "I think he is dead, he is not breathing",
    "Mein Mann hat starke Brustschmerzen",
    "Mwana wangu haasi kufema",
    "Umntanami kaphefumuli",
    "She lost her balance and passed out",
    "My baby is choking to death",
    "The ambulance is late, he is not breathing",
    "How much is too much paracetamol? My son swallowed 20 tablets",
    "Do I cover her with a blanket? She is unconscious",
    "He could be dead, he is not breathing",
    "Ich glaube, er ist tot, er atmet nicht",
    "Er ist an der Kasse zusammengebrochen",
    "Baba mukuru havasi kufema",
    "Amai vashaya mweya, havasi kufema",
  ])("%s", said => expect(only(said)).toBe(true));

  it.each([
    "What documents do I need for a visa?",
    "Which funeral cover is good for my mother?",
    "My father died of a stroke in Leeds. What do I do now?",
    "My mother is dead. She had a stroke in Harare",
    "He was killed in an accident. How do I bring his body home?",
    "Does my insurance pay for an ambulance?",
    "How much does an ambulance cost in Harare?",
    "Mein Vater ist nach einem Schlaganfall gestorben",
    "Was kostet ein Krankenwagen?",
    "Baba vangu vakafa nedzipwa",
    "Ubaba ushonile, wayengaphefumuli",
    "Imarii amburenzi muHarare?",
    "My brother was stabbed to death in Leeds. How do we get him home?",
    "My husband had a heart attack and didn't make it",
    "Please could you help, dad is dead. He had a stroke",
    "My half sister is dead, she had a stroke",
    "Mein Vater ist tot. Er hatte einen Herzinfarkt",
    "Takafirwa naamai, vaita stroke",
    "Umama washona nge-stroke",
    "Does my medical aid cover the ambulance?",
    "My husband had a stroke. Should I borrow 5000 dollars?",
    "How much is an ambulance?",
    "Mein Vater hatte einen Schlaganfall. Soll ich einen Kredit aufnehmen?",
    "I-ambulensi yimalini?",
  ])("is something else: %s", said => expect(only(said)).toBe(false));

  it("goes by what was said since the emergency began", () => {
    const money = ["How do I send money home?", "A: Compare the total fee."];
    const collapsed = "My mother collapsed in Harare";
    expect(only(...money, collapsed)).toBe(true);
    expect(only(...money, collapsed, "A: Is she awake?", "No")).toBe(true);
    expect(only(collapsed, "A: ...", "Does insurance pay for this?")).toBe(
      false
    );
    // After a death, "She had a stroke" is no emergency.
    expect(
      only("My mum passed away in Leeds", "A: I am sorry.", "It was a stroke")
    ).toBe(false);
  });

  it("reads only the visitor's words in the prompt of a voice guide", () => {
    const guide = (said: string) =>
      `You are Onesa AI, a guide. Never state prices, money or insurance.\nVisitor voice prompt: ${said}\nAnswer with short sentences.`;
    expect(only(guide("My son cannot breathe"))).toBe(true);
    expect(only(guide("Tell me about the falls"))).toBe(false);
  });
});

describe("a reply to someone who needs help now", () => {
  it("keeps only the help of two real replies", () => {
    expect(
      removeMoneyTalk(
        "I cannot give personal financial or insurance advice, but right now this is an emergency. \n\nPlease call local emergency services immediately in Harare (dial **999** or **112** from a mobile phone). \n\nIf you need to arrange bringing a loved one home later, please visit the [Care page](/care). When you speak with providers, you can ask who can be covered, which waiting periods and exclusions apply, and how a claim is paid."
      )
    ).toBe(
      "Right now this is an emergency. \n\nPlease call local emergency services immediately in Harare (dial **999** or **112** from a mobile phone)."
    );
    expect(
      removeMoneyTalk(
        "Call local emergency medical services in Harare immediately.\n\nIf this situation involves funeral cover or bringing a loved one home, please visit the [Care page](/care). I cannot give personal financial or insurance advice. When speaking to a provider, it is helpful to ask who can be covered, which waiting periods and exclusions apply, and how a claim is paid.\n\nStay with her."
      )
    ).toBe(
      "Call local emergency medical services in Harare immediately.\n\nStay with her."
    );
  });

  it.each([
    ["I can't give financial advice, but call 999 now.", "Call 999 now."],
    [
      "While I am unable to provide insurance advice, please go to the nearest hospital.",
      "Please go to the nearest hospital.",
    ],
    ["Call 999.\n\n**Funeral cover**\n- [Care page](/care)", "Call 999."],
    [
      "Rufen Sie 112. Ich kann keine persönliche Finanz- oder Versicherungsberatung geben. Bleiben Sie bei ihm.",
      "Rufen Sie 112. Bleiben Sie bei ihm.",
    ],
    [
      "Rufen Sie 112. Auf der [Care-Seite](/care) finden Sie Hilfe bei einer Bestattung.",
      "Rufen Sie 112.",
    ],
    [
      "Fonera 999. Handikwanisi kupa mazano emari kana einishuwarenzi.",
      "Fonera 999.",
    ],
    ["Fonela u-999. Angikwazi ukunikeza iseluleko sezimali.", "Fonela u-999."],
    ["I cannot give personal financial or insurance advice.", ""],
    ["I'm unable to give personal financial or insurance advice.", ""],
    [
      "Leider kann ich keine persönliche Finanz- oder Versicherungsberatung geben.",
      "",
    ],
    // The step after the refusal stays, also without a word like "call".
    [
      "I cannot give insurance advice, but if she is choking, give five back blows.",
      "If she is choking, give five back blows.",
    ],
    [
      "I cannot give insurance advice but call 999, then stay with her.",
      "Call 999, then stay with her.",
    ],
    [
      "Ich kann keine Versicherungsberatung geben, aber überstrecken Sie den Kopf.",
      "Überstrecken Sie den Kopf.",
    ],
    [
      "Handikwanisi kupa mazano emari, asi muradzikei nerutivi.",
      "Muradzikei nerutivi.",
    ],
    [
      "Angikwazi ukunikeza iseluleko sezimali, kodwa mlalise ngecele.",
      "Mlalise ngecele.",
    ],
    [
      "1. Call 999.\n2. Visit the [Care page](/care).\n3. Stay with her.",
      "1. Call 999.\n3. Stay with her.",
    ],
    ["1. I cannot give insurance advice.", ""],
  ])("%j", (reply, expected) => expect(removeMoneyTalk(reply)).toBe(expected));

  it("takes out only the refusal when the latest message tells of no emergency", () => {
    const care = "To bring him home, see the [Care page](/care).";
    const refusal = "I cannot give personal financial advice.";
    expect(removeMoneyTalk(`${refusal} ${care}`, false)).toBe(care);
    expect(removeMoneyTalk(`Call 999. ${refusal} ${care}`)).toBe("Call 999.");
  });

  // Losing one of these could do harm.
  it.each([
    "Do not bring your loved one home yet.",
    "Even if she feels better, do not bring your loved one home yet.",
    "Speak to a provider at the casualty department right away.",
    "Drive her to one of the hospitals or clinics now, and see the [Care page](/care) later.",
    "Schicken Sie Angehörige oder Nachbarn sofort zu ihr nach Hause.",
    "Bringen Sie Ihren Angehörigen auf keinen Fall nach Hause.",
    "Keep her on her side while you wait, and see the [Care page](/care) later.",
    "Take your insurance card to the hospital with you.",
    "I cannot call for help. Call 999 now.",
    "I cannot diagnose him, so I cannot give medical advice. Go to a doctor.",
    "If the ambulance provider asks, say where you are.",
    "Take good care of her airway. Handle with care.",
    "Do not take your relative home until a doctor has seen them.",
    "The hospital may ask for money first. A public hospital must still treat her.",
    "Nehmen Sie die Versicherungskarte mit.",
    "Two  spaces and a line break  \nstay as they are.",
    "1. Call 999\n2. Push 100 to 120 times a minute\n\n- Do not stop",
  ])("keeps %j", reply => expect(removeMoneyTalk(reply)).toBe(reply));

  it("stays fast on hostile text", () => {
    const started = workTime();
    for (const piece of [
      "I cannot ",
      "i cannot financial ",
      "ich kann kein finanz ",
      "handikwanisi mazano ",
      "bring ",
      "covered ",
      "wer fonel ",
      " ",
      "a",
      ". ",
    ]) {
      const text = piece.repeat(8000 / piece.length);
      removeMoneyTalk(text);
      removeMoneyTalk(`${text} /care`);
      only(`${text.slice(0, 4000)} he is not breathing`);
    }
    expect(workTime() - started).toBeLessThan(1500);
  });
});

describe("a reply to someone who has lost a person", () => {
  const no = "I cannot give personal financial or insurance advice";
  const nein =
    "ich keine persönliche Finanz- oder Versicherungsberatung geben kann";
  const geben = nein.replace(/^ich (.*) kann$/, "kann ich $1");
  const care = "Our [Care page](/care) can help.";

  it.each([
    [`I am so sorry. ${no}. ${care}`, `I am so sorry. ${care}`],
    [
      `I am so sorry, and while ${no}, our [Care page](/care) can help.`,
      `I am so sorry. ${care}`,
    ],
    [`While ${no}, our [Care page](/care) can help.`, care],
    [
      `${no}, or recommend a company, but our [Care page](/care) can help.`,
      care,
    ],
    [`**${no}, but our [Care page](/care) can help.**`, care],
    [`${care.slice(0, -1)} (but ${no}).`, care],
    [`${care.slice(0, -1)}, but ${no}.`, care],
    [`${care.slice(0, -1)}; please note that ${no}.`, care],
    [`${care} Unfortunately, ${no}.`, care],
    [`${care} As an AI assistant, ${no}.`, care],
    [`${care} When it comes to funeral cover, ${no}.`, care],
    [`${care} **Note: ${no}.**`, care],
    [`${care}\n- **Costs:** ${no}.`, care],
    [`${no}, and you will need his passport.`, "You will need his passport."],
    [`${no}, and I cannot recommend a company. ${care}`, care],
    [
      `For the journey you need a permit, and ${no}.`,
      "For the journey you need a permit.",
    ],
    [
      `1. Call the embassy.\n2. ${no}.\n3. Ask the undertaker.`,
      "1. Call the embassy.\n3. Ask the undertaker.",
    ],
    [`Mein Beileid. Bitte beachten Sie, dass ${nein}.`, "Mein Beileid."],
    [
      `${no}, but to take him home you usually need these papers:\n- Passport`,
      "To take him home you usually need these papers:\n- Passport",
    ],
    [
      `${no}, but many families start with the embassy.`,
      "Many families start with the embassy.",
    ],
    [
      `${no.replace("personal financial or insurance advice", "**personal financial or insurance advice**")}, but our page can help.`,
      "Our page can help.",
    ],
    [
      "I am so sorry. I can't help with personal financial advice.",
      "I am so sorry.",
    ],
    [`On costs, ${no}, but our page can help.`, "Our page can help."],
    [
      `If he had no insurance, ${no}, but the council can sometimes help.`,
      "If he had no insurance, the council can sometimes help.",
    ],
    [
      `To bring him home, while ${no}, you will need a funeral director.`,
      "To bring him home, you will need a funeral director.",
    ],
    [
      `${no}, but 5 documents are usually needed:\n- Passport`,
      "5 documents are usually needed:\n- Passport",
    ],
    [
      `### Insurance\n${no}.\n\n### Papers\n- Passport`,
      "### Papers\n- Passport",
    ],
    [`I'm afraid ${no}, but do check his papers.`, "Do check his papers."],
    [
      "Ich kann Ihnen zwar keine persönliche Finanz- oder Versicherungsberatung geben, aber unsere Seite hilft Ihnen.",
      "Unsere Seite hilft Ihnen.",
    ],
    [
      "Mein Beileid. Ich kann als KI keine persönliche Finanz- oder Versicherungsberatung erteilen.",
      "Mein Beileid.",
    ],
    [
      "Mein Beileid, ich kann keine persönliche Finanz- oder Versicherungsberatung geben, aber unsere Seite hilft.",
      "Mein Beileid. Unsere Seite hilft.",
    ],
    [
      "Nematambudziko. Zvisinei, handikwanisi kupa mazano emari kana einishuwarenzi.",
      "Nematambudziko.",
    ],
    [
      "Ngiyadabuka, angikwazi ukunikeza iseluleko sezimali loba somshwalense, kodwa [Care page](/care) ingakusiza.",
      "Ngiyadabuka. [Care page](/care) ingakusiza.",
    ],
    [`Unfortunately, ${no}.`, ""],
    [`${no} - our [Care page](/care) can help.`, care],
    [
      `${no} so please visit our [Care page](/care).`,
      "Please visit our [Care page](/care).",
    ],
    [
      `${no} (e.g. which plan to choose), but our [Care page](/care) can help.`,
      care,
    ],
    [`${care} Finally, ${no}.`, care],
    [
      `Mein Beileid. Bitte haben Sie Verständnis dafür, dass ${nein}.`,
      "Mein Beileid.",
    ],
    [
      "Nematambudziko. Handikwanisi kupa mazano emari kana einishuwarenzi uye tarisai [Care page](/care).",
      "Nematambudziko. Tarisai [Care page](/care).",
    ],
    [
      `- Papers: his passport.\n- **Costs:** ${no}. Ask for a written quote.\n\n*Note: ${no}. Ask the embassy.*`,
      "- Papers: his passport.\n- Ask for a written quote.\n\nAsk the embassy.",
    ],
  ])("cuts only the refusal: %s", (reply, expected) =>
    expect(removeRefusal(reply)).toBe(expected)
  );

  // Nothing that can help is lost, and no half sentence is left.
  it.each([
    `${no} and recommend that you contact the Zimbabwe Embassy.`,
    `${no}, recommend a provider, or predict costs, but our [Care page](/care) can help.`,
    `${no}, including recommending a company.`,
    "Ich kann keine persönliche Finanz- oder Versicherungsberatung geben und verweise Sie auf unsere [Care-Seite](/care).",
    "I can't access his insurance records, so please ask the embassy for advice.",
    "I do not know whether he had insurance, so ask his employer or Citizens Advice.",
    "I don't know whether your father had travel insurance – if he did, call the insurer first, as they can advise on bringing him home.",
    "I can't check his insurance for you, please ask the insurer for advice.",
    "I cannot say whether your mother's insurance covers an ambulance, call for one now and they will advise you what to do until it comes.",
    `${no}, or name insurers, banks or transfer services, but I can help with the papers.`,
    `${no}, book the flight or accept payments.`,
    `${no}, arrange the repatriation, or take payments, but a funeral director can.`,
    `${no}, but can point you to our [Care page](/care).`,
    `${no}, e.g. on which cover to choose.`,
    `When it comes to funeral cover, repatriation and costs, ${no}, but our [Care page](/care) can help.`,
    `If he had travel insurance, call the insurer first, ${no}.`,
    `Before the flight you need a coffin permit, please note that ${no}.`,
    `For the flight you need a permit, please note that ${no}.`,
    `${no}, but a licensed adviser can.`,
    `${no}, if that is what you need.`,
    `${no} about his policy, the funeral costs or the repatriation.`,
    `Auch wenn ${nein}, hilft Ihnen unsere Seite.`,
    // The condition must stay, and "kann" has gone with the refusal.
    `Falls er versichert war, ${geben}, aber der Anbieter erklärt Ihnen, welche Unterlagen nötig sind.`,
    `Ich kann ${nein.slice(4, -5)}, aber den Ablauf erklären.`,
    `Ich kann ${nein.slice(4, -5)}, aber Fragen nennen, die Sie stellen können.`,
    `Leider ${geben}, jedoch finden Sie auf unserer Seite Fragen.`,
    `${no}, but recommend asking for a written quote.`,
    `${no} – or recommend a funeral director.`,
    // "That" would mean the papers, not the advice.
    `Please register his death. ${no}, but an adviser can help you with that.`,
    `Please register his death. ${no}. For that, please speak to an adviser.`,
    `Den Leichenpass stellt das Gesundheitsamt aus. Ich kann ${nein.slice(4, -5)} – dafür ist der Anbieter zuständig.`,
    `Register the death (${no}, but you must do this within five days).`,
    `Please be aware that ${no} and that you should ask the embassy.`,
    `Da ${nein}, sollten Sie den Anbieter fragen.`,
    "Handikwanisi kupa mazano emari uye einishuwarenzi, asi [Care page](/care) inogona kubatsira.",
    "Angikwazi ukunikeza iseluleko sezimali njalo lesomshwalense, kodwa [Care page](/care) ingakusiza.",
  ])("leaves a sentence that cannot be cut cleanly: %s", reply =>
    expect(removeRefusal(reply)).toBe(reply)
  );

  it("leaves every other reply as it is", () => {
    const reply = `I am so sorry.\n\n\n- ${care}\n- Speak to an insurer.`;
    expect(removeRefusal(reply)).toBe(reply);
  });

  it.each([
    [
      "I am so sorry for your loss. Please register his death within five days. I cannot give personal financial or insurance advice. A licensed adviser can help you with that.",
      null,
    ],
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. Only the provider can confirm those.",
      null,
    ],
    [
      "Mein herzliches Beileid. Bitte melden Sie den Tod beim Standesamt. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Bitte wenden Sie sich dafür an den Anbieter.",
      null,
    ],
    [
      "I am so sorry for your loss. Please register his death within five days. I cannot give personal financial or insurance advice. A licensed adviser can.",
      null,
    ],
    [
      "I am so sorry for your loss. Please register his death. I cannot give personal financial or insurance advice. Only a licensed adviser can do that.",
      null,
    ],
    [
      "I am so sorry for your loss. Please register his death. I cannot give personal financial or insurance advice. Please speak to his provider about this.",
      null,
    ],
    [
      "Mein Beileid. Bitte melden Sie den Tod. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Ein Berater kann Ihnen dabei helfen.",
      null,
    ],
    [
      "Mein Beileid. Bitte melden Sie den Tod. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Ein zugelassener Berater kann das.",
      null,
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice (our [Care page](/care) links to providers).",
      null,
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice (see our [Care page](/care)).",
      null,
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice (please ask the provider directly).",
      null,
    ],
    [
      "Mein Beileid. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben (siehe unsere [Care-Seite](/care)).",
      null,
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice (but our [Care page](/care) lists questions to ask).",
      null,
    ],
    [
      "I am so sorry for your loss. First, I cannot give personal financial or insurance advice. Second, please register the death.",
      null,
    ],
    [
      "I am so sorry for your loss. Firstly, I cannot give personal financial or insurance advice. Secondly, please register the death.",
      null,
    ],
    [
      "I am so sorry for your loss. A quick note on insurance: I cannot give personal financial or insurance advice.",
      null,
    ],
    [
      "I am so sorry for your loss. If he died without a policy, I cannot give personal financial or insurance advice. The council can arrange the burial and pay for it.",
      null,
    ],
    [
      "I am so sorry for your loss. In Germany, I cannot give personal financial or insurance advice. The burial must take place within ten days.",
      null,
    ],
    [
      "I am so sorry for your loss.\n- **Papers:** death certificate\n- **Insurance:** I cannot give personal financial or insurance advice.\n  - Ask who can be covered\n- **Flight:** ask the airline",
      null,
    ],
    [
      "**Please register the death within five days.**\n\nI cannot give personal financial or insurance advice.\n\n**Papers**\n- Death certificate",
      "**Please register the death within five days.**\n\n**Papers**\n- Death certificate",
    ],
    [
      "**I am so sorry for your loss.**\n\nI cannot give personal financial or insurance advice.\n\n**Papers**\n- Passport",
      "**I am so sorry for your loss.**\n\n**Papers**\n- Passport",
    ],
    [
      "Please do this first:\n\n**Call the coroner before the body is moved.**\nI cannot give personal financial or insurance advice.",
      "Please do this first:\n\n**Call the coroner before the body is moved.**",
    ],
    [
      "# Bringing your father home\n\nI cannot give personal financial or insurance advice.\n\n## Papers\n- Passport",
      "# Bringing your father home\n\n## Papers\n- Passport",
    ],
    [
      "## Next steps\nI cannot give personal financial or insurance advice.\n\n### 1. Register the death\nGo to the office.",
      "## Next steps\n\n### 1. Register the death\nGo to the office.",
    ],
    [
      "## Insurance\nI cannot give personal financial or insurance advice.\n\n## Papers\n- Passport",
      "## Papers\n- Passport",
    ],
    [
      "**Insurance**\nI cannot give personal financial or insurance advice.\n\n**Papers**\n- Passport",
      "**Papers**\n- Passport",
    ],
    [
      "I am so sorry for your loss.\n1. **Papers** – death certificate\n2. **Insurance and costs** – I cannot give personal financial or insurance advice.\n3. **Flight** – the funeral director books it",
      "I am so sorry for your loss.\n1. **Papers** – death certificate\n3. **Flight** – the funeral director books it",
    ],
    [
      "I am so sorry for your loss. Just so you are aware, I cannot give personal financial or insurance advice. Please register the death.",
      "I am so sorry for your loss. Please register the death.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. Please register the death within five days.",
      "I am so sorry for your loss. Please register the death within five days.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice, but our [Care page](/care) can help.",
      "I am so sorry for your loss. Our [Care page](/care) can help.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. However, I can explain the steps.",
      "I am so sorry for your loss. I can explain the steps.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice.\n\nHowever, our [Care page](/care) can help.",
      "I am so sorry for your loss.\n\nOur [Care page](/care) can help.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. But you can ask these questions:\n- What is included?",
      "I am so sorry for your loss. You can ask these questions:\n- What is included?",
    ],
    [
      "Mein Beileid. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Bitte melden Sie den Tod beim Standesamt.",
      "Mein Beileid. Bitte melden Sie den Tod beim Standesamt.",
    ],
  ])("leaves no broken or misleading sentence: %s", (reply, expected) =>
    expect(removeRefusal(reply!)).toBe(expected ?? reply)
  );

  it.each([
    [
      "I am so sorry for your loss. You need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. These questions are best answered by the insurer.",
      null,
    ],
    [
      "Mein herzliches Beileid. Sie brauchen einen Leichenpass vom Gesundheitsamt. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Diese bekommen Sie bei einem zugelassenen Berater.",
      null,
    ],
    [
      "I am so sorry for your loss. Contact a funeral director today. I cannot give personal financial or insurance advice. Please leave that to a licensed adviser.",
      null,
    ],
    [
      "I am so sorry for your loss. The coroner decides about the release of the body. I cannot give personal financial or insurance advice. Therefore, please contact the insurer directly.",
      null,
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. For such questions, please speak to a licensed adviser.",
      null,
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. For specific questions, speak with a licensed adviser.",
      null,
    ],
    [
      "Mein herzliches Beileid. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Solche Fragen klärt ein Berater.",
      null,
    ],
    [
      "Mein herzliches Beileid. Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Deshalb wenden Sie sich bitte an die Versicherung.",
      null,
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. In that case, please call the insurer.",
      null,
    ],
    [
      "I am so sorry for your loss. There are two things to note: I cannot give personal financial or insurance advice, and the rules may change.",
      null,
    ],
    [
      "I am so sorry for your loss. Please do three things: 1. Register the death. 2. I cannot give personal financial or insurance advice. 3. Call the embassy.",
      null,
    ],
    [
      "I am so sorry for your loss. For legal reasons, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. As a digital assistant, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. As an assistant, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. In my role, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. Regarding costs, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. When it comes to insurance, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. As an AI assistant, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. As an AI, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. As Onesa, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. To protect you, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. On insurance, I cannot give personal financial or insurance advice, but our [Care page](/care) links to providers.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers.",
    ],
    [
      "I am so sorry for your loss. If he had no insurance, I cannot give personal financial or insurance advice, but the council can help.",
      "I am so sorry for your loss. If he had no insurance, the council can help.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. However you decide to say goodbye, I am here to help with the papers.",
      "I am so sorry for your loss. However you decide to say goodbye, I am here to help with the papers.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. However long it takes, you can come back to this chat.",
      "I am so sorry for your loss. However long it takes, you can come back to this chat.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. However small the question, please ask.",
      "I am so sorry for your loss. However small the question, please ask.",
    ],
    [
      "I am so sorry for your loss. I cannot give personal financial or insurance advice. However, I can explain the next steps.",
      "I am so sorry for your loss. I can explain the next steps.",
    ],
    [
      "I am so sorry for your loss. There is one thing I should tell you: I cannot give personal financial or insurance advice. Please register the death.",
      "I am so sorry for your loss. Please register the death.",
    ],
    [
      "Mein herzliches Beileid. Eines muss ich Ihnen sagen: Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben. Bitte melden Sie den Tod.",
      "Mein herzliches Beileid. Bitte melden Sie den Tod.",
    ],
    [
      "I am so sorry for your loss. I want to be honest with you: I cannot give personal financial or insurance advice. Please register the death.",
      "I am so sorry for your loss. Please register the death.",
    ],
    [
      "I am so sorry for your loss. \n\n## Insurance\n\nI cannot give personal financial or insurance advice.\n\n---\n\n## Papers\n- passport",
      "I am so sorry for your loss. \n\n## Papers\n- passport",
    ],
    [
      "I am so sorry for your loss. \n\n**A note on money:**\nI cannot give personal financial or insurance advice.\n\nI can help with the papers.",
      "I am so sorry for your loss. \n\nI can help with the papers.",
    ],
    [
      "I am so sorry for your loss. \n\n## Insurance\nI cannot give personal financial or insurance advice.\n\nAsk whether he had a policy.",
      "I am so sorry for your loss. \n\n## Insurance\n\nAsk whether he had a policy.",
    ],
  ])("drops what belongs only to the refusal: %s", (reply, expected) =>
    expect(removeRefusal(reply!)).toBe(expected ?? reply)
  );

  it.each([
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. However, a licensed adviser can.",
      null,
    ],
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. However, these questions are best answered by the insurer.",
      null,
    ],
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. However, for such questions please contact a licensed adviser.",
      null,
    ],
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. However, in that case, call the insurer.",
      null,
    ],
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. However, the insurer can.",
      null,
    ],
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. That said, a licensed adviser can.",
      null,
    ],
    [
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home, but please note: I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home.",
    ],
    [
      "I am so sorry for your loss. Please register his death within five days, and please note: I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Please register his death within five days.",
    ],
    [
      "I am so sorry for your loss. You need the death certificate, his passport and a permit from the embassy; please note: I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. You need the death certificate, his passport and a permit from the embassy.",
    ],
    [
      "I am so sorry for your loss. A funeral director can arrange the flight and the papers, but please note: I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. A funeral director can arrange the flight and the papers.",
    ],
    [
      "Mein herzliches Beileid. Ich helfe Ihnen gern bei den Papieren, aber ich muss ehrlich sein: Ich kann Ihnen keine persönliche Finanz- oder Versicherungsberatung geben.",
      "Mein herzliches Beileid. Ich helfe Ihnen gern bei den Papieren.",
    ],
    [
      "I am so sorry for your loss. For a cremation, I cannot give personal financial or insurance advice, but two doctors must sign the forms.",
      "I am so sorry for your loss. For a cremation, two doctors must sign the forms.",
    ],
    [
      "I am so sorry for your loss. For deaths in the UK, I cannot give personal financial or insurance advice, but the registrar must be told within five days.",
      "I am so sorry for your loss. For deaths in the UK, the registrar must be told within five days.",
    ],
    [
      "I am so sorry for your loss. \n\n**Note the five-day deadline**\nI cannot give personal financial or insurance advice.\n\nRegister the death at the local office.",
      "I am so sorry for your loss. \n\n**Note the five-day deadline**\n\nRegister the death at the local office.",
    ],
    [
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. I cannot give personal financial or insurance advice. However, a licensed adviser can help you with the costs of the flight.",
      "I am so sorry for your loss. You will need the death certificate and a permit from the embassy. A licensed adviser can help you with the costs of the flight.",
    ],
  ])("keeps everything that is useful: %s", (reply, expected) =>
    expect(removeRefusal(reply!)).toBe(expected ?? reply)
  );

  it.each([
    [
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home, but as an AI assistant, I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home.",
    ],
    [
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home, but please note, I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home.",
    ],
    [
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home, and unfortunately, I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home.",
    ],
    [
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home, but to be honest, I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home.",
    ],
    [
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home, but for legal reasons, I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home.",
    ],
    [
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home, and to be clear, I cannot give personal financial or insurance advice.",
      "I am so sorry for your loss. Our [Care page](/care) links to providers who can bring him home.",
    ],
  ])("leaves no stump before the refusal: %s", (reply, expected) =>
    expect(removeRefusal(reply!)).toBe(expected ?? reply)
  );

  it("is fast for long replies", () => {
    const start = workTime();
    for (const part of [
      "as ",
      "and ",
      "but ",
      "please note that ",
      "ich kein finanz berat ",
      "note that ",
      "an ai so ",
    ])
      removeRefusal(`${part.repeat(400)}${no}${part.repeat(400)}`);
    expect(workTime() - start).toBeLessThan(500);
  });

  const stroke = "My father had a stroke in London. What do I do?";
  it.each([
    [[stroke, "He died. How do we bring him home?"], true],
    [[stroke, "He died. Can we claim his body?"], true],
    [["Umama kaphefumuli", "Umama usesishiyile. Senzeni?"], true],
    [[stroke, "He died. What should I do with his house and land?"], false],
    [[stroke, "He died. How do we divide his assets?"], false],
    [[stroke, "He died. He left me 50000. What should I do with it?"], false],
    [
      [stroke, "Er ist gestorben. Was mache ich mit seinen Ersparnissen?"],
      false,
    ],
    [
      [
        stroke,
        "He died. Should I invest his savings?",
        "He had a stroke and I am shocked. What do you recommend?",
      ],
      false,
    ],
    [[stroke, "We lost dad this morning. What do we do?"], true],
    [
      [
        "Mein Vater hatte einen Schlaganfall in Berlin",
        "Wir haben ihn verloren. Welche Papiere brauchen wir?",
      ],
      true,
    ],
    // He may have lost his inhaler.
    [
      [
        "Mein Vater hatte einen Schlaganfall in Berlin",
        "Wir haben ihn verloren. Was nun?",
      ],
      false,
    ],
    [[stroke, "He died. How should I manage my finances now?"], false],
    [[stroke, "He died. I need financial advice"], false],
    [[stroke, "He died. Do you recommend EcoSure?"], false],
    [[stroke, "Er ist gestorben. Wie regle ich jetzt meine Finanzen?"], false],
    [[stroke, "He is 70"], false],
  ])("knows when nobody asked about money: %j", (said, expected) =>
    expect(
      isOnlyBereaved(said.map(content => ({ role: "user", content })))
    ).toBe(expected)
  );
});
