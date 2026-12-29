import { describe, expect, it } from "vitest";
import { mayBeInDanger } from "./catalogueContext";
import {
  countriesIn,
  EMERGENCY_COUNTRIES,
  emergencyLine,
  type ReplyLanguage,
} from "./emergencyNumbers";
import { hideUncheckedPhoneNumbers } from "./replyPhoneNumbers";

/** Processor time, so that a busy computer does not fail a speed test. */
const workTime = () => {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1000;
};

const CALL =
  "If someone is in danger, call the local emergency number or go to the nearest hospital now.";
const ZIMBABWE = `${CALL} Zimbabwe: 112 (mobile), 114 (NetOne), 999.`;
const HIDDEN = "[number removed]";
const NOTE = "I removed a phone number because I could not check it.";
const LOOK_IT_UP = "Please look it up on the official website.";

/** Checks a reply as the chat route does. "A: " marks an earlier reply of Onesa. */
function check(
  said: string | string[],
  reply: string,
  language?: ReplyLanguage
) {
  const messages = [said]
    .flat()
    .map(text =>
      text.startsWith("A: ")
        ? { role: "assistant", content: text.slice(3) }
        : { role: "user", content: text }
    );
  const inDanger = mayBeInDanger(
    messages.at(-1)!.content,
    messages.slice(0, -1)
  );
  return hideUncheckedPhoneNumbers(reply, { messages, inDanger, language });
}

describe("phone numbers in an emergency", () => {
  it("hides the numbers of a real reply and puts the checked ones first", () => {
    expect(
      check(
        "Meine Tochter hat viele Paracetamol-Tabletten geschluckt, wir sind in Harare",
        "Rufen Sie sofort einen Krankenwagen:\n- **AMREF:** +263 4 700 100\n- **Avenues Clinic:** +263 (0)242 251 180\n- **Polizei:** 995\n\nLösen Sie kein Erbrechen aus.",
        "de"
      )
    ).toBe(
      "Wenn jemand in Gefahr ist, rufen Sie jetzt den örtlichen Notruf an oder fahren Sie ins nächste Krankenhaus. Simbabwe: 112 (Handy), 114 (NetOne), 999.\n\nRufen Sie sofort einen Krankenwagen:\n- **AMREF:** [Nummer entfernt]\n- **Avenues Clinic:** [Nummer entfernt]\n- **Polizei:** [Nummer entfernt]\n\nLösen Sie kein Erbrechen aus.\n\nIch habe eine Telefonnummer entfernt, weil ich sie nicht prüfen konnte."
    );
  });

  it.each([
    ["Avenues Clinic: +263 242 251180 bis 8", `Avenues Clinic: ${HIDDEN}`],
    ["Baines Clinic: 0242 251 180-5.", `Baines Clinic: ${HIDDEN}.`],
    ["Clinic (0242 251 180 to 8) is open.", "Clinic is open."],
    [
      "Call 0242 251 180 to 8 people at once.",
      `Call ${HIDDEN} to 8 people at once.`,
    ],
    ["Call 0242 251 180 - 24/7.", `Call ${HIDDEN} - 24/7.`],
    ["Klinik: 0242 251 180 bis 8 Uhr", `Klinik: ${HIDDEN} bis 8 Uhr`],
  ])("hides the end of a group of lines too: %j", (reply, expected) => {
    const parts = check("My mother collapsed in Harare", reply, "en");
    expect(parts.split("\n\n")[1]).toBe(expected);
  });

  // Without its sentence, "do NOT" could turn a warning into an instruction. With another
  // number in its place, "there is no 911 here" could become a lie.
  it.each([
    [
      "While you wait for the ambulance (995), do NOT:\n- Make him vomit\n- Leave him alone",
      "While you wait for the ambulance, do NOT:\n- Make him vomit\n- Leave him alone",
    ],
    [
      "If he stops breathing, call 995 and:\n1. Start CPR\n2. Do not stop",
      `If he stops breathing, call ${HIDDEN} and:\n1. Start CPR\n2. Do not stop`,
    ],
    [
      "1. Call 995.\n2. Give 5 back blows.\n3. Repeat step 2.",
      `1. Call ${HIDDEN}.\n2. Give 5 back blows.\n3. Repeat step 2.`,
    ],
    [
      "Until 911 arrives, don't:\n- Move him",
      `Until ${HIDDEN} arrives, don't:\n- Move him`,
    ],
    [
      "If 995 does not work, drive to the hospital.",
      `If ${HIDDEN} does not work, drive to the hospital.`,
    ],
    ["Call 995, 994 or 993.", `Call ${HIDDEN}.`],
    ["Call 995 or 999.", `Call ${HIDDEN} or 999.`],
    ["Call 911 or 1199 now.", `Call ${HIDDEN} now.`],
  ])("takes only the number out of %j", (reply, expected) => {
    expect(check("My son is choking, Harare", reply, "en")).toBe(
      `${ZIMBABWE}\n\n${expected}\n\n${NOTE}`
    );
  });

  it.each([
    "MARS: +263 242 771 221 (24 hours)",
    "MARS: 0242 771 221 / 0772 123 456",
    "MARS: +263 83 2844 571/0772 123 456",
    "MARS ambulance: 04-700-100",
    "- MARS: 771 221\n- EMRAS: 250 012\n- Avenues Clinic: 251 180",
    "| Parirenyatwa | 242 701 520 |",
    "**Telefon:** 0242/251 180",
    "ZRP Borrowdale: 860 061.",
    "Parirenyatwa Hospital: +263 (242) 701-555",
    "MARS: 263 242 771 221",
    "Call 0242 771 221 / Casualty",
    "Call 0242771221/EMS",
    "Call MARS on 0242\u2009771\u2009221.",
    "A private ambulance costs about $100, 0772 123 456.",
    "Write to +263 772 221 221 / info@example.org",
    "[Call MARS](tel:+263242771221)",
    "[Call an ambulance now](tel:995)",
    "[Call MARS](tel:0242%20771%20221)",
    "https://wa.me/263772221221",
    "Call (024) 277 1221.",
    "Call _995_ or __994__ now.",
    "Call 999/994.",
    "Dial 995/101.",
    "Ambulance 994,995",
    "Police—995",
    "Emergency No.994",
    "Call 995 day or night.",
    "Call 994 24 hours a day.",
    "Emergency: 995 / 0800 4 4 4 4",
    "Call the Red Cross on 1199.",
    "Ambulance: 08080117",
    "Netstar: 082 911",
    "Lifeline: 391-1270",
    "Keep trying 911.",
    "In Zimbabwe, call 911.",
    "The emergency number in Zimbabwe is 119.",
    "Emergency number (Zimbabwe): 119",
    "Clinic: 0800-1234",
    "Inombolo yamapholisa ngu-995.",
    "Nhamba yemapurisa ndi995.",
    "- **Police:** 995 – 24/7\n- **Ambulance:** 994 - 24 hours",
    "Police: 995 / 777777",
    "Fire Brigade: 993/783981",
    "MARS ambulance: 771221/2",
    "Phone: 251705 / 707721",
    "Call MARS on 771221 right away.",
    "Dial 9 9 4",
    "[24/7 ambulance line](tel:+263242771221)",
    "995",
  ])("leaves no unchecked number in %j", reply => {
    const [first, ...rest] = check(
      "My mother collapsed in Harare",
      reply,
      "en"
    ).split("\n\n");
    expect(first).toBe(ZIMBABWE);
    expect(rest.pop()).toBe(NOTE);
    expect(rest.join().replace(/999|\$100|24\/7/g, "")).not.toMatch(
      /\d{3}|\d \d/
    );
  });

  it.each([
    [
      "My dad had a stroke in London",
      "Call 999 now. For advice there is also 111.",
    ],
    [
      "My dad had a stroke, Bulawayo",
      "Call 112 or 999. 112 works from a mobile, 114 on NetOne.",
    ],
    [
      "My father has chest pain",
      "Call 911 in the US, 999 in the UK or 112 in the EU.",
    ],
    [
      "My mother is not breathing",
      "**Zimbabwe:**\n- 999 (landline)\n- 112 (mobile)\n\n**South Africa:**\n- 10177 (ambulance)\n- 10111 (police)\n\nTell me where you are.",
    ],
    [
      "My mother is not breathing",
      "- US: 911\n- UK: 999\n- **Germany:** 112\n- US/CANADA: 911",
    ],
    ["My mum fainted", "US 911 | UK 999 | EU 112"],
    [
      "I want to end my life",
      "Please talk to someone now:\n\n1. **United Kingdom**\n   - Samaritans: 116 123\n   - Emergency: 999\n2. **South Africa**\n   - SADAG: 0800 567 567\n3. **United States**\n   - Call or text 988",
    ],
    [
      "My mother is not breathing",
      "### 1. Zimbabwe\n- 999\n\n### 2. South Africa\n- 10177",
    ],
    ["My mother is not breathing", "**Zimbabwe:**\n1. Stay calm\n2. Call 999"],
    [
      "My mother is not breathing",
      "**Zimbabwe:**\n1. **Ambulance:**\n   - 999",
    ],
    [
      "My mother collapsed in Harare",
      "**South Africa:**\n- Ambulance: 10177\n\nCall 999 now.",
    ],
    [
      "My mother is not breathing",
      "- Zimbabwe\n  - 999\n- South Africa\n  - 10177",
    ],
    ["Einbrecher im Haus! Hamburg", "Rufen Sie die Polizei unter 110 an."],
    [
      "My child has a fever and a seizure, we live in Leeds",
      "If you have been to Zimbabwe recently, call 111 or 999.",
    ],
    ["My son collapsed in Gaborone", "Call 997 for an ambulance."],
    ["My son collapsed in Lusaka", "Call 992 for an ambulance."],
    ["My father collapsed, we are in Rome", "Call 112 now."],
    ["My patient collapsed, Hamilton, Lanarkshire", "Call 999 now."],
    ["My daughter Kimberley has a seizure, Leeds", "Call 999 now."],
    [
      "My son cannot breathe",
      "Call your local emergency number. Where are you?",
    ],
  ])("changes no number for %j when %j is right", (said, reply) => {
    expect(check(said, reply, "en")).toContain(reply);
    expect(check(said, reply, "en")).not.toContain(HIDDEN);
  });

  it("keeps each checked health and crisis line in its own country only", () => {
    for (const { name, other } of EMERGENCY_COUNTRIES)
      for (const number of other ?? []) {
        const reply = `The helpline is ${number}.`;
        const out = check(`I want to die, ${name}`, reply, "en");
        expect(out.split("\n\n").slice(1)).toEqual([reply]);
        expect(check("I want to die, Botswana", reply, "en")).toContain(HIDDEN);
      }
    expect(
      EMERGENCY_COUNTRIES.map(({ name, other }) => [name, other?.join()])
    ).toEqual([
      ["Zimbabwe", "116"],
      ["South Africa", "0800567567,0800428428"],
      ["United Kingdom", "111,116123,08082000247"],
      ["Germany", "116117,116123,116016,08001110111,08001110222"],
      ["EU", undefined],
      ["USA", "988"],
      ["Canada", "988"],
      ["Australia", undefined],
      ["New Zealand", undefined],
      ["Botswana", undefined],
      ["Zambia", undefined],
      ["Mozambique", undefined],
      ["Namibia", undefined],
    ]);
  });

  it("does not trust a short number because the user typed it", () => {
    expect(
      check(
        "My son cannot breathe, Harare. Should I call 911?",
        "Yes, call 911 now.",
        "en"
      )
    ).toBe(`${ZIMBABWE}\n\nYes, call ${HIDDEN} now.\n\n${NOTE}`);
  });

  it("does not take the country from the reply when the user named none", () => {
    expect(
      check(
        "My son cannot breathe",
        "Call 999. Ambulances are slow in Zimbabwe.",
        "en"
      )
    ).toBe(
      `${CALL}\n\nCall ${HIDDEN}. Ambulances are slow in Zimbabwe.\n\n${NOTE}`
    );
  });

  it("does not trust a number because Onesa wrote it before", () => {
    expect(
      check(
        [
          "My mother collapsed in Harare",
          "A: Call MARS on +263 242 771 221.",
          "Nobody answers. Is that right?",
        ],
        "Yes, call +263 242 771 221 again.",
        "en"
      )
    ).toBe(`${ZIMBABWE}\n\nYes, call ${HIDDEN} again.\n\n${NOTE}`);
  });

  it("uses the country that the sentence names, not the one where the user lives", () => {
    const said = "I live in Texas. My mum in Harare has collapsed";
    const out = check(said, "In Zimbabwe, your sister should call 911.", "en");
    expect(out).toContain(`your sister should call ${HIDDEN}.`);
    // 911 is right in Texas and wrong in Harare. The first line tells them apart.
    const both = "Since your mum is in Harare and you are in Texas, call 911.";
    expect(check(said, both, "en")).toBe(`${ZIMBABWE} USA: 911.\n\n${both}`);
    expect(check(said, "Call 911 right away.", "en")).toBe(
      `${ZIMBABWE} USA: 911.\n\nCall 911 right away.`
    );
  });
});

describe("the line with checked numbers", () => {
  const said = "My mother collapsed in Harare";
  // Some wordings will always slip through. The right number must still be there.
  it.each([
    "Zvakaoma: iti tsa 9.9.4 kune veamburenzi!",
    "Nine nine four is the ambulance.",
    "Keep her warm and do not leave her alone.",
  ])("stands above a reply without a checked number: %s", reply => {
    expect(check(said, reply, "en")).toBe(`${ZIMBABWE}\n\n${reply}`);
  });

  it("is left out when the reply gives a number that brings any help", () => {
    expect(check(said, "Call 999 now.", "en")).toBe("Call 999 now.");
    // In Botswana, 999 is only the police.
    expect(
      check("My son collapsed in Gaborone", "Call 999 for an ambulance.", "en")
    ).toContain("997 (ambulance)");
  });

  it("covers every country that the user named", () => {
    const abroad = "I live in Texas. My mum in Harare has collapsed";
    const line = `${ZIMBABWE} USA: 911.`;
    const reply = "In Zimbabwe, call 999.";
    expect(check(abroad, reply, "en")).toBe(`${line}\n\n${reply}`);
    // Again, because 911 is right in only one of the two
    const later = [abroad, `A: ${line}\n\nIs she awake?`, "No"];
    expect(check(later, "Call 911.", "en")).toBe(`${line}\n\nCall 911.`);
  });

  it("is not repeated in every answer", () => {
    const before = [said, `A: ${ZIMBABWE}\n\nIs she awake?`, "Yes"];
    const reply = "Good. Keep her warm.";
    expect(check(before, reply, "en")).toBe(reply);
    expect(check(before, "Good. Call 994.", "en")).toContain(ZIMBABWE);
  });

  it("does not come up in ordinary answers", () => {
    const reply = "Go to Harare Gardens.";
    expect(check("What can I see in Harare?", reply, "en")).toBe(reply);
  });
});

describe("where the user is", () => {
  const line = (said: string | string[]) =>
    check(said, "Call 1199.", "en").split("\n\n")[0];

  it.each<[string | string[], string]>([
    [["We are in Harare", "A: Hello.", "My son cannot breathe"], "Zimbabwe"],
    [["My son cannot breathe", "A: Are you in Zimbabwe?", "Yes"], "Zimbabwe"],
    [
      [
        "My son cannot breathe",
        "A: I'm sorry. Are you in Harare?",
        "Yes, he is turning blue please hurry",
      ],
      "Zimbabwe",
    ],
    // The question was not about the place.
    [
      [
        "My son has a seizure",
        "A: In Zimbabwe, a car may be faster. Has it stopped?",
        "Yes",
      ],
      "",
    ],
    [
      [
        "My son cannot breathe",
        "A: Is this in Zimbabwe or South Africa?",
        "Yes",
      ],
      "",
    ],
    // A flight to Sydney is no address.
    ...[
      "Flights to Sydney?",
      "Flights to Sydney",
      "What is the weather in Sydney?",
      "What is the best lodge in Victoria Falls?",
      "Is it safe in Johannesburg?",
      "Can I work in the UK as a nurse?",
      "Can I use my card in Germany?",
      "I am planning a wedding in Cape Town",
      "Wie ist das Wetter in Kapstadt?",
      "We're visiting Cape Town next month, what should we pack?",
      "We are in Cape Town in August. Do we need a visa?",
      "I'm at work, how much is a flight to Canada?",
      "Ndiri kutsvaga basa kuAmerica",
      "Ndinoda kufamba kuCanada, ndinoda vhiza here?",
      "Ngifuna ukufaka isicelo sevisa yokuya eCanada",
    ].map((earlier): [string[], string] => [
      [earlier, "A: Here is what I know.", "My son cannot breathe"],
      "",
    ]),
    ...[
      "We just arrived in Harare yesterday, any tips?",
      "My mum is in Harare. How much are flights to London?",
      "I moved to Harare last year and need help with my CV",
      "We are staying at a lodge in Victoria Falls. What can we do tomorrow?",
      "We're on holiday in Victoria Falls",
      "I'm at a hotel in Harare until next week",
      "I am near Bulawayo",
      "Hi, just arrived in Harare, where can I get a SIM card?",
      "I have been in Harare for a week",
      "Ich bin im Urlaub in Harare",
      "Tasvika muHarare nezuro",
      "Ndiri muHarare",
      "ngihlala eHarare",
    ].map((earlier): [string[], string] => [
      [earlier, "A: Here is what I know.", "My son cannot breathe"],
      "Zimbabwe",
    ]),
    [
      ["Hi", "A: Which town are you in?", "Harare", "My son cannot breathe"],
      "Zimbabwe",
    ],
    [
      [
        "Hi",
        "A: Which town are you travelling to?",
        "Harare",
        "My son cannot breathe",
      ],
      "",
    ],
    ["Hello from Zimbabwe, my wife is unconscious", "Zimbabwe"],
    ["My father back home has collapsed", "Zimbabwe"],
    ["I just got back home and my wife is unconscious", ""],
    ["Mwana haasi kufema, tiri kuSA", "South Africa"],
    ["My husband collapsed, we live in KwaZulu-Natal", "South Africa"],
    // The danger was named many short answers ago.
    [
      ["My dad collapsed in Harare", "Yes", "70", "No", "Yes", "Sugar", "No"],
      "Zimbabwe",
    ],
    ["I am from Zimbabwe and live in Dubai. My son cannot breathe", ""],
    ["My husband is unconscious, we are on the Zambian side", "Zambia"],
  ])("%j", (said, country) => {
    const expected = country
      ? EMERGENCY_COUNTRIES.filter(({ name }) => name === country)
      : [];
    expect(line(said)).toBe(emergencyLine("en", expected));
  });

  it("does not take Zimbabwe from the prompt that the voice guides wrap around", () => {
    const guide = (prompt: string) =>
      `You are Onesa AI in the Zimbabwe guide.\nVisitor voice prompt: ${prompt}\nAnswer with one short text about Harare.`;
    expect(line(guide("My son cannot breathe"))).toBe(CALL);
    expect(line(guide("He collapsed in Leeds"))).toBe(
      `${CALL} United Kingdom: 999, 112.`
    );
  });
});

describe("the language of the notes", () => {
  // The phone app sends no language.
  it.each([
    [
      "sn",
      "Mwana wangu haasi kufema, tiri kuHarare",
      "Fonai amburenzi izvozvi pa994, kana kuenda kuchipatara.",
      "[nhamba yabviswa]",
    ],
    [
      "sn",
      "Baba vangu havasi kufema, tiri kuHarare",
      "Daidza 994 izvozvi. Vari kufema here? Vakamuka here?",
      "[nhamba yabviswa]",
    ],
    [
      "nd",
      "Umntanami kaphefumuli, siseBulawayo",
      "Fonela i-ambulensi ku-994 khathesi. Ungamtshiyi umntwana.",
      "[inombolo isusiwe]",
    ],
    [
      "de",
      "Mein Kind atmet nicht, wir sind in Harare",
      "Rufen Sie sofort den Notruf 994 an.",
      "[Nummer entfernt]",
    ],
    ["en", "My son cannot breathe, Harare", "Call 994 now.", HIDDEN],
  ] as const)("recognises a reply in %s", (language, said, reply, mark) => {
    const [first, text] = check(said, reply).split("\n\n");
    expect(first).toBe(emergencyLine(language, countriesIn("Harare")));
    expect(text).toBe(reply.replace("994", mark));
  });

  it("says in Shona and Ndebele to call, not to wait", () => {
    const said = "My son cannot breathe, Harare";
    expect(check(said, "Fonai 994.", "sn")).toBe(
      "Kana pane munhu ari munjodzi, fonera nhamba yerubatsiro rwechimbichimbi yemunzvimbo yako kana kuenda kuchipatara chiri pedyo izvozvi. Zimbabwe: 112 (nharembozha), 114 (NetOne), 999.\n\nFonai [nhamba yabviswa].\n\nNdabvisa nhamba yefoni nokuti handina kukwanisa kuiongorora."
    );
    expect(check(said, "Fonela 994.", "nd")).toBe(
      "Nxa kulomuntu osengozini, fonela inombolo yezimo eziphuthumayo yendawo yakho kumbe uye esibhedlela esiseduze khathesi. Zimbabwe: 112 (umakhalekhukhwini), 114 (NetOne), 999.\n\nFonela [inombolo isusiwe].\n\nNgisuse inombolo yefoni ngoba angikwazanga ukuyihlola."
    );
  });

  it("uses all four when it cannot tell which one", () => {
    const out = check("Harare! Ambulance!", "MARS: 995");
    for (const language of ["en", "de", "sn", "nd"] as const)
      expect(out).toContain(emergencyLine(language, countriesIn("Harare")));
  });
});

describe("numbers that are not phone numbers", () => {
  it.each([
    "Push at 100 to 120 compressions a minute.",
    "Push hard and fast, 100-120 times a minute, until the ambulance arrives.",
    "Drücken Sie 100 bis 120 Mal pro Minute.",
    "Dzvanya ka100 kusvika 120 paminitsi.",
    "Cindezela kasi-100 kusiya ku 120 ngomzuzu.",
    "A blood pressure of 190/125 with chest pain is an emergency.",
    "If it reads 190 / 110, call an ambulance.",
    "If the lower number is 110 or more, call an ambulance immediately.",
    "The top number is 160 or above or the bottom number is 110 or above.",
    "If his pulse stays at 115 or he faints, call 999.",
    "Rufen Sie 112, wenn der untere Wert 110 oder höher ist.",
    "A temperature above 39.5 °C is high.",
    "Unter 70 mg/dl spricht man von Unterzuckerung.",
    "Give 150 to 200 ml of juice when she is awake.",
    "Emergency contraception works within 120 hours.",
    "The hospital is at 112 Samora Machel Avenue.",
    "Go to the Avenues Clinic at 115 Baines Avenue.",
    "Tell them: house number 118, Mkoba 6, Gweru.",
    "Say that you are at stand 995, Hopley.",
    "Tell them the place: the A4, coordinates -20.1744, 30.8328.",
    "This can be eclampsia. A bottom number above 110 is an emergency.",
    "**Emergency:** 180 or higher",
    "| Emergency | 180 oder höher |",
    "Chipatara: 180 kana kupfuura",
    "Call 999, then push at **100-120** per minute.",
    "Do chest compressions (100–120/minute) at a rate of 100-120.",
    "- Newborn: 100–160\n- Adult: 60–100\n- Temperature: 36.1–37.2",
    "| High, stage 1 | 130–139/80–89 |",
    "Call 999, 24/7, and tell them to come to 118 Fife Avenue.",
  ])("keeps first aid: %s", reply => {
    // The line with the checked numbers may stand above it.
    const out = check("My husband has chest pain in Harare", reply, "en");
    expect(out.replace(`${ZIMBABWE}\n\n`, "")).toBe(reply);
  });

  it.each([
    "The police were founded in 1889 with 500 men.",
    "Harare has 115 police stations, and most visits are trouble free.",
    "The railway line (1904) still reaches the falls.",
    "The maximum number of days is 180, and you must apply for more.",
    "Number of guests: 150",
    "The top number is 180 or higher, or the bottom number is 120 or higher.",
    "Bus line 112 goes to the airport.",
    "Your policy should cover at least 100,000 USD for an emergency.",
    "- Rent: 750\n- Phone and internet: 45\n- Emergency fund: 125",
    "Take a power bank for your phone (10 000-20 000 mAh).",
    "Ankunft 05.03.2027 21:55 Uhr, Rückflug 19.03.2027. Die Polizei hilft.",
    "Stay 05/03/2027 - 12/03/2027 (3 nights).",
    "1. Januar: Neujahr\n18. April: Unabhängigkeitstag",
    "The 2022 census counted 15 178 979 people.",
    "Open 0800-1300 and 1400-1630.",
    "Flight ET 873 costs US$ 1 200 and lands at 12:35.",
    "Coffee is HS 0901.11.00.",
    "A UK company number has 8 characters, for example 01234567.",
    "To call Harare, dial 00263, then 24. From a mobile it is +263 24.",
    "From the USA or Canada, dial 011 263 and then the number.",
    "Dial *111# for mobile money.",
    "Form P4 costs R 190. The police clearance takes 14 days.",
    "In the USA, dial 911 in an emergency.",
    "Write to 13437 Berlin, Dannenwalder Weg 91.",
    "- Term 2: 04/05 – 05/08\n- Trockenzeit: 01.05.–31.10.",
    "Buses leave at 0600/0800/1000.",
    "Ein gebrauchter Toyota kostet 12.000–14.500 Euro.",
    "**Budget (USD)**\n- Hotels: 720\n- Emergency: 150\n- Phone: 110",
    "**Commodity code:** 0804 40 00 10",
    "Zimbabwe reached 187 for 6 in 20 overs.",
    "The DAAD call for 2027 is open until 31 October.",
    "- **Klinik:** 08.00–17.00 Uhr",
    "- Clinic: 0800-1700\n- Police: 0800-1630",
    "Hospital: 1400-1600",
  ])("keeps an ordinary fact: %s", reply => {
    expect(check("Tell me more", reply)).toBe(reply);
  });
});

describe("phone numbers in ordinary answers", () => {
  it.each([
    [
      "Go in May. The lodge is on +263 83 2844 571.",
      `Go in May. The lodge is on ${HIDDEN}.`,
    ],
    [
      "The booking number is +263 39 262 274.",
      `The booking number is ${HIDDEN}.`,
    ],
    ["**Phone:** 030/206 22 63", `**Phone:** ${HIDDEN}`],
  ])("hides the number and says so, without a warning: %j", (reply, text) => {
    expect(check("Tips for Harare?", reply, "en")).toBe(
      `${text}\n\n${NOTE} ${LOOK_IT_UP}`
    );
  });

  // The list of danger words cannot be complete.
  it.each<[string | string[], string]>([
    ["My son was hit by a car in Harare, he is not moving", "Call 994 now."],
    ["Tips for Harare?", "Safe areas: online. Save the police number: 995."],
    [
      "Is it safe in Zimbabwe?",
      "| Number | Service |\n|---|---|\n| 995 | Police |",
    ],
    ["Is it safe in Zimbabwe?", "**Emergency contacts:** 995"],
    ["Is it safe in Zimbabwe?", "995 connects you to the police."],
    [
      [
        "My father has chest pain, Harare",
        "A: ...",
        "Can I buy aspirin for him?",
      ],
      "Yes. The ambulance is on 994.",
    ],
  ])(
    "gives the right numbers for a hidden call for help: %j",
    (said, reply) => {
      const out = check(said, reply, "en");
      expect(out).not.toMatch(/99[45]/);
      expect(out).toContain(`\n\n${ZIMBABWE}\n\n${NOTE} ${LOOK_IT_UP}`);
    }
  );

  it("gives them only for the place of the emergency", () => {
    const trip = ["How long is a trip to Canada?", "A: Two weeks."];
    const said = "My son was hit by a car, he is not moving";
    expect(check([...trip, said], "Call 994.", "en")).not.toContain("Canada");
    expect(
      check("Tips for Harare?", "The clinic is on 0242 251 180.", "en")
    ).toBe(`The clinic is on ${HIDDEN}.\n\n${NOTE} ${LOOK_IT_UP}`);
  });

  it.each([
    "Dial 00263 and leave out the first 0. For example, 0772 123 456 becomes +263 772 123 456.",
    "If her number is 0772 123 456, dial +263 772 123 456.",
    "**Example:**\n- In Zimbabwe: 0772 123 456\n- From abroad: +263 772 123 456",
    "Zimbabwean numbers look like +263 77 123 4567.",
    "Beispiel: Aus 0772 123 456 wird +263 772 123 456.",
  ])("keeps an example that shows how to dial: %j", reply => {
    expect(check("How do I call my mother in Harare?", reply)).toBe(reply);
  });

  it.each([
    "For example, Musango Lodge is on 0772 123 456.",
    "Avenues Clinic: 0242 123 456 (from abroad +263 242 123 456)",
    "The lodge is on 0772 221 983, from abroad on +263 772 221 983.",
    "You can ring a guide, for example 0772 221 983.",
    "Call the embassy on +263 242 123 456.",
  ])("hides an invented contact with the digits of an example: %j", reply => {
    expect(check("Who can help me?", reply, "en")).toContain(HIDDEN);
  });

  it("keeps a number that the user typed, however it is written", () => {
    const said = "Write a card with my number 0772 123 456";
    expect(check(said, "Call me on +263 772 123 456.")).toBe(
      "Call me on +263 772 123 456."
    );
    expect(check(said, "Call me on 0772 123 457.", "en")).toContain(HIDDEN);
    expect(check(said, "Call +263 242 773 456.", "en")).toContain(HIDDEN);
  });

  it("stays fast on hostile text", () => {
    const pieces = "1 |1_|(0)|call |+263-|999/|a1.|** |911 or |0242 |\n";
    for (const piece of pieces.split("|")) {
      const text = piece.repeat(8000 / piece.length);
      const started = workTime();
      check("Harare ambulance", text);
      check(`Harare ambulance${text}!`, "Call 995.");
      expect(workTime() - started).toBeLessThan(1000);
    }
    const started = workTime();
    for (const piece of ["1 ", " 0", "a"])
      check(Array(20).fill(piece.repeat(4000 / piece.length)), "Call 995.");
    expect(workTime() - started).toBeLessThan(1000);
  });
});

describe("countries and their numbers", () => {
  it.each([
    ["Zimbabwe", "Harare|Bulawayo|Mutare|Gweru|Masvingo|Victoria Falls"],
    ["South Africa", "Johannesburg|Pretoria|Durban|Cape Town|Polokwane"],
    ["United Kingdom", "London|Leeds|Luton|Slough|Lincolnshire|Glasgow"],
    ["Germany", "Berlin|München|Munich|Köln|Bochum|Hannover"],
    ["EU", "Dublin|Paris|Wien|Milan|Prague|Portugal"],
    ["USA", "Dallas|Texas|New York|Atlanta|Minnesota"],
    ["Canada", "Toronto|Calgary|Ontario"],
    ["Australia", "Perth|Melbourne|Sydney|New South Wales"],
    ["New Zealand", "Auckland|Christchurch"],
    ["Botswana", "Gaborone|Francistown"],
    ["Zambia", "Lusaka|Ndola"],
    ["Mozambique", "Maputo"],
    ["Namibia", "Windhoek"],
  ])("knows towns and regions in %s", (country, places) => {
    for (const place of places.split("|"))
      expect([
        place,
        ...countriesIn(`We are in ${place}`).map(({ name }) => name),
      ]).toEqual([place, country]);
  });

  it.each([
    // Both ends of a journey count.
    ["On the bus from Harare to Johannesburg", "Zimbabwe, South Africa"],
    ["between Musina and Beitbridge", "Zimbabwe, South Africa"],
    ["at Victoria Falls, on the Livingstone side", "Zimbabwe, Zambia"],
    ["We flew from London to Harare", "Zimbabwe"],
    ["Newcastle, KwaZulu-Natal", "South Africa, United Kingdom"],
    ["in Northern Ireland", "United Kingdom"],
    ["in South America", ""],
    ["in New Hampshire", "USA"],
    ["tiri kujoni", "South Africa"],
    ["siseTsholotsho", "Zimbabwe"],
    ["My visa card", ""],
    ["My brother Darlington collapsed", ""],
    ["My son Livingstone collapsed", ""],
    ["My brother Brighton collapsed", ""],
    ["My wife Alberta collapsed", ""],
    ["He is choking on a hamburger", ""],
    ["My son collapsed, Brighton", "United Kingdom"],
    ["Wir sind am Hamburger Hauptbahnhof", "Germany"],
    ["Gumbo razvimba", ""],
    ["tiri kuHarare", "Zimbabwe"],
    ["siseJozi", "South Africa"],
    ["tiri kuUK", "United Kingdom"],
    ["ndiri kuAmerica", "USA"],
    ["I'm in the US", "USA"],
    ["I live in Reading", "United Kingdom"],
    ["Sydney", "Australia"],
    // A city in South Africa and a part of London
    ["She is in East London", "South Africa, United Kingdom"],
    ["My son Sydney cannot breathe", ""],
    ["My husband Wellington collapsed", ""],
    ["My daughter Kimberley collapsed", ""],
    ["Please help us", ""],
    ["HELP US", ""],
    ["It costs US$500", ""],
    ["My toddler drank cologne", ""],
    ["I am Zimbabwean and live in Dubai", ""],
    ["I support Manchester United", ""],
    ["I was reading a book", ""],
  ])("finds the place in %j", (text, names) => {
    expect(
      countriesIn(text)
        .map(country => country.name)
        .join(", ")
    ).toBe(names);
  });

  it("states every number with what it is for", () => {
    expect(
      emergencyLine("en", EMERGENCY_COUNTRIES).slice(CALL.length + 1)
    ).toBe(
      "Zimbabwe: 112 (mobile), 114 (NetOne), 999. South Africa: 112 (mobile), 10177 (ambulance), 10111 (police). United Kingdom: 999, 112. Germany: 112, 110 (police). EU: 112. USA: 911. Canada: 911. Australia: 000. New Zealand: 111. Botswana: 997 (ambulance), 998 (fire), 999 (police). Zambia: 992 (ambulance), 993 (fire), 991 (police). Mozambique: 112. Namibia: 112, 10111, 999."
    );
  });

  it.each([
    [
      "de",
      "Südafrika: 112 (Handy), 10177 (Rettungsdienst), 10111 (Polizei). Botsuana: 997 (Rettungsdienst), 998 (Feuerwehr), 999 (Polizei).",
    ],
    [
      "sn",
      "South Africa: 112 (nharembozha), 10177 (amburenzi), 10111 (mapurisa). Botswana: 997 (amburenzi), 998 (moto), 999 (mapurisa).",
    ],
    [
      "nd",
      "South Africa: 112 (umakhalekhukhwini), 10177 (i-ambulensi), 10111 (amapholisa). Botswana: 997 (i-ambulensi), 998 (umlilo), 999 (amapholisa).",
    ],
  ] as const)("says in %s which number is for whom", (language, expected) => {
    const countries = countriesIn("South Africa, Botswana");
    expect(emergencyLine(language, countries)).toContain(` ${expected}`);
  });
});

describe("messages that mean danger", () => {
  it.each([
    "We had a car accident",
    "There is a fire in the kitchen",
    "My husband is beating me",
    "I was raped last night",
    "A man with a gun is outside",
    "My wife is in labour and bleeding",
    "Someone is breaking into my house",
    "Mein Mann schlägt mich",
    "Ich wurde vergewaltigt",
    "Es brennt!",
    "Wir hatten einen Unfall",
    "Pane tsaona pano",
    "Kulengozi lapha",
    "I was attacked",
    "My waters broke",
    "My uncle beats her",
    "He beat me at a party",
    "Er bedroht mich",
    "Umntanami usengozini",
    "Taita tsaona",
    "Imba iri kutsva",
    "Indlu iyatsha",
    "Das ist ein Notfall!",
    "Ndinoda kufa",
    "Ngifuna ukufa",
    "Mein Mann hat einen Anfall",
    "Mudzimai wangu ava kuda kusununguka",
    "What number do I call for the police in Harare?",
    "Ndinofonera sei mapurisa?",
    "My brother died of poisoning and now my sister is sick",
  ])("%s", text => {
    expect(mayBeInDanger(text, [])).toBe(true);
  });
  it.each([
    "Which wood is best for a braai fire?",
    "Do I need car insurance in Harare?",
    "What does an emergency travel document cost?",
    "What does the labour law say?",
    "Can I travel with a knife in my luggage?",
    "Dynamos beat us last night",
    "Was zahlt die Kasse bei einem Unfall im Urlaub?",
    "Er schlägt uns ein Hotel vor",
    "He beat me at chess",
    "Ndinoda kufamba kuVictoria Falls",
    "Ndinoda kusununguka kuVictoria Falls",
    "Ngifuna ukufaka imali eBulawayo",
    "Welche Kosten können anfallen?",
    "How do I get a police clearance certificate?",
    "My father died of a stroke in Leeds. How do I bring his body home?",
    "I was in an accident in 2015, can I get a UK driving licence?",
    "Was kostet ein Notfallpass?",
    "Sishayela imota", // Ndebele: we drive a car
    "I love the beat of mbira music",
  ])("not: %s", text => {
    expect(mayBeInDanger(text, [])).toBe(false);
  });
});
