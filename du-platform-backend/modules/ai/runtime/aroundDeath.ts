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
  "already thinners tablets which part any it its there this before first in on to for by with from been gone get got taken reached arrived come coming way " +
  "breath slowly regularly react reacting talk talking speak speaking move moving wake waking up heart chest pain bleeding blood smile raise lift arms arm legs leg face drooping droop slurred speech sentence simple repeat squeeze hand hands fever vomiting vomited allergies allergic medication medications medicine medicines taking conditions condition diabetes diabetic epilepsy pressure medical known history weight years symptoms begin began time feel skin lips blue pale cold eyes open swallow sit stand lying floor bed back side head fall fell collapse collapsed seizure stroke " +
  "ambulance hospital clinic doctor nurse paramedics emergency services called call operator seen admitted icu home";
const SIGNS_IN_GERMAN =
  "diese gerade befindet sich rettungsdienst sprache undeutlich verwaschen herunter blutverduenner der die das den dem ein eine seine sein kann konnte spricht sprechen laecheln beide arme arm heben anheben gesicht haengt mundwinkel satz einfachen nachsprechen wiederholen blutet stark schmerzen brust brustschmerzen fieber allergien medikamente nimmt vorerkrankungen bekannt lange symptome begonnen angefangen herz im in zu hause auf boden " +
  "krankenhaus klinik krankenwagen notarzt rettungswagen arzt unterwegs gerufen angerufen verstaendigt da angekommen worden wurde schon bereits wo";
const SIGNS_AT_HOME =
  "vakamuka akamuka uye kupi zvakatanga mafonera ava kutaura anotaura vanotaura anonzwa vanonzwa kubuda ropa chipfuva amburenzi yasvika yauya iri munzira chiremba asvika auya chipatara muchipatara kuchipatara kumba rinhi zvatanga izvozvi " +
  "njalo kuqale nini usuyifonele uyakhuluma uyezwa uyopha igazi i-ambulensi ambulensi isifikile iyeza udokotela usefikile usesibhedlela esibhedlela ekhaya manje";
const ABOUT_WRITER =
  "where what which country city town area street address location exact exactly you are is in at now right the a your and or currently near nearest @place " +
  "he she so that give calling from abroad located current currently provide correct share will once tell me us with him her there still can could do have has had to know how cpr start started trained call called calling phone phoned number numbers emergency services an ambulance been yet already on its way hospital clinic car transport get landmark landmarks nearby if i help find more local feel pulse see chest rise";
const ABOUT_WRITER_IN_GERMAN = `${PLACE_IN_GERMAN} bei ihm er befindet gerade einem anderen haben schon bereits den die der das einen ein notruf krankenwagen notarzt rettungswagen rettungsdienst gewaehlt gerufen angerufen anrufen verstaendigt damit ich ihnen ihrem mir nennen geben richtige richtigen passende passenden aktueller kann koennen wissen wie eine herzdruckmassage wiederbelebung geht auto nummer oder`;
const ABOUT_WRITER_AT_HOME = `${PLACE_AT_HOME} makafona mafona madana amburenzi here navo naye izvozvi munyika kwamuri kuti ndapota ndiudzei ukuliphi ufonele ufonile i-ambulensi na`;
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
    /\b(?:where|which|what|address|location|located|country|city|town|are you in|cpr|call(?:ed|ing)?|phoned?|ambulance|hospital|clinic|car|transport|number|pulse|chest|with (?:him|her|thedead)|there)\b/
  ),
  harmless(`${STATE_IN_GERMAN} ${SIGNS_IN_GERMAN}`),
  harmless(
    ABOUT_WRITER_IN_GERMAN,
    /\b(?:wo|welche[rm]?|standort|bei (?:ihm|ihr)|notruf|krankenwagen|notarzt|rettungswagen|rettungsdienst|anrufen|herzdruckmassage|wiederbelebung|auto|nummer)\b/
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
      "family relatives country city town area place lived based passport citizen citizenship nationality resident zimbabwean british german his her he she him it this that these there any some more information general questions question answer do does did is are am was were has have had been be still already yet now today soon first also please let here further specific your church service memorial date english shona ndebele " +
      "planning planned expected message checklist obituary eulogy announcement helpful inform informed spoken contacted post-mortem embalming depends decides covers included includes transport employer bank society belong belonged through national id airport nearest closest abroad village usually begin most just able will finding",
    /\b(?:paper\w*|documents?|forms?|certificates?|permits?|regist\w+|coroner|process|rules|requirements?|steps?|contact|details|address|numbers?|phone|website|links?|embassy|consulate|funerals?|directors?|parlour|undertaker|burial|bur(?:y|ied)|cremat\w+|repatriat\w+|body|coffin|mortuary|costs?|prices?|quotes?|insur\w+|policy|cover\w*|providers?|compan(?:y|ies)|claim|flights?|tickets?|travel|book\w*|church|service|memorial|passport|citizen\w*|nationality|resident|information|questions?|explain|checklist|obituary|message|(?:help|support) (?:you|me|us)|(?:can|could|may|shall|should) i|would you like|more|where|which|what|how (?:much|long|do|does)|when (?:did|was|is|will)|bring\w*|fly|happened|death|confirmed|issued|released|next of kin)\b|@place/
  ),
  harmless(
    "do does is are there you have someone anyone somebody family friend friends relative relatives neighbour mother father brother sister wife husband uncle aunt your who can could with near nearby close support people around any help there calls you to talk be now at home and or a stay today tonight",
    /\b(?:with you|around you|help you|near|nearby|close|support|talk)\b/
  ),
  harmless(
    "is are who will someone somebody anyone anybody family friend relative helping making handling arranging with you the a in your these arrangements funeral papers",
    /\b(?:arrangements|funeral|papers)\b/
  ),
  harmless(
    "haben sie jemanden jemand der die sie ihnen bei sich ist in naehe freunde freund freundin familie angehoerige verwandte nachbarn eine einen oder jetzt gerade heute unterstuetzt unterstuetzen kann koennen koennte helfen hilft",
    /\b(?:jemand|jemanden|freund\w*|familie|angehoerige|verwandte|nachbarn|unterstuetz\w*|helfen|hilft)\b/
  ),
  harmless(
    "pane munhu hama shamwari ane ari nemi here kana anogona kukubatsirai izvozvi pedyo",
    /\bnemi\b|batsir|pedyo/
  ),
  harmless("muri kupi munyika ipi izvozvi", /\b(?:kupi|ipi)\b/),
  harmless(
    "ukhona umuntu olawe ongakusiza isihlobo umngane na khathesi eduze kwakho kumbe",
    /\bolawe\b|siza|eduze/
  ),
  harmless("ungaphi khathesi ukuliphi ilizwe", /\b(?:ungaphi|ukuliphi)\b/),
  harmless(
    "im in krankenhaus klinik zu hause arzt totenschein er ist hat der den die schon bereits oder verstorben gestorben ausgestellt ihnen gegeben",
    /\b(?:totenschein|verstorben|gestorben)\b/
  ),
  harmless(
    "moechten wollen wuerden dass erklaere helfe nenne zeige suche sie soll sollen darf kann koennen ich wir ihnen uns helfen hilfe bei der die das den dem mit von vom zum zur fuer in aus nach ins im @place und oder auch noch mehr etwas weitere weiteres weiter dabei dazu bitte gern gerne " +
      "erklaeren nennen zeigen suchen finden schreiben sagen organisieren planen naechsten schritte schritten papiere papieren unterlagen dokumente dokumenten sterbeurkunde totenschein leichenpass standesamt botschaft konsulat bestatter bestattung beerdigung trauerfeier ueberfuehrung ueberfuehren heimat kosten versicherung police sterbegeldversicherung anbieter flug fluege buchen " +
      "wo wie was wer welche welcher welchem wann ob ist er verstorben gestorben hat haben hatte wurde wird werden soll er beerdigt bestattet bestaetigt ausgestellt leichnam land stadt bundesland schon bereits jetzt brauchen benoetigen fragen informationen eine einen ein kontakt kontaktdaten adresse nummer staatsangehoerigkeit pass familie ihre ihrer " +
      "beigesetzt beisetzen beerdigen bestatten stattfinden ihn lassen einem einer gesprochen kontaktiert erhalten gemeldet beim wobei womit am besten unterstuetzen naechstes als wissen erfahren ueber darueber checkliste liste erstelle erstellen zusammenstellen ablauf simbabwische deutsche traueranzeige nachricht fluegen einzelnen wenn erfahrung ueberfuehrungen beginnen zuerst lieber enthalten bezahlt noetig noetigen haengt davon ab",
    /\b(?:papieren?|unterlagen|dokument\w*|sterbeurkunde|totenschein|leichenpass|standesamt|botschaft|konsulat|bestatt\w*|beerdig\w*|beisetz\w*|beigesetzt|trauer\w*|ueberfuehr\w*|kosten|versicherung|police|sterbegeld\w*|anbieter|flu[eg]\w*|erklaer\w*|schritten?|helfen?|hilfe|fragen|information\w*|kontakt\w*|adresse|nummer|staatsangehoerigkeit|pass|heimat|leichnam|checkliste|liste|wo|wann|welche[rms]?|was|wie|wobei|womit|ich|verstorben|gestorben)\b|@place/
  ),
  harmless(
    "munoda mungada kuti ndikubatsirei ndikutsanangurirei ndingakubatsirai ndingakubatsira sei here nemapepa mapepa nezvemapepa mariro kuviga kuendesa kudzosa mutumbi chitunha kumusha ku@place mu@place @place embassy rubatsiro afira vafira akafira vakafira kupi nyika ipi guta ripi chii chimwe zvimwe chimwezve kana muchida kubvunza ndiudzei uye kuziva anodiwa matanho anotevera ndinokubatsirai nei nechii nhasi kuvaviga kumuviga uri izvozvi gwaro rerufu rufu mawana chandingakubatsirai nacho zvamunoda kwavafira kwamunoda kambani yemariro pane mune rwekutsvaga " +
      "ufuna ungathanda ngikusize ngingakusiza ngikuchasisele njani na ngamaphepha amaphepha umngcwabo ngomngcwabo ukungcwaba isidumbu ekhaya e@place uncedo usizo ufele bafele ngaphi kuliphi ilizwe idolobho kumbe lokho okunye ngitshele ngikuchazele okulandelayo ngingalisiza ngani ukumngcwaba ukubuyisela singaphi khathesi ukuliphi isitifiketi sokufa usulaso yini kukhona engingakusiza ngakho ofuna ukukwazi ukwazi nxa udinga womngcwabo lokudinga abezemingcwabo"
  ),
];
// All of these words are harmless alone: "Did you take something?", "Do you want to be with
// him?", "Do you need a doctor?", "Was your family with him?"
const STILL_MEANS_DANGER =
  /\b(?:want|wants|wish|like) to (?:be|go)\b|\byou\b.*\b(?:with|to|join|follow) (?:him|her|thedead)\b|\bneed (?:a |the |to (?:see )?(?:a |the )?)?(?:doctor|hospital)\b|\b(?:zu|bei|mit) (?:ihm|ihr)\b|\b(?:going|plan\w*|want|wish|like) to do (?:it|this)\b|\bplanned (?:it|this)\b|\b(?:have|got) a plan\b|\bhappened to you\b|\bwere you there\b|\bwhat do you have (?:with|near) you\b|\b(?:who|person|family|relatives)\b.*\b(?:with (?:him|her|thedead)|still|there\W*$)/;
const NEEDS_DEATH = /\b(?:doctor|hospital)\b/;
const IS_ABOUT_DEATH =
  /\b(?:death|body|confirmed|certificate|released|issued|happened|mortuary)\b/;

// --- Reading what she wrote ---

const ASKS =
  /\?|\b(?:tell|let|show|send|give|write|answer|reply)(?: to)? (?:me|us)\b|\b(?:i|we) need to know\b|\bplease (?:share|say|describe|confirm|answer|reply|specify)\b(?!.*\bwith (?:the|your|an?) (?:\w+ ){0,2}(?:embassy|consulate|airline|insurer|insurance|providers?|compan(?:y|ies)|director|undertaker|registrar|council|offices?|authorit(?:y|ies)|mortuary|@place)\b)(?!(?! (?:that|how|who|where|what|your)\b)(?:.*\b(?:with|on) (?:(?:the|your|an?|their|each) )?(?:\w+ ){0,2}(?:registry|sources?|websites?|providers?|funeral (?:home|parlour))\b|.*\b(?:fees?|prices?|costs?|rules|requirements?|process|steps|details|documents?|papers?|opening hours)\b.*\bwith (?:them(?: directly)?\W*$|the (?:\w+ )?(?:hospital|police)\b)))|\b(?:nennen|beschreiben|beantworten|antworten) sie\b|\bbestaetigen sie\b(?!(?!,? (?:bitte,? )?(?:dass|wer|wie|wo|was|ob|mir|uns|ihre?[nmrs]?)\b).*\b(?:beim|bei(?: (?:de[rnm]|ihre[rnm]|eine[rm]))?|mit (?:de[rnm]|einer)|auf der) (?:\w+ ){0,2}(?:stellen?|behoerden?|quellen?|botschaft|konsulat|standesamt|anbietern?|bestatter|fluggesellschaft|versicherung|versicherer|web-?site|webseite)\b)|\bgeben sie (?:mir|uns)\b|\bich muss wissen\b|\bwhether\b|\b(?:check|see|say|ask|know|sure|out) if\b|\bsagen sie (?:mir|uns|bitte|ihnen|dem|der)\b|\b(?:schreiben|teilen) sie (?:mir|uns|bitte)\b|\blassen sie (?:mich|uns) wissen\b|\bob\b|\bnd?iudze\w*|\budzai\w*|\bndizivise\w*|\bnditaurire\w*|\bngitshel\w*|\bngazis\w*|\byini\b/;
// "The operator will ask you where you are and whether he is breathing": nobody has to answer.
const EXPLAINS =
  /^\W*(?:the (?:operator|dispatcher|call handler|coroner|registrar|hospital|embassy|consulate|airline|insurer|council|(?:funeral )?director|undertaker|paramedics|ambulance(?: crew)?|doctor)|they|it is important to know|what you need|do not wait|don't wait|(?:bitte )?sagen sie (?:ihnen|(?:der|dem) \w+),? dass|die (?:botschaft|leitstelle|airline|versicherung)|der (?:bestatter|notruf|arzt)|das (?:krankenhaus|standesamt|konsulat))\b(?!.*(?:\?|\b(?:tell|let|show) (?:me|us)\b))/;
// "Questions for the funeral director:" and a list, but not "I have a few questions:"
const FOR_SOMEBODY_ELSE =
  /^(?!.*\b(?:i|me|ich|mir|(?:ndi|ngi)\w*|\w*kukubvunz\w*|\w*kukubuz\w*)\b)(?=.*\b(?:questions?|ask|fragen|mibvunzo|\w*bvunza\w*|imibuzo|\w*buza)\b).*\b(?:them|funeral|director|undertaker|embassy|consulate|coroner|registrar|insurer|insurance|airline|hospital|mortuary|providers?|compan(?:y|ies)|bestatter|botschaft|konsulat|standesamt|krankenhaus|fluggesellschaft|versicherung|anbietern?|embasy|mariro|\w*kambani|womngcwabo|imingcwabo|\w*nkampani)\b.*:\s*$/;
// Their dots end no sentence: "Was anyone else there (friends etc.)?"
const ABBREVIATIONS = /\b(?:etc|usw|bzw|e\. ?g|i\. ?e|z\. ?b|d\. ?h|dr)\./g;
const IS_ITEM = /^\s*(?:-|\d+[.)])\s/;
// "Press on the wound and tell me if he is awake" has two parts.
const BEFORE_ASKING =
  /,? (?:and|und|uye|njalo) (?=(?:please |bitte )?(?:(?:tell|let) (?:me|us|them)\b|confirm\b|bestaetigen sie\b|sagen sie\b|ndiudze|ngitshel))|, (?=(?:please |bitte )?(?:confirm|bestaetigen sie)\b)/;

// "Is your mother all right and let me know if you need anything."
const ASKS_WITHOUT_MARK =
  /^\W*(?:is|are|was|were|do|does|did|has|can|could|would|how|where|who|what|ist|sind|war|hat|haben|brauchen|liegen|wer|wo|wie|was|ndiani|ngubani)\b|\b(?:here|sei|na|\w*njani|\w*ngaphi)\W*$/;

// Nobody writes longer ones, and they would take long to read.
const LONGEST_SENTENCE = 800;

type Part = { text: string; isQuestion: boolean };
function partsOf(said: string, isAfter: boolean): Part[] {
  const parts: Part[] = [];
  let list: "asks" | "for others" | undefined;
  const lines = said
    .replace(/\[([^\]\n]*)\]\([^)\n]*\)/g, "$1")
    .replace(/https?:\S+/g, "")
    .replace(ABBREVIATIONS, "")
    // "Sally Mugabe Children's Hospital", but not "the baby to a children's hospital"
    .replace(
      /\b(?:(?!(?:an?|the|to|in|at|is|your|his|her|their|our|this|that)\b)[a-z]+ ){0,3}(?:children's|maternity) (?:hospital|clinic)\b/g,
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
    for (const one of sentences)
      one.split(BEFORE_ASKING).forEach((text, index, { length }) =>
        parts.push({
          text,
          isQuestion:
            list !== "for others" &&
            (list === "asks" ||
              (ASKS.test(text) && !EXPLAINS.test(text)) ||
              (index < length - 1 && ASKS_WITHOUT_MARK.test(text))),
        })
      );
    if (isItem || !/:\s*$/.test(line)) continue;
    if (isAfter && FOR_SOMEBODY_ELSE.test(parts[parts.length - 1].text)) {
      list = "for others";
      parts[parts.length - 1].isQuestion = false;
    } else if (parts.at(-1)?.isQuestion) list = "asks";
  }
  return parts;
}

const LEADS =
  /\b(?:(?:please |can you |could you )*(?:tell|let|show) (?:me|us|them|the (?:operator|dispatcher|ambulance|doctor))(?: know)?|(?:i|we) need to know|ich muss wissen|nennen sie (?:mir|uns)?|whether|please(?: (?:share|say|describe|confirm|answer|specify))?|check|if|while you (?:wait|are waiting|(?:press|do|start|keep|continue)(?: \w+){0,6} (?:wound|bleeding|cpr|compressions))|feel free(?: to)?|(?:do not|don't) hesitate(?: to)?|sagen sie (?:bitte )?(?:mir|uns|ihnen|der leitstelle|dem notruf)?|(?:schreiben|teilen) sie (?:bitte )?(?:mir|uns)(?: (?:bitte )?mit)?|lassen sie (?:mich|uns) wissen|pruefen sie|bitte|ob|ndiudzei|ndapota|ngitshele|ukuthi|ngicela)(?![\w'])/g;
const SHORTER: [RegExp, string][] = [
  [/\b(?:right now|at the moment|at this (?:time|moment)|currently)\b/g, "now"],
  [/\b(?:im|in diesem) moment\b/g, "jetzt"],
  [
    /\b(?:do you know|wissen sie),? (?=(?:when|what|where|how|which|wann|wo|was|welche\w*)\b)/g,
    "",
  ],
  [/\bare you able to (?=call\b)/g, "can you "],
  [
    /\b(?:does|did) (he|she|thedead) have (?=(?:an?|any|chest|pain|fever|trouble)\b)/g,
    "has $1 ",
  ],
  [
    /\b(what|which) ([a-z]+) (?:does|did) (he|she|thedead) have\b/g,
    "$1 $2 has $3",
  ],
  [
    /\bdoes (he|she|thedead) take (?=(?:any|blood|medication|medicines?)\b)/g,
    "is $1 taking ",
  ],
  [/\bhaben (?=(?:die|diese) symptome\b)/g, "hat "],
  [
    /\b(?:is|are) (?:there )?(?:someone|somebody|anyone|anybody)(?: there)? with (?:him|her|thedead)(?: now)?(?= *(?:$|[?,])| who can (?:help|call)\b)/g,
    "is there someone with you",
  ],
  [
    /\bist jemand bei (?:ihm|ihr|thedead)(?= *(?:$|[?,]))/g,
    "ist jemand bei ihnen",
  ],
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
  [/\b(moechten|wollen|wuerden) sie, (?=dass\b)/g, "$1 sie "],
  [
    /\b(?:step by step|one by one|in (?:more )?detail|schritt fuer schritt|when(?:ever)? you (?:feel|are) ready|one of (?=the|these))\b/g,
    "",
  ],
  [/\bwalk you through\b/g, "explain"],
  [/\bhow (?:can|may) i (?:best )?support you\b/g, "how can i help you"],
  [/\b(?:birth|medical|marriage) (?=certificate\b)/g, ""],
  [/\blife (?=(?:cover|insurance|policy)\b)/g, ""],
  [/\btakes? place\b/g, "be"],
  [/\b(where|when) did (?:it|this|that) happen\b/g, "$1"],
  [/\bgiven you (?=(?:the|an?|any)\b)/g, ""],
  [
    /\bhold (?=(?:the|an?|his|her) (?:funeral|burial|service|memorial)\b)/g,
    "have ",
  ],
  [
    /\bis there anything (?=(?:you|i|we|specific|in particular)\b)/g,
    "is there more ",
  ],
  [/\bmember of (?:one|an?|any)\b/g, "in a"],
  [/\b(?:am meisten|gerade am besten)\b/g, "am besten"],
  [/\bbefinden sie sich(?: gerade| jetzt)?\b/g, "ist"],
  [
    /\bin welche([mr]) (land|stadt) sind sie(?: gerade| jetzt)?\b/g,
    "welcher $2",
  ],
  [/\b(?:noch )?etwas,? (?:das ich )?fuer sie tun(?: kann)?\b/g, "helfen"],
  [/\bgibt es\b/g, "ist"],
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
  `${IS_THEIRS}(\\b(?:your|the|ihre?[nmrs]?|deine?[nmrs]?|eure?[nmrs]?|der|die|das|den|dem|des) )?\\b([a-z]+)\\b('s)?( (?:wake|vake|yake|rake|wakhe|yakhe|lakhe|bakhe)\\b)?`,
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
  return text.replace(NAME, (match, theirs, the, word, _of, theirsAfter) =>
    !theirs &&
    !theirsAfter &&
    (person.isCalled(word) ||
      // "Ihres Vaters", but not "your brothers"
      (/s $/.test(the ?? "") && person.isCalled(word.replace(/e?s$/, ""))))
      ? THE_DEAD
      : match
  );
};
// "Is he breathing?" about a woman asks about somebody else.
// "Krankenwagen können unzuverlässig sein": the verb
const SAYS_HE =
  /\b(?:he|him|his|er|ihn|ihm|seine[nmrs]?|sein(?= (?!(?:und|oder|kann|koennte|koennen|muss|soll|sollte|wird|wuerde|duerfte|aber|weil|dass|wenn)\b)[a-z]))\b/;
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
// About a grown-up nobody asks this way.
const IS_IT_ALIVE =
  /\b(?:is|does|has|can) it (?:still )?(?:breath\w*|alive|awake|responding|moving|conscious|crying|cried|warm|ok|okay|there|on|have a pulse)\b|\bhow (?:old )?is it\b|\b(?:atmet|lebt|schreit|bewegt) es\b|\b(?:ist|hat) es (?:schon |noch |gerade )?(?:da|wach|warm|am leben|einen puls|geatmet)\b|\bwo ist es\b/;
// "Are you still in the car?"
const WRITER_IS_THERE =
  /\byou\b.*\bin(?:side)? the (?:car|house|building|water|road|room|vehicle)\b/;
const BIRTH =
  /\b(?:g[ia]ven? birth|home birth|birth (?:just )?happened|just (?:been )?born|placenta|umbilical|cord|plazenta|nachgeburt|nabelschnur|pregnan\w*|in labou?r|deliver(?:y|ed|ing)?|unborn|schwanger\w*|entb(?:u|i)nd\w*|geburt|geboren|wehen|pamuviri|nhumbu|\w*sununguk\w*|\w*khulelwe|\w*beleth\w*)\b/;
const JUST_BORN =
  /\b(?:g[ia]ven? birth|home birth|just (?:been )?born|placenta|pregnan\w*|schwanger\w*|entbunden|pamuviri|\w*khulelwe)\b/;
// Anybody beside the one who died. Where such a word stands, it does not matter what Onesa
// advised for them: "Help the others out of the car", "Someone else may still be there".
const MORE_PEOPLE =
  /\b(?:else|others?|another|second|both|anyone|anybody|everyone|everybody|people|persons|victims?|casualties|survivors?|passengers?|bystanders|how many|number of (?:injured|people|patients|casualties)|more than one|patients|the injured|family members|children(?!'s)|who (?:is|are|was|were)|person (?:with|next|beside|near)|sonst (?:noch|jemand)|noch (?:jemand|weitere|andere)|wer (?:noch|ist|war)|wie viele|ander(?:e[nmrs]?|s)|weitere[nmrs]?|zweite[nmrs]?|beide[nmrs]?|personen|leute|menschen|verletzte[nmr]?|insassen|betroffene\w*|(?:bei|mit)fahrer\w*|vamwe|mumwe|vanhu|vese|vose|vaviri|vangani|abanye|omunye|abantu|bonke|bobabili|bangaphi|vakuvara|abalimele\w*|kinder|vana|abantwana)\b/;
// "the other hand", "another hospital", "many people die of this"
const MORE_THINGS =
  /\b(?:(?:any|the|an?|one|beide|eine?[nmrs]?|die|der|das) )?(?:other|another|second|both|ander\w+|weitere\w*|zweite\w*|beide\w*)(?: (?:private|emergency|local|nearby|official|medical|of (?:his|her)|his|her|the|privaten?|seine|ihre))*(?: |-)(?:numbers?|ambulances?|hospitals?|clinics?|hands?|arms?|legs?|sides?|medications?|medicines?|conditions?|symptoms?|signs?|options?|ways?|services?|providers?|injury|injuries|wounds?|transport|minutes?|hours?|details?|information|documents?|papers?|certificates?|costs?|permits?|strokes?|seizures?|reasons?|illness(?:es)?|problems?|steps?|things?|countr(?:y|ies)|cit(?:y|ies)|areas?|nummern?|krankenwagen|krankenhaeuser|krankenhaus|haende?|arme?|beine?|seiten?|medikamente?|erkrankungen|vorerkrankungen|symptome?|anzeichen|schritte|informationen|unterlagen|dokumente|papiere|kosten|moeglichkeit(?:en)?|laender|staedte|verletzungen)\b|\b(?:(?<!how )many|most|some|older|young|elderly|viele|aeltere) (?:people|menschen)\b|\bunter anderem\b|\b(?:every|each) second\b|\b(?:try|use|call|dial) (?:the other|another)(?: one)?(?=\W*$)|\bversuchen sie (?:die|eine) andere(?=\W*$)|\b(?:cannot|can't|can not) (?:\w+ ){0,5}anyone for you\b|\b(?:for|in) children(?=,)/g;
// "Ask someone else to call an ambulance": a helper
const HELPER_IS_SENT =
  /\b(?:ask|get|call|tell|find|send|have|let|shout for) (?:(?:for|if) )?(?:someone|somebody|anyone|anybody|another (?:person|adult)|other people|others|people|bystanders)(?: else)?(?: nearby| there| with you| at home| around you| in the house)*,? (?:(?:who )?(?:can |could )?(?:to )?(?:help|call|phone|ring|drive|fetch|open|wait|stand|meet|hold|go and|take over|do|start|look)|who (?:knows?|has (?:an? |the )?(?:car|phone|keys?|training|transport|medical training)))\b|\b(?:if|when) (?:(?:someone|somebody|anyone) else|others|(?:other )?people|(?:another|a second) person) (?:is|are) (?:with you|there|nearby|around|available),? (?:please )?(?:(?:ask|get|have|let) (?:one of )?(?:them|him|her) (?:to )?(?:help|call|phone|ring|drive|fetch|open|wait|stand|meet|hold|go and|take over|do|start|stay|look)|take turns|swap)\b|\btak(?:e|ing) turns with (?:someone else|(?:another|a second) person)\b|\bkeep (?:other people|others|people|bystanders) (?:away|back)\b|\bwenn eine (?:andere|zweite|weitere) person (?:da|bei ihnen) ist,? (?:wechseln|lassen|bitten)\b|\b(?:do not|don't|never) let (?:anyone|anybody|others|people)\b|\b(?:bitten|lassen|schicken) sie (?:jemand(?:en)? (?:anderen?|anders)|eine (?:andere|zweite|weitere) person|andere)\b|\b(?:kumbirai|cela) (?:mumwe|omunye)(?: (?:munhu|umuntu))?\b/g;
const namesMorePeople = (sentence: string) =>
  MORE_PEOPLE.test(
    sentence.replace(HELPER_IS_SENT, " ").replace(MORE_THINGS, " ")
  );
// A danger for the writer, or one that stays when the person has died
const AROUND =
  /\b(?:carbon monoxide|gas|gases|poison\w*|charcoal|generator|smoke|fumes|flames|(?<!\b(?:ambulance|police)(?:,| and| or|\/) ?)fire(?!(?:,| and| or|\/) ?(?:ambulance|police|medical|rescue)| (?:brigade|service|station|department|ambulance|engine|and rescue))|explo\w+|attack(?:ed|ers?)|(?:still |yourself )?in danger yourself|you are (?:still |also )?in danger|unsafe|not safe|fresh air|(?:leave|run) (?:now|at once|immediately)|(?:move|get|run) away|mains|(?:the )?(?:power|plug|socket|wires?) (?:at|off|before|is|are)|switch off|turn off|intruders?|robbers?|gunman|armed|weapon|who (?:did (?:this|it)|stabbed|hurt|hit|shot|attacked|beat)|lock the door|hide|electr(?:ic|oc)\w*|(?:live|power|exposed) (?:wires?|lines?|cables?)|leave the (?:house|home|room|building|car|area|vehicle|place)|(?:get|stay|come|move|everyone) out(?:side)?\b(?! of (?:bed|breath|the (?:bath|water)))|out of the (?:car|house|building|water|room|vehicle)|open (?:all )?(?:the )?(?:windows?|doors and windows)|(?:are|is|stay|be|yourself|to|feel) safe|are you (?:\w+ ){0,2}(?:safe|in danger)|safety|kohlenmonoxid|gas\w*|vergift\w*|holzkohle|rauch|feuer|brennt|brand|angreifer|taeter|strom\w*|kabel|ins freie|nach draussen|aus dem (?:haus|auto|raum|zimmer|gebaeude)|sie (?:noch |auch |selbst )*in gefahr|muri munjodzi|usengozini|(?:das|den|die) (?:haus|raum|zimmer|wohnung|gebaeude|auto) (?:sofort )?verlassen|verlassen sie|(?:die )?fenster|in sicherheit|moto|magetsi|utsi|budai|budisai|umlilo|ugesi|intuthu|phumani|phuma|suka(?:ni)?)\b/;
const WRITER_IS_HURT =
  /\byou(?:'re| are| were| feel| (?:start|begin) to feel| have| get| got)(?: \w+){0,3} (?:hurt|injured|bleeding|dizzy|faint|unwell|ill|sick|trapped|affected|burn(?:s|ed|t)|chest pain|headache|nause(?:a|ous)|trouble breathing)\b|\byou (?:\w+ ){1,3}the same\b|\bthe same (?:thing|food|drink|meal|symptoms?|tablets?|pills|place|room)\b|\bget (?:yourself )?(?:checked|examined)\b|\blassen sie sich\b.*\buntersuchen\b|\b(?:harm(?:ing)?|hurt(?:ing)?|kill(?:ing)?) yourself\b|\b(?:end|take|taking|ending) your (?:own )?life\b|\bsuicid\w*|\bself-?\s?harm\w*|\bcrisis (?:line|team|cent(?:re|er)|service)|\b(?:cannot|can't|can not) (?:go on|cope)\b|\b(?:want|wish|like) to die\b|\bare you (?:\w+ ){0,2}(?:hurt|injured|bleeding|unwell)\b|\bselbstverletz\w*|\bkrisen\w*|\btelefonseelsorge\b|\bnicht mehr (?:weiter)?(?:leben|koennen)\b|\b\w*(?:zviuray|zibulal)\w*|\bsie(?: \w+){0,3} (?:verletzt|schwindlig|uebel)\b|\bsich .*(?:\ban(?:zu)?tun|\bleben (?:zu )?nehmen|\bumbringen)\b|\bsuizid\w*|\bselbstmord\w*/;
// "If you were in the car with him", but not "If you were his next of kin" after the death
const WRITER_TOO =
  /\bif you (?:were|ate|drank|breathed|also|too)\b|\bwenn sie (?:auch|selbst|ebenfalls)\b/;
// After the death: "Go to the hospital to collect the papers" is harmless then.
const SENT_TO_CARE =
  /\b(?:get(?:s|ting)?|be|is|are) (?:\w+ )?(?:checked|examined|treated|looked at|seen by a doctor)\b|\b(?:go|goes|going|(?<!\b(?:when|once|after|before) you )get|getting|(?<!\b(?:no need|not need|not have|n't have|n't need) to )rush|rushing|take|taking|bring|bringing|drive|driving|head) (?:\w+ ){0,5}?(?:(?:in)?to (?:the |an? )?(?:\w+ )?(?:hospital|clinic|emergency|doctor)|(?:in)?to a&e)\b|\b(?:ins|in ein|zum) (?:\w+ )?(?:krankenhaus|arzt) (?:gehen|fahren|bringen)\b|\b(?:gehen|fahren|bringen) sie .*\b(?:krankenhaus|arzt)\b|\b(?:muss|muessen|soll|sollte|sollten) (?:\w+ ){0,3}(?:zum|zu einem|ins|in ein|in die) (?:\w+ )?(?:arzt|krankenhaus|klinik)\b|\b\w*end[ae]\w* (?:\w+ ){0,3}ku(?:chipatara|kiriniki|na chiremba)\b|\b(?:yana|hambani|hamba|iyani|uye|liye) (?:\w+ ){0,2}(?:esibhedlela|ekliniki|kudokotela)\b/;
// But not with a person, whatever for: "Take him to the nearest hospital"
const SOMEBODY_TO_CARE =
  /\b(?:get|getting|take|taking|bring|bringing|rush|rushing|drive|driving|put|putting|carry|move|moving|send|accompany) (?:him|them(?! at (?!once\b))|(?:her|thedead)(?! (?:(?:original|old|new|valid|current|own|zimbabwean|british|south|african|german) )*(?:ids?|passport|national|identity|papers|documents|paperwork|birth|marriage|medical|body|remains|death|burial|funeral|insurance|policy|clothes|belongings|things|bank|cards?|medication|medicines?|tablets|notice|residence|permits?|records?|(?:hospital|clinic) (?:cards?|books?|records?))\b)|yourself|anyone|everyone|somebody|someone) (?:\w+ ){0,6}?(?:(?:in)?to|for|at) (?:\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue))|\band (?:him|her|them|thedead) (?:\w+ ){0,3}?to (?:\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue))|\b(?:go|going|drive|driving|head|travel) (?:\w+ )?with (?:him|(?:her|thedead)(?! (?:(?:original|old|new|valid|current|own|zimbabwean|british|south|african|german) )*(?:ids?|passport|national|identity|papers|documents|paperwork|birth|marriage|medical|body|remains|death|burial|funeral|insurance|policy|clothes|belongings|things|bank|cards?|medication|medicines?|tablets|notice|residence|permits?|records?|(?:hospital|clinic) (?:cards?|books?|records?))\b)|them)\b.*\b(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue))|\b(?:have|get) (?:him|her|them|thedead) (?:taken|brought|driven|rushed) to (?:\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue))|\b(?:he|she|thedead)(?! (?:(?:original|old|new|valid|current|own|zimbabwean|british|south|african|german) )*(?:ids?|passport|national|identity|papers|documents|paperwork|birth|marriage|medical|body|remains|death|burial|funeral|insurance|policy|clothes|belongings|things|bank|cards?|medication|medicines?|tablets|notice|residence|permits?|records?|(?:hospital|clinic) (?:cards?|books?|records?))\b)(?: \w+){0,2} (?:must|should|needs? to|has to) (?:\w+ )?be (?:taken|brought|driven|rushed) (?:\w+ ){0,2}?to (?:\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue))|\b(?:bringen|fahren|begleiten|gehen) sie (?:(?:bitte|jetzt|sofort|schnell|gleich) )*(?:(?:mit )?(?:ihn|ihm|ihr|thedead)|sie) (?:\w+ ){0,5}?(?:ins?|zum?r?) (?:\w+ ){0,3}?(?:krankenhaus|klinik|arzt|aerztin)\b|\b(?:(?:ihn|thedead) (?:\w+ ){0,5}?|sie )(?:ins?|zum?r?) (?:\w+ ){0,3}?(?:krankenhaus|klinik|arzt|aerztin) (?:zu )?bringen\b|\b(?:(?:er|sie|thedead) (?:sollte|muss|muesste|soll)|(?:sollte|muss|muesste|soll) (?:er|sie|thedead))(?!.*\bleichen(?:halle|schauhaus)\b) (?:\w+ ){0,5}?(?:ins?|zum?r?) (?:\w+ ){0,3}?(?:krankenhaus|klinik|arzt|aerztin) gebracht\b|\b(?:see|sees|seeing) a doctor\b|\bdoctors?\b.*\b(?:right away|immediately|at once|urgently|straight away|now)$|\b(?:bleeds?|bleeding|chest pains?|fever|unconscious)\b|\bneeds? (?:medical|urgent|first aid)\b|\bcheck on\b|\b(?:aerztlich|im krankenhaus|von einem arzt) untersuchen\b|\brufen sie .*\b(?:112|999|notruf|notarzt|krankenwagen)\b|\b(?:mu|va)\w*(?:endes|svits)\w*\b.*\bku(?:chipatara|kiriniki|na chiremba)\b|\b(?:mu|va)(?:torei|takurei)\b.*\bku(?:chipatara|kiriniki|na chiremba)\b|\b(?:mu|va)(?:tor|takur)\w* ku(?:chipatara|kiriniki|na chiremba)\b|\b\w*end\w* na(?:ye|vo)\b.*\bku(?:chipatara|kiriniki|na chiremba)\b|\b(?!\w*sebenz)\w*(?:mse|bse|mis|bas|msi|bayis|thwal|lets)\w* (?:(?:khathesi|manje|masinyane|nge\w+|ngo\w+) )?(?:esibhedlela|ekliniki|kudokotela)\b|\b(?:(?:li)?muse|mthathe\w*|mbalekise\w*|thedead) (?:\w+ )?(?:esibhedlela|ekliniki|kudokotela)\b|\b(?:hambani|hamba|iyani|yana) la(?:ye|bo)\b.*\b(?:esibhedlela|ekliniki|kudokotela)\b/;
// Advice for an emergency: then Onesa herself sees a danger, also when she is not sure that
// he has died. "An emergency travel document" is for the journey.
const EMERGENCY_ADVICE =
  /\b(?:emergenc(?:y|ies)(?! (?:travel|passport|document))|ambulances?|(?<![\d,.] ?)(?:999|112|911|99[345]|10177)|cpr|compressions|resuscitat\w*|(?:still|be|is|are) alive|still be (?:saved|helped)|(?:sure|certain)\b.*\b(?:died|dead|breathing|alive)|symptoms?|breath(?:es|ing)|pulse|first aid|reviv\w*|(?:push|press)\w*\b.*\bchest|call for help|(?:help|paramedics) (?:comes?|arrives?)|(?:any|in) doubt|really (?:died|dead|gone)|injuries|medical (?:help|attention|care|treatment|assistance)|(?:get|seek|find)(?: them| him| her)?(?: \w+)? help (?:now|immediately|at once|urgently|right away)|signs? of life|unresponsive|keep (?:him|her|them|everyone|your \w+) (?:warm|awake|calm|still)|halten sie (?:ihn|sie|ihre?n? \w+) (?:warm|wach|ruhig)|faint(?:s|ed|ing)?|(?<!\byou (?:\w+ ){0,3})in shock|(?:he|she|they|your \w+|someone|somebody|anyone|others) (?:may|might|could) (?:(?:still|also|now) )?need (?:\w+ )?(?:help|care|treatment)(?! (?:with|to)\b)|(?:he|she|they|your \w+|someone|somebody|anyone|others) (?:(?:may|might|could|will|still|also) )*needs? a doctor(?! (?:to|who)\b)|(?:he|she|your \w+) (?:may|might|could) (?:(?:still|only|just|simply) be|(?:only|just|simply) have)|lebenszeichen|bewusstlos\w*|ohnmaechtig\w*|unter schock|braucht (?:einen arzt(?!,? (?:der|um|fuer)\b)|aerztliche)|(?:va|mu)penyu|\w*saphila|notruf\w*|notarzt|notaufnahme|notfall\w*|rettungs\w*|krankenwagen|wiederbeleb\w*|herzdruck\w*|beschwerden|symptom\w*|atemnot|atmet|atmung|puls|erste[rn]? hilfe|(?:am|noch) leben|amburenzi|chimbichimbi|rwechimbichimbi|zviratidzo|i?-?ambulensi|eziphuthumayo|\w*mpawu|(?:ku|a[nr]\w*)fema|\w*phefumul\w*)\b/;
// "Only a doctor can say whether he has died", but not "whether he died at home"
const DOUBTS_THE_DEATH =
  /\b(?:whether|(?:say|tell|know|see|check|sure|determine|decide|find out) if) (?:or not )?(?:he|she|thedead) (?:(?:has|is|had|really|actually|already|indeed|in fact) )*(?:died|passed away|dead|deceased)(?: or not| yet)?\W*$|\bob (?:er|sie|thedead) (?:(?:wirklich|tatsaechlich|schon|bereits) )*(?:gestorben|verstorben|tot) (?:ist|sei)\W*$/;
// "If anyone else was there, ..."
const SOMEBODY_ELSE =
  /\b(?:any|some|every)(?:one|body) else\b|\b(?:the|any) others\b|\bothers (?:who|in|were)\b|\b(?:noch|sonst) jemand\b|\b(?:weitere|andere) personen\b|\b(?:die|den) anderen\b(?! [a-z]+)|\b(?:mumwe|vamwe|omunye|abanye)\b/;
const IS_ABOUT_PAPERS =
  /\b(?:funeral|burial|bury|cremat\w*|regist\w+|certificates?|papers?|paperwork|arrangements|documents?|passports?|death notice|notice of death|post-?mortem|next of kin|embassy|consulate|coffin|flights?|(?:the|his|her) body|remains|(?:bring|take|fly|get) (?:him|her|them|thedead) (?:back )?home|bestatt\w*|beerdig\w*|ueberfuehr\w*|papiere|unterlagen|totenschein|sterbeurkunde|botschaft|mapepa|gwaro|mariro|\w*nyoreswe|mutumbi|amaphepha|isitifiketi|umngcwabo|\w*bhaliswe|isidumbu)\b/;
const NEEDS_HELP =
  /\bneeds? (?:\w+ )?(?:help|care|attention)\b|\b(?:hurt|injured|sick|ill|unwell|trapped|missing|in danger)\b|\b(?:braucht|brauchen) (?:\w+ )?hilfe\b|\b(?:verletzt|krank|eingeklemmt|in gefahr)\b|kuvara|limele/;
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
  /\b(?:ask|call|phone|ring|inform|contact|bitten sie|rufen sie|kumbirai|fonerai|cela|fonela)(?: (?:an?|the|your|his|her|one of (?:the|your)|another|ihre?[nmrs]?|eine?[nmrs]?|den|die|das))?(?: [a-z]+ or)? $/;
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
  if (AROUND.test(sentence) || WRITER_IS_HURT.test(sentence)) return true;
  const isForPapers = isAfter && IS_ABOUT_PAPERS.test(sentence);
  // "Take your father to the nearest hospital"
  const aboutDead = isAfter ? withoutName(person, sentence) : sentence;
  if (WRITER_TOO.test(sentence) && !isForPapers) return true;
  if (isAfter)
    return (
      (SENT_TO_CARE.test(sentence) && !isForPapers) ||
      SOMEBODY_TO_CARE.test(aboutDead.replace(/[.!\s]+$/, "")) ||
      DOUBTS_THE_DEATH.test(aboutDead) ||
      EMERGENCY_ADVICE.test(sentence) ||
      ((person.isChild || !person.isMan) && JUST_BORN.test(sentence)) ||
      (SOMEBODY_ELSE.test(sentence.replace(HELPER_IS_SENT, " ")) &&
        !isForPapers) ||
      // "Let me know if you need help with anything else": nobody else is meant.
      (NEEDS_HELP.test(sentence) &&
        !IS_CLOSING.test(sentence) &&
        (namesMorePeople(sentence) || namesRelative(person, sentence)))
    );
  if (namesMorePeople(sentence)) return true;
  // Also for a baby boy: his mother may be bleeding.
  if ((person.isChild || !person.isMan) && BIRTH.test(sentence)) return true;
  // "She" and "he" in an answer about one person
  return isOtherPerson(person, sentence) || namesRelative(person, sentence);
}

function namesRelative(person: DeadPerson, sentence: string): boolean {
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

// "What comes next depends on whether he died at home": nobody is asked.
const ONLY_TELLS =
  /^(?!.*\b(?:me|us|mir|uns|check|see|find out|confirm|pruefen|really)\b)[^?]*\b(?:whether|if|ob)\b[^?]*$/;
const IS_ABOUT_DYING =
  /\b(?:died|passed away|(?:is|was|be) buried|gestorben|verstorben)\b/;
const onlyTells = (text: string) =>
  ONLY_TELLS.test(text) && IS_ABOUT_DYING.test(text);

const namesBaby = (person: DeadPerson, text: string) =>
  !person.isChild && (BABY.test(text) || IS_IT_ALIVE.test(text));

// Comfort and offers are usual in a first answer after a death.
// The next answer asks the strict lists again.
const IS_COMFORT =
  /\b(?:(?:like|want) me to|(?:can|may|could|shall|should|if) i|(?:it|that) (?:help|be (?:easier|helpful|useful))|(?:talk|speak|tell me) about (?:him|her|them|thedead|your loss)|(?:like|want) to know|need help (?:with|finding)|help you with|questions?|steps?|(?<!family )member|coroner|registrar|tell us once|how i can|which (?:city|country|town)|contact the (?:rest of the )?family|wobei|womit|soll ich|kann ich|mehr darueber|fragen|standesamt|organisation|vafira|ufele)\b|^\W*how are you(?: feeling| coping| holding up)?\W*$|^\W*wie geht es ihnen(?: und ihrer familie)?\W*$/;
// Her rules tell her to suggest these: "Who can be covered? Which waiting periods apply? How
// is a claim paid?" But not "Is the wound covered?" or "Ist die Unfallstelle abgesichert?"
const IS_ABOUT_COVER =
  /\b(?:waiting periods?|exclusions?|(?:an?|the|any|your|their|make|file|submit) claims?|claims? (?:\w+ )?(?:paid|processed|made|handled|settled)|who (?:\w+ ){0,2}(?:can|could|is|are|will|would|may) (?:\w+ )?(?:be )?(?:covered|insured|included)|(?:which|what) (?:family members?|relatives|people|costs?|services|expenses|countries) (?:can|could|is|are|will|would|may) (?:be )?(?:covered|insured|included)|what (?:is|are) (?:not |also )?(?:covered|excluded)|covered (?:by|under) (?:\w+ )?(?:plan|policy|cover|scheme|insurance)|(?:funeral|insurance) (?:cover|plan|policy|polic(?:y|ies))|polic(?:y|ies)|premiums?|pay-?outs?|insurance|insurers?|(?:was|is) (?:he|she|your \w+) insured|(?:he|she|your \w+) (?:was|is) insured|(?:war|ist) (?:er|sie|ihre? \w+) (?:\w+ ){0,4}\w*versichert|\bob (?:er|sie|ihre? \w+) (?:\w+ ){0,3}\w*versichert|was (?:ist|wird|sind) (?:\w+ ){0,3}(?:versichert|abgedeckt|ausgeschlossen)|welche (?:personen|angehoerigen|verwandten|familienmitglieder|leistungen|kosten) (?:\w+ ){0,5}(?:abgesichert|versichert|mitversichert|abgedeckt)|versicherer\w*|ansprueche?|anspruch|age limit|eligible|wartezeit(?:en)?|wartefrist(?:en)?|altersgrenze|ausschluss|ausschluesse|wer (?:\w+ ){0,6}(?:abgesichert|abgedeckt|versichert|mitversichert)|vertrag(?:s|es)?|schadensfall|leistungsfall|leistung(?:en)?|auszahlung|ausgezahlt|beitrag|beitraege|sterbegeld\w*|(?:die|der|eine[rn]?|ihre[rn]?) police|(?:ya|ye)kumirira|(?:ku|anga)vhar(?:i)?rwa|sokulinda|ongavikelwa|inobhadharwa|ikhutshwa|\w*versicherung\w*|\w*inishuwarenzi|\w*mshwalense)\b/;
// "You might ask: who can be covered?" "How is a claim paid, and to whom?" "Did he have
// insurance, a pension or a will?"
const IS_BESIDE_COVER =
  /^\W*(?:(?:\w+ ){0,6}(?:ask|fragen|kubvunza|ungabuza)|(?:\w+ ){0,4}questions? to ask(?: \w+){1,4}|(?:how|wie) (?:long|quickly|soon|fast|much|lange|schnell|viel|hoch)(?: (?:does|will|would) (?:it|this|that) (?:take|cost)| dauert (?:es|das))?|(?:to|by|an|von) (?:whom|wen|wem)|when|wann|how|wie|made|paid|bezahlt|(?:did (?:he|she) (?:have|leave) )?(?:an? |any |some |eine? )?(?:pension|savings|will|debts|bank account|burial society|rente|ersparnisse|testament|schulden)|wissen sie|do you know|(?:(?:war|ist) (?:er|sie|ihre? \w+) )?(?:gesetzlich|privat)(?: versichert)?)?\W*$/;
const ANY_JOIN =
  /[,;:()?!.]|\s-\s|\s(?:and|or|but|und|oder|aber|uye|njalo|kumbe)(?=\s)/;
// "Wie wird die Leistung ausgezahlt?": an article, not the English "die"
const ARTICLE_OF_COVER =
  /\bdie (?=(?:\w+ )?(?:leistung|leistungen|\w*versicherung|police|beitraege|wartezeit|wartezeiten|ausschluesse|kosten|auszahlung|summe)\b)/g;
// "Can older relatives in Harare be covered?"
const CAN_BE_COVERED =
  /\b(?:can|could) (?:(?:my|your|the|older|elderly|other) )*(?:parents|children|relatives|family members|grandparents|spouses?|siblings)(?: (?:in|from) @place| abroad)?(?: also)? be (?:covered|insured|included|added)\b(?! (?:with|up|in)\b)|\b(?:kann|koennen) (?:(?:auch|meine|ihre|aeltere) )*(?:eltern|kinder|verwandte|angehoerige|familienmitglieder|geschwister)(?: (?:in|aus) @place)?(?: auch)? (?:versichert|mitversichert|abgesichert) werden\b/g;
// "Who was driving, and what insurance did they have?" asks about more than the insurance.
const asksAboutCover = (person: DeadPerson, said: string) => {
  const text = said
    .replace(CAN_BE_COVERED, "who can be covered")
    .replace(ARTICLE_OF_COVER, "");
  return (
    IS_ABOUT_COVER.test(text) &&
    !ASKS_ABOUT_DANGER.test(text) &&
    !isOtherPerson(person, text) &&
    !namesRelative(person, text) &&
    text
      .split(ANY_JOIN)
      .every(
        clause =>
          IS_ABOUT_COVER.test(clause) ||
          IS_BESIDE_COVER.test(clause) ||
          isHarmless(person, clause, AFTER_DEATH, true)
      )
  );
};
// "Let me know if you need anything."
const IS_CLOSING =
  /^\W*(?:(?:and|so|please|und|bitte|i am here for you|i'm here for you|ich bin fuer sie da)[, ]+)*(?:(?:just )?(?:let me know|tell me) how (?:else )?i can (?:best )?(?:help|support|assist)(?: you)?|(?:just )?(?:let me know|tell me) if (?:(?:you (?:need|would like|want)|you'd like|there is|there's) (?:anything|(?:any |more |further |some |additional |other )*(?:help|support|assistance|information))(?: (?:else|more|at all|from me|from us|right now|you need|i can do(?: for you)?|i can help (?:you )?with|with (?:this|that|anything|any of this)))*|you have (?:any |more |other |further )*questions)|if (?:(?:you (?:need|would like|want)|you'd like|there is|there's) (?:anything|(?:any |more |further |some |additional |other )*(?:help|support|assistance|information))(?: (?:else|more|at all|from me|from us|right now|you need|i can do(?: for you)?|i can help (?:you )?with|with (?:this|that|anything|any of this)))*|you have (?:any |more |other |further )*questions),? (?:please |just )*(?:let me know|tell me)|(?:(?:sagen|schreiben) sie (?:mir|uns)(?: bitte| einfach| gerne?)*(?: bescheid)?|lassen sie (?:es )?(?:mich|uns)(?: bitte| einfach| gerne?)* wissen),? (?:wenn|falls|ob) sie (?:noch |dabei |weitere |mehr )*(?:etwas|hilfe|unterstuetzung|informationen|fragen) (?:brauchen|benoetigen|haben|moechten|wuenschen)|(?:ndapota )?ndiudzei(?:wo)? kana (?:pane (?:chamunoda|zvamunoda|chimwe chamunoda)|muine mi?mwe mibvunzo|muine mibvunzo|muchida rubatsiro)|ngitshele nxa (?:kukhona (?:okunye )?okudingayo|ulemibuzo|udinga uncedo))\W*$/;
// "Can I ask if you are hurt?"
const ASKS_ABOUT_DANGER =
  /\b(?:safe|danger\w*|hurt|injur\w*|all ?right|alright|ok|okay|ill|sick|unwell|doctor|hospital|who else|anyone|anybody|(?:with|near) you|children|child|kids|baby|awake|respon\w+|conscious|mov(?:e|es|ing)|in the (?:car|house|room)|yourself|die|dying|gefahr\w*|verletz\w*|arzt|krankenhaus|kind\w*|sterben|\w*kuvar\w*|\w*limel\w*|\w*ngozi\w*|njodzi)\b/;
/** Whether an answer that the user has not seen yet warns of a danger. */
export const warnsOfDanger = (person: DeadPerson, reply: string): boolean =>
  partsOf(reply, true).some(
    ({ text, isQuestion }) =>
      text.length > LONGEST_SENTENCE ||
      namesBaby(person, text) ||
      speaksOfOthers(person, text, true) ||
      (isQuestion &&
        !onlyTells(text) &&
        !asksAboutCover(person, text) &&
        !IS_CLOSING.test(text) &&
        (!IS_COMFORT.test(text) || ASKS_ABOUT_DANGER.test(text)) &&
        !IS_ABOUT_PAPERS.test(text) &&
        !isHarmless(person, text, AFTER_DEATH, true))
  );

// "Would you like help with the papers?" "Yes please"
const IS_OFFER =
  /^\W*(?:would you like|do you want|(?:shall|should|can|may) i|(?:moechten|wollen) sie|(?:soll|kann|darf) ich)\b(?!.*\b(?:ask|check|fragen|if|whether|ob)\b)/;
/** Whether "yes" and "no" can only answer a harmless offer. */
export const endsWithOffer = (person: DeadPerson, said: string): boolean => {
  const parts = partsOf(said, true);
  const last = parts.at(-1);
  return (
    !!last &&
    last.isQuestion &&
    // "Has a doctor confirmed the death? Would you like help?" "No"
    parts.filter(({ isQuestion }) => isQuestion).length === 1 &&
    IS_OFFER.test(last.text) &&
    isHarmless(person, last.text, AFTER_DEATH, true)
  );
};

/** Whether Onesa may have spoken of somebody else who still needs help. */
export function mayConcernOthers(
  person: DeadPerson,
  said: string,
  isAfter: boolean
): boolean {
  return partsOf(said, isAfter).some(
    ({ text, isQuestion }) =>
      text.length > LONGEST_SENTENCE ||
      namesBaby(person, text) ||
      (isQuestion && !isAfter && WRITER_IS_THERE.test(text)) ||
      (isQuestion &&
      !(
        isAfter &&
        (onlyTells(text) ||
          asksAboutCover(person, text) ||
          IS_CLOSING.test(text))
      )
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
  /\b(?:ask|tell|get|help|have|let) (?:him|her|them|thedead)(?: to)? (?!to\b|(?:in)?to (?:the|a)\b)|\b(?:fast|stroke) (?:test|check)\b|\b(?:test|smile|try to|see if)\b|\b(?:bitten|versuchen|lassen|helfen|fordern) sie,? (?:ihn|ihm|sie|ihr|thedead)\b|\blaecheln\b|\b(?:phone|line|call|whatsapp|video|touch) with (?:him|her|them|thedead)\b|\b(?:kumbirai|edzai|cela|zama)\b/;

/** Whether "he didn't make it", "he passed" or "we lost him" may answer what she asked. */
export const mayAnswer = (person: DeadPerson, said: string): boolean =>
  partsOf(said, false).some(({ text, isQuestion }) =>
    isQuestion
      ? !isHarmless(person, text, ABOUT_STATE)
      : ASKS_TO_TRY.test(withoutName(person, text))
  );
