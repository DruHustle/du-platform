import { mayBeInDanger } from "./catalogueContext";
import { countriesIn } from "./emergencyNumbers";
import { ownWords } from "./replyPhoneNumbers";

type ChatMessage = { role: string; content: string };

// One line for each relative: words for the same person in all four languages.
const MEN = [
  "father|dad|daddy|vater|papa|baba|ubaba",
  "husband|ehemann|mann|murume|indoda|umkami",
  "son|sohn|mwanakomana|indodana",
  "brother|bruder|mukoma|umfowethu",
  "uncle|onkel|sekuru|umalume",
  "grandfather|grandpa|grandad|opa|grossvater|ukhulu",
  "nephew|neffe",
  "boyfriend",
  "man",
];
const WOMEN = [
  "mother|mum|mom|mummy|mutter|mama|amai|mai|umama",
  "wife|ehefrau|frau|mudzimai|mukadzi|unkosikazi",
  "daughter|tochter|mwanasikana|indodakazi",
  "sister|schwester|hanzvadzi|udadewethu",
  "aunt|auntie|aunty|tante|tete|maiguru",
  "grandmother|grandma|granny|gran|oma|grossmutter|ambuya|mbuya|gogo|ugogo",
  "niece|nichte",
  "girlfriend",
  "woman",
];
const ANYONE = [
  "baby",
  "child|kind|mwana|umntwana",
  "cousin|cousine",
  "friend|freund|freundin|shamwari|umngane",
  "partner|partnerin",
  "neighbour|neighbor|nachbar|nachbarin",
  "colleague|kollege|kollegin",
];
const KIN = [...MEN, ...WOMEN, ...ANYONE];
const KIN_WORDS = KIN.join("|");
const KIN_SEARCH = KIN.map(words => new RegExp(`\\b(?:${words})\\b`));
const kinIn = (text: string) =>
  KIN_SEARCH.map((kin, index) => (kin.test(text) ? index : -1)).filter(
    index => index >= 0
  );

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
  const lower = text
    .replace(/[’`´]/g, "'")
    .replace(SIGNS_OF_GRIEF, " ")
    .replace(/\bvictoria falls\b/gi, "Hwange")
    .replace(
      /\b(at|in|to|im) (?:the )?(?:[A-Z][a-z]+ ){1,3}(?:Hospital|Clinic|Krankenhaus)\b/g,
      (_all, before) =>
        before === "im" ? "im krankenhaus" : `${before} the hospital`
    )
    .replace(
      /\b((?:in|at|near|to|from|nach|aus|bei|von|kwa) )([a-zà-ÿ]{2,})(?:( [a-zà-ÿ]{2,}))?/gi,
      (all, before, one, two = "") =>
        isPlace(one)
          ? `${before}@place${two}`
          : two && isPlace(one + two) && (!isPlace(two) || IS_PART.test(one))
            ? `${before}@place`
            : all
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
    .replace(/@place,? ([a-z]{3,})\b/gi, (all, name) =>
      isPlace(name) ? "@place" : all
    )
    .trim();
  return (
    ONLY_PLACE.test(lower) &&
    isPlace(lower) &&
    lower.split(" ").every(word => isPlace(word) || IS_PART.test(word))
      ? "in @place"
      : lower
  )
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^\S\n]+/g, " ");
}

const all = (...words: string[]) => new RegExp(`^(?:${words.join("|")})$`);

// --- The emergency: one person, told in words that describe one person. ---

const wordSet = (words: string) => new Set(words.split(/\s+/));
const PATIENT_WORDS = [
  wordSet(
    "he she his her him he's she's is was has had have isn't isnt is not can can't cant cannot could couldn't does doesn't doesnt did didn't a an the in at on of from and but hi hello good " +
      "breathing breathe breath breathes collapsed collapse collapsing fainted fell fallen down unconscious unresponsive responding respond stroke heart attack seizure seizures fit chest pain pains bleeding bleeds blood badly heavily severely severe bad big massive serious very so much lot lost losing conscious consciousness passed out choking choked vomiting vomited waking wake woken woke awake up turning turned blue pale cold sweating weak dizzy speak speaking talk talking move moving face side left right arm leg lips tongue mouth nose head " +
      "sudden suddenly just now today yesterday this morning afternoon evening tonight last night minutes hours hour ago since still already again old years year aged floor ground bed home hospital emergency urgent please help having suspected possible ill sick unwell suffering suffered hard stopped stop won't any no pulse heartbeat"
  ),
  wordSet(
    "er sie sein seine ihr ihre ihm ihn ist war hat hatte nicht kein keine keinen mehr atmet atmen zusammengebrochen bewusstlos ohnmaechtig ohnmacht umgefallen gefallen gestuerzt schlaganfall herzinfarkt anfall krampfanfall einen ein eine der die das dem den blutet blut stark sehr viel schmerzen brustschmerzen brust in im am auf und aber es hallo bitte hilfe ploetzlich heute gestern gerade jetzt eben morgen abend nacht notfall reagiert antwortet spricht wacht bekommt luft kann sprechen bewegen kalt blass blau jahre alt schon seit minuten stunden liegt boden bett krankenhaus erstickt erbricht kopf nase mund arm bein gesicht seite linke rechte"
  ),
  wordSet(
    "havasi haasi havachafemi haachafemi kufema zvakanaka vadonha adonha vafenda afenda vari ari kubuda ropa kurwadziwa nechipfuva vaita aita sitiroko nhasi nezuro zvino izvozvi mangwanani manheru kumba kumuka kutaura vangu wangu makore ane vane"
  ),
  wordSet(
    "kaphefumuli akaphefumuli kuhle uwile uqulekile uyopha igazi kakhulu kavuki akavuki kakhulumi wami yami namhlanje izolo khathesi manje"
  ),
];
// What the writer adds about themself. It says nothing about who is in danger.
const ASIDE = new RegExp(
  [
    "\\b(?:what (?:do|should|must|can) (?:i|we)(?: do)?(?: now)?|(?:please )?(?:can (?:you|someone) )?help (?:me|us)|(?:i|we) need help|(?:i|we) (?:don't|dont|do not) know what to do|i think(?: that)?)\\b",
    "\\b(?:(?:i|we)(?: am| are)|i'm|we're|im|(?:i|we) live)(?: here| now| currently)? (?:in|at|near) @place",
    `\\b(?:i am|i'm|im) (?:his|her) (?:${KIN_WORDS})\\b(?! and)`,
    "\\b(?:i|we)(?: have|'ve)?(?: just| already)? (?:called|phoned|rang|rung)(?: for)? (?:an ambulance|the ambulance|a doctor|the doctor|\\d{3,})\\b(?:[.,]?(?: and)? they(?: are|'re) (?:coming|on (?:the|their) way))?",
    "\\b(?:the |an )?ambulance is (?:coming|on (?:the|its) way)\\b",
    `\\b(?:my|our|mein\\w*|unser\\w*) (?=(?:${KIN_WORDS})\\b)`,
    "\\b(?:bitte )?(?:koennen sie (?:mir |uns )?(?:bitte )?helfen|helfen sie (?:mir|uns))\\b|\\bwas (?:soll|sollen|muss|muessen|kann|koennen) (?:ich|wir)(?: jetzt)?(?: tun| machen)?|\\b(?:ich bin|wir sind) (?:hier )?in @place|\\b(?:ich habe|wir haben) (?:schon )?(?:den |einen )?(?:notarzt|krankenwagen|112) (?:gerufen|angerufen)",
    "\\b(?:ndapota|batsirai|tibatsireiwo|(?:ndiri|tiri) (?:mu|ku)@place|nd(?:o|ino)ita sei|ndinofanira kuita sei|toita sei|ngicela uncedo|sicela uncedo|(?:ngi|si)se@place|ngenzeni|senzeni)",
  ].join("|"),
  "g"
);

type Patient = { kin?: number; isMan: boolean; isWoman: boolean };

const KIN_ONLY = all(KIN_WORDS);
const MALE = /\b(?:he|he's|him|his|er|ihn|ihm|seine?[nmrs]?)\b/;
// "Sie" is also polite: "Können Sie uns helfen?"
const FEMALE =
  /\b(?:she|she's|her|ihr(?:e[nmrs]?)?|(?<!\b(?:helfen|koennen) )sie)\b/;
// A verb that needs no "he" or "she"
const SOMEBODY =
  /\b(?:[hv]aasi|havasi|ha[av]chafemi|havachafemi|[av]adonha|v?afenda|v?ari|v?aita|a?kaphefumuli|uyopha|uqulekile|uwile|a?kavuki|a?kakhulumi)\b/;
const isSomebody = (text: string) =>
  [MALE, FEMALE, SOMEBODY].some(words => words.test(text));
const MAY_BE_MORE = new RegExp(
  [
    "\\bsie atmen\\b",
    // "2 not breathing", but not "he is 70" or "10 minutes ago"
    "(?<!\\b(?:was|is|he's|she's|aged|makore|ist|seit|ane|vane) |\\d|\\()\\d+(?!\\d|[ -]?(?:years?|yrs?|minutes?|mins?|hours?|jahre?|minuten?|stunden?)\\b)",
    // A danger that goes on, or a birth
    "(?<!\\b(?:heart|panic|ha[ds] an) )\\battack\\b|\\bhead is out\\b|\\bfell in\\b(?! (?:the|his|her|@))",
    `\\b(?:the|a|an|home|hospital) (?!${KIN_WORDS})(?:\\w+ )?(?:collapsed|fell)\\b`,
  ].join("|")
);

/** The one person who was in danger. Undefined when it may be more, or a danger that goes on. */
function patientIn(emergencies: string): Patient | undefined {
  const text = emergencies.replace(ASIDE, " ");
  const words = text.match(/[a-z@'\u00C0-\uFFFF]+/g) ?? [];
  const isKnown = PATIENT_WORDS.some(known =>
    words.every(
      word => known.has(word) || /@place$/.test(word) || KIN_ONLY.test(word)
    )
  );
  const [kin, ...others] = kinIn(text);
  if (!isKnown || others.length || MAY_BE_MORE.test(text)) return undefined;
  // "He is unconscious and my son is bleeding", "my friend and her friend"
  const isOne = text.split(/[.!?;\n]/).every((sentence, index, sentences) => {
    const [before, ...after] = sentence.split(KIN_WORD);
    return (
      after.length < 2 &&
      (!after.length ||
        !isSomebody([...sentences.slice(0, index), before].join(" ")) ||
        sentences.slice(0, index).some(earlier => KIN_WORD.test(earlier)))
    );
  });
  const isMan = MALE.test(text) || (kin !== undefined && kin < MEN.length);
  const isWoman =
    FEMALE.test(text) ||
    (kin !== undefined && kin >= MEN.length && kin < MEN.length + WOMEN.length);
  return !isOne || (isMan && isWoman) ? undefined : { kin, isMan, isWoman };
}
const KIN_WORD = new RegExp(`\\b(?:${KIN_WORDS})\\b`);

/** Whether a sentence speaks of nobody else than the person who was in danger. */
const isAbout = (patient: Patient, text: string): boolean =>
  !(patient.isWoman && MALE.test(text)) &&
  !(patient.isMan && FEMALE.test(text)) &&
  kinIn(text).every(kin => kin === patient.kin);

// --- The death. ---

// When and where. No "last month": that was somebody else.
const WHEN = [
  "last night|yesterday|today|tonight|earlier|just now|now|suddenly|so suddenly|peacefully|this (?:morning|afternoon|evening)|(?:an?|a few|some|two|three|\\d+) (?:minutes?|hours?) ago|(?:yesterday|early|late) (?:this |in the )?(?:morning|afternoon|evening|night)",
  "(?:in|at|on the way to) (?:the )?(?:hospital|clinic|icu|ambulance)|at home|in (?:his|her) sleep|(?:in|at|near) @place",
  "(?:before|when|while|as|until) (?:the )?(?:ambulance|paramedics|help|doctors?|they) (?:came|arrived|got here|got there|was coming|could come|could help|reached us)",
  "(?:of|from|after) (?:a|an|the) (?:stroke|heart attack|seizure)",
  "gestern|heute|letzte nacht|heute (?:frueh|morgen|nacht|abend)|gestern (?:frueh|morgen|nacht|abend)|gerade|eben|vorhin|schon|leider|ploetzlich|inzwischen|vor (?:\\w+ )(?:minuten?|stunden?)|im (?:krankenhaus|krankenwagen|schlaf)|zu hause|bevor (?:der |ein )?(?:krankenwagen|notarzt|hilfe) (?:kam|da war)|an (?:dem|einem) (?:schlaganfall|herzinfarkt)",
  "nezuro|nhasi|manheru|usiku|mangwanani|zvino|(?:mu|ku)chipatara|(?:mu|ku)@place",
  "izolo|namhlanje|ebusuku|khathesi|manje|esibhedlela|e@place|ku-?ambulensi|e-?ambulensi",
].join("|");
const REST = `(?: (?:${WHEN})){0,4}`;
const WHO = `(?:(?:my|our|the|mein|meine|unser|unsere) )?(?:late |poor |dear )?(?:${KIN_WORDS})(?: (?:wangu|vangu|wedu|vedu))?`;
const ALREADY =
  "(?:(?: has| have| had| is| was| just| sadly| already| now| unfortunately| then)|'s)*";
const TELLS_OF_DEATH = all(
  `(?:(?:i (?:can't|cant|cannot|can not) believe|(?:the )?(?:doctors?|hospital|nurse|police|they) (?:said|says|say|confirmed|told (?:me|us))) (?:that )?)?(?:he|she|${WHO})(?:${ALREADY} (?:died|passed away|passed on|passed|deceased)|(?: is| was|'s)(?: now| sadly| already| unfortunately)? no more|(?: sadly| unfortunately)? (?:did(?:n't|nt| not) (?:make it|survive)|could(?:n't|nt| not) (?:survive|be saved))|(?: has| had|'s)?(?: been| was)(?: sadly)? (?:pronounced|declared) dead)${REST}`,
  `(?:we|i|we've|i've)(?: have| just| sadly| unfortunately)* lost (?:him|her|${WHO})${REST}`,
  `(?:they|the doctors?|doctors) could(?:n't|nt| not) save (?:him|her|${WHO})${REST}`,
  `(?:er|sie|${WHO}) (?:ist${REST} (?:gestorben|verstorben|von uns gegangen)|hat es${REST} nicht ueberlebt|hat es(?: leider)? nicht geschafft)${REST}`,
  `(?:wir|ich) (?:haben|habe) (?:ihn|sie|${WHO})${REST} verloren${REST}`,
  `(?:${WHO} )?(?:v?afa|v?akafa|v?ashaya|v?akashaya|v?atisiya|v?akatisiya)${REST}`,
  `(?:${WHO} )?(?:(?:use|sebe|u|ba|usebe)shonile|washona|bashona|(?:use|u|ba)file|wafa|(?:u|ba)bhubhile|(?:u|ba|use)sishiyile|udlulile emhlabeni)${REST}`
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
  WHEN,
  `(?:so )?what (?:now|next)|now what|what (?:do|should|must|can) (?:i|we)(?: do)?${NOW}|what (?:happens|has to happen|needs to be done|is next)${NOW}|what (?:is|are) the next steps?|what to do${NOW}|(?:i|we) (?:don't|dont|do not) know what to do${NOW}|where do (?:i|we) start`,
  "please|help|please help|(?:please )?help (?:me|us)|(?:can|could) (?:you|someone|anyone) (?:please )?help(?: me| us)?|thank you(?: so much| very much)?(?: for (?:your|the|all your) help)?|thanks|ok|okay|(?:may )?(?:he|she|his soul|her soul)? ?rest in peace|rip|(?:i|we) (?:can't|cant|cannot|can not) believe it",
  "(?:(?:we|i) (?:are|am) )?(?:here )?(?:in|near|at) @place|(?:wir sind |ich bin )?(?:hier )?in @place",
  "(?:he|she) was (?:only |just )?\\d+(?: years old)?|(?:the |an )?ambulance (?:came|arrived|was)(?: too)?(?: late)?|the ambulance took (?:him|her) to the (?:mortuary|morgue)",
  "(?:where|when) (?:is|can (?:we|i) (?:see|collect|visit)) (?:his|her|the) body|(?:his|her|the) body is(?: now| still)? (?:in|at) the hospital",
  "(?:und )?was (?:nun|jetzt)|und (?:nun|jetzt)|was (?:soll|sollen|muss|muessen|kann|koennen) (?:ich|wir)(?: denn)?(?: jetzt| nun| als naechstes)?(?: tun| machen)?|was (?:machen|tun) wir(?: jetzt| nun)?|was mache ich(?: jetzt| nun)?|ich weiss nicht,? was ich (?:tun|machen) soll|wir wissen nicht,? was wir (?:tun|machen) sollen|bitte|hilfe|bitte helfen sie(?: mir| uns)?|koennen sie (?:mir |uns )?helfen|danke|vielen dank|danke schoen",
  "(?:zvino )?(?:toita|ndoita|tinoita|ndinoita) (?:sei|chii)(?: zvino)?|(?:zvino )?(?:todii|ndodii)|ndapota|(?:ndapota )?batsirai|tibatsireiwo|tatenda|ndatenda|maita basa",
  "(?:khathesi )?(?:senzeni|ngenzeni|senzenjani|ngenzenjani|sizakwenzani)(?: khathesi| manje)?|ngicela uncedo|sicela uncedo|ngiyabonga|siyabonga"
);

const HIM = `(?:him|her|(?:his|her|the)(?: dead)? (?:body|remains|ashes)|(?:my|our) (?:${KIN_WORDS})(?:'s (?:body|remains|ashes))?)`;
const HOME = "(?:back )?(?:home(?: to @place)?|to @place)";
const THING = `(?:(?:a|an|the|his|her|any|some|more|all|all the|other) )?(?:papers?|paperwork|documents?|(?:death |burial |medical )?certificates?|(?:burial |export |import |travel )?permits?|death registration|funeral|burial|cremation|coffin|casket|funeral (?:director|home|parlour)|undertaker|mortuary|embassy|consulate|coroner|registrar|repatriation|funeral service|memorial(?: service)?)`;
const THINGS = `${THING}(?:,? (?:and |or )?${THING}){0,3}`;
const MOVE = `(?:bring|take|fly|send|transport|get|move|repatriate|ship) ${HIM} ${HOME}`;
const DO = `(?:${MOVE}|(?:repatriate|bury|cremate) ${HIM}|(?:get|arrange|organi[sz]e|plan|prepare|apply for|find|sign|collect|contact|have|hold) ${THINGS}|register (?:his|her|the) death|collect (?:his|her|the) body)`;
const MOVING = `(?:bringing|taking|flying|sending|transporting|getting|moving|repatriating|shipping) ${HIM} ${HOME}|(?:repatriating|burying|cremating) ${HIM}`;
const TAIL = `(?:,? (?:from @place|in @place|to @place|for (?:(?:the|a|his|her) )?(?:funeral|burial)|back home|at home|from the (?:hospital|mortuary)|from here|soon|as soon as possible|quickly|please|now|next|today|tomorrow|this week|next week))*`;
const WE = "(?:we|i|you|my family|our family|the family)";
const ARRANGES = all(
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
  `was kostet (?:die|eine) (?:ueberfuehrung|beerdigung|bestattung)(?: nach @place)?`
);
const ARRANGES_AT_HOME = all(
  "(?:to|tino|tinga)(?:mu|va)(?:endesa|takura|dzosa|viga) sei(?: (?:kumusha|kumba|ku@place))?|tinoda ku(?:mu|va)(?:endesa|takura|dzosa|viga)(?: (?:kumusha|ku@place))?",
  "(?:singa|siza|si)?(?:m|ba)(?:buyisa|thwala|letha|sa|ngcwaba) njani(?: (?:ekhaya|e@place|ko@place))?|sifuna uku(?:m|ba)(?:buyisa|ngcwaba)(?: (?:ekhaya|e@place))?"
);

type Meaning = "death" | "seems dead" | "arranges" | "usual";

function meaningOf(
  clause: string,
  isAsked: boolean,
  patient: Patient
): Meaning | undefined {
  if (!isAbout(patient, clause)) return undefined;
  const words = clause.replace(
    /^(?:(?:and|but|so|oh|sorry|unfortunately|sadly|now|und|aber|leider|asi|kodwa),? )+(?=\S)/,
    ""
  );
  for (const text of [clause, words]) {
    if (USUAL.test(text)) return "usual";
    // "He is dead?" asks.
    if (TELLS_OF_DEATH.test(text)) return isAsked ? undefined : "death";
    if (SEEMS_DEAD.test(text)) return isAsked ? undefined : "seems dead";
    if (
      ARRANGES.test(text) ||
      ARRANGES_IN_GERMAN.test(text) ||
      ARRANGES_AT_HOME.test(text)
    )
      return "arranges";
  }
  return undefined;
}

/** What each part of a message says, or undefined when a part is not understood. */
function meaningsOf(message: string, patient: Patient): Meaning[] | undefined {
  const found: Meaning[] = [];
  for (const sentence of message.match(/[^.!?;:\n]+[.!?;:]*/g) ?? []) {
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
    meanings?.includes("arranges") && (isDead || meanings[0] === "death")
  );
}

// Before the emergency only a greeting or a question about travel, money or the shop is
// harmless. "We are four in the car" or "I can't go on" is not.
const HARMLESS_WORDS = wordSet(
  "hi hello hey hallo good guten morning afternoon evening day tag morgen abend mhoro mhoroi makadii salibonani onesa there thanks thank you danke ok okay please bitte " +
    "how what where which when who can could do does is are i we want need would like to a an the my from in for of on at with much long it cost costs price send sending buy book renew get find track money ticket tickets flight flights fly travel visa passport hotel shop order delivery deliver home @place " +
    "wie was wo welche wann kann koennen ich wir moechte moechten will brauche brauchen einen eine ein nach von fuer das die der geld senden schicken flug fluege visum reisepass buchen kaufen bestellen kostet viel"
);
const isHarmless = (text: string) =>
  (text.match(/[^\s.,!?]+/g) ?? []).every(word => HARMLESS_WORDS.has(word));

/** Whether later messages tell of somebody else than the first emergency. */
function mayBeSomebodyElse(since: string[], isEmergency: boolean[]): boolean {
  const all = since.join("\n").replace(ASIDE, " ");
  return (
    (/\b(?:he|he's|him|his)\b/.test(all) &&
      /\b(?:she|she's|her)\b/.test(all)) ||
    since.slice(1).some(
      (text, index) =>
        // "Can't breathe, chest pain, help me": who?
        (isEmergency[index + 1] &&
          /\b(?:me|i|im|i'm|mir|ich)\b/.test(text) &&
          !isSomebody(text) &&
          !kinIn(text).length) ||
        // "My brother has chest pain now." "Our brother died yesterday."
        (/\b(?:now|jetzt|izvozvi|khathesi)\b/.test(
          since[0].replace(ASIDE, " ")
        ) &&
          /\b(?:yesterday|last night|gestern|nezuro|izolo)\b/.test(text) &&
          kinIn(text).length > 0)
    )
  );
}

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
  const isEmergency = said.slice(first).map(text => mayBeInDanger(text, []));
  if (mayBeSomebodyElse(since, isEmergency)) return false;
  for (let last = since.length - 2; last >= 0; last -= 1) {
    if (!isEmergency[last]) continue;
    const patient = patientIn(since.slice(0, last + 1).join("\n"));
    if (!patient) continue;
    const meanings = since
      .slice(last + 1)
      .map(text => meaningsOf(text, patient));
    if (!meanings.every(Boolean)) continue;
    const found = meanings.flatMap(meaning => meaning ?? []);
    const death = found.findIndex(
      meaning => meaning === "death" || meaning === "seems dead"
    );
    if (
      death >= 0 &&
      found.slice(0, death).every(meaning => meaning === "usual") &&
      (found.includes("death") || found.slice(death).includes("arranges"))
    )
      return true;
  }
  return false;
}
