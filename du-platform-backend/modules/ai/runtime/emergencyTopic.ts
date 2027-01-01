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
// What stays must be a sentence of its own. After a comma it can be the rest of a list:
// "Banks or transfer services", "Book the flight".
const STARTS_SENTENCE =
  /^(?:\[|(?:i|i['’]\w+|we|you|he|she|it|they|our|the|these|this|that|there|here|please|ask|contact|speak|call|check|visit|see|an?|any|each|most|many|some|your|his|her|if|for(?! (?:example|instance))|once|when|ich|wir|sie|er|es|unsere?|die|der|das|bitte|hier|eine?|tarisai|ndinogona|ndapota|ngicela|ngingakutshela|sicela)(?![\w'’-]))/i;
// "if that is what you need", "die auf Ihre Lage zugeschnitten ist"
const IS_ONE_CLAUSE =
  /^(?:if|when|once|for|wenn|falls|(?:die|der|das)\b.* (?:ist|sind|hat|haben|passt|passen))\b[^,]*$/i;
// "a licensed adviser can", "ein Berater schon"
const ENDS_OPEN =
  /^(?!i\b.*\b(?:what|best) i can\b)[^,;:]{0,60}\b(?:can|could|do|does|will|might|may|kann|schon|auch nicht)\W*$/i;
// The subject or the verb went with the refusal: "but can share ...", "aber den Ablauf
// erklären", "jedoch finden Sie ...".
const LACKS_START =
  /^(?:can(?:not|['’]t)?|could|would|will|am|do(?:es)?(?! (?:ask|call|check|contact|keep|make|remember|speak|take)\b)|is|are|have|may|might|must|should|want|hope|wish|invite|encourage|recommend|suggest|offer|share|list|provide|give|point|help|explain|guide|only|just|or|and|not|nor|instead|rather|gladly|happy|such as|e\.g|for example|for instance|oder|und|nicht|nur|lediglich|sondern|gerne?|ihnen|z\. ?b|zum beispiel|kann|k(?:ö|oe)nnte\w*|k(?:ö|oe)nnen|werde\w*|w(?:ü|ue)rde\w*|darf|m(?:ö|oe)chte|muss|m(?:ü|ue)ssen|sollten?|ist|sind|hat|haben?|bin|gibt|helfen?|hilft|finden|erhalten|bekommen|brauchen|bietet|bieten|steht|stehen|listet|zeigt|erkl(?:ä|ae)rt|nenne|empfehle|verweise|teile|erkl(?:ä|ae)re|gebe|zeige|einishuwarenzi|lesomshwalense)(?![\wäöü'’])/i;
const ASKS_TO_DO =
  /^(?:please|ask|contact|speak|talk|call|check|visit|see|look|try|remember|register|get|tell|bring|make sure|never|always|don['’]t|do (?:ask|call|check|contact|keep|make|remember|speak|take)|bitte|(?:fragen|wenden|rufen|sprechen|bitten|pr(?:ü|ue)fen|melden|achten|lassen|kontaktieren|schauen|sehen|lesen|besuchen) sie|tarisai|bvunzai|taurai|fonerai|ndapota|ngicela|sicela|buza|khuluma)(?![\wäöü])/i;
const HAS_SUBJECT =
  /^(?:ich|wir|er|es|man)(?![\wäöü])|^here['’]s\b|\b(?:i|we|you|he|she|it|they|there)(?:['’](?:m|re|ve|ll|s|d))? \w|\b(?:families|people|relatives|providers|companies|insurers|directors|undertakers|embassies) \w/i;
const HAS_VERB =
  /\b(?:is|are|was|has|have|can|could|will|would|may|might|must|should|needs|helps|lists|links to|offers|explains|knows|handles|shows|contains|includes|hilft|erkl(?:ä|ae)rt|bietet|kann|ist|sind|hat|wei(?:ß|ss)|muss|(?:ü|ue)bernimmt|listet|f(?:ü|ue)hrt|enth(?:ä|ae)lt|zeigt|gibt|kostet|dauert|findet|beantwortet|ber(?:ä|ae)t|steht|nennt|wird|sollten?|braucht|\w*nogona|ndapota|(?:ngingak|ingak|ingas)\w+)\b/i;
// German puts these last when they have lost "kann": "aber Fragen finden".
const HAS_PLURAL_VERB =
  /\b(?:k(?:ö|oe)nnen|m(?:ü|ue)ssen|brauchen|ben(?:ö|oe)tigen|helfen|finden|beginnen|haben|werden|stehen|gelten)\b(?=\W+\w)/i;
// "For that, please ...", "This includes ...", "Dafür ist der Anbieter zuständig"
const STARTS_WITH_REFERENCE =
  /^(?:(?:instead|stattdessen)\b|(?:for|with|about) (?:that|this|it)\b|(?:that|this)(?:['’]s)?(?: also)? (?:is|was|can|would|should|includes?|means|applies|needs?|must|will|goes)\b|(?:das|dies|dieses?) (?:kann|ist|macht|(?:ü|ue)bernimmt|w(?:ä|ae)re|sollte|muss|darf|gilt|umfasst|betrifft|schlie(?:ß|ss)t)\b|(?:daf(?:ü|ue)r|dazu|hierf(?:ü|ue)r|hierzu)(?![\wäöü]))/i;
// "a licensed adviser can help with that": not with the papers in the sentence before
const REFERS_BACK = new RegExp(
  `${STARTS_WITH_REFERENCE.source}|\\b(?:with|for|about|on) (?:that|this|those|these|it)(?=\\W*(?:$|[.,;]))|(?<![\\wäöü])(?:daf(?:ü|ue)r|damit|dazu|hierf(?:ü|ue)r|hierbei|hierzu|dar(?:ü|ue)ber|dabei)(?![\\wäöü])`,
  "i"
);
// "I cannot give advice. A licensed adviser can help you with that." or "... can do that."
const NEEDS_REFUSAL = [
  REFERS_BACK,
  ENDS_OPEN,
  /\b(?:do|does|answer|advise|say|know) (?:that|this|so|those|these)\b|\b(?:confirm|explain|provide|give|offer) (?:that|this|those|these|it)(?=\W*$)|^(?:only|instead|nor|neither|aber|jedoch|allerdings|nur)\b|^(?:(?:for |f(?:ü|ue)r )?(?:such|these|those|this kind of|solche|diese) (?:questions?|advice|matters|topics|fragen|themen)|therefore|so,|in that case|eine solche|deshalb|daher|ebenso wenig|the same (?:goes|applies)|das gleiche gilt|i also can(?:not|['’]t)|here,? (?:a|an) |hier ist)\b|^(?:for|on) (?:specific|personal|detailed|individual|financial) (?:questions|advice|guidance)\b|\b(?:diese|die) (?:bekommen|erhalten|finden) sie\b|\b(?:get|leave|ask|find|need) (?:that|one)\b(?! (?:of|which|who|call|form|step|day)\b)|\binstead\W*$|\b(?:kann|können|macht|darf) (?:das|dies)\b/i,
];
const withoutMarks = (text: string) =>
  text
    .replace(/\[([^\]\n]*)\]\([^)\n]*\)/g, "$1")
    .replace(/[*_>"'“[\]]/g, match => (match === "'" ? match : ""))
    .trim();

/** Whether what follows the refusal can stand alone. */
function isWholeSentence(rest: string, next: string): boolean {
  const text = withoutMarks(next);
  if (ENDS_OPEN.test(text) || LACKS_START.test(text)) return false;
  // "general information about what you need": the verb must come before "what".
  const clause = text
    .split(/[,;:.!?]|\s[-\u2013\u2014]\s/)[0]
    .replace(
      /(?!^)\b(?:what|which|who|how|where|that|if|was|wie|welche\w*|ob|dass)\b.*$/i,
      ""
    );
  const isWhole = isSentence(clause);
  const isAfterBut = new RegExp(
    `^[\\s,]*(?:${BUT}|[;:\u2013\u2014]|- )`,
    "i"
  ).test(rest);
  return (
    isWhole &&
    (isAfterBut || (STARTS_SENTENCE.test(text) && !IS_ONE_CLAUSE.test(text)))
  );
}
const isSentence = (text: string) =>
  ASKS_TO_DO.test(text) ||
  HAS_SUBJECT.test(text) ||
  HAS_VERB.test(text) ||
  HAS_PLURAL_VERB.test(text);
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
  /^\s*,?\s*(?:(?:and|und) (?!(?:i|we|you|he|she|it|they|our|the|this|there|please|sie|wir|unsere?|die|der|das|bitte|ich)\b)|(?:including|such as|especially|particularly|only|which|as|recommend|compare|name|legal|medical|sondern|kann|m(?:ö|oe)chte|empfehle|verweise)\b)/i;
const JOINS_AT_START = new RegExp(`^(?:[\\s,;:\u2013\u2014-]|${JOINS})+`, "i");
const JOINS_AT_END = new RegExp(`(?:[\\s,;:\u2013\u2014-]|${JOINS})+$`, "i");
// These say nothing without the refusal: "Unfortunately,", "Please note that".
const IS_OPENING = new RegExp(
  "^(?:(?:finally|lastly|additionally|furthermore|in addition|remember|of course|once again|that being said|just to (?:be clear|let you know)|to be transparent|it['’]s important to (?:note|know) that|au(?:ß|ss)erdem|zudem|ndapota ziva kuti|ngicela uqaphele ukuthi|unfortunately|sadly|regrettably|however|also|but|and|so|important|note(?: that)?|that|that said|having said that|just so you know|to be clear|please (?:note|remember|understand|know|be aware|keep in mind)(?: that)?|i(?: am|['’]m) (?:sorry|afraid)|to be honest|for (?:legal|safety) reasons|i (?:must|should|have to|need to|want to) (?:let you know|mention|say|tell you|add|point out|be clear|stress)(?: that)?|it is important (?:to (?:note|know) )?that|an ai(?: [\\w-]+)?|as an ai(?: [\\w-]+)?" +
    "|leider|allerdings|jedoch|aber|dass|bitte (?:beachten|bedenken) sie(?: dass)?|als ki\\S*(?: [\\w-]+)?|njengo\\w+|sa\\s?onesa|just so you are aware|zvisinei|ndine urombo|ndapota|asi|kodwa|ngiyaxolisa)[\\s,:]*)*$",
  "i"
);
// A longer text is no opening, and a repeated one would take the pattern very long.
const isOpening = (text: string) => text.length <= 120 && IS_OPENING.test(text);
const IS_HALF_SENTENCE =
  /^(?:in|on|here|as|while|although|though|even if|if|unless|should|whether|when|before|after|for|at|about|with|without|to|regarding|concerning|depending|given|right now|because|since|als|wenn|auch wenn|falls|sofern|sollten?|obwohl|da|weil|zu[mr]?|bei[m]?|was|um|ohne|mit|je nach|f(?:ü|ue)r|kana|nxa|uma)\b/i;
const IS_LIMIT =
  /^(?:if|unless|should|when|in|without|with|depending|wenn|falls|sofern|sollten?|ohne|mit|je nach|bei[m]?|kana|nxa|uma)\b/i;
// German and Shona would need another word order: "Falls er versichert war, kann ...".
const IS_CONDITION =
  /^(?:wenn|falls|sofern|sollten?|um|ohne|je nach|kana|nxa|uma)\b/i;

const plain = (part: string) => part.replace(/[*_]/g, "").trim();
const upperFirst = (part: string) =>
  part.replace(
    /^([^a-zäöü0-9]*)([a-zäöü])/i,
    (_match, before, first) => `${before}${first.toUpperCase()}`
  );

// "On costs," is no sentence, "For the flight you need a permit," is one.
const MAY_BE_WHOLE =
  /^(?:before|after|to|in|on|here|for|at|about|with|without|as (?:his|her|the|a|next)|als|zu[mr]?|bei[m]?|um|ohne|mit|f(?:ü|ue)r)\b.*\b(?:is|are|has|have|can|could|will|would|may|might|must|should|needs?|helps?|ist|sind|hat|kann|k(?:ö|oe)nnen|hilft|brauchen|braucht|ben(?:ö|oe)tigen|muss|m(?:ü|ue)ssen|kostet|dauert|melden|fragen|wenden)\b/i;
// "As an assistant, I cannot ..., but the embassy can help": only Onesa is an assistant.
const IS_ABOUT_ONESA =
  /^(?:as|since|because|for (?:legal|your|this|these|safety)|to (?:protect|be)|in my)\b/i;
// "Regarding costs, I cannot ..., but the embassy can tell you which papers you need"
const IS_ABOUT_MONEY =
  /^(?:regarding|concerning|about|on|for|as for|with regard to|when it comes to)\b/i;
const NAMES_MONEY =
  /\b(?:costs?|insur\w*|polic(?:y|ies)|cover|money|financ\w*|prices?|pay\w*|advice)\b/i;
const belongsToRefusal = (opening: string, after: string) =>
  /^i\b/i.test(after)
    ? false
    : IS_ABOUT_ONESA.test(opening) ||
      (IS_ABOUT_MONEY.test(opening) &&
        NAMES_MONEY.test(opening) &&
        !/^(?:you|we|here)\b/i.test(after));
// "There is one thing I should tell you: I cannot ..."
const ANNOUNCES =
  /\b(?:tell you|say|mention|note|honest(?: with you)?|open with you|clear|know|sagen|wissen|beachten|ehrlich(?: sein)?)$/i;
const SEVERAL_THINGS =
  /\b(?:two|three|four|some|several|a few|things|points|zwei|drei|einige|punkte)\b/i;
const IS_CONDOLENCE =
  /\b(?:sorry|condolences?|loss|beileid|leid|nematambudziko|ngiyadabuka|siyadabuka|duduza\w*)\b/i;

/** Cuts only the refusal. A sentence that cannot be cut cleanly stays as it is. */
function withoutRefusal(
  sentence: string,
  previous = "",
  following = ""
): string | null {
  const text = sentence.replace(IN_BRACKETS, brackets =>
    ANY_REFUSAL.test(brackets) ? "" : brackets
  );
  // "(I cannot ..., but you must do this within five days)"
  const inBrackets = sentence.match(IN_BRACKETS) ?? [];
  if (
    inBrackets.some(
      brackets =>
        ANY_REFUSAL.test(brackets) &&
        withoutRefusal(brackets.trim().slice(1, -1)) !== null
    )
  )
    return sentence;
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
  const isLabel =
    (last?.[0] === ":" ||
      // "**Insurance and costs** \u2013 I cannot ..."
      (/^(?:\u2013|\u2014|\s-\s)$/.test(last?.[0] ?? "") &&
        /^\*\*[^*]+\*\*:?$/.test(before.trim()))) &&
    plain(before).split(/\s+/).length <= 4;
  const mayBeHalf =
    /^(?:[,:\u2013\u2014]|\s-\s|while|although|though|as|since|because|obwohl|auch wenn|da|weil)$/i.test(
      last?.[0] ?? ""
    ) && IS_HALF_SENTENCE.test(plain(before));
  // "If he had travel insurance, call the insurer first, I cannot give ..."
  if (mayBeHalf && (/[,;:]/.test(before) || MAY_BE_WHOLE.test(plain(before))))
    return sentence;
  const isHalf = mayBeHalf && !WITH_LINKS.test(before);
  // "Bitte haben Sie Verständnis dafür, dass"
  const isStump = /^dass$/i.test(plain(lead));
  if (isStump && breaks.length > 1) return sentence;
  const isAnnounced =
    last?.[0] === ":" &&
    !isLabel &&
    !IS_CONDOLENCE.test(before) &&
    ANNOUNCES.test(plain(before));
  if (isAnnounced && SEVERAL_THINGS.test(before)) return sentence;
  // "Our Care page links to providers, but please note: I cannot ..."
  const useful = isAnnounced
    ? /^(.*\S)\s*[,;\u2013\u2014]/.exec(before)?.[1]
    : "";
  if (useful) {
    if (!isSentence(plain(useful))) return sentence;
    before = useful;
  }
  // "Our page links to providers, but as an AI assistant, I cannot ..."
  const joint = Array.from(before.matchAll(PART_BREAK)).at(-1);
  if (
    last?.[0] === "," &&
    joint &&
    isOpening(plain(before.slice(joint.index! + joint[0].length))) &&
    isSentence(plain(before.slice(0, joint.index)))
  )
    before = before.slice(0, joint.index).replace(JOINS_AT_END, "");
  const opening = isHalf ? before : "";
  const isDropped =
    isLabel ||
    (isAnnounced && !useful) ||
    isHalf ||
    isStump ||
    isOpening(plain(before));
  // "First, I cannot ...", "A quick note on insurance: I cannot ..."
  if (!isDropped && !IS_CONDOLENCE.test(before) && !isSentence(plain(before)))
    return sentence;
  // "If he had no policy, I cannot ... . The council can pay.": only then
  if (isHalf && IS_LIMIT.test(plain(before)) && /[a-z]/i.test(following))
    return sentence;
  if (isDropped) before = "";
  const afterIt = text.slice(refusal.index + refusal[0].length);
  const [left] = REST_OF_REFUSAL.exec(afterIt)!;
  // "... advice (our [Care page](/care) links to providers)."
  if (
    /\((?!(?:e\.g|for example|for instance|such as|like|including|z\. ?b|zum beispiel)\b)/i.test(
      left
    )
  )
    return sentence;
  const rest = afterIt.slice(left.length);
  const next = rest.replace(JOINS_AT_START, "");
  if (
    NO_SENTENCE.test(rest) ||
    (/[a-z]/i.test(next) &&
      !isWholeSentence(rest, next) &&
      !ANY_REFUSAL.test(next))
  )
    return sentence;
  // "Please register his death. For that, speak to an adviser." would be wrong.
  const referred = before || previous;
  const isLast = !/[a-z]/i.test(next);
  if (
    (isLast
      ? [following, withoutHowever(following)].some(text =>
          NEEDS_REFUSAL.some(pattern => pattern.test(withoutMarks(text)))
        )
      : STARTS_WITH_REFERENCE.test(withoutMarks(next))) ||
    (referred &&
      !IS_CONDOLENCE.test(referred) &&
      REFERS_BACK.test(withoutMarks(next))) ||
    // "... advice on:" and a list
    (isLast && /:\W*$/.test(text))
  )
    return sentence;
  const after = withoutRefusal(next) ?? "";
  if (opening && /[a-z]/i.test(after)) {
    // "If he had no insurance, I cannot ..., but the council can help."
    if (!/^i\b/i.test(refusal[0]) || /^ich\b/i.test(refusal[0]))
      return IS_CONDITION.test(plain(opening)) ? sentence : upperFirst(after);
    return upperFirst(
      belongsToRefusal(plain(opening), plain(after))
        ? after
        : `${opening}, ${after}`
    );
  }
  const end = /[.!?…]*[)"'”*_]*\s*$/.exec(text)![0];
  const parts = [
    before && `${before}${/[a-z]/i.test(after) ? "." : end || "."}`,
    /[a-z]/i.test(after) ? after : "",
  ].filter(Boolean);
  if (!parts.length) return null;
  return parts.map(upperFirst).join(" ");
}

// "**I cannot ..., but our page can help.**" has lost its first two stars.
const withoutLooseStars = (line: string): string =>
  [/\*\*/g, /(?<!\*)\*(?!\*)/g, /(?<!\w)_|_(?!\w)/g].reduce(
    (text, mark) =>
      (text.match(mark) ?? []).length % 2 ? text.replace(mark, "") : text,
    line
  );

// "**Please register the death within five days.**" is no heading.
const IS_HEADING = /^\s*(?:#{1,6}\s.*|\*\*[^*]*[^*.!?]\*\*:?\s*)$/;
// "**A note on money:**" belongs only to what stood directly below it.
const IS_NOTE =
  /^\W*(?:an? )?(?:\w+ )?(?:note|notice|disclaimer|hinweis)(?: (?:on|about|regarding|zu|zum|zur) (?:\w+ ){0,3}\w+)?\W*$/i;
const hasText = (line: string) => /[a-z0-9]/i.test(line);
/** 1 for "# Title", and 7 for a bold line, which stands below all of them */
const levelOf = (line: string) => /^\s*(#{1,6})\s/.exec(line)?.[1].length ?? 7;
/** "### Insurance" has lost its only text. "## Next steps" before "### Papers" has not. */
function dropHeading(lines: string[], next?: string): void {
  const index = lines.findLastIndex(line => IS_HEADING.test(line));
  if (next === undefined || levelOf(next) <= levelOf(lines[index]))
    lines.splice(index);
}

// "I cannot give advice. However, I can explain the steps."
// "However you decide to say goodbye, ..." stays.
const withoutHowever = (text: string) =>
  text.replace(
    /^(\s*)(?:(?:however|that said|having said that),|but,?)\s+(\S)/i,
    (_match, space, first) => space + first.toUpperCase()
  );

/** Takes only the refusal out of a reply to someone who has lost a person. */
export function removeRefusal(reply: string): string {
  if (!ANY_REFUSAL.test(reply)) return reply;
  const lines = reply.split("\n").map(line => {
    const [bullet] = /^\s*(?:(?:[-*•>]|\d+[.)])\s+)?/.exec(line)!;
    const sentences = line
      .slice(bullet.length)
      .split(/(?<=[.!?…][)"'”*_]*)(?<!\b(?:e\.g|i\.e|z|z\. ?b)\.)(\s+)/i)
      .filter((part, index) => index % 2 === 0 && part);
    return { line, bullet, sentences };
  });
  const all = lines.flatMap(({ sentences }) => sentences);
  let position = 0;
  const kept: string[] = [];
  let isHeadingEmpty = false;
  let isAfterCut = false;
  const spaceBefore = (line = "") => /^\s*/.exec(line)![0].length;
  lines.forEach(({ line, bullet, sentences }, index) => {
    const first = position;
    position += sentences.length;
    if (!ANY_REFUSAL.test(line)) {
      // "### Insurance" has lost its only text. A divider "---" is none.
      if (/[a-z0-9]/i.test(line) && isHeadingEmpty) {
        if (IS_HEADING.test(line) || IS_NOTE.test(kept.filter(hasText).at(-1)!))
          dropHeading(kept, IS_HEADING.test(line) ? line : undefined);
        isHeadingEmpty = false;
      }
      kept.push(isAfterCut ? withoutHowever(line) : line);
      if (line.trim()) isAfterCut = false;
      return;
    }
    const text = sentences
      .map((sentence, at) => {
        const rest = withoutRefusal(
          sentence,
          all[first + at - 1],
          all[first + at + 1]
        );
        // "2. I cannot ..." in the middle of a line would leave the "2."
        if (!rest && /^\d+[.)]$/.test(sentences[at - 1] ?? "")) return sentence;
        const shown = isAfterCut && rest ? withoutHowever(rest) : rest;
        isAfterCut =
          rest !== sentence &&
          (!rest || sentence.startsWith(rest.replace(/\W+$/, "")));
        return shown;
      })
      .filter(Boolean)
      .join(" ");
    if (/[a-z]/i.test(text)) {
      kept.push(bullet + withoutLooseStars(text));
      isHeadingEmpty = false;
    } else if (spaceBefore(lines[index + 1]?.line) > spaceBefore(line))
      // Its own points would move to the point before.
      kept.push(line);
    else
      isHeadingEmpty = IS_HEADING.test(
        kept.filter(before => before.trim()).at(-1) ?? ""
      );
  });
  if (isHeadingEmpty) dropHeading(kept);
  return kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
