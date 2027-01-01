import { mayBeInDanger } from "./catalogueContext";
import { countriesIn } from "./emergencyNumbers";
import { ownWords } from "./replyPhoneNumbers";

type ChatMessage = { role: string; content: string };

// One line for each relative: words for the same person in all four languages. German and
// Shona have lines of their own where a word says more or less than the English one, and
// where families tell two people apart: "Gogo" is one grandmother, "Granny" the other.
const MEN = [
  "father|dad|daddy|vater|papa|baba|ubaba",
  "husband|ehemann|mann|murume|indoda|umyeni",
  "son|sohn|mwanakomana|indodana",
  "brother|bruder|umfowethu",
  "mukoma",
  "uncle|onkel",
  "umalume",
  "sekuru",
  "grandfather|grandpa|grandad|opa|grossvater",
  "ukhulu",
  "nephew|neffe",
  "boyfriend",
  "freund",
  "nachbar",
  "kollege",
  "man",
];
const WOMEN = [
  "mother|mum|mom|mummy|mutter|mama|amai|mai|umama",
  "wife|ehefrau|frau|mudzimai|mukadzi|unkosikazi|umkami",
  "daughter|tochter|mwanasikana|indodakazi",
  "sister|schwester|udadewethu",
  "hanzvadzi",
  "aunt|auntie|aunty|tante",
  "tete",
  "maiguru",
  "grandmother|grandma|granny|gran|oma|grossmutter",
  "ambuya|mbuya",
  "gogo|ugogo",
  "niece|nichte",
  "girlfriend",
  "freundin",
  "cousine",
  "partnerin",
  "nachbarin",
  "kollegin",
  "woman",
];
const ANYONE = [
  "baby",
  "child|kind|mwana|umntwana",
  "cousin",
  "friend|shamwari|umngane",
  "partner",
  "neighbour|neighbor",
  "colleague",
];
const KIN = [...MEN, ...WOMEN, ...ANYONE];
const KIN_WORDS = KIN.join("|");
const KIN_SEARCH = KIN.map(words => new RegExp(`\\b(?:${words})\\b`));
const IS_CHILD = /\b(?:baby|child|kind|mwana|umntwana)\b/;
// Without "my", these can be anybody. "Dad" alone is the writer's own.
const IS_ANYBODY =
  /\b(?:baby|child|kind|mwana|umntwana|man|mann|murume|indoda|woman|frau|mudzimai|mukadzi|cousin|friend|shamwari|umngane|partner|neighbou?r|colleague|freund(?:in)?|nachbar(?:in)?|kolleg(?:e|in)|cousine|partnerin)\b/;
const MENTION = new RegExp(
  `(?:\\b(my|our|mein\\w*|unser\\w*|the|der|die|das|den|dem|an?|eine?[mnrs]?) )?(?:(?:dear|late|poor) )?(?:\\b(old|elderly|little) )?\\b(${KIN_WORDS})\\b( (?:wangu|vangu|yangu|wedu|vedu|yedu|wami|yami)\\b)?`,
  "g"
);

type Mention = { kin: number; whose: "my" | "the" | "a"; age: string };

/** Every relative, friend or stranger that a text names: "ein Mann" is not "mein Mann". */
function mentionsIn(text: string): Mention[] {
  // Not the German "Welche Papiere braucht man?"
  const people = text.replace(/\bbraucht man\b/g, "braucht");
  return Array.from(people.matchAll(MENTION), match => {
    const [, before = "", age = "", noun, after] = match;
    const isMine =
      after ||
      /^(?:my|our|mein|unser)/.test(before) ||
      (!before && !IS_ANYBODY.test(noun));
    return {
      kin: KIN_SEARCH.findIndex(words => words.test(noun)),
      whose: isMine ? "my" : /^(?:an?|ein)/.test(before) ? "a" : "the",
      age,
    };
  });
}

const BEFORE_PLACE = [
  "mu",
  "ku",
  "ko",
  "kwe",
  "e",
  "se",
  "use",
  "sise",
  "ngise",
];
const isPlace = (name: string) => countriesIn(name).length > 0;
// "East London", but not "fire Harare"
const IS_PART =
  /^(?:in|east|west|north|south|central|greater|cape|port|town|africa)$/i;
const ONLY_PLACE = /^[a-z]+(?: [a-z]+){0,2}$/i;
const SIGNS_OF_GRIEF = new RegExp(
  "[\u{1F62D}\u{1F622}\u{1F494}\u{1F64F}\u{1F54A}\u{1F97A}\u{1F614}\u{1F61E}\u{1F5A4}\u2764\uFE0F]|[\u{1F3FB}-\u{1F3FF}]",
  "gu"
);

/** Lower case without umlauts, and "@place" for a known place, so that the lists stay short. */
function simplify(text: string): string {
  const withPlaces = text
    .replace(/[’`´]/g, "'")
    .replace(SIGNS_OF_GRIEF, " ")
    .replace(/\u2026/g, "...")
    .replace(/ ?[\u2013\u2014] ?/g, " - ")
    .replace(/\bvictoria falls\b/gi, "Hwange")
    // "Ihre" would be "her" below.
    .replace(/ f(?:ü|ue)r (?:Ihre|eure) Hilfe\b/g, "")
    // "in the UK"; a small "us" alone is no country
    .replace(
      /\bthe (uk|usa?|eu|united (?:kingdom|states)|netherlands)\b/gi,
      (_match, name) => (/^us$/i.test(name) ? "USA" : name)
    )
    .replace(
      /\b(at|in|to|im) (?:the )?(?:[A-Z][a-z]+\.?(?:'s)? ){1,3}(?:[Hh]ospital|[Cc]linic|Krankenhaus)\b/g,
      (_match, before) =>
        before === "im" ? "im krankenhaus" : `${before} the hospital`
    )
    .replace(
      /\b((?:in|at|near|to|from|nach|aus|bei|von|kwa) )([a-zà-ÿ]{2,})( (?!(?:in|at|near|to|from|nach|aus|bei|von)\b)[a-zà-ÿ]{2,})?/gi,
      (match, before, one, two = "") =>
        isPlace(one)
          ? `${before}@place${two}`
          : two && isPlace(one + two) && (!isPlace(two) || IS_PART.test(one))
            ? `${before}@place`
            : match
    )
    // "muHarare", "kuharare", "siseBulawayo"
    .replace(/\b[a-z]{6,}\b/gi, word => {
      const before = BEFORE_PLACE.find(
        start =>
          word.toLowerCase().startsWith(start) &&
          isPlace(word.slice(start.length))
      );
      return before ? `${before}@place` : word;
    })
    .replace(/@place,? ([a-z]{3,})\b/gi, (match, name) =>
      isPlace(name) ? "@place" : match
    )
    .trim();
  return (
    ONLY_PLACE.test(withPlaces) &&
    // "Who needs help?" "Us"
    withPlaces !== "Us" &&
    isPlace(withPlaces) &&
    withPlaces.split(" ").every(word => isPlace(word) || IS_PART.test(word))
      ? "in @place"
      : withPlaces
  )
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^\S\n]+/g, " ");
}

const all = (...words: string[]) => new RegExp(`^(?:${words.join("|")})$`);

// --- The emergency: one person, and every sentence says who it is about. ---

const MALE = /\b(?:he|he's|him|his|er|ihn|ihm|seine?[nmrs]?)\b/;
// "Sie" is also polite: "Können Sie uns helfen?"
const FEMALE =
  /\b(?:she|she's|her|ihr(?:e[nmrs]?)?|(?<!\b(?:helfen|koennen) )sie)\b/;

const SINCE =
  "(?: (?:now|again|already|suddenly|badly|heavily|severely|a lot|very badly|properly|today|yesterday|last night|this (?:morning|afternoon|evening)|at home|at the hospital|in (?:the )?hospital|on the (?:floor|ground|bed)|(?:in|at|near) @place|(?:an?|a few|\\d+) (?:minutes?|hours?) ago|(?:for|since) (?:an?|a few|\\d+) (?:minutes?|hours?)|from (?:his|her|the) (?:head|nose|mouth|leg|arm|chest|face))){0,4}";
const ILLNESS =
  "(?:(?:a|an|another) )?(?:(?:very|sudden|big|bad|massive|serious|severe|terrible|possible|suspected) ){0,2}(?:stroke|heart attack|seizure|fit|chest pains?|trouble breathing|difficulty breathing)";
const STATE = `(?:(?:barely|hardly|no longer|not) (?:breathing|responding|conscious|waking up|moving|talking|speaking|responsive)|unconscious|unresponsive|collapsed|passed out|bleeding|choking|vomiting(?: blood)?|(?:very |so |really )?(?:sick|ill|unwell|weak|pale|blue|cold|dizzy)|(?:having|suffering)(?: from)? (?:an attack|${ILLNESS})|struggling to breathe|in (?:severe |great |a lot of )?pain)`;
const CANNOT =
  "(?:can't|cant|cannot|can not|could not|couldn't|is not able to|does not|doesn't|doesnt|did not|didn't|won't|will not) (?:breathe|speak|talk|move|walk|see|respond|wake up|stand up)";
// What is said of a person. In Shona and Ndebele the verb also says "he" or "she".
const SIGNS = [
  `(?:is|was|'s)(?: still| now| just| also)? ${STATE}(?: (?:and|or) not ${STATE})?`,
  `(?:isn't|isnt|wasn't|wasnt) (?:breathing|responding|conscious|waking up|moving|talking|speaking|responsive)`,
  `(?:has |had |just |suddenly |has just |has suddenly ){0,2}(?:collapsed|fainted|passed out|stopped breathing|lost consciousness|lost (?:a lot of|so much|too much) blood|(?:fell|fallen)(?: down| over)?|turned blue)`,
  `(?:has |had |suffered |has had |has suffered |just had |has just had |is having |was having |having )(?:an attack|${ILLNESS})`,
  CANNOT,
  "(?:is|are)(?: very| still| now)? (?:blue|cold|pale)",
  "(?:is|'s)(?: lying| still| now)? (?:at home|(?:in|at) (?:the )?hospital|in (?:the )?(?:icu|intensive care)|(?:in|at|near) @place|on the (?:floor|ground|bed))",
];
const MORE_SIGNS = [STATE, ...SIGNS];
const SIGNS_IN_GERMAN = [
  "(?:ist|war)(?: gerade| eben| jetzt| ploetzlich| heute| gestern| immer noch| noch){0,2}(?: (?:in @place|zu hause))? (?:zusammengebrochen|bewusstlos|ohnmaechtig(?: geworden)?|(?:hin|um)?gefallen|gestuerzt|nicht ansprechbar|nicht bei bewusstsein|sehr krank)",
  "(?:hat|hatte)(?: gerade| eben| jetzt| heute| gestern){0,2} (?:(?:einen|eine) )?(?:schweren |leichten |starken )?(?:schlaganfall|herzinfarkt|anfall|krampfanfall|herzstillstand)(?: gehabt| erlitten)?",
  "hat(?: jetzt| seit gestern| starke| ploetzlich){0,2} (?:brustschmerzen|schmerzen in der brust)",
  "atmet(?: jetzt)? nicht(?: mehr)?|blutet(?: sehr)?(?: stark| viel)?(?: am kopf| aus der nase| aus dem mund)?|reagiert nicht(?: mehr)?|antwortet nicht(?: mehr)?|wacht nicht(?: mehr)? auf|bewegt sich nicht(?: mehr)?|bekommt keine luft(?: mehr)?|hat keinen puls(?: mehr)?|erstickt|erbricht(?: blut)?",
  "kann nicht(?: mehr)? (?:atmen|sprechen|aufstehen)",
  "(?:ist|liegt) (?:in @place|im krankenhaus|zu hause|am boden|auf dem boden|im bett)",
].map(
  sign =>
    `(?:${sign})(?: (?:in @place|im krankenhaus|zu hause|seit (?:\\w+ )?(?:minuten|stunden)|vor \\w+ (?:minuten?|stunden?)|heute|gestern|jetzt)){0,3}`
);
const SIGNS_AT_HOME = [
  "(?:havasi|haasi|havachisi|haachisi|haisi) ku(?:fema|muka|taura)(?: zvakanaka)?|hava(?:cha)?femi|haa?(?:cha)?femi",
  "(?:v?adonha|v?afenda|(?:v?ari) kubuda ropa(?: zvakanyanya)?|(?:v?ari) kurwadziwa nechipfuva|v?aita (?:sitiroko|stroke)|v?arohwa ne(?:sitiroko|stroke))",
  "v?ari (?:mu|ku)(?:@place|chipatara|mba)",
  "a?kaphefumuli(?: kuhle)?|uwile(?: phansi)?|uqulekile|uyopha(?: igazi)?(?: kakhulu)?|a?kavuki|a?kakhulumi",
].map(
  sign =>
    `(?:${sign})(?: (?:(?:mu|ku)@place|e@place|nhasi|nezuro|izvozvi|zvino|mangwanani|manheru|namhlanje|izolo|khathesi|manje)){0,3}`
);
const AGE =
  "(?:(?:is |'s |was |aged |ist |ane makore |vane makore )\\d{1,3}(?: years? old| jahre alt)?(?! (?:minutes?|hours?|min))|\\(\\d{1,3}\\))";
const KIN_SUBJECT = `(?:(?:my|our|the|an?|mein|meine|unser|unsere|der|die|das|ein|eine) )?(?:old |elderly |little |dear )?(?:${KIN_WORDS})(?: (?:wangu|vangu|yangu|wedu|vedu|yedu|wami|yami))?(?: (?:in |ku|mu|e)@place)?`;
const ASIDES = [
  "hi|hello|hey|hallo|mhoro|mhoroi|salibonani|good (?:morning|afternoon|evening)|guten (?:tag|morgen|abend)",
  "please|urgent|emergency|this is (?:urgent|an emergency)|notfall|bitte|hilfe|help",
  "(?:please )?(?:(?:can|could) (?:you|someone|anyone) )?(?:please )?help(?: me| us)?(?: please)?|(?:i|we) need help(?: please)?",
  "what (?:do|should|must|can) (?:i|we)(?: do)?(?: now)?|what to do|(?:i|we) (?:don't|dont|do not) know what to do|i think(?: that)?",
  "(?:who|(?:which|what) number) (?:do|should|can|must) (?:i|we) (?:call|phone|ring)(?: now)?|how (?:do|can) (?:i|we) (?:call|get|phone) (?:an|the) ambulance|what(?: is|'s) the (?:ambulance|emergency) number",
  "wen (?:soll|muss|kann) ich (?:jetzt )?anrufen|wen (?:sollen|muessen|koennen) wir (?:jetzt )?anrufen|wie rufe ich (?:einen|den) krankenwagen",
  "(?:(?:i|we)(?: am| are)|i'm|we're|im|(?:i|we) live)(?: here| now| currently)? (?:in|at|near) @place|(?:in|at|near) @place",
  `(?:i am|i'm|im) (?:his|her) (?:${KIN_WORDS})`,
  "(?:i|we)(?: have|'ve)?(?: just| already)? (?:called|phoned|rang|rung)(?: for)? (?:an ambulance|the ambulance|a doctor|the doctor|\\d{3,})(?:[.,]?(?: and)? they(?: are|'re) (?:coming|on (?:the|their) way))?|(?:the |an )?ambulance is (?:coming|on (?:the|its) way)",
  "was (?:soll|sollen|muss|muessen|kann|koennen) (?:ich|wir)(?: jetzt)?(?: tun| machen)?|(?:bitte )?(?:koennen sie (?:mir |uns )?(?:bitte )?helfen|helfen sie (?:mir|uns))",
  "(?:ich bin|wir sind) (?:hier )?in @place|(?:ich habe|wir haben) (?:schon )?(?:den |einen )?(?:notarzt|krankenwagen|112) (?:gerufen|angerufen)",
  "ndapota|batsirai|tibatsireiwo|(?:ndiri|tiri) (?:mu|ku)@place|(?:nd(?:o|ino)ita|ndinofanira kuita|toita) sei(?: zvino| izvozvi)?|(?:ngicela|sicela) uncedo|(?:ngi|si|u)?se@place|(?:ngenzeni|senzeni)(?: khathesi| manje)?",
];
const atStart = (texts: string[]) =>
  texts.map(text => new RegExp(`^(?:${text})(?![\\w'@])`));
const IS_ASIDE = atStart(ASIDES);
const IS_SIGN = atStart(
  [...SIGNS, AGE].map(sign => `(?:${sign})${SINCE}`).concat(SIGNS_IN_GERMAN)
);
const IS_NEXT_SIGN = atStart(
  [...MORE_SIGNS, AGE]
    .map(sign => `(?:${sign})${SINCE}`)
    .concat(SIGNS_IN_GERMAN)
);
const IS_SIGN_AT_HOME = atStart(SIGNS_AT_HOME);
// "He's" and "my dad's" too
const IS_KIN = [new RegExp(`^${KIN_SUBJECT}(?![\\w@]|'(?!s ))`)];
const IS_PRONOUN = [
  /^(?:he|she|er|sie)(?![\w@]|'(?!s ))/,
  /^(?:his|her) (?:lips|face|skin|hands)(?= (?:is|are) )/,
];
const IS_AGE_AFTER = atStart([
  ",? ?\\(?(?:aged )?\\d{1,3}(?: years? old| jahre alt)?\\)?,?",
]);
const IS_JOIN =
  /^[\s,-]*(?:(?:and|but|und|aber|uye|asi|njalo|kodwa|then)\b[\s,]*)?/;

/** The longest start of a text that one of the patterns knows */
const longest = (patterns: RegExp[], text: string): string =>
  patterns.reduce((best, pattern) => {
    const found = pattern.exec(text)?.[0] ?? "";
    return found.length > best.length ? found : best;
  }, "");

const isChild = (mention?: Mention) =>
  mention !== undefined && IS_CHILD.test(KIN[mention.kin]);

type Patient = {
  mention?: Mention;
  isMan: boolean;
  isWoman: boolean;
  isPolite?: boolean;
  hasDoctor: boolean;
  /** A doctor, an ambulance or the emergency number was called. */
  hasHelpers: boolean;
};

// Shona speaks politely of a father ("vadonha") and plainly of a child ("adonha").
// Ndebele has "bafile" and "ufile". Both plurals can also mean several people.
const isPoliteIn = (verb: string): boolean | undefined =>
  /^(?:ha)?va|^ba|^sebe/.test(verb)
    ? true
    : /^ha?a|^a|^ka|^u(?!se?be)|^wa/.test(verb)
      ? false
      : undefined;
const IS_ELDER =
  /\b(?:father|husband|uncle|umalume|sekuru|grandfather|ukhulu|mother|aunt|tete|maiguru|grandmother|mbuya|gogo)\b/;

/**
 * The one person who was in danger. Undefined when a part is not understood: it may tell
 * of somebody else, of the writer ("bleeding badly") or of a danger that goes on.
 */
function patientIn(emergencies: string): Patient | undefined {
  let mention: Mention | undefined;
  let isPolite: boolean | undefined;
  let hasPatient = false;
  let ages = 0;
  let places = 0;
  let signs = "";
  // "I called 999. They are coming."
  const text = emergencies.replace(
    /(\b(?:called|phoned|rang|rung)\b[^.!?\n]*)[.!]\s(?=they(?: are|'re) (?:coming|on ))/g,
    "$1 "
  );
  for (const sentence of text.split(/[.!?;:\n]+/)) {
    // "My father collapsed and is not breathing": the second part needs no "he".
    let isSamePerson = false;
    let rest = sentence.replace(IS_JOIN, "");
    while (rest) {
      const relative = longest(IS_KIN, rest);
      const subject = relative || longest(IS_PRONOUN, rest);
      let after = rest.slice(subject.length);
      const age = subject && longest(IS_AGE_AFTER, after);
      if (age) ages += 1;
      after = after.slice(age.length).replace(/^ +/, "");
      const signAtHome = longest(IS_SIGN_AT_HOME, after);
      const sign =
        signAtHome ||
        longest(subject ? IS_SIGN : isSamePerson ? IS_NEXT_SIGN : [], after);
      const aside = longest(IS_ASIDE, rest);
      if (!sign || aside.length > rest.length - after.length + sign.length) {
        if (!aside) return undefined;
        // "I am her husband"
        if (/^i(?: a|')?m /.test(aside)) signs += ` ${aside}`;
        isSamePerson = false;
        rest = rest.slice(aside.length).replace(IS_JOIN, "");
        continue;
      }
      const politeness = signAtHome ? isPoliteIn(signAtHome) : undefined;
      if (relative) {
        // "My brother in Harare ... My brother in London": two brothers
        if (relative.includes("@place")) places += 1;
        const [found] = mentionsIn(relative);
        if (hasPatient && !(mention && isSameIn(mention, found)))
          return undefined;
        mention = mention ?? found;
      } else {
        // "Baba havasi kufema. Ari kubuda ropa": the second one is somebody else.
        if (isPolite !== undefined && politeness === !isPolite)
          return undefined;
        // "The baby is not breathing and she fainted": perhaps the mother
        const isSurelyChild =
          /^(?:he|er)$/.test(subject) || (!subject && longest(IS_SIGN, after));
        if (
          isChild(mention) &&
          (isSurelyChild ? IS_BLEEDING.test(sign) : !IS_OF_A_BABY.test(sign))
        )
          return undefined;
      }
      isPolite = politeness ?? isPolite;
      if (IS_AGE.test(sign)) ages += 1;
      hasPatient = true;
      isSamePerson = true;
      signs += ` ${subject} ${sign}`;
      rest = after.slice(sign.length).replace(IS_JOIN, "");
    }
  }
  if (!hasPatient || ages > 1 || places > 1) return undefined;
  const kin = mention ? mention.kin : KIN.length;
  const isMan = MALE.test(signs) || kin < MEN.length;
  const isWoman =
    FEMALE.test(signs) ||
    (kin >= MEN.length && kin < MEN.length + WOMEN.length);
  // "I called the doctor": then "he did not make it" may speak of the doctor.
  const hasDoctor = /\b(?:doctor|notarzt|krankenwagen)\b/.test(text);
  const hasHelpers =
    hasDoctor ||
    /\bambulance\b|\b(?:called|phoned|rang|rung)(?: for)? \d{3}|\b112 (?:an)?gerufen/.test(
      text
    );
  return isMan && isWoman
    ? undefined
    : { mention, isMan, isWoman, isPolite, hasDoctor, hasHelpers };
}
/** "A man collapsed. The man is not breathing" is one man, "a friend ... a friend" is not. */
const isSameIn = (first: Mention, next: Mention) =>
  first.kin === next.kin &&
  first.age === next.age &&
  next.whose !== "a" &&
  (first.whose === next.whose || (first.whose === "a" && next.whose === "the"));
/** After the emergency, "a friend" can be "my friend" too, but "ein Mann" not "mein Mann". */
const isSameLater = (first: Mention, next: Mention) =>
  first.kin === next.kin &&
  next.whose !== "a" &&
  ((first.whose === "my") === (next.whose === "my") ||
    (first.kin >= MEN.length + WOMEN.length &&
      !(isChild(first) && first.whose === "a")));
const IS_AGE = new RegExp(`^${AGE}`);
const IS_BLEEDING = /\b(?:bleed\w*|blood|blut\w*|ropa|uyopha|igazi)\b/;
const IS_OF_A_BABY = /breath|blue|atmet|luft|kufema|femi|phefumuli/;

/** Whether a text speaks of nobody else than the person who was in danger. */
const isAbout = (patient: Patient, text: string): boolean =>
  !(patient.isWoman && MALE.test(text)) &&
  !(patient.isMan && FEMALE.test(text)) &&
  !(MALE.test(text) && FEMALE.test(text)) &&
  mentionsIn(text).every(
    next => patient.mention && isSameLater(patient.mention, next)
  );

// --- The death. ---

// When and where. No "last month": that was somebody else.
const WHEN = [
  "on (?:mon|tues|wednes|thurs|fri|satur|sun)day(?: (?:morning|afternoon|evening|night))?|am (?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|last night|yesterday|today|tonight|earlier|just now|now|suddenly|so suddenly|peacefully|this (?:morning|afternoon|evening)|(?:an?|a few|some|two|three|four|five|ten|fifteen|twenty|thirty|\\d+) (?:minutes?|hours?) ago|(?:yesterday|early|late) (?:this |in the )?(?:morning|afternoon|evening|night)",
  "(?:in|at|on the way to) (?:the )?(?:hospital|clinic|icu|ambulance)|at home|in (?:his|her) sleep|(?:in|at|near) @place",
  "(?:before|when|while|as|until) (?:the )?(?:ambulance|paramedics|help|doctors?|they) (?:came|arrived|got here|got there|was coming|could come|could help|reached us)",
  "(?:of|from|after) (?:a|an|the) (?:(?:massive|severe|big|bad|sudden) )?(?:stroke|heart attack|seizure)",
  "gestern|heute|letzte nacht|heute (?:frueh|morgen|nacht|abend)|gestern (?:frueh|morgen|nacht|abend)|gerade|eben|vorhin|schon|leider|ploetzlich|inzwischen|vor (?:\\w+ )(?:minuten?|stunden?)|im (?:krankenhaus|krankenwagen|schlaf)|zu hause|bevor (?:der |ein )?(?:krankenwagen|notarzt|hilfe) (?:kam|da war)|(?:an|nach) (?:dem|einem) (?:schlaganfall|herzinfarkt)|in der nacht",
  "nezuro|nhasi|manheru|usiku|mangwanani|zvino|(?:mu|ku)chipatara|(?:mu|ku)@place",
  "izolo|namhlanje|ebusuku|khathesi|manje|esibhedlela|e@place|ku-?ambulensi|e-?ambulensi",
].join("|");
const REST = `(?: (?:${WHEN})){0,4}`;
const WHO = `(?:(?:my|our|the|mein|meinen?|unser|unseren?|der|die|das) )?(?:late |poor |dear )?(?:${KIN_WORDS})(?: (?:wangu|vangu|yangu|wedu|vedu|yedu|wami|yami))?`;
const ALREADY =
  "(?:(?: has| have| had| is| was| just| sadly| already| now| unfortunately| then)|'s)*";
const SAID =
  "(?:the )?(?:doctors?|paramedics?|hospital|nurse|police|they) (?:said|says|say|confirmed|told (?:me|us)) (?:that )?";
const TELLS_OF_DEATH = all(
  `(?:i (?:can't|cant|cannot|can not) believe (?:that )?|${SAID})?(?:he|she|${WHO})(?:${ALREADY} (?:died|passed away|passed on|passed|deceased)|(?: sadly| unfortunately)? did(?:n't|nt| not) (?:make it|survive)|(?: has| had|'s)?(?: been| was)(?: sadly)? (?:pronounced|declared) dead)${REST}`,
  // "The doctors said she could not be saved" may only tell what they expect.
  `(?:he|she|${WHO})(?: sadly| unfortunately)? could(?:n't|nt| not) (?:survive|be saved)${REST}`,
  // "He is no more in hospital" says that he is somewhere else.
  `(?:he|she|${WHO})(?: is| was|'s)(?: now| sadly| already| unfortunately)? no more(?: now| today| yesterday| last night| this (?:morning|afternoon|evening))?`,
  `(?:we|i|we've|i've)(?: have| just| sadly| unfortunately)* lost (?:him|her|${WHO})${REST}`,
  `(?:they|(?:the )?(?:doctors?|paramedics?)) could(?:n't|nt| not) save (?:him|her|${WHO})${REST}`,
  `(?:er|sie|${WHO}) (?:ist${REST} (?:gestorben|verstorben|von uns gegangen)|hat es${REST} nicht ueberlebt|hat es leider nicht geschafft)${REST}`,
  // "Ist er gestorben?" without the adverb only asks.
  `(?:leider|gestern|heute|letzte nacht|in der nacht|(?:heute|gestern) (?:frueh|morgen|nacht|abend)|vorhin|inzwischen)(?: leider)? ist (?:er|sie|${WHO})${REST} (?:gestorben|verstorben)${REST}`,
  `(?:die )?aerzte konnten (?:ihn|sie|${WHO})(?: leider)? nicht(?: mehr)? retten`,
  `(?:wir|ich) (?:haben|habe) (?:ihn|sie|${WHO})${REST} verloren${REST}`,
  `(?:${WHO} )?(?:v?afa|v?akafa|v?ashaya|v?akashaya|v?atisiya|v?akatisiya)${REST}`,
  `(?:${WHO} )?(?:(?:use|sebe|u|ba|usebe)t?shonile|washona|bashona|(?:use|u|ba)file|wafa|(?:u|ba)bhubhile|(?:u|ba|use)sishiyile|udlulile emhlabeni)${REST}`
);
// A frightened helper may also say this of someone who needs first aid. So it counts only
// together with a question about the funeral, the papers or the way home.
const SEEMS_DEAD = all(
  `(?:he|she|${WHO})(?: is|'s)(?: now| already| really)? (?:dead${REST}|gone(?: now)?)`,
  `(?:er|sie|${WHO}) ist(?: schon| jetzt| leider)* tot${REST}`,
  `${SAID}(?:he|she|${WHO}) could(?:n't|nt| not) (?:survive|be saved)${REST}`,
  // Also said of a doctor who did not come
  `(?:he|she|${WHO})(?: sadly| unfortunately| just)? could(?:n't|nt| not) make it${REST}`,
  `(?:er|sie|${WHO}) hat es${REST} nicht geschafft${REST}`
);
// Certain in most chats, but each has an everyday meaning too. "He didn't make it today":
// to the clinic. "I lost her": on the phone. "We lost him near Mbare": he is missing. "Wir
// haben ihn verloren": the inhaler.
const MISSED_TODAY =
  /\bmake it\b(?!.*\bin (?:the )?hospital\b).*\b(?:today|yesterday|tonight|this (?:morning|afternoon|evening)|on \w+day)\b/;
const IS_LOST = new RegExp(
  `\\blost (?:him|her|${WHO})\\b(?!.*\\bhospital\\b).*@place|^i(?:'ve| have)?(?: just| sadly| unfortunately)* lost (?:him|her)\\b(?! (?:last night|yesterday|this morning))|\\bhaben? (?:(?:ihn|sie)\\b.*|${WHO} .*@place.*)\\bverloren\\b`
);
const IS_WHEN = all(`(?:${WHEN})${REST}`);
// Minutes after that, first aid may still help.
const IS_FRESH =
  /\b(?:just|now|\w+ minutes? ago|(?:while|when|as|until) (?:the )?(?:ambulance|paramedics|help|doctors?|they) was coming|gerade|eben|vor \w+ minuten?|zvino|khathesi|manje)\b/;
const IS_IN_HOSPITAL =
  /(?<!\bon the way to (?:the )?)\b(?:hospital|clinic|icu|krankenhaus|\w*chipatara|esibhedlela)\b/;
// "My father had a stroke in London and died": the emergency is told as something past.
const PAST_EMERGENCY = all(
  `${WHO} (?:(?:has |had |suffered ){1,2}(?:a |an )?(?:\\w+ )?(?:stroke|heart attack)|(?:has |had )?collapsed|hatte (?:einen )?(?:\\w+ )?(?:schlaganfall|herzinfarkt)|ist zusammengebrochen)${REST}`
);
const HAS_ALSO_DIED = all(
  `(?:(?:has|then|sadly|later|he|she) )*(?:died|passed away)${REST}`,
  `(?:(?:er|sie|ist|dann|${WHEN}) )*(?:gestorben|verstorben)`
);

// --- What a family writes then. Only whole sentences count, never single words. ---

const NOW = "(?: now| next| first| then| please)?";
const USUAL = all(
  `(?:${WHEN})${REST}`,
  "who (?:do|should|must|can) (?:i|we) (?:(?:need|have) to )?(?:call|contact|phone|inform|tell)(?: now| next| first)?|what (?:do|should|must|can) (?:i|we) do with (?:the|his|her) body(?: now)?|please (?:advise|tell me what to do)|(?:can|could) you (?:please )?tell (?:me|us) what to do(?: next| now)?|thanks for (?:your|the|all your) help|how long does (?:it|this|that) take|how much does (?:it|this|that) cost",
  "(?:(?:ok|okay),? )?(?:thank you|thankyou|thanks|many thanks|danke|vielen dank)(?: so much| very much| a lot)?(?: onesa)?",
  // The writer flies. "Get to Harare" could be the way to a hospital.
  "(?:we|i) (?:need|want|have) (?:to (?:book|find|get) )?(?:a flight|flights)(?: home| to @place)?(?: (?:for|to) (?:the|his|her) (?:funeral|burial))?|(?:we|i) (?:need|want|have) to (?:fly|travel)(?: home| to @place)|how much (?:is a flight|are flights) to @place|(?:ich brauche|wir brauchen) (?:einen flug|fluege) nach @place(?: (?:zur|fuer die) (?:beerdigung|beisetzung|trauerfeier))?",
  `(?:so )?what (?:now|next)|now what|what (?:do|should|must|can) (?:i|we)(?: do)?${NOW}|what (?:happens|has to happen|needs to be done|is next)${NOW}|what (?:is|are) the next steps?|what do (?:i|we) (?:need|have) to do${NOW}|what to do${NOW}|(?:i|we) (?:don't|dont|do not) know what to do${NOW}|where do (?:i|we) start`,
  "please|help|please help|(?:please )?help (?:me|us)|(?:can|could) (?:you|someone|anyone) (?:please )?help(?: me| us)?|thank you(?: so much| very much)?(?: for (?:your|the|all your) help)?|thanks|ok|okay|(?:may )?(?:he|she|his soul|her soul)? ?rest in peace|rip|(?:i|we) (?:can't|cant|cannot|can not) believe it",
  "(?:(?:we|i) (?:are|am|live) )?(?:here )?(?:in|near|at) @place|wie geht es (?:jetzt |nun )?weiter|(?:wir sind |ich bin )?(?:hier )?in @place",
  "(?:he|she) was (?:only |just )?\\d+(?: years old)?|(?:the |an )?ambulance (?:came|arrived|was)(?: too)?(?: late)?|the ambulance took (?:him|her) to the (?:mortuary|morgue)",
  "(?:where|when) (?:is|can (?:we|i) (?:see|collect|visit)) (?:his|her|the) body|(?:his|her|the) body is(?: now| still)? (?:in|at) the hospital",
  "was sind (?:jetzt |nun )?die naechsten schritte|was ist (?:jetzt |nun )?zu tun|wen (?:muss|soll) ich (?:jetzt |nun )?(?:anrufen|informieren)|wen (?:muessen|sollen) wir (?:jetzt |nun )?(?:anrufen|informieren)|(?:und )?was (?:nun|jetzt)|und (?:nun|jetzt)|was (?:soll|sollen|muss|muessen|kann|koennen) (?:ich|wir)(?: denn)?(?: jetzt| nun| als naechstes)?(?: tun| machen)?|was (?:machen|tun) wir(?: jetzt| nun)?|was mache ich(?: jetzt| nun)?|ich weiss nicht,? was ich (?:tun|machen) soll|wir wissen nicht,? was wir (?:tun|machen) sollen|bitte|hilfe|bitte helfen sie(?: mir| uns)?|koennen sie (?:mir |uns )?helfen|danke|vielen dank|danke schoen",
  "(?:zvino )?(?:toita|ndoita|tinoita|ndinoita|(?:tino|ndino)fanira kuita) (?:sei|chii)(?: zvino| izvozvi)?|(?:zvino )?(?:todii|ndodii|ndingaitei|tingaitei)(?: zvino| izvozvi)?|ndapota|(?:ndapota )?(?:batsirai|tibatsireiwo)|tatenda|ndatenda|maita basa",
  "(?:khathesi )?(?:senzeni|ngenzeni|senzenjani|ngenzenjani|sizakwenzani|ngingenzani|singenzani)(?: khathesi| manje)?|ngicela uncedo|sicela uncedo|ngiyabonga|siyabonga"
);

const HIM = `(?:him|her|(?:his|her|the)(?: dead)? (?:body|remains|ashes)|(?:my|our) (?:${KIN_WORDS})(?:'s (?:body|remains|ashes))?)`;
const HOME = "(?:back )?(?:home(?: to @place)?|to @place)";
const THING = `(?:(?:a|an|the|his|her|any|some|more|all|all the|other) )?(?:papers?|paperwork|documents?|(?:death |burial |medical )?certificates?|(?:burial |export |import |travel )?permits?|death registration|funeral(?: arrangements?)?|burial|cremation|coffin|casket|funeral (?:director|home|parlour)|undertaker|mortuary|embassy|consulate|coroner|registrar|repatriation|funeral service|memorial(?: service)?)`;
const THINGS = `${THING}(?:,? (?:and |or )?${THING}){0,3}`;
const MOVE = `(?:bring|take|fly|send|transport|get|move|repatriate|ship) ${HIM} ${HOME}`;
const DO = `(?:${MOVE}|(?:repatriate|bury|cremate) ${HIM}|(?:get|make|arrange|organi[sz]e|plan|prepare|apply for|find|recommend|sign|collect|contact|have|hold) ${THINGS}|register (?:his|her|the) death|collect (?:his|her|the) body)`;
const MOVING = `(?:bringing|taking|flying|sending|transporting|getting|moving|repatriating|shipping) ${HIM} ${HOME}|(?:repatriating|burying|cremating) ${HIM}`;
const TAIL = `(?:,? (?:from @place|in @place|to @place|for (?:(?:the|a|his|her) )?(?:funeral|burial)|back home|at home|from the (?:hospital|mortuary)|from here|soon|as soon as possible|quickly|please|now|next|today|tomorrow|this week|next week))*`;
const WE = "(?:we|i|you|my family|our family|the family)";
const TRAVEL =
  "(?: back)?(?: home| to @place)? (?:for|to) (?:the|his|her) (?:funeral|burial)";
const ARRANGES = all(
  `${WE} (?:need|have|want) (?:(?:to (?:book|find) )?a flight|to (?:travel|fly|go|get))${TRAVEL}|how (?:do|can) ${WE} (?:travel|fly|go|get)${TRAVEL}`,
  `how (?:do|can|could|should|would|will) ${WE}(?: all| best)? ${DO}${TAIL}`,
  `(?:please )?(?:can|could|do|should|must|may|will) ${WE} (?:please )?(?:help (?:me |us )?(?:to )?)?${DO}${TAIL}`,
  `(?:(?:can|could|will) you )?(?:please )?(?:help|assist) (?:(?:me|us) )?(?:with ${THINGS}|(?:to )?${DO})${TAIL}`,
  `${WE}(?: also| now| just| really)? (?:need|want|have|would like|plan|hope|wish)(?: to ${DO}| ${THINGS}(?: to ${DO})?)${TAIL}`,
  `(?:we|i) (?:need|want|would like) (?:some )?help (?:with ${THINGS}|to ${DO})${TAIL}`,
  `(?:we'd|i'd) like to ${DO}${TAIL}`,
  `(?:we|i) (?:don't|dont|do not) know how to ${DO}${TAIL}`,
  `do ${WE} need ${THINGS}(?: to ${DO}| for ${THINGS})?${TAIL}`,
  `(?:what|which) ${THINGS} (?:do|will|would|must|should) ${WE} (?:need|have|get)(?: to ${DO}| to have| for (?:${MOVING}|${THINGS}))?${TAIL}`,
  `(?:what|which) ${THINGS} (?:is|are) (?:needed|required|necessary)(?: to ${DO}| for (?:${MOVING}|${THINGS}))?${TAIL}`,
  `what do ${WE} need(?: to ${DO}| for (?:${MOVING}|${THINGS}))?${NOW}${TAIL}`,
  `(?:who|which (?:company|airline|airlines)) (?:can|could|will) (?:help (?:me |us )?(?:to |with )?)?(?:${DO}|${THINGS})${TAIL}`,
  `(?:where|when) (?:do|can|should|must) ${WE} ${DO}${TAIL}`,
  `(?:what|how) about ${THINGS}${TAIL}`,
  `can the (?:embassy|consulate) help(?: us| me)?(?: with ${THINGS}|(?: to)? ${DO})?${TAIL}`,
  `how long (?:does|will|would) ${THINGS} take${TAIL}`,
  `is it (?:possible|allowed|legal|cheaper|better) to ${DO}${TAIL}`,
  `how (?:much|long) (?:does|will|would|is) it(?: cost| take)? to ${DO}${TAIL}`,
  `how much (?:is|does|are|do) ${THINGS}(?: cost)?${TAIL}`,
  `(?:he|she|his body|her body) is(?: now| still)? (?:in|at) the (?:mortuary|morgue|funeral home|funeral parlour)${TAIL}`
);

const IHN = `(?:ihn|sie|(?:seinen|ihren|den) (?:leichnam|koerper)|(?:meinen|meine|unseren|unsere) (?:${KIN_WORDS}))`;
const HEIM =
  "(?:(?:von|aus) @place )?(?:zurueck )?(?:nach hause|heim|nach @place|in die heimat)";
const BRINGEN =
  "(?:bringen|zurueckbringen|holen|fliegen|ueberfuehren|transportieren|bekommen|ueberfuehren lassen|bringen lassen)";
const PAPIERE =
  "(?:(?:die|eine|einen|den|welche) )?(?:papiere|dokumente|unterlagen|sterbeurkunde|totenschein|sarg|bestatter|ueberfuehrung|beerdigung|bestattung|trauerfeier|botschaft|konsulat|standesamt)";
const DAFUER = `(?: (?:fuer|um) (?:die (?:ueberfuehrung|beerdigung|bestattung)|${IHN} ${HEIM} zu bringen))?(?: nach @place)?`;
const JETZT = "(?: jetzt| nun| bitte)?";
const ARRANGES_IN_GERMAN = all(
  `wie (?:bringen|holen|bekommen|ueberfuehren) wir ${IHN}${JETZT} ${HEIM}`,
  `wie (?:bringe|hole|bekomme|ueberfuehre) ich ${IHN}${JETZT} ${HEIM}`,
  `wie (?:koennen|sollen|muessen) wir ${IHN}${JETZT} ${HEIM} ${BRINGEN}|wie (?:kann|soll|muss) ich ${IHN}${JETZT} ${HEIM} ${BRINGEN}`,
  `(?:wir (?:wollen|moechten|muessen)|ich (?:will|moechte|muss)) ${IHN}${JETZT} (?:${HEIM} ${BRINGEN}|(?:in @place |in der heimat |zu hause )?(?:beerdigen|bestatten))`,
  `(?:koennen|duerfen) wir ${IHN} (?:${HEIM} ${BRINGEN}|(?:in @place |in der heimat )?(?:beerdigen|bestatten))`,
  `welche (?:papiere|dokumente|unterlagen) (?:brauchen wir|brauche ich|sind noetig|braucht man|benoetigen wir)${JETZT}${DAFUER}`,
  `was (?:brauchen wir|brauche ich)${JETZT} (?:fuer die (?:ueberfuehrung|beerdigung|bestattung)|um ${IHN} ${HEIM} zu bringen)(?: nach @place)?`,
  `(?:wir brauchen|ich brauche)${JETZT} ${PAPIERE}${DAFUER}|(?:brauchen wir|brauche ich)${JETZT} ${PAPIERE}${DAFUER}`,
  `wo (?:bekommen|beantragen) wir ${PAPIERE}|wo (?:bekomme|beantrage) ich ${PAPIERE}|wie (?:organisieren|beantragen|bekommen) wir ${PAPIERE}(?: nach @place)?|wie (?:organisiere|beantrage|bekomme) ich ${PAPIERE}(?: nach @place)?`,
  `wer (?:kann|hilft) (?:uns |mir )?bei der (?:ueberfuehrung|beerdigung|bestattung)(?: nach @place)?(?: helfen)?|koennen sie (?:uns |mir )?bei der (?:ueberfuehrung|beerdigung|bestattung)(?: nach @place)? helfen`,
  `(?:was|wie ?viel) kostet (?:die|eine) (?:ueberfuehrung|beerdigung|bestattung)(?: nach @place)?|wie lange dauert (?:die|eine) ueberfuehrung(?: nach @place)?`,
  "(?:ich brauche|wir brauchen) hilfe bei der (?:ueberfuehrung|beerdigung|bestattung)(?: nach @place)?|koennen sie (?:mir |uns )?einen bestatter empfehlen|wie finde(?:n wir| ich) einen bestatter|kann (?:mir |uns )?die botschaft(?: uns| mir)? helfen"
);
const ARRANGES_AT_HOME = all(
  "(?:to|tino|tinga)(?:endesa|takura|dzosa) sei (?:mutumbi|chitunha)(?: (?:kumusha|kumba|ku@place))?|(?:to|tino|tinga)(?:mu|va)(?:endesa|takura|dzosa|viga) sei(?: (?:kumusha|kumba|ku@place))?|tinoda ku(?:mu|va)(?:endesa|takura|dzosa|viga)(?: (?:kumusha|ku@place))?",
  "(?:singa|siza|si)?(?:m|ba)(?:buyisa|thwala|letha|sa|ngcwaba) njani(?: (?:ekhaya|e@place|ko@place))?|sifuna uku(?:m|ba)(?:buyisa|ngcwaba)(?: (?:ekhaya|e@place))?"
);

// Also said of someone who did not get to the clinic, or of a doctor who did not come
const IS_UNSURE =
  /\b(?:gone|make it|geschafft|lost|verloren|\w*tisiya|\w*sishiyile|(?:say|says|said|told|confirmed)\b.*\bcould\w*(?: not|'t)? (?:survive|be saved))\b/;
// Nobody says "we lost him" of a doctor.
const DID_NOT_COME = /\b(?:gone|make it|geschafft)\b/;
// "He couldn't make it today. How do we fly him home?" may mean a missed flight, and "The
// doctors say he could not survive. Can we bring him home?" a last journey.
const IS_FOR_THE_DEAD =
  /\b(?:body|remains|ashes|funeral|burial|bury|cremat\w*|death|coffin|casket|undertaker|mortuary|repatriat\w*|leichnam|koerper|beerdig\w*|beisetzung|bestatt\w*|ueberfuehr\w*|sarg|sterbeurkunde|totenschein|trauerfeier|mutumbi|chitunha|\w*viga|\w*ngcwab\w*)\b/;
const NEEDS_MORE = /\bcould\w*(?: not|'t)? (?:survive|be saved)\b/;
// Questions that also fit someone who lives: "take him to Harare" can mean a hospital there.
const MAY_BE_ALIVE = [
  /^(?!.*\b(?:bring(?: \w+){1,3} back|home|body|remains|ashes|funeral|burial|bury|death|heim\w*|leichnam|koerper|beerdig\w*|bestatt\w*|ueberfuehr\w*|mutumbi|chitunha|kumusha|kumba|ekhaya|\w*viga|\w*ngcwaba)\b).*(?:\b(?:to|nach) @place|(?:ku|e|ko)@place)/,
  // To travel, or for the employer
  /\bmedical certificate|^(?!.*\b(?:death|burial) certificate).*\bcertificate/,
  // The funeral of somebody else, where this person fainted
  /^(?!.*\b(?:arrange\w*|plan|organi[sz]e|prepare|help with|can we (?:have|hold)|documents?|papers?|paperwork|permits?|certificates?|cost|how much|his|her|(?:funeral|burial|memorial) (?:arrangements?|director|home|parlour|society))\b).*\b(?:an?|the) (?:funeral|burial|memorial|cremation)\b/,
  // Out of the hospital
  /^(?!.*\b(?:body|remains|ashes|funeral|burial|bury|cremat\w*|repatriat\w*)\b)(?:when can\b|.*\bhome\b.*\b(?:now|today|tomorrow|this week|next week|from the hospital)\b)/,
];
const IS_HURRY =
  /^(?!.*\b(?:home|body|remains|ashes|funeral|burial|leichnam|koerper)\b)(?=.* (?:to|nach) @place).*\b(?:quickly|now|today|please|as soon as possible|jetzt|nun|bitte)\b/;
const ONLY_HELP =
  /^(?=[\s\S]*(?:help|please|bitte|hilfe|helfen|ndapota|batsirai|tibatsireiwo|uncedo))(?:[\s,.!?]|(?:(?:we|i) (?:are|am)|we're|i'm|wir sind|ich bin|tiri|ndiri)(?![\w'])|here|hier|(?:in|at|near) @place|\w*@place|please|help|me|us|now|can|could|you|someone|anyone|bitte|hilfe|helfen|sie|mir|uns|koennen|ndapota|batsirai|tibatsireiwo|ngicela|sicela|uncedo)+$/;

type Meaning =
  | "death"
  | "seems dead"
  | "just now"
  | "arranges"
  | "may arrange"
  | "usual";

const isDeath = (meaning: Meaning) =>
  meaning === "death" || meaning === "seems dead";

function meaningOf(
  clause: string,
  isAsked: boolean,
  patient: Patient
): Meaning | undefined {
  if (!isAbout(patient, clause)) return undefined;
  const words = clause.replace(
    /^(?:(?:and|but|so|oh|hi|hello|hallo|sorry|unfortunately|sadly|now|und|aber|leider|asi|kodwa),? )+(?=\S)/,
    ""
  );
  for (const text of [clause, words]) {
    // "He died. Just now."
    if (IS_WHEN.test(text) && IS_FRESH.test(text)) return "just now";
    if (USUAL.test(text)) return "usual";
    if (TELLS_OF_DEATH.test(text)) {
      // "Mwana haasi kufema. Vafa": perhaps the mother. "Mukoma ari kubuda ropa. Vatisiya":
      // perhaps the helpers, who have left. Elders are spoken of politely after all.
      const isPolite = mentionsIn(text).length ? undefined : isPoliteIn(text);
      const isElder =
        patient.mention &&
        IS_ELDER.test(KIN[patient.mention.kin]) &&
        !(patient.isPolite === false && /tisiya|sishiyile/.test(text));
      const isSomebodyElse =
        isPolite === true
          ? !patient.isPolite && !isElder
          : isPolite === false && patient.isPolite === true;
      // "He is dead?" asks.
      // "The baby is not breathing." "She died.": perhaps the mother.
      const isMother =
        patient.mention?.whose === "the" &&
        KIN[patient.mention.kin] === "baby" &&
        !patient.isWoman &&
        FEMALE.test(text);
      if (isAsked || isSomebodyElse || isMother) return undefined;
      return (IS_FRESH.test(clause) && !IS_IN_HOSPITAL.test(clause)) ||
        MISSED_TODAY.test(text) ||
        IS_LOST.test(text) ||
        // "My father didn't make it" does not speak of the doctor.
        (!mentionsIn(text).length &&
          ((patient.hasDoctor && DID_NOT_COME.test(text)) ||
            (patient.hasHelpers && /tisiya|sishiyile/.test(text))))
        ? "seems dead"
        : "death";
    }
    if (SEEMS_DEAD.test(text)) return isAsked ? undefined : "seems dead";
    if (
      ARRANGES.test(text) ||
      ARRANGES_IN_GERMAN.test(text) ||
      ARRANGES_AT_HOME.test(text)
    )
      // "He is gone. We need to get him to Harare quickly": perhaps to a hospital
      return IS_HURRY.test(clause)
        ? "usual"
        : MAY_BE_ALIVE.some(pattern => pattern.test(clause))
          ? "may arrange"
          : "arranges";
  }
  return undefined;
}

/** What each part of a message says, or undefined when a part is not understood. */
function meaningsOf(
  message: string,
  patient: Patient,
  /** Collects the parts that tell of the death. */
  deaths: string[] = []
): Meaning[] | undefined {
  const found: Meaning[] = [];
  // "He died ... ?" asks too.
  const joined = message
    .replace(/[.\s]+(?=\?)/g, "")
    // "He died - what do we do now?"
    .replace(/ - /g, ". ");
  for (const sentence of joined.match(/[^.!?;:\n]+[.!?;:]*/g) ?? []) {
    const text = sentence.replace(/[.!?;:]+$/, "").trim();
    if (!text || /^[\s,()"'-]+$/.test(text)) continue;
    // "He died, and how do we bring him home" has two parts, also without the comma.
    const parts = text.split(
      /(, (?:and |und |but |aber |so )?| (?:and|und|but|aber|so) | (?=(?:how|what|which|where|who|can|do|wie|was|welche|toita|senzeni) ))/
    );
    if (parts.length > 15) return undefined;
    for (let from = 0; from < parts.length; ) {
      let to = parts.length;
      let clause = "";
      let meaning: Meaning | undefined;
      for (; to > from && !meaning; to -= 2) {
        clause = parts.slice(from, to).join("").trim();
        const isAsked = to === parts.length && sentence.includes("?");
        meaning = meaningOf(clause, isAsked, patient);
      }
      if (!meaning) return undefined;
      found.push(meaning);
      if (isDeath(meaning)) deaths.push(clause);
      // The loop has gone one step (2) further, and the part after the match is a separator.
      from = to + 3;
    }
  }
  return found;
}

const isArranging = (meaning: Meaning) =>
  meaning === "arranges" || meaning === "may arrange";

// "How do we bring him home to Harare?" and "What papers do we need?", but not "Can we take
// him home?"
const IS_JOURNEY =
  /\b(?:home|back|heim|nach hause|zurueck)\b.*@place|@place.*\b(?:ueberfuehr\w*|nach @place)|\b(?:papers?|paperwork|documents?|permits?|papiere|dokumente|unterlagen|leichenpass|kumusha)\b|\bhow (?:do|can) (?:we|i) bring (?:him|her) (?:back )?home\b/;
const MAY_BE_MOVED =
  /\bcan (?:we|i) (?:have|hold) (?:an?|the) (?:funeral|burial|memorial)\b/g;

/** Whether the death is certain, or what the family asks then leaves no doubt. */
function isSettled(
  found: Meaning[],
  later: string,
  /** The words for the death may answer a question of Onesa. */
  hasDoubt = false
): boolean {
  const death = found.findIndex(isDeath);
  const since = found.slice(death);
  const isCertain =
    !hasDoubt &&
    found.includes("death") &&
    (!found.includes("just now") || IS_IN_HOSPITAL.test(later));
  const isJourneyEnough =
    (hasDoubt || MISSED_TODAY.test(later)) &&
    !/\bcould\w*(?: not|'t)? make it\b.*\b(?:\w*day|morning|afternoon|evening|tonight)\b/.test(
      later
    );
  const needsProof =
    hasDoubt ||
    MISSED_TODAY.test(later) ||
    (IS_UNSURE.test(later) && NEEDS_MORE.test(later));
  const isProven =
    IS_FOR_THE_DEAD.test(
      MISSED_TODAY.test(later) ? later.replace(MAY_BE_MOVED, " ") : later
    ) ||
    (isJourneyEnough && IS_JOURNEY.test(later));
  return (
    death >= 0 &&
    found
      .slice(0, death)
      .every(meaning => meaning === "usual" || meaning === "just now") &&
    (isCertain ||
      (since.includes("arranges") && (isProven || !needsProof)) ||
      (!hasDoubt && since.includes("may arrange") && !IS_UNSURE.test(later)))
  );
}

const GREETING =
  /^(?:(?:hi|hello|hey|hallo|mhoro|salibonani|good (?:morning|afternoon|evening)|guten (?:tag|morgen|abend))(?: onesa)?[,.! ]+)+/;
// After "My father died last night": "He had a stroke."
const HAD_ILLNESS = all(
  `(?:he|she) (?:had|suffered) (?:an? )?(?:\\w+ )?(?:stroke|heart attack)${REST}`,
  "(?:er|sie) hatte (?:einen )?(?:\\w+ )?(?:schlaganfall|herzinfarkt)"
);

/**
 * The first message tells the emergency and the death: "My father had a stroke and died",
 * "My father died of a stroke". Then a question about the funeral, the papers or the way
 * home is needed, there or later.
 */
function isToldAtOnce([message, ...later]: string[], onesa: string): boolean {
  const [first, ...rest] = message
    .replace(GREETING, "")
    .replace(/ - /g, ". ")
    .split(/(?<=[.!?\n])\s*/);
  const told = first.replace(/[.!?\s]+$/, "");
  const [emergency, ...more] = told.split(/,? (?:and|und|but|aber) /);
  const [dead] = mentionsIn(told);
  let patient: Patient | undefined;
  let isDead = false;
  if (dead?.whose === "my" && TELLS_OF_DEATH.test(told)) {
    patient = {
      mention: dead,
      isMan: dead.kin < MEN.length,
      isWoman: dead.kin >= MEN.length && dead.kin < MEN.length + WOMEN.length,
      hasDoctor: false,
      hasHelpers: false,
    };
    const next = rest[0]?.replace(/[.!\s]+$/, "") ?? "";
    // "Our baby died. She had a stroke.": the mother
    if (!isChild(dead) && HAD_ILLNESS.test(next) && isAbout(patient, next))
      rest.shift();
    rest.unshift(first);
  } else if (PAST_EMERGENCY.test(emergency) && more.length <= 1) {
    patient = patientIn(emergency);
    isDead = more.length === 1 && HAS_ALSO_DIED.test(more[0]);
    if (more.length === 1 && !(isDead && patient && isAbout(patient, more[0])))
      return false;
  }
  if (!patient || later.some(text => ONLY_HELP.test(text))) return false;
  if (asksAboutDanger(patient, onesa)) return false;
  const inFirst = meaningsOf(rest.join(" "), patient);
  if (!inFirst || !(isDead || (inFirst[0] && isDeath(inFirst[0]))))
    return false;
  const found: Meaning[] = isDead ? ["death", ...inFirst] : inFirst;
  for (const text of later) {
    const meanings = meaningsOf(text, patient);
    if (!meanings) return false;
    found.push(...meanings);
  }
  return (
    found.some(isArranging) && isSettled(found, [message, ...later].join("\n"))
  );
}

// --- What Onesa said before. She may have asked about somebody else, who then died. ---

// One line holds all words that can mean the same person: she answers "my gogo" with "your
// grandmother".
const SAME: { words: string; isMan?: boolean; isWoman?: boolean }[] = [
  { words: "father|dad|daddy|vater|papa|baba|ubaba|uyise", isMan: true },
  {
    words: "mother|mum|mom|mummy|mutter|mama|amai|mai|umama|unina",
    isWoman: true,
  },
  { words: "husband|ehemann|mann|partner|murume|indoda|umyeni", isMan: true },
  {
    words:
      "wife|ehefrau|frau|partner|partnerin|mudzimai|mukadzi|unkosikazi|umkami|umkakho|umkakhe",
    isWoman: true,
  },
  // "Mukoma" is an older brother or sister, "hanzvadzi" a brother to his sister.
  {
    words: "brother|bruder|mukoma|umfowethu|umfowenu|umfowabo",
    isMan: true,
  },
  { words: "brother|bruder|hanzvadzi", isMan: true },
  {
    words: "sister|schwester|hanzvadzi|udadewethu|udadewenu|udadewabo",
    isWoman: true,
  },
  { words: "sister|schwester|mukoma|maiguru", isWoman: true },
  {
    words: "grandfather|grandpa|grandad|granddad|opa|grossvater|sekuru|ukhulu",
    isMan: true,
  },
  { words: "uncle|onkel|umalume|sekuru", isMan: true },
  {
    words:
      "grandmother|grandma|granny|gran|oma|grossmutter|ambuya|mbuya|gogo|ugogo",
    isWoman: true,
  },
  { words: "aunt|auntie|aunty|tante|tete|maiguru", isWoman: true },
  {
    words:
      "baby|child|kind|mwana|umntwana|umntanakho|umntanakhe|newborn|infant|neugeborenes?|toddler|little one|girl|boy|mucheche|kacheche|usana|ingane",
  },
  { words: "son|sohn|mwanakomana|indodana|boy", isMan: true },
  { words: "daughter|tochter|mwanasikana|indodakazi|girl", isWoman: true },
  { words: "nephew|neffe", isMan: true },
  { words: "niece|nichte", isWoman: true },
  { words: "cousin|cousine" },
  {
    words:
      "friend|freund|freundin|shamwari|umngane|boyfriend|girlfriend|partner|partnerin",
  },
  { words: "neighbour|neighbor|nachbar|nachbarin|muvakidzani|umakhelwane" },
  { words: "colleague|kollege|kollegin" },
  { words: "man", isMan: true },
  { words: "woman|frau", isWoman: true },
];
const SAME_WORDS = SAME.map(({ words }) => new RegExp(`^(?:${words})$`));
// "Muri naamai here?", "Ulomama na?", "Ihres Vaters"
const NAMED = new RegExp(
  `\\b(?:na|ne|no|ulo|lo|u?lo(?=baba|mama)|ka|ku|kwa|wa|ya)?(${SAME.map(({ words }) => words).join("|")})(?:'s|e?s|e?n)?(?![\\w'])`,
  "g"
);
const IS_CHILD_WORD = /^(?:child|kind|mwana|umntwana|umntanakho)$/;
// These help, unless it is "your friend" or "the neighbour".
const IS_HELPER_WORD =
  /^(?:friend|freund(?:in)?|shamwari|umngane|neighbou?r|nachbar(?:in)?|muvakidzani|umakhelwane|colleague|kolleg(?:e|in)|cousine?)$/;
const ADJECTIVES = "(?: (?!(?:or|and|oder|und|kana|loba) )[a-z-]+){0,2} $";
const IS_YOURS = new RegExp(
  `\\b(?:your|ihre?[nmrs]?|deine?[nmrs]?|eure?[nmrs]?)${ADJECTIVES}`
);
const IS_THEIRS = new RegExp(
  `(?:\\b(?:his|her|their|seine?[nmrs]?)|\\w's)${ADJECTIVES}`
);
const IS_DEFINITE = new RegExp(`\\b(?:the|der|die|das|den|dem)${ADJECTIVES}`);
const IS_OTHER = new RegExp(
  `\\b(?:other|another|second|older|elder|younger|twin|andere[nmrs]?|zweite[nmrs]?|aeltere[nmrs]?|juengere[nmrs]?)${ADJECTIVES}`
);
const IS_THEIRS_AFTER = /^ (?:wake|vake|yake|rake|yakhe|wakhe|lakhe|bakhe)\b/;
const IS_YOURS_AFTER =
  /^ (?:wenyu|venyu|yenyu|wako|vako|yako|wakho|yakho|lakho|wenu|yenu)\b/;
const IS_HIS_WORD = /^(?:uyise|unina|umfowabo|udadewabo|umkakhe|umntanakhe)$/;
const HELPS =
  /\b(?:help\w*|call|phone|ring|drive|press|hold|open|stay|fetch|wait|hilf\w*|helfen|anrufen|fahren|bleiben|druecken|oeffnen|\w*batsir\w*|\w*fonera|\w*siza\w*|\w*nceda\w*|\w*fonela)\b/;
const HURT =
  "(?:hurt|injured|sick|ill|unwell|unconscious|trapped|bleeding|affected|in danger|not breathing|missing|verletzt|krank|bewusstlos|in gefahr|eingeklemmt)";
// Several people, or one more than the patient
const SEVERAL = new RegExp(
  [
    "\\b(?:children|babies|newborns|infants|toddlers|kids|twins?|triplets|siblings|parents|sons|daughters|brothers|sisters|boys|girls|passengers?|drivers?|others|casualties|victims|kinder|babys|zwillinge?|geschwister|eltern|soehne|toechter|fahrer(?:in)?|beifahrer(?:in)?|mitfahrer(?:in)?|insassen|vana|vabereki|mapatya|abantwana|abazali|amawele|umtshayeli|mutyairi)\\b",
    "\\b(?:other|another|second|more|any|injured) (?:\\w+ ){0,2}(?:people|persons?|man|men|woman|women|ones?|patients?|casualt\\w+|victims?)\\b",
    "\\bhow many (?:people|persons|men|women|of you|were|are)\\b|\\bwho(?: else)? (?:is|was|has been) (?:also )?" +
      HURT,
    `\\b(?:anyone|anybody|everyone|everybody|someone|somebody|all of you)(?: else)?(?: \\w+){0,4} (?:${HURT}|safe|ok|okay|alright|breathing|out)\\b|\\bwho else\\b`,
    "\\b(?:are|were) (?:they|you) both\\b|\\bboth of (?:them|you)\\b|\\bare both\\b",
    "\\b(?:given|gave) birth\\b|\\bentbunden\\b|\\bgeboren\\b",
    "\\b(?:weitere|andere|mehrere|wie viele|zweite)[nrs]? (?:\\w+ )?(?:person(?:en)?|menschen|verletzte|leute|mann|frau|opfer)\\b|\\bweitere[nr]? verletzte",
    `\\b(?:jemand|alle)(?: \\w+){0,4} (?:${HURT}|in sicherheit)\\b`,
  ].join("|")
);
const ONE_MORE =
  /\b(?:any|some)(?:one|body) else\b|\b(?:sonst(?: noch)?|noch) jemand\b|\bjemand ander\w+|\b(?:mumwe|vamwe)\b|\b(?:omunye|abanye)\b|\b\w*kuvara\b|\b\w*limele\w*/;
const IS_WITH_YOU =
  /\b(?:with (?:you|him|her|them)|there|nearby|near you|around|at home|bei (?:ihnen|ihm|ihr)|da|hier|zu hause|in der naehe)\b/;

/** Whether a sentence of Onesa speaks of another person who may have died instead. */
function namesAnother(
  patient: Patient,
  sentence: string,
  death: string
): boolean {
  if (SEVERAL.test(sentence)) return true;
  // "Is anyone else with you?" looks for a helper, "Was anyone else in the car?" does not.
  if (
    ONE_MORE.test(sentence) &&
    !HELPS.test(sentence) &&
    !IS_WITH_YOU.test(sentence)
  )
    return true;
  const own = patient.mention && KIN_SEARCH[patient.mention.kin];
  return Array.from(sentence.matchAll(NAMED)).some(match => {
    const [whole, word] = match;
    const before = sentence.slice(0, match.index);
    const after = sentence.slice(match.index! + whole.length);
    const isTheirs =
      IS_THEIRS.test(before) ||
      IS_THEIRS_AFTER.test(after) ||
      IS_HIS_WORD.test(word);
    const isYours = IS_YOURS.test(before) || IS_YOURS_AFTER.test(after);
    // "What kind of pain?", and the German "man" for anybody
    if (word === "kind" && /^ of\b/.test(after)) return false;
    if (word === "man" && !/\b(?:the|a|this|that|\w{4,}) $/.test(before))
      return false;
    if (
      IS_HELPER_WORD.test(word) &&
      ((HELPS.test(sentence) && !ASKS_HOW_SOMEBODY_IS.test(sentence)) ||
        !(isTheirs || isYours || IS_DEFINITE.test(before)))
    )
      return false;
    const meant = SAME.filter((_line, index) => SAME_WORDS[index].test(word));
    const isPatient =
      !isTheirs &&
      !IS_OTHER.test(before) &&
      (meant.some(({ words }) => own?.test(words.replace(/\|/g, " "))) ||
        // "My daughter is bleeding." "How old is your child?", but not "Is the baby breathing?"
        ((isYours || word === "umntanakho") &&
          IS_CHILD_WORD.test(word) &&
          patient.mention !== undefined &&
          IS_SON_OR_DAUGHTER.test(KIN[patient.mention.kin])));
    return (
      !isPatient &&
      meant.some(
        ({ isMan, isWoman }) =>
          !(isWoman && MALE.test(death)) && !(isMan && FEMALE.test(death))
      )
    );
  });
}
const IS_SON_OR_DAUGHTER = /^(?:son|daughter)\b/;

const sentencesOf = (text: string) => text.match(/[^.!?\n]+[.!?\n]?/g) ?? [];

/** "My son is bleeding." "Is his father with you?" "He died.": that may be the father. */
const mayBeAnother = (patient: Patient, deaths: string[], onesa: string) =>
  !deaths.some(death => mentionsIn(death).length) &&
  sentencesOf(onesa).some(sentence =>
    namesAnother(patient, sentence, deaths.join(" "))
  );

// "Is the baby breathing?" and "Are you thinking of ending your life?" after the death
const ASKS_HOW_SOMEBODY_IS = new RegExp(
  `\\b(?:${HURT}|breathing|awake|alive|conscious|responding|safe|ok|okay|alright|all right|doing|how (?:is|are)|atmet|wach|ansprechbar|sicher|in sicherheit|gut|wie geht|\\w*kufema|zvakanaka|\\w*phefumula|kuhle|ari sei|vari sei|unjani|banjani)\\b`
);
const ASKS_ABOUT_SUICIDE =
  /\b(?:end(?:ing)?|tak(?:e|ing)) your (?:own )?life\b|\b(?:harm\w*|hurt\w*|kill\w*) yourself\b|\bsuicid|\bare you (?:safe|in danger)\b|\bsuizid|\bselbstmord|\bdas leben (?:zu )?nehmen\b|\betwas an(?:zu)?tun\b|\bsich (?:selbst )?(?:zu )?(?:verletzen|toeten|umbringen)\b|\bsind sie (?:selbst )?(?:in gefahr|in sicherheit|sicher)\b|\b\w*zviuraya\b|\b\w*zibulala\b/;
const asksAboutDanger = (patient: Patient, onesa: string): boolean =>
  sentencesOf(onesa).some(
    sentence =>
      sentence.endsWith("?") &&
      (ASKS_ABOUT_SUICIDE.test(sentence) ||
        (ASKS_HOW_SOMEBODY_IS.test(sentence) &&
          namesAnother(patient, sentence, "")))
  );

// "He didn't make it" can answer "Has a doctor come?" or "Can he walk to the car?", "Er hat
// es nicht geschafft" also "Kann er lächeln?", and "Vatisiya" "Is somebody helping you?"
const ASKS_FOR_DOCTOR =
  /\b(?:doctors?|nurse|midwife|paramedics?|driver|hospital|clinic|surgery|arzt|aerztin|aerzte|notarzt|sanitaeter\w*|krankenwagen|rettungswagen|hebamme|krankenhaus|klinik|praxis)\b.*\?$/;
const ASKS_TO_MOVE =
  /\b(?:stand up|get up|sit up|walk|stairs|(?:to|into|in) (?:the|a|your) car)\b.*\?$/;
const ASKS_TO_TRY =
  /\b(?:(?:kann|konnte|koennte) (?:er|sie|ihr\w*)|schaff\w*|laecheln|arme?|heben|anheben|aufstehen|aufsetzen|hinsetzen|husten|schlucken|trinken|nachsprechen)\b/;
const ASKS_FOR_HELPERS =
  /(?:ambulance|amburenz|ambulensi|chiremba|dokotela|abelaphi|mukoti|\bunesi|vakidzani|makhelwane|\b(?:munhu|vanhu|umuntu|abantu|hama|izihlobo|shamwari|umngane|abangane)\b).*\?$/;
const IS_ON_THE_PHONE =
  /\b(?:phone|line|call|speak(?:ing)? to|talk(?:ing)? to|telefon|hoerer)\b/;

/** Whether the words for the death may answer what Onesa asked. */
const isDoubted = (
  patient: Patient,
  deaths: string[],
  onesa: string
): boolean =>
  deaths.some(death => {
    const asks = (pattern: RegExp) =>
      sentencesOf(onesa).some(sentence => pattern.test(sentence.trim()));
    if (/\bgeschafft\b/.test(death) && asks(ASKS_TO_TRY)) return true;
    // "My father didn't make it" does not speak of the doctor.
    if (mentionsIn(death).length) return false;
    if (DID_NOT_COME.test(death))
      return patient.hasDoctor || asks(ASKS_FOR_DOCTOR) || asks(ASKS_TO_MOVE);
    if (/tisiya|sishiyile/.test(death))
      return patient.hasHelpers || asks(ASKS_FOR_HELPERS);
    // "Vawana chiremba here?" "Vashaya": they found none.
    if (/shaya\b/.test(death)) return asks(/(?:wana|thola|tsvaga).*\?$/);
    return /\blost (?:him|her)\b/.test(death) && asks(IS_ON_THE_PHONE);
  });

// Before the emergency only a greeting or a question about travel, money or the shop is
// harmless. "We are four in the car", "I can't go on" or "Tell me how to do it" is not.
const wordSet = (words: string) => new Set(words.split(" "));
const GREETINGS = wordSet(
  "hi hello hey hallo good guten morning afternoon evening day tag morgen abend mhoro mhoroi makadii salibonani onesa there thanks thank you danke ok okay please bitte"
);
const HARMLESS_TOPICS = wordSet(
  "@place cost costs price money ticket tickets flight flights fly travel trip trips holiday visit weather visa passport hotel hotels shop product products order delivery deliver " +
    "geld flug fluege reise urlaub wetter visum reisepass produkte kostet"
);
const SMALL_WORDS = wordSet(
  "how what where which when who can could do does is are i we want need would like to a an the my from in for of on at with much long it send sending buy book renew get find track sell tell me about you have home " +
    "wie was wo welche wann kann koennen ich wir sie ihnen es geht habe haben moechte moechten will brauche brauchen plane einen eine ein nach von fuer das die der senden schicken buchen kaufen bestellen viel"
);
function isHarmless(text: string): boolean {
  const words =
    text
      // "I am planning a trip", but not "I am planning it"
      .replace(
        /\b(?:am|are) planning (?=(?:a|my|our) (?:trip|holiday|visit)\b)/g,
        ""
      )
      .replace(/\bbest time (?=to (?:visit|fly|travel)\b)/g, "")
      .match(/[^\s.,!?]+/g) ?? [];
  const isTopic = (word: string) => HARMLESS_TOPICS.has(word) || isPlace(word);
  return (
    words.every(word => GREETINGS.has(word)) ||
    (words.some(isTopic) &&
      words.every(
        word => isTopic(word) || SMALL_WORDS.has(word) || GREETINGS.has(word)
      ))
  );
}

/**
 * "My brother has chest pain now." "Our brother died yesterday.": that was another one.
 * "\w+day" means "today" too: then "my friend" and "my friend" can still be two.
 */
const isEarlierDeath = (emergency: string, text: string) =>
  /\b(?:now|jetzt|gerade|zvino|izvozvi|khathesi|manje)\b/.test(
    emergency
      .replace(/\b(?:do|i am|we are)(?: \w+)? now\b/g, " ")
      // "Ndoita sei zvino?" asks what to do now.
      .replace(
        /\b(?:sei|chii|senzeni|ngenzeni) (?:zvino|izvozvi|manje|khathesi)\b|\bzvino (?=[tn]d?oita)/g,
        " "
      )
  ) &&
  /\b(?:yesterday|last night|gestern|nezuro|izolo|\w+day)\b/.test(text) &&
  mentionsIn(text).length > 0;

/**
 * One person was in danger and has died, and since then the user wrote only what a family
 * asks then. "If someone is in danger, call 999" would only hurt now. Whatever is not
 * understood can be a new danger ("my mother fell down", "I want to follow him", "wait, he
 * is moving"), so then this is false and the answer keeps that line.
 */
export function isOverAfterDeath(messages: ChatMessage[]): boolean {
  // The apps send the last 20 messages, so the start of a longer chat is missing.
  if (messages.length >= 20) return false;
  const said = messages
    .filter(({ role }) => role === "user")
    .map(({ content }) => ownWords(content));
  if (said.some(text => text.length > 600)) return false;
  const first = said.findIndex(text => mayBeInDanger(text, []));
  if (first < 0) return false;
  const texts = said.map(simplify);
  if (!texts.slice(0, first).every(isHarmless)) return false;
  const since = texts.slice(first);
  if (since.slice(1).some(text => isEarlierDeath(since[0], text))) return false;
  const onesa = answersBefore(messages).slice(first);
  if (isToldAtOnce(since, onesa.slice(1).join("\n"))) return true;
  for (let last = since.length - 2; last >= 0; last -= 1) {
    const patient = patientIn(since.slice(0, last + 1).join("\n"));
    if (!patient) continue;
    const later = since.slice(last + 1);
    if (!isAbout(patient, later.join("\n"))) continue;
    const deaths: string[] = [];
    const meanings = later.map(text => meaningsOf(text, patient, deaths));
    if (!meanings.every(Boolean)) continue;
    const told = meanings.findIndex(meaning => meaning?.some(isDeath));
    if (told < 0) continue;
    // A bare "please help me" after the death can mean anything.
    if (later.slice(told + 1).some(text => ONLY_HELP.test(text))) continue;
    const before = onesa.slice(1, last + told + 2).join("\n");
    const after = onesa.slice(last + told + 2).join("\n");
    if (mayBeAnother(patient, deaths, before)) continue;
    if (asksAboutDanger(patient, after)) continue;
    const found = meanings.flatMap(meaning => meaning ?? []);
    if (isSettled(found, later.join("\n"), isDoubted(patient, deaths, before)))
      return true;
  }
  return false;
}

/** What Onesa said before each message of the user */
function answersBefore(messages: ChatMessage[]): string[] {
  const found: string[] = [];
  let said = "";
  for (const { role, content } of messages) {
    if (role === "user") {
      found.push(said);
      said = "";
    } else said += `\n${simplify(content.slice(0, 4000))}`;
  }
  return found;
}
