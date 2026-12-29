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
    "\\b(?:\\w*ngcwab\\w*|isidumbu|(?:use|se|u|ba)?shonile|[wb]ashona|(?:use|se|u|ba)?file|wafa|(?:si|ngi)felwe|(?:u|ba)sishiyile|udlul(?:ile|e emhlabeni)|u?bhubhile)\\b",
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

/**
 * Someone may be in danger, and nobody asked about money, insurance or a death. The
 * reply must then not refuse financial advice or offer the page about funerals.
 */
export function isOnlyEmergency(messages: ChatMessage[]): boolean {
  const said = messages
    .filter(({ role }) => role === "user")
    .map(({ content }) => ({
      role: "user" as const,
      content: ownWords(content),
    }));
  const latest = said.at(-1)?.content;
  if (!latest || !mayBeInDanger(latest, said.slice(0, -1))) return false;
  if (said.some(({ content }) => DEATH.test(content))) return false;
  // "How do I send money home?" before the emergency does not matter any more.
  const starts = said.map(({ content }) => mayBeInDanger(content, []));
  return !said
    .slice(Math.max(0, starts.lastIndexOf(true)))
    .some(({ content }) => MONEY.test(content));
}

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
