import { describe, expect, it } from "vitest";
import { isOnlyEmergency, removeMoneyTalk } from "./emergencyTopic";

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
