import { mayBeInDanger } from "./catalogueContext";
import { countriesIn } from "./emergencyNumbers";
import { ownWords } from "./replyPhoneNumbers";

type ChatMessage = { role: string; content: string };

// One line for each relative: words for the same person in all four languages. German and
// Shona have lines of their own where a word says more or less than the English one.
const MEN = [
  "father|dad|daddy|vater|papa|baba|ubaba",
  "husband|ehemann|mann|murume|indoda|umyeni",
  "son|sohn|mwanakomana|indodana",
  "brother|bruder|umfowethu",
  "mukoma",
  "uncle|onkel|umalume",
  "sekuru",
  "grandfather|grandpa|grandad|opa|grossvater|ukhulu",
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
  "aunt|auntie|aunty|tante|tete",
  "maiguru",
  "grandmother|grandma|granny|gran|oma|grossmutter|ambuya|mbuya|gogo|ugogo",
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
  `(?:\\b(my|our|mein\\w*|unser\\w*|the|der|die|das|den|dem|an?|eine?[mnrs]?) )?(?:(?:dear|late|poor) )?(?:\\b(old|elderly|little) )?\\b(${KIN_WORDS})\\b( (?:wangu|vangu|wedu|vedu|wami|yami)\\b)?`,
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
    .replace(/\bvictoria falls\b/gi, "Hwange")
    // "in the UK"; a small "us" alone is no country
    .replace(
      /\bthe (uk|usa?|eu|united (?:kingdom|states)|netherlands)\b/gi,
      (_match, name) => (/^us$/i.test(name) ? "USA" : name)
    )
    .replace(
      /\b(at|in|to|im) (?:the )?(?:[A-Z][a-z]+ ){1,3}(?:Hospital|Clinic|Krankenhaus)\b/g,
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
  "is(?: lying)? (?:at home|in (?:the )?hospital|(?:in|at|near) @place|on the (?:floor|ground|bed))",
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
  "(?:(?:is |was |aged |ist |ane makore |vane makore )\\d{1,3}(?: years? old| jahre alt)?(?! (?:minutes?|hours?|min))|\\(\\d{1,3}\\))";
const KIN_SUBJECT = `(?:(?:my|our|the|an?|mein|meine|unser|unsere|der|die|das|ein|eine) )?(?:old |elderly |little |dear )?(?:${KIN_WORDS})(?: (?:wangu|vangu|wedu|vedu|wami|yami))?(?: (?:in |ku|mu|e)@place)?`;
const ASIDES = [
  "hi|hello|hey|hallo|mhoro|mhoroi|salibonani|good (?:morning|afternoon|evening)|guten (?:tag|morgen|abend)",
  "please|urgent|emergency|this is (?:urgent|an emergency)|notfall|bitte|hilfe|help",
  "(?:please )?(?:(?:can|could) (?:you|someone|anyone) )?(?:please )?help(?: me| us)?(?: please)?|(?:i|we) need help(?: please)?",
  "what (?:do|should|must|can) (?:i|we)(?: do)?(?: now)?|what to do|(?:i|we) (?:don't|dont|do not) know what to do|i think(?: that)?",
  "(?:(?:i|we)(?: am| are)|i'm|we're|im|(?:i|we) live)(?: here| now| currently)? (?:in|at|near) @place|(?:in|at|near) @place",
  `(?:i am|i'm|im) (?:his|her) (?:${KIN_WORDS})`,
  "(?:i|we)(?: have|'ve)?(?: just| already)? (?:called|phoned|rang|rung)(?: for)? (?:an ambulance|the ambulance|a doctor|the doctor|\\d{3,})(?:[.,]?(?: and)? they(?: are|'re) (?:coming|on (?:the|their) way))?|(?:the |an )?ambulance is (?:coming|on (?:the|its) way)",
  "was (?:soll|sollen|muss|muessen|kann|koennen) (?:ich|wir)(?: jetzt)?(?: tun| machen)?|(?:bitte )?(?:koennen sie (?:mir |uns )?(?:bitte )?helfen|helfen sie (?:mir|uns))",
  "(?:ich bin|wir sind) (?:hier )?in @place|(?:ich habe|wir haben) (?:schon )?(?:den |einen )?(?:notarzt|krankenwagen|112) (?:gerufen|angerufen)",
  "ndapota|batsirai|tibatsireiwo|(?:ndiri|tiri) (?:mu|ku)@place|(?:nd(?:o|ino)ita|ndinofanira kuita|toita) sei|(?:ngicela|sicela) uncedo|(?:ngi|si|u)?se@place|ngenzeni|senzeni",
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
  /\b(?:father|husband|uncle|sekuru|grandfather|mother|aunt|maiguru|grandmother)\b/;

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
  return isMan && isWoman
    ? undefined
    : { mention, isMan, isWoman, isPolite, hasDoctor };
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
  "(?:of|from|after) (?:a|an|the) (?:stroke|heart attack|seizure)",
  "gestern|heute|letzte nacht|heute (?:frueh|morgen|nacht|abend)|gestern (?:frueh|morgen|nacht|abend)|gerade|eben|vorhin|schon|leider|ploetzlich|inzwischen|vor (?:\\w+ )(?:minuten?|stunden?)|im (?:krankenhaus|krankenwagen|schlaf)|zu hause|bevor (?:der |ein )?(?:krankenwagen|notarzt|hilfe) (?:kam|da war)|an (?:dem|einem) (?:schlaganfall|herzinfarkt)",
  "nezuro|nhasi|manheru|usiku|mangwanani|zvino|(?:mu|ku)chipatara|(?:mu|ku)@place",
  "izolo|namhlanje|ebusuku|khathesi|manje|esibhedlela|e@place|ku-?ambulensi|e-?ambulensi",
].join("|");
const REST = `(?: (?:${WHEN})){0,4}`;
const WHO = `(?:(?:my|our|the|mein|meine|unser|unsere|der|die|das) )?(?:late |poor |dear )?(?:${KIN_WORDS})(?: (?:wangu|vangu|wedu|vedu|wami|yami))?`;
const ALREADY =
  "(?:(?: has| have| had| is| was| just| sadly| already| now| unfortunately| then)|'s)*";
const TELLS_OF_DEATH = all(
  `(?:(?:i (?:can't|cant|cannot|can not) believe|(?:the )?(?:doctors?|paramedics?|hospital|nurse|police|they) (?:said|says|say|confirmed|told (?:me|us))) (?:that )?)?(?:he|she|${WHO})(?:${ALREADY} (?:died|passed away|passed on|passed|deceased)|(?: sadly| unfortunately)? (?:did(?:n't|nt| not) (?:make it|survive)|could(?:n't|nt| not) (?:survive|be saved))|(?: has| had|'s)?(?: been| was)(?: sadly)? (?:pronounced|declared) dead)${REST}`,
  // "He is no more in hospital" says that he is somewhere else.
  `(?:he|she|${WHO})(?: is| was|'s)(?: now| sadly| already| unfortunately)? no more(?: now| today| yesterday| last night| this (?:morning|afternoon|evening))?`,
  `(?:we|i|we've|i've)(?: have| just| sadly| unfortunately)* lost (?:him|her|${WHO})${REST}`,
  `(?:they|(?:the )?(?:doctors?|paramedics?)) could(?:n't|nt| not) save (?:him|her|${WHO})${REST}`,
  `(?:er|sie|${WHO}) (?:ist${REST} (?:gestorben|verstorben|von uns gegangen)|hat es${REST} nicht ueberlebt|hat es(?: leider)? nicht geschafft)${REST}`,
  `(?:wir|ich) (?:haben|habe) (?:ihn|sie|${WHO})${REST} verloren${REST}`,
  `(?:${WHO} )?(?:v?afa|v?akafa|v?ashaya|v?akashaya|v?atisiya|v?akatisiya)${REST}`,
  `(?:${WHO} )?(?:(?:use|sebe|u|ba|usebe)t?shonile|washona|bashona|(?:use|u|ba)file|wafa|(?:u|ba)bhubhile|(?:u|ba|use)sishiyile|udlulile emhlabeni)${REST}`
);
// A frightened helper may also say this of someone who needs first aid. So it counts only
// together with a question about the funeral, the papers or the way home.
const SEEMS_DEAD = all(
  `(?:he|she|${WHO})(?: is|'s)(?: now| already| really)? (?:dead${REST}|gone(?: now)?)`,
  `(?:er|sie|${WHO}) ist(?: schon| jetzt)? tot${REST}`,
  // Also said of a doctor who did not come
  `(?:he|she|${WHO})(?: sadly| unfortunately| just)? could(?:n't|nt| not) make it${REST}`,
  `(?:er|sie|${WHO}) hat es${REST} nicht geschafft${REST}`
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
  "who (?:do|should|must|can) (?:i|we) (?:(?:need|have) to )?(?:call|contact|phone|inform|tell)(?: now| next| first)?|what (?:do|should|must|can) (?:i|we) do with (?:the|his|her) body(?: now)?|please (?:advise|tell me what to do)|(?:can|could) you (?:please )?tell (?:me|us) what to do(?: next| now)?|thanks for (?:your|the|all your) help|how (?:long|much) does (?:it|this|that) (?:take|cost)",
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
const IS_UNSURE = /\b(?:gone|make it|geschafft)\b/;
// "Take him to Harare" can mean a hospital there, and a medical certificate is for the living.
const MAY_BE_ALIVE =
  /^(?!.*\b(?:bring(?: \w+){1,3} back|home|body|remains|ashes|funeral|burial|bury|death|heim\w*|leichnam|koerper|beerdig\w*|bestatt\w*|ueberfuehr\w*)\b).*(?:\b(?:to|nach) @place|\bmedical certificate)/;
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
      if (isAsked || isSomebodyElse) return undefined;
      return (IS_FRESH.test(clause) && !IS_IN_HOSPITAL.test(clause)) ||
        (patient.hasDoctor && IS_UNSURE.test(clause))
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
        : MAY_BE_ALIVE.test(clause)
          ? "may arrange"
          : "arranges";
  }
  return undefined;
}

/** What each part of a message says, or undefined when a part is not understood. */
function meaningsOf(message: string, patient: Patient): Meaning[] | undefined {
  const found: Meaning[] = [];
  // "He died ... ?" asks too.
  const joined = message.replace(/[.\s]+(?=\?)/g, "");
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
      let meaning: Meaning | undefined;
      for (; to > from && !meaning; to -= 2)
        meaning = meaningOf(
          parts.slice(from, to).join("").trim(),
          to === parts.length && sentence.includes("?"),
          patient
        );
      if (!meaning) return undefined;
      found.push(meaning);
      // The loop has gone one step (2) further, and the part after the match is a separator.
      from = to + 3;
    }
  }
  return found;
}

/** "My father had a stroke and died. How do we bring him home?" in one message */
function isToldAtOnce(message: string): boolean {
  const [first, ...rest] = message.split(/(?<=[.!?\n])\s*/);
  const [emergency, ...more] = first
    .replace(/[.!?\s]+$/, "")
    .split(/,? (?:and|und|but|aber) /);
  const patient = patientIn(emergency);
  if (!patient || !PAST_EMERGENCY.test(emergency.trim())) return false;
  const isDead = more.length === 1;
  if (
    more.length > 1 ||
    (isDead && !(HAS_ALSO_DIED.test(more[0]) && isAbout(patient, more[0])))
  )
    return false;
  const meanings = meaningsOf(rest.join(" "), patient);
  return Boolean(
    meanings?.some(
      meaning => meaning === "arranges" || meaning === "may arrange"
    ) &&
      (isDead || meanings[0] === "death")
  );
}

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

/** "My brother has chest pain now." "Our brother died yesterday.": that was another one. */
const isEarlierDeath = (emergency: string, text: string) =>
  /\b(?:now|jetzt|izvozvi|khathesi)\b/.test(
    emergency.replace(/\b(?:do|i am|we are)(?: \w+)? now\b/g, " ")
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
  if (since.length === 1) return isToldAtOnce(since[0]);
  if (since.slice(1).some(text => isEarlierDeath(since[0], text))) return false;
  for (let last = since.length - 2; last >= 0; last -= 1) {
    const patient = patientIn(since.slice(0, last + 1).join("\n"));
    if (!patient) continue;
    const later = since.slice(last + 1);
    if (!isAbout(patient, later.join("\n"))) continue;
    const meanings = later.map(text => meaningsOf(text, patient));
    if (!meanings.every(Boolean)) continue;
    // A bare "please help me" after the death can mean anything.
    const told = meanings.findIndex(meaning => meaning?.some(isDeath));
    if (later.slice(told + 1).some(text => ONLY_HELP.test(text))) continue;
    const found = meanings.flatMap(meaning => meaning ?? []);
    const death = found.findIndex(isDeath);
    const isCertain =
      found.includes("death") &&
      (!found.includes("just now") || IS_IN_HOSPITAL.test(later.join("\n")));
    if (
      death >= 0 &&
      found
        .slice(0, death)
        .every(meaning => meaning === "usual" || meaning === "just now") &&
      (isCertain ||
        found.slice(death).includes("arranges") ||
        (found.slice(death).includes("may arrange") &&
          !IS_UNSURE.test(later.join("\n"))))
    )
      return true;
  }
  return false;
}
