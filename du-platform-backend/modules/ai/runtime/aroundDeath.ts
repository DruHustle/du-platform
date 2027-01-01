// What Onesa said in a chat in which somebody died. "Is the baby breathing?" "My wife
// died.": the baby may still need help. Her words are free, so a list of dangerous ones is
// never complete. Here it is the other way round: each of her questions must consist of
// the harmless words below. Any other question keeps the emergency line.
// All texts are in lower case and without umlauts, and a known place is "@place".

/** The person who died. */
export type DeadPerson = {
  /** All words for this person: "father", "dad", "vater", ... */
  isCalled: (word: string) => boolean;
  isMan: boolean;
  isWoman: boolean;
  isChild: boolean;
  /** Then "your child" is the same person. */
  isSonOrDaughter: boolean;
};

/** Harmless when a part has one of the topics, if there are any, and no other words. */
type Harmless = { words: Set<string>; topics?: RegExp };
const harmless = (words: string, topics?: RegExp): Harmless => ({
  words: new Set(words.split(/\s+/)),
  topics,
});

// --- Before the death: questions about the patient, the place, the ambulance, helpers ---

const STATE =
  "he she him his her is are was has does do did can could able to still now yet the a or and not at all normally properly breathing breathe awake conscious unconscious responding respond responsive pulse heartbeat alive how old what name age when long ago start started happen happened";
const PLACE_OF_WRITER =
  "where what which country city town area street address location exact exactly you are is in at now right the your and or currently near @place";
const STATE_IN_GERMAN =
  "er sie ihm ihr ist hat geht es alter noch schon jetzt normal regelmaessig oder und nicht atmet bei bewusstsein ansprechbar wach reagiert einen puls wie alt was passiert seit wann";
const PLACE_IN_GERMAN =
  "wo sind sie sich befinden genau gerade jetzt in an welcher welchem welche stadt land ort adresse strasse ist ihre ihr standort und";
const STATE_AT_HOME =
  "ari vari achiri vachiri kufema achifema vachifema zvakanaka here kana zvino amuka vamuka anopindura vanopindura ane vane makore mangani " +
  "uyaphefumula usaphefumula bayaphefumula na yini kuhle khathesi uvukile uyaphendula uleminyaka emingaki";
const PLACE_AT_HOME =
  "muri kupi muguta ripi nyika ipi mune zvino ungaphi khathesi usedolobheni liphi kuliphi ilizwe";

/** After these, "he didn't make it" can only mean the death. */
const ABOUT_STATE = [
  harmless(STATE),
  harmless(PLACE_OF_WRITER, /\b(?:where|which|what)\b/),
  harmless(STATE_IN_GERMAN),
  harmless(PLACE_IN_GERMAN, /\b(?:wo|welche[rm]?|standort)\b/),
  harmless(STATE_AT_HOME),
  harmless(PLACE_AT_HOME),
  harmless(
    "have you called an the ambulance emergency services yet already",
    /called/
  ),
];

const SIGNS_AND_CARE =
  "any it its there this before first in on to for by with from been gone get got taken reached arrived come coming way " +
  "breath slowly regularly react reacting talk talking speak speaking move moving wake waking up heart chest pain bleeding blood smile raise lift arms arm legs leg face drooping droop slurred speech sentence simple repeat squeeze hand hands fever vomiting vomited allergies allergic medication medications medicine medicines taking conditions condition diabetes diabetic epilepsy pressure medical known history weight years symptoms begin began time feel skin lips blue pale cold eyes open swallow sit stand lying floor bed back side head fall fell collapse collapsed seizure stroke " +
  "ambulance hospital clinic doctor nurse paramedics emergency services called call operator seen admitted icu home";
const SIGNS_IN_GERMAN =
  "der die das den dem ein eine seine sein kann konnte spricht sprechen laecheln beide arme arm heben anheben gesicht haengt mundwinkel satz einfachen nachsprechen wiederholen blutet stark schmerzen brust brustschmerzen fieber allergien medikamente nimmt vorerkrankungen bekannt lange symptome begonnen angefangen herz im in zu hause auf boden " +
  "krankenhaus klinik krankenwagen notarzt rettungswagen arzt unterwegs gerufen angerufen verstaendigt da angekommen worden wurde schon bereits wo";
const SIGNS_AT_HOME =
  "ava kutaura anotaura vanotaura anonzwa vanonzwa kubuda ropa chipfuva amburenzi yasvika yauya iri munzira chiremba asvika auya chipatara muchipatara kuchipatara kumba rinhi zvatanga izvozvi " +
  "uyakhuluma uyezwa uyopha igazi i-ambulensi ambulensi isifikile iyeza udokotela usefikile usesibhedlela esibhedlela ekhaya manje";
const ABOUT_WRITER =
  "where what which country city town area street address location exact exactly you are is in at now right the a your and or currently near nearest @place " +
  "with him her there still can could do have has had to know how cpr start started trained call called calling phone phoned number numbers emergency services an ambulance been yet already on its way hospital clinic car transport get landmark landmarks nearby if i help find more local feel pulse see chest rise";
const ABOUT_WRITER_IN_GERMAN = `${PLACE_IN_GERMAN} bei ihm haben schon bereits den die der das einen ein notruf krankenwagen notarzt rettungswagen gerufen angerufen verstaendigt koennen wissen wie eine herzdruckmassage wiederbelebung geht auto nummer oder`;
const ABOUT_WRITER_AT_HOME = `${PLACE_AT_HOME} makafona mafona madana amburenzi here navo naye izvozvi ufonele ufonile i-ambulensi na`;
// "Is anyone else with you?" looks for a helper, "Is there anyone else in the car?" does not.
const HELPERS = [
  harmless(
    "like such as a friend family member relative neighbour neighbor or",
    /\b(?:like|such)\b/
  ),
  harmless(
    "is there anyone anybody someone somebody else with you near nearby close by who can could to help drive has have a car know knows cpr do does neighbour neighbor or relative friend family member like at home and call phone open the door for",
    /\b(?:with you|who can|who could|help|nearby|near you|cpr|open|call)\b/
  ),
  harmless(
    "ist gibt es jemand jemanden sonst noch bei ihnen in der naehe die das ihnen helfen kann koennte haben sie ein einen nachbar nachbarn freund freundin oder und",
    /\b(?:bei ihnen|naehe|helfen)\b/
  ),
  harmless(
    "pane munhu muvakidzani shamwari kana aripo anogona kukubatsirai here nemi pedyo padhuze ukhona umuntu ongakusiza eduze kwakho na",
    /batsir|siza|\bnemi\b|eduze|pedyo|padhuze|muvakidzani/
  ),
];
const BEFORE_DEATH = [
  harmless(`${STATE} ${SIGNS_AND_CARE}`),
  harmless(
    ABOUT_WRITER,
    /\b(?:where|which|what|address|location|cpr|call(?:ed|ing)?|phoned?|ambulance|hospital|clinic|car|transport|number|pulse|chest|with (?:him|her|thedead)|there)\b/
  ),
  harmless(`${STATE_IN_GERMAN} ${SIGNS_IN_GERMAN}`),
  harmless(
    ABOUT_WRITER_IN_GERMAN,
    /\b(?:wo|welche[rm]?|standort|bei (?:ihm|ihr)|notruf|krankenwagen|notarzt|rettungswagen|herzdruckmassage|wiederbelebung|auto|nummer)\b/
  ),
  harmless(`${STATE_AT_HOME} ${SIGNS_AT_HOME}`),
  harmless(ABOUT_WRITER_AT_HOME),
  ...HELPERS,
];

// --- After the death: offers, the papers, the funeral, the journey, and company ---

const AFTER_DEATH = [
  harmless(
    "would you like want wish prefer me us to i we can could shall should may help with the a an and or of for in from at on by about " +
      "explain find show list give tell share look write draft start prepare arrange organise organize plan check compare know if whether how what which where when who ask say " +
      "next kin helping step steps papers paperwork documents document forms form certificate certificates permit permits registration register registered registering registrar coroner process rules requirements required needed need contact contacts details address number numbers phone website link links page care embassy consulate " +
      "funeral funerals director directors home homes parlour undertaker burial bury buried cremation cremated repatriation repatriate repatriated bring bringing brought fly flown send back @place body coffin mortuary released confirmed issued doctor hospital death happened " +
      "cost costs price prices quote quotes insurance policy cover covered provider providers company companies insurer claim paid flight flights ticket tickets travel book booking " +
      "family relatives country city town area place lived based passport citizen citizenship nationality resident zimbabwean british german his her he she him it this that these there any some more information general questions question answer do does did is are am was were has have had been be still already yet now today soon first also please let here further specific your church service memorial date english shona ndebele"
  ),
  harmless(
    "do does is are there you have someone anyone somebody family friend friends relative relatives neighbour mother father brother sister wife husband uncle aunt your who can could with near nearby close support you to talk be now at home and or a stay today tonight",
    /\b(?:with you|near|nearby|close|support|talk)\b/
  ),
  harmless(
    "moechten wollen wuerden dass erklaere helfe nenne zeige suche sie soll sollen darf kann koennen ich wir ihnen uns helfen hilfe bei der die das den dem mit von vom zum zur fuer in aus nach ins im @place und oder auch noch mehr etwas weitere weiteres weiter dabei dazu bitte gern gerne " +
      "erklaeren nennen zeigen suchen finden schreiben sagen organisieren planen naechsten schritte schritten papiere papieren unterlagen dokumente dokumenten sterbeurkunde totenschein leichenpass standesamt botschaft konsulat bestatter bestattung beerdigung trauerfeier ueberfuehrung ueberfuehren heimat kosten versicherung police sterbegeldversicherung anbieter flug fluege buchen " +
      "wo wie was wer welche welcher welchem wann ob ist er verstorben gestorben hat haben hatte wurde wird werden soll er beerdigt bestattet bestaetigt ausgestellt leichnam land stadt bundesland schon bereits jetzt brauchen benoetigen fragen informationen eine einen ein kontakt kontaktdaten adresse nummer staatsangehoerigkeit pass familie ihre ihrer"
  ),
  harmless(
    "munoda mungada kuti ndikubatsirei ndikutsanangurirei ndingakubatsirai ndingakubatsira sei here nemapepa mapepa nezvemapepa mariro kuviga kuendesa kudzosa mutumbi chitunha kumusha ku@place mu@place @place embassy rubatsiro afira vafira akafira vakafira kupi nyika ipi guta ripi chii chimwe zvimwe chimwezve kana muchida kubvunza ndiudzei uye " +
      "ufuna ungathanda ngikusize ngingakusiza ngikuchasisele njani na ngamaphepha amaphepha umngcwabo ngomngcwabo ukungcwaba isidumbu ekhaya e@place uncedo usizo ufele bafele ngaphi kuliphi ilizwe idolobho kumbe lokho okunye ngitshele"
  ),
];
// All of these words are harmless alone: "Did you take something?", "Do you want to be with
// him?", "Do you need a doctor?"
const STILL_MEANS_DANGER =
  /\b(?:want|wants|wish|like) to (?:be|go)\b|\byou\b.*\b(?:with|to|join|follow) (?:him|her|thedead)\b|\bneed (?:a |the |to (?:see )?(?:a |the )?)?(?:doctor|hospital)\b|\b(?:zu|bei|mit) (?:ihm|ihr)\b/;
const NEEDS_DEATH = /\b(?:doctor|hospital)\b/;
const IS_ABOUT_DEATH =
  /\b(?:death|body|confirmed|certificate|released|issued|happened|mortuary)\b/;

// --- Reading what she wrote ---

const ASKS =
  /\?|\b(?:tell|let|show) (?:me|us)\b|\bwhether\b|\b(?:check|see|say|ask|know|sure|out) if\b|\bsagen sie (?:mir|uns|bitte|ihnen|dem|der)\b|\b(?:schreiben|teilen) sie (?:mir|uns|bitte)\b|\blassen sie (?:mich|uns) wissen\b|\bob\b|\bnd?iudze\w*|\budzai\w*|\bndizivise\w*|\bnditaurire\w*|\bngitshel\w*|\bngazis\w*|\byini\b/;
// "Questions for the funeral director:" and a list
const FOR_SOMEBODY_ELSE =
  /\b(?:questions?|ask(?! me)|fragen|mibvunzo|bvunza\w*|imibuzo|buza)\b.*:\s*$/;
const IS_ITEM = /^\s*(?:-|\d+[.)])\s/;
// "Press on the wound and tell me if he is awake" has two parts.
const BEFORE_ASKING =
  /,? (?:and|und|uye|njalo) (?=(?:please |bitte )?(?:(?:tell|let) (?:me|us|them)\b|sagen sie\b|ndiudze|ngitshel))/;

// Nobody writes longer ones, and they would take long to read.
const LONGEST_SENTENCE = 800;

type Part = { text: string; isQuestion: boolean };
function partsOf(said: string, isAfter: boolean): Part[] {
  const parts: Part[] = [];
  let list: "asks" | "for others" | undefined;
  const lines = said
    .replace(/\[([^\]\n]*)\]\([^)\n]*\)/g, "$1")
    .replace(/https?:\S+/g, "")
    // "Sally Mugabe Children's Hospital"
    .replace(
      /\b(?:[a-z]+ ){0,3}(?:children's|maternity) (?:hospital|clinic)\b/g,
      "hospital"
    )
    .replace(/^\s*[*\u2022>]\s+/gm, "- ")
    .replace(/[*_#`"|\u201c\u201d\u201e]/g, "")
    .split("\n");
  for (const line of lines) {
    if (!line.trim()) continue;
    const isItem = IS_ITEM.test(line);
    if (!isItem) list = undefined;
    const sentences = line.replace(IS_ITEM, "").match(/[^.!?]+[.!?]*/g) ?? [];
    for (const text of sentences.flatMap(one => one.split(BEFORE_ASKING)))
      parts.push({
        text,
        isQuestion:
          list !== "for others" && (list === "asks" || ASKS.test(text)),
      });
    if (isItem || !/:\s*$/.test(line)) continue;
    if (isAfter && FOR_SOMEBODY_ELSE.test(line)) {
      list = "for others";
      parts[parts.length - 1].isQuestion = false;
    } else if (parts.at(-1)?.isQuestion) list = "asks";
  }
  return parts;
}

const LEADS =
  /\b(?:(?:please |can you |could you )*(?:tell|let|show) (?:me|us|them|the (?:operator|dispatcher|ambulance|doctor))(?: know)?|whether|please|check|if|while you (?:wait|are waiting|(?:press|do|start|keep|continue)(?: \w+){0,6} (?:wound|bleeding|cpr|compressions))|feel free(?: to)?|(?:do not|don't) hesitate(?: to)?|sagen sie (?:bitte )?(?:mir|uns|ihnen|der leitstelle|dem notruf)?|(?:schreiben|teilen) sie (?:bitte )?(?:mir|uns)|lassen sie (?:mich|uns) wissen|pruefen sie|bitte|ob|ndiudzei|ndapota|ngitshele|ukuthi|ngicela)(?![\w'])/g;
const SHORTER: [RegExp, string][] = [
  [/\b(he|she|it|what|where|how|who|there|that)'s\b/g, "$1 is"],
  [/\bi'm\b/g, "i am"],
  [/\b(?:anything|something|what) else\b/g, "more"],
  [/\bboth (?:of )?(?=(?:his |her |the )?(?:arms|legs|hands)\b)/g, ""],
  [
    /\b(is|was) (he|she|thedead)(?: also| badly| still)? (?:hurt|injured)\b/g,
    "$1 $2",
  ],
  [/\b(?:short(?:ness)?|out) of (?=breath\b)/g, ""],
  [/\bis there (?:an?|any) (?=pulse|heartbeat|bleeding|breath)/g, ""],
  [
    /\b(?:your loved one|the (?:patient|person|casualty)(?! (?:with|next|beside|near|who|in|on)\b))/g,
    "",
  ],
  [/\byou need (?=(?:the|any|more|help (?:with|finding|to))\b)/g, "you "],
];
const SHORTER_AFTER: [RegExp, string][] = [
  [
    /\b(he|she|thedead)((?: \w+)?) (?:die|died|pass(?:ed)? away|passed on)\b/g,
    "$1$2 happened",
  ],
  [
    /\btak(?:e|ing|en) (?=(?:him|her|thedead|the body) (?:back|home|to)\b)/g,
    "bring ",
  ],
  [
    /\b(?:do|does|did) (you|he|she|thedead) live(?=\W*$| (?:in|at|near|here)\b)/g,
    "is $1",
  ],
  [
    /\bhow are you(?: and your family)?(?: all)?(?: coping| holding up| doing)?\b/g,
    "",
  ],
];
const CLAUSE_BREAK =
  /[,;:()?!.]|\s-\s|\s(?:and|or|but|und|oder|aber|uye|njalo|kumbe)(?=\s+(?:is|are|was|does|do|did|has|have|had|can|could|would|where|what|how|which|ist|sind|hat|haben|atmet|kann|wo|wie|was|welche\w*)\b)/;
const IS_THEIRS =
  "(\\b(?:his|her|their|seine?[nmrs]?|other|another|second|older|elder|younger|little|twin|andere[nmrs]?|aeltere[nmrs]?|juengere[nmrs]?|[a-z]+'s) )?";
const NAME = new RegExp(
  `${IS_THEIRS}(\\b(?:your|the|ihre?[nmrs]?|deine?[nmrs]?|eure?[nmrs]?|der|die|das|den|dem) )?\\b([a-z]+)\\b('s)?( (?:wake|vake|yake|rake|wakhe|yakhe|lakhe|bakhe)\\b)?`,
  "g"
);
const THE_DEAD = "thedead";
/** "Is your father awake?" becomes "is thedead awake?", but "his father" stays. */
const YOUR_CHILD =
  /\b(?:your|ihre?[nmrs]?) (?:child|kind)\b|\bmwana (?:wenyu|wako)\b|\bumntwana wakho\b/g;
const withoutName = (person: DeadPerson, said: string): string => {
  const text = person.isSonOrDaughter
    ? said.replace(YOUR_CHILD, THE_DEAD)
    : said;
  return text.replace(NAME, (match, theirs, _the, word, _of, theirsAfter) =>
    !theirs &&
    !theirsAfter &&
    (person.isCalled(word) || person.isCalled(word.replace(/e?s$/, "")))
      ? THE_DEAD
      : match
  );
};
// "Is he breathing?" about a woman asks about somebody else.
const SAYS_HE = /\b(?:he|him|his|er|ihn|ihm|seine?[nmrs]?)\b/;
// The German "sie" is also polite: "Wo sind Sie?"
const SAYS_SHE =
  /\b(?:she|her)\b|\b(?:ist|hat|atmet|kann|spricht|reagiert|blutet) sie\b/;
const isOtherPerson = (person: DeadPerson, text: string) =>
  (person.isWoman && SAYS_HE.test(text)) ||
  (person.isMan && SAYS_SHE.test(text));

function isHarmless(
  person: DeadPerson,
  question: string,
  known: Harmless[],
  isAfter = false
): boolean {
  if (isOtherPerson(person, question)) return false;
  let text = withoutName(person, question).replace(LEADS, " ");
  for (const [long, short] of isAfter
    ? [...SHORTER, ...SHORTER_AFTER]
    : SHORTER)
    text = text.replace(long, short);
  if (
    isAfter &&
    (STILL_MEANS_DANGER.test(text) ||
      (NEEDS_DEATH.test(text) && !IS_ABOUT_DEATH.test(text)))
  )
    return false;
  return text.split(CLAUSE_BREAK).every(clause => {
    const words = clause.match(/[a-z@'-]*[a-z][a-z@'-]*/g) ?? [];
    return (
      !words.length ||
      known.some(
        ({ words: allowed, topics }) =>
          (!topics || topics.test(clause)) &&
          words.every(word => word === THE_DEAD || allowed.has(word))
      )
    );
  });
}

// --- What is no question: "Keep the baby warm." "The other driver is injured." ---

const BABY =
  /\b(?:baby|babies|little ones?|triplets|newborns?|infants?|twins|neugeborene[nsr]?|babys|saeugling\w*|zwillinge\w*|mucheche|kacheche|rusvava|usana|insane|amawele|mapatya)\b/;
const BIRTH =
  /\b(?:g[ia]ven? birth|pregnan\w*|in labou?r|deliver(?:y|ed|ing)?|unborn|schwanger\w*|entb(?:u|i)nd\w*|geburt|geboren|wehen|pamuviri|nhumbu|\w*sununguk\w*|\w*khulelwe|\w*beleth\w*)\b/;
const HURT =
  "(?:hurt|injur\\w+|sick|ill|unwell|unconscious|trapped|bleeding|affected|(?:not )?breathing|missing|in danger|poisoned|symptoms?|verletzt\\w*|krank|bewusstlos|eingeklemmt|vergiftet|in gefahr|\\w*kuvara|\\w*limele\\w*|\\w*gula)";
const OTHERS =
  "(?:else|others?|another|passengers?|everyone|everybody|children|sonst|andere\\w*|weitere\\w*|noch jemand|kinder\\w*|(?:bei|mit)fahrer\\w*|vamwe|mumwe|vana|abanye|omunye|abantwana|izingane)";
const NAMES_OTHERS = new RegExp(`\\b${OTHERS}\\b`);
const NAMES_INJURY = new RegExp(`\\b${HURT}\\b`);
// A danger that stays when the person has died
const AROUND =
  /\b(?:carbon monoxide|gas (?:leak|heater|stove)|smell gas|generator|smoke|fumes|attackers?|intruders?|robbers?|gunman|armed|electric shock|electricity|live wires?|kohlenmonoxid|gasgeruch|rauch|angreifer|taeter|stromschlag|strom)\b/;
const RELATIVES = new RegExp(
  `\\b(?:na|ne|no|ulo|lo|u?lo(?=baba|mama)|ka|ku|kwa|wa|ya)?(${[
    "fathers?|dad|daddy|mothers?|mum|mom|mummy|mama|parents|husband|wife|spouse|partner|fiancee?|sons?|daughters?|brothers?|sisters?|siblings|twin|uncle|aunt|auntie|aunty|grand(?:father|mother|pa|ma|dad|son|daughter|children|child|parents)|granddad|granny|gran|nephew|niece|cousin|boyfriend|girlfriend|friends?|neighbou?rs?|colleagues?|step\\w+|passengers?|drivers?|child|children|kids?|toddler|boys?|girls?|man|men|woman|women|family|relatives?",
    "vater|papa|mutter|eltern|mann|maenner|frau|frauen|ehemann|ehefrau|partnerin|sohn|soehne|tochter|toechter|bruder|brueder|schwester|schwestern|geschwister|onkel|tante|opa|oma|gross(?:vater|mutter|eltern)|enkel\\w*|neffe|nichte|cousine|freund(?:in|e)?|nachbar(?:in|n)?|kolleg(?:e|en|in)|(?:bei|mit)?fahrer(?:in)?|kind(?:er|ern|es)?|junge|maedchen|familie|angehoerige\\w*",
    "baba|amai|mai|vabereki|murume|mudzimai|mukadzi|mwanakomana|mwanasikana|mukoma|munin'ina|hanzvadzi|sekuru|ambuya|mbuya|gogo|tete|maiguru|mainini|babamukuru|babamunini|muzukuru|vazukuru|mhamha|bhudhi|sisi|shamwari|muvakidzani|mwana|vana|mhuri|mutyairi",
    "ubaba|umama|uyise|unina|abazali|umyeni|indoda|unkosikazi|umkami|umkakh[oe]|indodana|indodakazi|umfowe(?:th|n)u|umfowabo|ubhuti|udadewe(?:th|n)u|udadewabo|usisi|ukhulu|ugogo|umalume|umzukulu|abazukulu|umngane|umakhelwane|umntwana|lomntwana|umntanakh[oe]|ingane|izingane|abantwana|imuli|umuli|umtshayeli",
  ].join("|")})(?:'s|e?s|e?n)?(?![\\w'])`,
  "g"
);
// "Ask his wife to open the door", "Call your brother"
const IS_ASKED =
  /\b(?:ask|call|phone|ring|inform|contact|get|bitten sie|rufen sie|kumbirai|fonerai|cela|fonela)(?: (?:an?|the|your|his|her|one of (?:the|your)|another|ihre?[nmrs]?|eine?[nmrs]?|den|die|das))?(?: [a-z]+ or)? $/;
// "a friend", "someone in the family": nobody who is there and may be hurt
const IS_HELPER =
  /^(?:friends?|freund(?:in|e)?|shamwari|umngane|neighbou?rs?|nachbar(?:in|n)?|muvakidzani|umakhelwane|colleagues?|kolleg(?:e|en|in)|cousine?|family|relatives?|familie|angehoerige\w*|mhuri|imuli)$/;
const IS_DEFINITE =
  /\b(?:the|your|his|her|their|this|that|these|those|other|another|second|injured|der|die|das|den|dem|ihre?[nmrs]?|seine?[nmrs]?|andere[nmrs]?|[a-z]+'s)(?: (?!(?:and|or|und|oder) )[a-z-]+)? $/;
const IS_ENGLISH_OR_GERMAN =
  /^(?:child|children|kids?|boys?|girls?|m[ae]n|wom[ae]n|toddler|passengers?|drivers?|parents|siblings|kind(?:er|ern|es)?|eltern|maenner|frauen|mann|frau|junge|maedchen|(?:bei|mit)?fahrer(?:in)?|(?:sons|daughters|brothers|sisters))$/;

function speaksOfOthers(
  person: DeadPerson,
  sentence: string,
  isAfter: boolean
): boolean {
  if (!person.isChild && BABY.test(sentence)) return true;
  if (NAMES_OTHERS.test(sentence) && NAMES_INJURY.test(sentence)) return true;
  if (AROUND.test(sentence)) return true;
  if (isAfter) return false;
  if (!person.isMan && BIRTH.test(sentence)) return true;
  // "She" and "he" in an answer about one person
  if (isOtherPerson(person, sentence)) return true;
  const text = withoutName(person, sentence);
  return Array.from(text.matchAll(RELATIVES)).some(match => {
    const before = text.slice(0, match.index);
    if (IS_ASKED.test(before)) return false;
    return (
      IS_DEFINITE.test(before) ||
      // "For children, give 5 breaths", "Be kind", the German "man"
      !(IS_ENGLISH_OR_GERMAN.test(match[1]) || IS_HELPER.test(match[1]))
    );
  });
}

/** Whether Onesa may have spoken of somebody else who still needs help. */
export function mayConcernOthers(
  person: DeadPerson,
  said: string,
  isAfter: boolean
): boolean {
  return partsOf(said, isAfter).some(
    ({ text, isQuestion }) =>
      text.length > LONGEST_SENTENCE ||
      (isQuestion
        ? !isHarmless(
            person,
            text,
            isAfter ? AFTER_DEATH : BEFORE_DEATH,
            isAfter
          )
        : speaksOfOthers(person, text, isAfter))
  );
}

// "Ask him to smile", "Versuchen Sie, ihn ins Auto zu bringen", "Stay on the phone with him"
const ASKS_TO_TRY =
  /\b(?:ask|tell|get|help|have|let) (?:him|her|them|thedead)(?: to)? (?!to\b|(?:in)?to (?:the|a)\b)|\b(?:fast|stroke) test\b|\b(?:test|smile|try to|see if)\b|\b(?:bitten|versuchen|lassen|helfen|fordern) sie,? (?:ihn|ihm|sie|ihr|thedead)\b|\blaecheln\b|\b(?:phone|line|call|whatsapp|video|touch) with (?:him|her|them|thedead)\b|\b(?:kumbirai|edzai|cela|zama)\b/;

/** Whether "he didn't make it", "he passed" or "we lost him" may answer what she asked. */
export const mayAnswer = (person: DeadPerson, said: string): boolean =>
  partsOf(said, false).some(({ text, isQuestion }) =>
    isQuestion
      ? !isHarmless(person, text, ABOUT_STATE)
      : ASKS_TO_TRY.test(withoutName(person, text))
  );
