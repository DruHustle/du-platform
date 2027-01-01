import { isOverAfterDeath } from "./afterDeath";
import { mayBeInDanger } from "./catalogueContext";
import { ownWords } from "./replyPhoneNumbers";

type ChatMessage = { role: string; content: string };

// Someone who has lost a person may want to know about funerals, also when a stroke or
// an accident was the cause.
const DEATH = new RegExp(
  [
    // English. "He is late" also means that he died.
    "\\b(?:died|deceased|killed|murdered|funerals?|burial|bury|buried|repatriat\\w*|coffins?|casket|mortuary|morgue|undertakers?|cremat\\w*|committed suicide|took (?:his|her|their) (?:own )?life)\\b",
    "\\bpassed (?:away|on|last|yesterday|today|this)\\b|\\b(?:s?he|(?:my|our) \\w+)(?: has|['’]s)?(?: just| sadly)? passed\\b(?! (?:out|blood|urine|water|stool|a|the|his|her)\\b)",
    "\\b(?:s?he|(?:my|our) \\w+)(?: is|['’]s) (?:no more|gone|late)\\b(?=\\s*(?:[.,;!?]|now\\b|$))",
    "\\b(?:did|could)(?:n['’]?t| not) (?:survive|make it|save (?:him|her|them)|be saved)\\b",
    "\\b(?:late|lost (?:my|our)(?: \\w+)?) (?:father|mother|dad|mum|mom|husband|wife|brother|sister|son|daughter|baby|child|uncle|aunt|auntie|cousin|gogo|grand\\w+|friend)\\b|\\blost (?:him|her|them)\\b(?=\\s*(?:[.,;!?]|$|(?:to|last|yesterday|today|this|after)\\b))",
    "(?<!ing (?:\\w+ )?to |near |close to |scared to )\\bdeath\\b(?! threat)",
    "(?<!\\b(?:nearly|almost|half(?=[ -]dead)|think|if|maybe|perhaps|looks?|be|play\\w*)\\b[^.,;:?!\\n]{0,20})\\bdead\\b",
    "\\b(?:bring|send|fly|transport|ship)\\w* (?:\\w+ ){0,3}(?:body|remains)\\b|\\b(?:bring|get|fly|take)\\w* (?:him|her|them|(?:my|our) \\w+) (?:back )?home\\b",
    // German
    "\\b(?:gestorben|verstorben|beerdig\\w*|bestatt\\w*|leichnam|leiche|sterbeurkunde|sarg|tod(?:esfall)?|ums leben|leben genommen|(?:selbstmord|suizid) begangen|ermordet|nicht (?:ü|ue)berlebt|hat es (?:leider )?nicht geschafft|von uns gegangen|ein(?:ä|ae)scher\\w*)\\b|(?:ü|ue)berf(?:ü|ue)hr",
    "(?<!\\b(?:glaube|denke)\\b[^.?!\\n]{0,20}|\\b(?:fast|halb|wie|vielleicht|nicht) )\\btot\\b",
    "\\b(?:bring|hol|bekomm)\\w* (?:\\w+ ){1,3}nach (?:hause|simbabwe)\\b|\\bnach (?:hause|simbabwe) (?:bring|hol|bekomm)",
    // Shona. "Vashaya mweya" is no death: she cannot breathe.
    "\\b(?:mariro|kuvig\\w*|chitunha|mutumbi|rufu|(?:a|v|y)?afa|(?:a|va|ya)kafa|\\w*afirwa|v?a(?:ka)?tisiya|va(?:ka)?shaya(?! (?:mweya|simba|mafemo|kufema)\\b))\\b",
    // Ndebele
    "\\b(?:\\w*ngcwab\\w*|isidumbu|(?:use|se|u|ba)?t?shonile|[wb]at?shona|(?:use|se|u|ba)?file|wafa|(?:si|ngi)felwe|(?:u|ba|use)sishiyile|udlul(?:ile|e emhlabeni)|u?bhubhile)\\b",
  ].join("|"),
  "i"
);
const MONEY = new RegExp(
  [
    "\\b(?:insur\\w*|cover(?:s|ed)?(?! (?:in|with|his|her|him|the|my)\\b)|covers? (?:his|her|the|my) (?:\\w+ )?(?:ambulance|hospital|doctor|treatment|operation|surgery|bills?)|claims?|(?:my|our|his|her|which|what) medical aid|(?:my|our|his|her) policy|money|pay|pays|paid|costs?|prices?|fees?|(?:hospital|medical|the) bills?|afford|expensive|dollars?|usd|euros?)\\b|[$€£] ?\\d",
    "\\bhow much (?:is|are|does|do|will|would|for) (?:\\w+ ){0,2}(?:ambulance|hospital|doctor|treatment|operation|surgery|clinic)\\b",
    "\\b(?:loans?|borrow\\w*|mortgage|bank|invest\\w*|savings|pensions?|shares|stocks|bitcoin|crypto\\w*|ecocash|worldremit|western union|mukuru (?:or|app)|(?:or|use|via|with|through) mukuru)\\b",
    "\\b(?:\\w*versicher\\w*|krankenkasse|(?:die|meine|unsere) kasse|kosten|kostet|geld|bezahl\\w*|zahl(?:en|t)|teuer|kredit\\w*|aktien|rente|rechnung)\\b",
    "\\b(?:\\w*mari|inish?uwarenzi|\\w*bhadhar\\w*|mutengo|\\w*marii|\\w*mali|\\w*mshwalense|\\w*bhadal\\w*|\\w*malini)\\b",
  ].join("|"),
  "i"
);

// What a family may ask about after a death. Advice on these is refused too. A word too
// many only keeps the refusal.
const INHERITANCE = new RegExp(
  [
    "\\b(?:inherit\\w*|estate|debts?|owe[sd]?|mortgages?|societ(?:y|ies)|polic(?:y|ies)|funeral (?:plans?|cover)|(?:a|the|his|her|my|which|what|best|good) plan|providers?|old mutual|nyaradzo|doves|first mutual|zimnat|cash|house|property|land|assets?|(?:a|his|her|the) will|accounts?|credit|lend\\w*|grants?|compensation|assur\\w*|lump sum|benefits?|payouts?|pounds|burial (?:club|society)|funds?|budget|gofundme|stokvel|mukando)\\b",
    "\\b(?:financ\\w*|finanz\\w*|tax(?:es)?|salary|wages|income|expenses|charges|deposit|fundrais\\w*|cheap\\w*|ecosure|remitly|wise|business|how much|(?:his|her|the) car|steuer\\w*|gehalt)\\b",
    "\\b(?:sell|rent out|buy|verkaufen|kaufen|vermieten)\\b|\\d{4,}",
    "\\b(?:erbe\\w*|erbt|erbteil\\w*|erbschaft\\w*|erbschein|geerbt|schulden|ersparnis\\w*|verm(?:ö|oe)gen|haus|grundst(?:ü|ue)ck\\w*|nachlass|testament|konto|sparbuch|darlehen|sterbegeld|sterbekasse|\\w*rente|\\w*vorsorge)\\b",
    "\\b(?:nhaka|zvikwereti|pfuma|imba yake|ilifa|i[sz]ikwelede|indlu yakhe|imfuyo)\\b",
  ].join("|"),
  "i"
);
const NO_MONEY =
  /\bclaim(?:ing)? (?:(?:back|for) )?(?:his|her|the|my \w+(?:['’]s)?) (?:body|remains|ashes)\b|\bbank holidays?\b/gi;

/** An emergency in which nobody asked about money, and whether a death was mentioned */
function emergencyWithoutMoney(
  messages: ChatMessage[]
): { hasDeath: boolean } | null {
  const said = messages
    .filter(({ role }) => role === "user")
    .map(({ content }) => ({
      role: "user" as const,
      content: ownWords(content),
    }));
  const latest = said.at(-1)?.content;
  if (!latest || !mayBeInDanger(latest, said.slice(0, -1))) return null;
  const hasDeath =
    said.some(({ content }) => DEATH.test(content)) ||
    isOverAfterDeath(messages);
  // "How do I send money home?" before the emergency does not matter any more.
  const starts = said.map(({ content }) => mayBeInDanger(content, []));
  const since = said.slice(
    Math.max(0, hasDeath ? starts.indexOf(true) : starts.lastIndexOf(true))
  );
  const asksAboutMoney = since.some(({ content }) =>
    hasDeath
      ? MONEY.test(content.replace(NO_MONEY, " ")) || INHERITANCE.test(content)
      : MONEY.test(content)
  );
  return asksAboutMoney ? null : { hasDeath };
}

/**
 * Someone may be in danger, and nobody asked about money, insurance or a death. The
 * reply must then not refuse financial advice or offer the page about funerals.
 */
export const isOnlyEmergency = (messages: ChatMessage[]): boolean =>
  emergencyWithoutMoney(messages)?.hasDeath === false;

/** The same after a death: the page about funerals can help, the refusal cannot. */
export const isOnlyBereaved = (messages: ChatMessage[]): boolean =>
  emergencyWithoutMoney(messages)?.hasDeath === true;

const BUT = "\\b(?:but|however|aber|jedoch|asi|kodwa)\\b";
// Up to 60 characters, but never past a "but": what follows it can be a first aid step.
const GAP = `(?:(?!${BUT})[^.!?;:\\n]){0,60}`;
const REFUSAL_PATTERN = [
  `\\bi(?: can(?:not|['’]t| not)|(?: am|['’]m) (?:not able|unable)| do(?:n['’]t| not)) ${GAP}\\b(?:financial|insurance|money)\\b${GAP}?\\badvi[cs]e\\b`,
  `\\b(?:ich (?:kann|darf)|(?:kann|darf) ich)\\b${GAP}\\bkein\\w*${GAP}(?:finanz|versicherung)${GAP}?(?:berat|empfehl|ratschl|\\brat\\b|tipps)`,
  `\\bhandi(?:kwanis|gon)\\w*${GAP}\\b(?:mazano|zano)\\b${GAP}?(?:mari\\b|inish?uwarenzi)`,
  `\\bangi(?:kwazi|kwanisi|ngeke)\\w*${GAP}\\b(?:iseluleko|izeluleko|amacebo)\\b${GAP}?(?:mali\\b|mshwalense)`,
].join("|");
const REFUSAL = new RegExp(REFUSAL_PATTERN, "i");
const MONEY_TALK = new RegExp(
  [
    REFUSAL_PATTERN,
    "\\/care\\b(?![-\\w])|\\bcare(?: page|-seite)\\b",
    // "Do not bring your loved one home yet" is help, so only "a loved one" counts.
    "\\bfuneral|\\bbring(?:ing)? a loved one(?: back)? home\\b|\\brepatriat",
    "\\bwho can be covered\\b|\\bwaiting periods?\\b|\\bexclusions? (?:and|or|that )?appl(?:y|ies)|\\bclaims? (?:is|are|gets?) paid\\b",
    // A "provider" can also be a clinic, so only "speak to a provider, ask who ..." counts.
    "\\b(?:speak|talk)(?:ing)? (?:to|with) (?:a |the |any |these |those )?(?:insurers?\\b|providers?,? (?:and )?ask\\b)",
    // "Schicken Sie Angehörige zu ihr nach Hause" is help too.
    "bestattung|beerdigung|verstorbene\\w* [^.!?\\n]{0,60}nach hause|(?:angeh(?:ö|oe)rige|verstorbene)\\w* [^.!?\\n]{0,60}(?:ü|ue)berf(?:ü|ue)hr|wartezeiten und ausschl(?:ü|ue)sse",
    "\\bmariro\\b|ngcwab",
  ].join("|"),
  "i"
);
// A sentence with one of these can help, so it stays.
const GET_HELP =
  /\d{3}|\b(?:(?:call|ring|phone|contact)(?! (?:a |an |the |your |any )?(?:provider|insurer|funeral))|dial|hospitals?|ambulances?|emergency (?:services|room|number|department)|doctors?|clinics?|nurses?|help is on)\b|\b(?:ruf\w*|anruf\w*|w(?:ä|ae)hl\w*|krankenhaus|krankenwagen|notruf\w*|notarzt|notaufnahme|arzt|klinik(?:en)?)\b|\b(?:\w*foner\w*|\w*patara|\w*amburenz\w*|chiremba)\b|\b(?:\w*fonel\w*|\w*bhedlela|\w*ambulensi|\w*dokotela)\b/i;
const FIRST_AID =
  /\b(?:breath\w*|cpr|compress\w*|bleed\w*|pulse|unconscious|recovery position|stay|keep(?! in mind)|lay|turn(?! to)|press|push|lift)\b|^\W*(?:please )?(?:do not|don['’]t|never)\b|\b(?:atm\w*|blut\w*|bleib\w*|legen|dr(?:ü|ue)ck\w*|halten|seitenlage)\b|\b(?:\w*radzik\w*|\w*dzvany\w*|musa\w+)\b|\b(?:\w*lalis\w*|\w*cindezel\w*|ungam\w+)\b/i;
// "I cannot give financial advice, but call 999" keeps "call 999".
const REFUSAL_CLAUSE = new RegExp(
  "(?:\\b(?:while|although|as|please note that|i(?: am|['’]m) sorry,?(?: but)?|as an ai(?: assistant)?,?|unfortunately,?|leider|als ki)\\s+)?" +
    `(?:${REFUSAL_PATTERN})(?:(?!${BUT})[^.,;:!?\\n]){0,60}?` +
    `\\s*(?:[,;:\u2013\u2014]|\\s-\\s|(?=${BUT}))\\s*(?:${BUT},?\\s+)?`,
  "i"
);
const SENTENCE_BREAK = /(?<=[.!?…][)"'”*_]*)(\s+)/;

/** False when nothing in a reply tells people to call someone or to go to a hospital. */
export function tellsToGetHelp(reply: string): boolean {
  return GET_HELP.test(reply);
}

/** Takes the refusal and the funeral page out of a reply to someone who needs help now. */
export function removeMoneyTalk(
  reply: string,
  /** The latest message itself tells of an emergency. "How do we get him home?" does not:
   * the lists above may have missed a death, so then only the refusal goes. */
  isLatest = true
): string {
  const unwanted = isLatest ? MONEY_TALK : REFUSAL;
  let hasRemoved = false;
  const lines = reply.split("\n").flatMap(line => {
    if (!unwanted.test(line)) return [line];
    const kept = line
      .split(SENTENCE_BREAK)
      .filter((_part, index) => index % 2 === 0)
      .flatMap(sentence => {
        if (!unwanted.test(sentence)) return [sentence];
        const rest = sentence.replace(REFUSAL_CLAUSE, "");
        if (
          unwanted.test(rest) &&
          !GET_HELP.test(rest) &&
          !FIRST_AID.test(rest)
        ) {
          hasRemoved = true;
          return [];
        }
        if (rest === sentence) return [sentence];
        hasRemoved = true;
        return [rest.replace(/[a-zäöü]/i, first => first.toUpperCase())];
      })
      .join(" ");
    // Only "3." or "|" is left of a list item or a table row that is gone.
    return /[a-z]|\d{3}/i.test(kept) ? [kept] : [];
  });
  return hasRemoved
    ? lines
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    : reply;
}

// "Bitte beachten Sie, dass ich keine Finanzberatung geben kann" has the verb at the end.
// "I can't access his insurance records, so ask the embassy for advice" refuses nothing.
const ANY_REFUSAL = new RegExp(
  `${REFUSAL_PATTERN.split(GAP).join(`(?:(?!${BUT}|\\bso\\b)[^.!?;:\\n]){0,60}`)}|\\bich\\b${GAP}\\bkein\\w*${GAP}(?:finanz|versicherung)${GAP}?(?:berat|empfehl|ratschl|\\brat\\b|tipps)\\w*${GAP}?\\b(?:kann|darf)\\b`,
  "i"
);
// Only these are cut. "I can't check his insurance, please ask the insurer for advice" and
// "I don't know if he had insurance. If he did, they can advise you" help the family.
const KIND_OF_ADVICE =
  "personal|personali[sz]ed|individual|specific|direct|detailed|formal|professional|regulated|tailored|financial|finance|insurance|insurance-related|money|legal|medical|tax|investment|guidance|recommendations|and|or|/";
const ONLY_REFUSES = new RegExp(
  [
    `^i(?: can(?:not|['’]t| not)|(?: am|['’]m) (?:not able|unable) to| do(?:n['’]t| not))(?: directly| personally| really)? +(?:[^.,;:!?\\n]{1,40} or )?(?:give|give out|offer|provide|share|help)(?: you)?(?: with)?(?: any)?(?:,? *(?:${KIND_OF_ADVICE})(?:/\\w+)?)*,? advi[cs]e\\b`,
    "^(?:ich(?: (?:kann|darf))?|(?:kann|darf) ich)(?: (?:ihnen|euch|dir|leider|hier|hierzu|dazu|jedoch|aber|zwar|selbst|auch|grunds(?:ä|ae)tzlich|an dieser stelle|in diesem chat|als ki(?:-\\w+)?))* +(?:keine rechtsberatung (?:und|oder) )?kein\\w*(?:,? (?:pers(?:ö|oe)nliche\\w*|individuelle\\w*|konkrete\\w*|[\\wäöü]*[-‑]|oder|und|bzw\\.?))* [\\wäöü‑-]*(?:finanz|versicherung)[\\wäöü‑-]*(?:,?(?: oder| und)? [\\wäöü‑-]+){0,3}? ?\\b(?:geben|anbieten|leisten|erteilen)\\b",
    "^handi(?:kwanis|gon)|^angi(?:kwazi|kwanisi|ngeke)",
  ].join("|"),
  "i"
);
// What stays must be a sentence of its own. After "but" it nearly always is. After a comma
// it can be the rest of a list: "Banks or transfer services", "Book the flight".
const STARTS_SENTENCE =
  /^(?:\[|(?:i|i['’]\w+|we|you|he|she|it|they|our|the|these|this|that|there|here|please|ask|contact|speak|call|check|visit|see|an?|any|each|most|many|some|your|his|her|if|for(?! (?:example|instance))|once|when|ich|wir|sie|er|es|unsere?|die|der|das|bitte|hier|eine?|tarisai|ndinogona|ndapota|ngicela|ngingakutshela|sicela)(?![\w'’-]))/i;
const IS_REST_OF_SENTENCE =
  /^(?:can|could|would|will|am|do|does|is|are|gladly|happy|kann|k(?:ö|oe)nnte|werde|helfe|gerne?|ihnen|hilft|e\.g|for example|for instance|such as|z\. ?b|zum beispiel|einishuwarenzi|lesomshwalense)(?![\wäöü'’])/i;
// "a licensed adviser can", "ein Berater schon"
const ENDS_OPEN =
  /^[^,;:]{0,60}\b(?:can|could|do|does|will|might|may|kann|schon|auch nicht)\W*$/i;
// "if that is what you need", "die auf Ihre Lage zugeschnitten ist"
const IS_ONE_CLAUSE =
  /^(?:if|when|once|for|wenn|falls|(?:die|der|das)\b.* (?:ist|sind|hat|haben|passt|passen))\b[^,]*$/i;
const HAS_VERB =
  /\b(?:is|are|was|has|have|can|could|will|would|may|might|must|should|need|needs|helps?|lists?|links?|offers?|explains?|knows?|ask|call|contact|speak|check|visit|see|find|ist|sind|hat|haben|kann|k(?:ö|oe)nnen|hilft|helfen|finden|erkl(?:ä|ae)rt|bietet|brauchen|braucht|ben(?:ö|oe)tigen|muss|m(?:ü|ue)ssen|kostet|dauert|wei(?:ß|ss)|fragen|wenden|inogona|ingakusiza|tarisai|ndapota|ngicela|sicela)\b/i;
function isWholeSentence(rest: string, next: string): boolean {
  const text = next.replace(/[*_>"'“]/g, "").trim();
  if (IS_REST_OF_SENTENCE.test(text) || ENDS_OPEN.test(text)) return false;
  const isAfterBut = new RegExp(
    `^[\\s,]*(?:${BUT}|[;:\u2013\u2014]|- )`,
    "i"
  ).test(rest);
  if (isAfterBut) return true;
  return (
    STARTS_SENTENCE.test(text) &&
    !IS_ONE_CLAUSE.test(text) &&
    HAS_VERB.test(text.split(/,|\b(?:but|aber)\b/)[0])
  );
}
const IN_BRACKETS = /\s*\([^()\n]*\)/g;
const WITH_LINKS = /\]\(/;
// A second refusal belongs to the first: "..., or recommend a company"
const REST_OF_REFUSAL = new RegExp(
  `^(?:\\s*\\([^()\\n]*\\)|(?!${BUT}|\\s-\\s|\\b(?:so|uye|njalo)\\b|\\b(?:and|und) (?!recommend\\w*ions?|guidance|tips|how\\b|empfehlungen|tipps))[^.,;:!?\u2013\u2014\\n])*` +
    "(?:,? (?:or|nor|oder|noch|kana(?! (?:mu|u)(?:chida|ne)\\b)|kumbe|loba|(?:and|und) (?:i|ich) (?:can(?:not|['’]t)|kann|darf))\\b[^.,;:!?\\n]*)*",
  "i"
);
const PART_BREAK = new RegExp(
  `[,;:\u2013\u2014]|\\s-\\s|${BUT}|\\b(?:and|und|although|though|while|as|since|because|obwohl|auch wenn|da|weil)\\b`,
  "gi"
);
const JOINS = `(?:${BUT}|\\b(?:and|und|so|even|also|uye|njalo)\\b)`;
// "and recommend that you ..." has lost its "I", and "including ..." is no sentence.
const NO_SENTENCE =
  /^\s*,?\s*(?:(?:and|und) (?!(?:i|we|you|he|she|it|they|our|the|this|that|there|please|sie|wir|unsere?|die|der|das|bitte|ich)\b)|(?:including|such as|especially|particularly|only|which|as|recommend|compare|name|legal|medical|sondern|kann|m(?:ö|oe)chte|empfehle|verweise)\b)/i;
const JOINS_AT_START = new RegExp(`^(?:[\\s,;:\u2013\u2014-]|${JOINS})+`, "i");
const JOINS_AT_END = new RegExp(`(?:[\\s,;:\u2013\u2014-]|${JOINS})+$`, "i");
// These say nothing without the refusal: "Unfortunately,", "Please note that".
const IS_OPENING = new RegExp(
  "^(?:(?:finally|lastly|additionally|furthermore|in addition|remember|of course|once again|that being said|just to (?:be clear|let you know)|to be transparent|it['’]s important to (?:note|know) that|au(?:ß|ss)erdem|zudem|ndapota ziva kuti|ngicela uqaphele ukuthi|unfortunately|sadly|regrettably|however|also|but|and|so|important|note(?: that)?|that|that said|having said that|just so you know|to be clear|please (?:note|remember|understand|know|be aware|keep in mind)(?: that)?|i(?: am|['’]m) sorry|i (?:must|should|have to|need to|want to) (?:let you know|mention|say|tell you|add|point out|be clear|stress)(?: that)?|it is important (?:to (?:note|know) )?that|an ai(?: [\\w-]+)?|as an ai(?: [\\w-]+)?" +
    "|leider|allerdings|jedoch|aber|dass|bitte (?:beachten|bedenken) sie(?: dass)?|als ki\\S*(?: [\\w-]+)?|zvisinei|ndine urombo|ndapota|asi|kodwa|ngiyaxolisa)[\\s,:]*)*$",
  "i"
);
// A longer text is no opening, and a repeated one would take the pattern very long.
const isOpening = (text: string) => text.length <= 120 && IS_OPENING.test(text);
const IS_HALF_SENTENCE =
  /^(?:in terms of|with re(?:gards?|spect) to|on|as|while|although|though|even if|if|in case|should|whether|when|before|after|for|at|about|regarding|concerning|because|since|als|wenn|auch wenn|falls|sofern|sollten?|obwohl|da|weil|zu|bei|was)\b/i;

const plain = (part: string) => part.replace(/[*_]/g, "").trim();

// "On costs," is no sentence, "For the flight you need a permit," is one.
const MAY_BE_WHOLE = new RegExp(
  `^(?:before|after)\\b|^(?:in|on|for|at|about|with|zu|bei)\\b.*${HAS_VERB.source}`,
  "i"
);

/** Cuts only the refusal. A sentence that cannot be cut cleanly stays as it is. */
function withoutRefusal(sentence: string): string | null {
  const text = sentence.replace(IN_BRACKETS, brackets =>
    ANY_REFUSAL.test(brackets) ? "" : brackets
  );
  const refusal = ANY_REFUSAL.exec(text);
  if (!refusal) return text;
  if (!ONLY_REFUSES.test(plain(text.slice(refusal.index)))) return sentence;
  const beforeIt = text.slice(0, refusal.index);
  const breaks = Array.from(beforeIt.matchAll(PART_BREAK));
  const last = breaks.at(-1);
  const lead = last ? beforeIt.slice(last.index! + last[0].length) : beforeIt;
  if (!isOpening(plain(lead))) return sentence;
  let before = (last ? beforeIt.slice(0, last.index) : "").replace(
    JOINS_AT_END,
    ""
  );
  const isLabel = last?.[0] === ":" && plain(before).split(/\s+/).length <= 4;
  const mayBeHalf =
    /^[,:]$/.test(last?.[0] ?? "") && IS_HALF_SENTENCE.test(plain(before));
  // "If he had travel insurance, call the insurer first, I cannot give ..."
  if (mayBeHalf && (/[,;:]/.test(before) || MAY_BE_WHOLE.test(plain(before))))
    return sentence;
  const isHalf = mayBeHalf && !WITH_LINKS.test(before);
  // "Bitte haben Sie Verständnis dafür, dass"
  const isStump = /^dass$/i.test(plain(lead));
  if (isStump && breaks.length > 1) return sentence;
  if (isLabel || isHalf || isStump || isOpening(plain(before))) before = "";
  const afterIt = text.slice(refusal.index + refusal[0].length);
  const rest = afterIt.slice(REST_OF_REFUSAL.exec(afterIt)![0].length);
  const next = rest.replace(JOINS_AT_START, "");
  if (
    NO_SENTENCE.test(rest) ||
    (/[a-z]/i.test(next) &&
      !isWholeSentence(rest, next) &&
      !ANY_REFUSAL.test(next))
  )
    return sentence;
  const after = withoutRefusal(next) ?? "";
  const end = /[.!?…]*[)"'”*_]*\s*$/.exec(text)![0];
  const parts = [
    before && `${before}${/[a-z]/i.test(after) ? "." : end || "."}`,
    /[a-z]/i.test(after) ? after : "",
  ].filter(Boolean);
  if (!parts.length) return null;
  const kept = parts
    .map(part => part.replace(/[a-zäöü]/i, first => first.toUpperCase()))
    .join(" ");
  return kept;
}

// "**I cannot ..., but our page can help.**" has lost its first two stars.
const withoutLooseStars = (line: string): string =>
  [/\*\*/g, /(?<!\*)\*(?!\*)/g, /(?<!\w)_|_(?!\w)/g].reduce(
    (text, mark) =>
      (text.match(mark) ?? []).length % 2 ? text.replace(mark, "") : text,
    line
  );

/** Takes only the refusal out of a reply to someone who has lost a person. */
export function removeRefusal(reply: string): string {
  if (!ANY_REFUSAL.test(reply)) return reply;
  return reply
    .split("\n")
    .flatMap(line => {
      if (!ANY_REFUSAL.test(line)) return [line];
      const [bullet] = /^\s*(?:(?:[-*•>]|\d+[.)])\s+)?/.exec(line)!;
      const kept = line
        .slice(bullet.length)
        .split(/(?<=[.!?…][)"'”*_]*)(?<!\b(?:e\.g|i\.e|z|z\. ?b)\.)(\s+)/i)
        .filter((_part, index) => index % 2 === 0)
        .map(withoutRefusal)
        .filter(Boolean)
        .join(" ");
      return /[a-z]/i.test(kept) ? [bullet + withoutLooseStars(kept)] : [];
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
