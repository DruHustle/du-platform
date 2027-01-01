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
  /\?|\b(?:tell|let|show|send|give|write|answer|reply)(?: to)? (?:me|us)\b|\b(?:i|we) need to know\b|\bplease (?:share|say|describe|confirm|answer|reply|specify)\b(?!.*\bwith (?:the|your|an?) (?:\w+ ){0,2}(?:embassy|consulate|airline|insurer|insurance|providers?|compan(?:y|ies)|director|undertaker|registrar|council|offices?|authorit(?:y|ies)|mortuary|@place)\b)|\b(?:nennen|beschreiben|bestaetigen|beantworten|antworten) sie\b|\bgeben sie (?:mir|uns)\b|\bich muss wissen\b|\bwhether\b|\b(?:check|see|say|ask|know|sure|out) if\b|\bsagen sie (?:mir|uns|bitte|ihnen|dem|der)\b|\b(?:schreiben|teilen) sie (?:mir|uns|bitte)\b|\blassen sie (?:mich|uns) wissen\b|\bob\b|\bnd?iudze\w*|\budzai\w*|\bndizivise\w*|\bnditaurire\w*|\bngitshel\w*|\bngazis\w*|\byini\b/;
// "The operator will ask you where you are and whether he is breathing": nobody has to answer.
const EXPLAINS =
  /^\W*(?:the (?:operator|dispatcher|call handler|coroner|registrar|hospital|embassy|consulate|airline|insurer|council|(?:funeral )?director|undertaker|paramedics|ambulance(?: crew)?|doctor)|they|it is important to know|what you need|do not wait|don't wait|(?:bitte )?sagen sie (?:ihnen|(?:der|dem) \w+),? dass|die (?:botschaft|leitstelle|airline|versicherung)|der (?:bestatter|notruf|arzt)|das (?:krankenhaus|standesamt|konsulat))\b(?!.*(?:\?|\b(?:tell|let|show) (?:me|us)\b))/;
// "Questions for the funeral director:" and a list, but not "I have a few questions:"
const FOR_SOMEBODY_ELSE =
  /^(?!.*\b(?:i|me|ich|mir)\b)(?=.*\b(?:questions?|ask|fragen|mibvunzo|bvunza\w*|imibuzo|buza)\b).*\b(?:them|funeral|director|undertaker|embassy|consulate|coroner|registrar|insurer|insurance|airline|hospital|mortuary|providers?|compan(?:y|ies)|bestatter|botschaft|konsulat|standesamt|krankenhaus|fluggesellschaft|versicherung|anbietern?|embasy|mariro|womngcwabo|imingcwabo)\b.*:\s*$/;
// Their dots end no sentence: "Was anyone else there (friends etc.)?"
const ABBREVIATIONS = /\b(?:etc|usw|bzw|e\. ?g|i\. ?e|z\. ?b|d\. ?h|dr)\./g;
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
    for (const text of sentences.flatMap(one => one.split(BEFORE_ASKING)))
      parts.push({
        text,
        isQuestion:
          list !== "for others" &&
          (list === "asks" || (ASKS.test(text) && !EXPLAINS.test(text))),
      });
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
  /\byou(?:'re| are| were| feel| (?:start|begin) to feel| have| get| got)(?: \w+){0,3} (?:hurt|injured|bleeding|dizzy|faint|unwell|ill|sick|trapped|affected|burn(?:s|ed|t)|chest pain|headache|nause(?:a|ous)|trouble breathing)\b|\byou (?:\w+ ){1,3}the same\b|\bthe same (?:thing|food|drink|meal|symptoms?|tablets?|pills|place|room)\b|\bget (?:yourself )?(?:checked|examined)\b|\blassen sie sich\b.*\buntersuchen\b|\b(?:harm(?:ing)?|hurt(?:ing)?|kill(?:ing)?) yourself\b|\b(?:end|take|taking|ending) your (?:own )?life\b|\bsuicid\w*|\bself-?\s?harm\w*|\bcrisis (?:line|team|cent(?:re|er)|service)|\b(?:cannot|can't|can not) (?:go on|cope)\b|\b(?:want|wish|like) to die\b|\bare you (?:\w+ ){0,2}(?:hurt|injured|bleeding|unwell)\b|\bselbstverletz\w*|\bkrisen\w*|\btelefonseelsorge\b|\bnicht mehr (?:weiter)?(?:leben|koennen)\b|\b\w*(?:zviuray|zibulal)\w*|\bsie(?: \w+){0,3} (?:verletzt|schwindlig|uebel)\b|\bsich .*(?:\ban(?:zu)?tun|\bleben (?:zu )?nehmen|\bumbringen)\b|\bsuizid\w*|\bselbstmord\w*|\byou\b.*\b(?:think|thinking|thought|thoughts|feel|want|talk|like)\b.* (?:about |of |like |to )?(?:follow|following|join|joining) (?:him|her|them|thedead)\b|\b(?:cannot|can't|can not) (?:carry on|live)\b|\bno longer want to (?:live|be here)\b|\bdark thoughts\b|\byou (?:lose|are losing) (?:a lot of|too much) blood\b|\b(?:ihm|ihr|thedead) (?:\w+ )?(?:zu )?folgen\b|\bsterben (?:moechten|wollen)\b|\bsich nichts an(?:tun)?\b|\bviel blut verlier\w*/;
// "If you were in the car with him", but not "If you were his next of kin" after the death
const WRITER_TOO =
  /\bif you (?:were|ate|drank|breathed|also|too)\b|\bwenn sie (?:auch|selbst|ebenfalls)\b/;
// After the death: "Go to the hospital to collect the papers" is harmless then.
const SENT_TO_CARE =
  /\b(?:get(?:s|ting)?|be|is|are) (?:\w+ )?(?:checked|examined|treated|looked at|seen by a doctor)\b|\b(?:go|goes|going|take|bring|drive|head) (?:\w+ ){0,5}?(?:(?:in)?to (?:the |an? )?(?:\w+ )?(?:hospital|clinic|emergency|doctor)|(?:in)?to a&e)\b|\b(?:ins|in ein|zum) (?:\w+ )?(?:krankenhaus|arzt) (?:gehen|fahren|bringen)\b|\b(?:gehen|fahren|bringen) sie .*\b(?:krankenhaus|arzt)\b|\b\w*end[ae]\w* (?:\w+ ){0,3}ku(?:chipatara|kiriniki|na chiremba)\b|\b(?:yana|hambani|hamba|iyani|uye|liye) (?:\w+ ){0,2}(?:esibhedlela|ekliniki|kudokotela)\b/;
// But not with a person, whatever for: "Take him to the nearest hospital"
const SOMEBODY_TO_CARE =
  /\b(?:get|getting|take|taking|bring|bringing|rush|rushing|drive|driving|put|putting|carry|move|moving|send) (?:him|them|her(?! (?:ids?|passport|national|identity|papers|documents|birth|medical|body)\b)|thedead|yourself|anyone|everyone|somebody|someone) (?:\w+ ){0,6}?(?:(?:in)?to|for|at) (?:\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b|\b(?:see|sees|seeing) a doctor\b|\bdoctors?\b.*\b(?:right away|immediately|at once|urgently|straight away|now)$|\b(?:bleeds?|bleeding|chest pains?|fever|unconscious)\b|\bneeds? (?:medical|urgent|first aid)\b|\bcheck on\b|\b(?:aerztlich|im krankenhaus|von einem arzt) untersuchen\b|\brufen sie .*\b(?:112|999|notruf|notarzt|krankenwagen)\b|\b(?:mu|va)\w*(?:end|svits|tor)\w* (?:\w+ )?kuchipatara\b|\b\w*(?:mse|bse|mis|bas|msi|bayis|thwal|lets)\w* esibhedlela\b/;
// The same in more words, also with his name: "Take your father to the nearest hospital so that
// a doctor can issue the certificate", but not "Take your father's ID to the hospital"
const IS_TAKEN_TO_CARE =
  /\b(?:get|getting|take|taking|bring|bringing|rush|rushing|drive|driving|carry|move|moving|accompany) (?:him|them|(?:her|thedead)(?! (?:(?:original|old|new|valid|current|own|zimbabwean|british|south|african|german) )*(?:ids?|passport|national|identity|papers|documents|paperwork|birth|marriage|driving|driver's|discharge|medical|body|remains|death|burial|funeral|insurance|policy|clothes|belongings|things|bank|cards?|medication|medicines?|tablets|notice|residence|permits?|records?|(?:hospital|clinic) (?:cards?|books?|records?))\b)) (?:(?!mortuary|morgue)\w+ ){0,6}?(?:(?:in)?to|for|at) (?:(?!mortuary|morgue)\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue)| for (?:a |the )?post)|\b(?:go|going|drive|driving|head) (?:\w+ )?with (?:him|them|(?:her|thedead)(?! (?:(?:original|old|new|valid|current|own|zimbabwean|british|south|african|german) )*(?:ids?|passport|national|identity|papers|documents|paperwork|birth|marriage|driving|driver's|discharge|medical|body|remains|death|burial|funeral|insurance|policy|clothes|belongings|things|bank|cards?|medication|medicines?|tablets|notice|residence|permits?|records?|(?:hospital|clinic) (?:cards?|books?|records?))\b)) (?:(?!mortuary|morgue)\w+ ){0,3}?to (?:(?!mortuary|morgue)\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue)| for (?:a |the )?post)|\b(?:take|bring|go|get)\b.*\b(?:and|with) (?:him|her|them|thedead) (?:(?!mortuary|morgue)\w+ ){0,3}?to (?:(?!mortuary|morgue)\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue)| for (?:a |the )?post)|\b(?:have|get) (?:him|her|them|thedead) (?:taken|brought|driven|rushed) to (?:(?!mortuary|morgue)\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue)| for (?:a |the )?post)|\b(?:he|she|thedead)(?: \w+){0,2} (?:must|should|needs? to|has to) (?:\w+ )?be (?:taken|brought|driven|rushed) (?:(?!mortuary|morgue)\w+ ){0,2}?to (?:(?!mortuary|morgue)\w+ ){0,3}?(?:hospital|clinic|doctor|a&e)\b(?!(?:'s)? (?:mortuary|morgue)| for (?:a |the )?post)|\b(?:bringen|fahren|begleiten|gehen) sie (?:(?:bitte|jetzt|sofort|schnell|gleich) )*(?:(?:mit )?(?:ihn|ihm|ihr|thedead)|sie) (?:(?!leichen)\w+ ){0,5}?(?:ins?|zum?r?) (?:(?!leichen)\w+ ){0,3}?(?:krankenhaus|klinik|arzt|aerztin)\b|\b(?:ihn|thedead) (?:(?!leichen)\w+ ){0,5}?(?:ins?|zum?r?) (?:(?!leichen)\w+ ){0,3}?(?:krankenhaus|klinik|arzt|aerztin)\b bringen\b|\b(?:(?:er|sie|thedead|ihre? \w+) (?:sollte|muss|muesste|soll)|(?:sollte|muss|muesste|soll) (?:er|sie|thedead)) (?:(?!leichen|nicht|nie)\w+ ){0,5}?(?:ins?|zum?r?) (?:(?!leichen)\w+ ){0,3}?(?:krankenhaus|klinik|arzt|aerztin)\b|\b(?:mu|va)\w*(?:torei|torai|takurei|tore|takure)\b.*\bku(?:chipatara|kiriniki|na chiremba)\b|\b(?:mu|va)?(?:tor|takur)\w* thedead\b.*\bku(?:chipatara|kiriniki|na chiremba)\b|\b\w*(?:endes|svits)\w*\b.*\bku(?:chipatara|kiriniki|na chiremba)\b|\b\w*end\w* na(?:ye|vo|thedead| thedead)\b.*\bku(?:chipatara|kiriniki|na chiremba)\b|\b(?!\w*sebenz)\w*(?:mse|bse|mis|bas|hambis|msi|bayis|thwal|lets)\w* (?:(?:khathesi|manje|masinyane|nge\w+|ngo\w+|thedead) )*(?:esibhedlela|ekliniki|kudokotela)\b|\b(?:(?:li)?muse|mthathe\w*|mbalekise\w*) (?:\w+ ){0,2}(?:esibhedlela|ekliniki|kudokotela)\b|\b(?:hambani|hamba|iyani|yana) la(?:ye|bo| thedead)\b.*\b(?:esibhedlela|ekliniki|kudokotela)\b/;
// "Get to the nearest hospital", but not "when you get to the hospital"
const GET_TO_CARE =
  /(?<!\b(?:when|once|after|before|soon as) you |\bno time to )\bget (?:\w+ ){0,2}?(?:in)?to (?:the |an? )?(?:\w+ ){0,2}?(?:hospital|clinic|doctor|a&e)\b(?!.*\b(?:mortuary|identify)\b)|(?<!(?:\b(?:no need|not need|not have)|n't have|n't need|needn't) to |\b(?:not|don't|needn't) )\brush (?:\w+ ){0,5}?(?:in)?to (?:the |an? )?(?:\w+ ){0,2}?(?:hospital|clinic|doctor|a&e)\b/;
// "You did everything you could to get your father to the hospital."
const LOOKS_BACK =
  /\byou (?:did|tried|have (?:done|tried))\b|\bsie haben (?:alles|ihr bestes|das richtige)\b/;
// Advice for an emergency: then Onesa herself sees a danger, also when she is not sure that
// he has died. "An emergency travel document" is for the journey.
const EMERGENCY_ADVICE =
  /\b(?:emergenc(?:y|ies)(?! (?:travel|passport|document))|ambulances?|(?<![\d,.] ?)(?:999|112|911|99[345]|10177)|cpr|compressions|resuscitat\w*|(?:still|be|is|are) alive|still be (?:saved|helped)|(?:sure|certain)\b.*\b(?:died|dead|breathing|alive)|symptoms?|breath(?:es|ing)|pulse|first aid|reviv\w*|(?:push|press)\w*\b.*\bchest|call for help|(?:help|paramedics) (?:comes?|arrives?)|(?:any|in) doubt|really (?:died|dead|gone)|injuries|medical (?:help|attention|care|treatment|assistance)|(?:get|seek|find)(?: them| him| her)?(?: \w+)? help (?:now|immediately|at once|urgently|right away)|signs? of life|unresponsive|in a coma|(?:he|she|thedead) (?:may|might|could) (?:only |just |simply )?(?:have )?pass(?:ed)? out|keep (?:him|her|them|your \w+|the \w+) (?:warm|awake)|halten sie (?:ihn|ihre?n? \w+|das kind) (?:warm|wach)|(?:if|when) (?:he|she|thedead) (?:still )?(?:moves|wakes|opens|makes a (?:sound|noise)|(?:is|feels) (?:still )?warm)|wenn (?:er|sie|thedead) (?:sich (?:noch |wieder )?bewegt|(?:noch|wieder) \w+ (?:ist|wird))|(?:he|she|thedead|your \w+|someone|somebody) (?:(?:has|have|may have|might have|could have|had) )?(?:only |just |simply )*faint(?:s|ed)|(?:he|she|they|thedead|(?:your|the|his|her) (?!family)\w+|someone|somebody|anyone) (?:is|are|may be|might be|could be|seems?|must be) (?:\w+ )?in shock|(?:he|she|they|thedead|(?:your|the|his|her) (?!family)\w+|someone|somebody|anyone) (?:may|might|could) (?:(?:still|also|now) )*need (?:\w+ )?(?:help|care|treatment)(?! (?:with|to)\b)|(?:he|she|they|thedead|(?:your|the|his|her) (?!family)\w+|someone|somebody|anyone) (?:(?:may|might|could|will|still|also|now) )*needs? a doctor(?! (?:to|who)\b|'s (?:certificate|signature|letter|note|report|stamp|confirmation|statement)\b)|(?:he|she|they|thedead|(?:your|the|his|her) (?!family)\w+|someone|somebody|anyone) (?:\w+ )?needs? help (?:right away|now|at once|immediately|urgently)|(?:he|she|thedead|your \w+) (?:may|might|could) (?:only|just|simply) (?:be (?:unconscious|asleep|sleeping|weak|in)|have (?:fainted|passed out|collapsed|lost consciousness))|lebenszeichen|bewusstlos\w*|im koma|(?:er|ihre? \w+) (?:ist|war|wurde|koennte) (?:\w+ ){0,2}ohnmaechtig|braucht (?:\w+ ){0,2}(?:einen arzt(?!,? (?:der|um|fuer)\b)|aerztliche (?:hilfe|behandlung|versorgung)|(?:sofort|dringend) hilfe)|notaufnahme|(?<!mwari )(?:va|mu)penyu|\w*saphila|(?:va|a)sati (?:va|a)fa|notruf\w*|notarzt|notfall\w*|rettungs\w*|krankenwagen|wiederbeleb\w*|herzdruck\w*|beschwerden|symptom\w*|atemnot|atmet|atmung|puls|erste[rn]? hilfe|(?:am|noch) leben|amburenzi|chimbichimbi|rwechimbichimbi|zviratidzo|i?-?ambulensi|eziphuthumayo|\w*mpawu|(?:ku|a[nr]\w*)fema|\w*phefumul\w*)\b/;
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
  if (WRITER_TOO.test(sentence) && !isForPapers) return true;
  const aboutDead = isAfter ? withoutName(person, sentence) : sentence;
  if (isAfter)
    return (
      (SENT_TO_CARE.test(sentence) && !isForPapers) ||
      SOMEBODY_TO_CARE.test(sentence.replace(/[.!\s]+$/, "")) ||
      (!LOOKS_BACK.test(sentence) &&
        (IS_TAKEN_TO_CARE.test(aboutDead) ||
          (GET_TO_CARE.test(sentence) && !isForPapers))) ||
      DOUBTS_THE_DEATH.test(aboutDead) ||
      EMERGENCY_ADVICE.test(sentence) ||
      ((person.isChild || !person.isMan) && JUST_BORN.test(sentence)) ||
      (SOMEBODY_ELSE.test(sentence.replace(HELPER_IS_SENT, " ")) &&
        !isForPapers) ||
      (NEEDS_HELP.test(sentence) &&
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

// --- The usual end of an answer: "Who can be covered? Let me know if you need anything." ---

// Her rules tell her to suggest such questions: "Which waiting periods apply?"
const ABOUT_COVER = [
  harmless(
    "who whom what which how long quickly soon when is are was were can could will would may might does do did he she i you we it they there be not also the a an any his her your my our their this that these in from abroad @place for by under to of on with through if and or much many old older elderly maximum minimum usually exactly still already " +
      "covered insured included excluded eligible added join joined qualify qualifies add cover covers insurance insurer insurers policy policies plan plans scheme provider providers company companies family member members relatives parents children grandparents spouse siblings people age limit limits waiting wait period periods exclusion exclusions apply applies claim claims made make file submit submitted paid out at countries get gets receive receives one each isn't go up before stop paying happens miss currency licensed regulated regulates transport body flights time exactly pay pays payout pay-out payouts payment payments processed handled settled money premium premiums cost costs price monthly month year years start starts begin cancel cancelled missed documents papers needed need required health life travel medical aid funeral burial society pension savings will debts bank account leave left have had has ask asking know",
    /\b(?:covered|insured|included|excluded|eligible|added?|join|qualif\w+|covers?|insur\w+|polic(?:y|ies)|plans?|scheme|costs?|age limit|waiting period\w*|exclusions?|claims?|pay-?outs?|premiums?|pension|savings|debts|burial society|(?:leave|left|have) a will|medical aid|paid|pays?|paying|payments?|money|cancel|currency|licensed|regulate[sd])\b/
  ),
  harmless(
    "how long quickly soon much many does do will a the claim claims payout it this that they usually normally take cost be paid to whom by when is are made and get",
    /\b(?:how (?:long|quickly|soon|much)|whom|paid|made)\b/
  ),
  harmless(
    "you might could can may want it help consider before choose ask asking questions to are include useful helpful good these some the them your providers provider company insurer funeral director things",
    /\b(?:ask|questions)\b/
  ),
  harmless(
    "wer wen wem wie was welche welcher welches wann ob ist sind war waren kann koennen wird werden gibt es er sie ihre ihr seine sein ich man nicht auch noch schon schnell lange hoch viel dauert das die der den dem ein eine einen einer im rahmen des in aus an fuer von mit zum oder und wissen moechten haben hat hatte gesetzlich privat " +
      "abgesichert versichert mitversichert krankenversichert aufgenommen abgedeckt ausgeschlossen eingeschlossen versicherung versicherungen versicherer police policen vertrag vertrages vertrags tarif tarifs schutz schutzes anbieter personen angehoerige angehoerigen verwandte verwandten familienmitglieder eltern kinder aeltere ausland @place wartezeit wartezeiten wartefrist wartefristen ausschluesse ausschluss gelten gilt altersgrenze leistung leistungen anspruch ansprueche auszahlung ausgezahlt bezahlt gezahlt bearbeitet geltend gemacht gestellt geld beitrag beitraege monatlich kosten kostet " +
      "schadensfall leistungsfall todesfall informiert lebensversicherung krankenversicherung sterbegeldversicherung sterbeversicherung auslandskrankenversicherung reiseversicherung sterbegeld sterbegeld- kranken- lebens- reise- rente ersparnisse testament schulden lang uebernommen enthalten schaden gemeldet melde melden abgewickelt erfolgt laeuft ab bekommt erhaelt mache machen noetig dokumente unterlagen brauche benoetigt monat passiert wenn mehr zahle absichern ueberfuehrung kuendigen fragen folgende hilfreiche sinnvolle stellen",
    /\b(?:\w*versicher\w*|abgesichert|absichern|aufgenommen|abgedeckt|uebernommen|enthalten|geld|kostet|zahle|kuendigen|unterlagen|dokumente|\w+geschlossen|polic\w+|vertrag\w*|schutz\w*|wartezeit\w*|wartefrist\w*|ausschl\w+|altersgrenze|leistung\w*|anspr\w+|aus(?:zahlung|gezahlt)|bezahlt|gezahlt|beitra\w+|\w+fall|sterbegeld|rente|ersparnisse|testament|schulden|wie (?:lange|schnell|hoch|viel)|an wen|fragen)\b/
  ),
  harmless("wissen sie do you know", /\b(?:wissen|know)\b/),
  harmless(
    "ndiani ndivanaani anogona vanogona kuvharwa kuiswa kupinda muinishuwarenzi inishuwarenzi neinishuwarenzi ndeipi ndedzipi nguva ya yekumirira dzekumirira inotora yakareba sei mari inobhadharwa yacho zvisingavharwe zvisingabhadharwe chii zvii kana mune vaive vane aiva ane here uye kambani yemariro munogona kubvunza mibvunzo vaiva kuverengerwa inguva maiva makambani nemakambani kana muchitaura",
    /vhar|inishuwarenzi|kumirira|bhadhar|ndiani anogona|kubvunza|mibvunzo/
  ),
  harmless(
    "ngubani ngobani ongavikelwa abangavikelwa abavikelwayo ongafakwa yisiphi yiziphi isikhathi sokulinda zokulinda side eside imali ikhutshwa njani ibhadalwa umshwalense ngomshwalense ubelomshwalense ulomshwalense okungabhadalwayo yini na njalo kumbe ungabuza inkampani yomngcwabo imibuzo",
    /vikelw|linda|khutshwa|bhadalw|mshwalense|buza|mibuzo/
  ),
];
// "Fees can change, so please confirm them with the official source."
const ASKS_TO_CONFIRM =
  /\b(?:please confirm|bestaetigen sie)\b.*\b(?:with|on|by|bei|beim|mit|auf) [a-z]/;
const CONFIRMING = new Set(
  (
    "please always also confirm check my this the a an any some of information may might could can will be is are were outdated change changes changed often vary varies differ different so and or but as they it these those them that all both " +
    "current latest exact final official relevant correct local nearest each every your details detail fees fee charges prices price costs cost rules rule requirements requirement documents document papers paperwork forms form process procedure procedures steps step opening hours times availability visa visas passport permit permits appointment quote quotes cover policy " +
    "with on by directly source sources website websites site page registry registrar office offices authority authorities embassy embassies consulate council provider providers airline airlines insurer insurers insurance company companies funeral home homes parlour director directors undertaker hospital police mortuary bank before you travel go book pay decide sign booking paying travelling in for @place country if when needed first again " +
    "bitte immer auch noch einmal direkt bestaetigen sie es die der das den dem des alle alles meine diese dieser angaben informationen koennen kann sich aendern geaendert veraltet sein haben da daher deshalb denn und oder sowie " +
    "aktuellen aktuelle genauen genaue gebuehren gebuehr kosten preise preis anforderungen bestimmungen regeln regelungen vorschriften voraussetzungen oeffnungszeiten unterlagen dokumente papiere einzelheiten details ablauf schritte termine visum reisepass " +
    "bei beim mit auf von vor ihrer ihrem ihrem ihre einer einem zustaendigen offiziellen offizielle jeweiligen oertlichen stelle stellen behoerde behoerden quelle quellen botschaft konsulat standesamt anbieter anbietern bestatter fluggesellschaft versicherung versicherer website webseite krankenhaus polizei reise buchung"
  ).split(" ")
);
// "Let me know if you need anything."
const IS_CLOSING =
  /^\W*(?:(?:and|so|please|und|bitte|i am here for you|i'm here for you|ich bin fuer sie da)[, ]+)*(?:(?:just )?(?:let me know|tell me) how (?:else )?i can (?:best )?(?:help|support|assist)(?: you)?|(?:just )?(?:let me know|tell me) if (?:(?:you (?:need|would like|want)|you'd like|there is|there's) (?:anything|(?:any |more |further |some |additional |other )*(?:help|support|assistance|information))(?: (?:else|more|at all|from me|from us|right now|you need|i can do(?: for you)?|i can help (?:you )?with|with (?:this|that|anything|any of this)))*|you have (?:any |more |other |further )*questions)|if (?:(?:you (?:need|would like|want)|you'd like|there is|there's) (?:anything|(?:any |more |further |some |additional |other )*(?:help|support|assistance|information))(?: (?:else|more|at all|from me|from us|right now|you need|i can do(?: for you)?|i can help (?:you )?with|with (?:this|that|anything|any of this)))*|you have (?:any |more |other |further )*questions),? (?:please |just )*(?:let me know|tell me)|(?:(?:sagen|schreiben) sie (?:mir|uns)(?: bitte| einfach| gerne?)*(?: bescheid)?|lassen sie (?:es )?(?:mich|uns)(?: bitte| einfach| gerne?)* wissen),? (?:wenn|falls|ob) sie (?:noch |dabei |weitere |mehr )*(?:etwas|hilfe|unterstuetzung|informationen|fragen) (?:brauchen|benoetigen|haben|moechten|wuenschen)|(?:ndapota )?ndiudzei(?:wo)? kana (?:pane (?:chamunoda|zvamunoda|chimwe chamunoda)|muine mi?mwe mibvunzo|muine mibvunzo|muchida rubatsiro)|ngitshele nxa (?:kukhona (?:okunye )?okudingayo|ulemibuzo|udinga uncedo))\W*$/;
const isUsualEnding = (text: string) =>
  IS_CLOSING.test(text) ||
  (ASKS_TO_CONFIRM.test(text) &&
    (
      text
        .replace(/\b(?:out of|up to) date\b/g, "")
        .match(/[a-z@'-]*[a-z][a-z@'-]*/g) ?? []
    ).every(word => CONFIRMING.has(word)));
const AFTER_DEATH_OR_COVER = [...AFTER_DEATH, ...ABOUT_COVER];

// But such an end says nothing about what stands before it: "If she feels hot, call again at
// once. Let me know if you need anything." So each other sentence must be about one of these,
const IS_USUAL =
  /\b(?:sorry|condolences?|(?:your|this|the|a|such a) (?:\w+ )?loss|grie(?:f|ve|ving)|take (?:your|all the|the) time|no (?:rush|hurry)|here (?:for you|to help)|i(?: am|'m) (?:right )?here|be kind to yourself|take care of yourself|losing (?:your|a) \w+|(?<!\bi )ask(?:ing)?(?=\W*$)|things to (?:ask|check)|check the following|care page|links?|contacts?|(?:difficult|hard|painful|sad) (?:time|moment|news)|costs?|prices?|fees?|quotes?|insur\w+|(?:funeral|life) cover|claims?|polic(?:y|ies)|providers?|opening hours|rules|requirements?|permits?|visas?|website|official|information|questions?|(?:next|first|these|following|main|usual) steps?|directors?|undertaker|parlour|mortuary|repatriat\w*|airlines?|registrar|registry|council|coroner|bank|pension|employer|notary|lawyer|service|memorial|obituary|cemetery|church|death|beileid|(?:tut|es) mir (?:\w+ )*leid|verlust|trauer\w*|(?:alle|die|sich) zeit|keine eile|(?:fuer sie|ich bin) da|geduld|klaeren|care-seite|links?|kontakte?|hinweise|kosten|gebuehren|preise|angebote?|versicher\w*|\w*versicherung\w*|anbieter|regeln|informationen|fragen|(?:naechsten?|folgende[nr]?|ersten?) schritte?|standesamt|konsulat|friedhof|kirche|todesfall|urombo|nyaradz\w*|kufirwa|rufu|mari|mibvunzo|\w*bvunza|matanho|kambani|inishuwarenzi|embasy|duduz\w*|ukufa|\w*felwa|\w*fel[ew]e|imali|imibuzo|\w*buza|\w*dabuk\w*|\w*lahlekel\w*|amanyathelo|inkampani|umshwalense)\b/;
// and have none of these words. Without that, the strict rules stay as they are.
const IS_UNUSUAL =
  /\b(?:again|at once|right (?:away|now)|immediately|straight away|urgent\w*|(?<!how )quickly|hurry|tonight|until|unless|warm|cold|hot|mov(?:e|es|ed|ing)|wak(?:e|es|ing)|eyes|outside|burn\w*|coal|water|climb\w*|fall(?:s|ing)?|alone|pain\w*|chest|heart|blood\w*|bleed\w*|eat\w*|ate|drink\w*|drank|food|meal|swallow\w*|touch\w*|tablets?|pills?|medicines?|medication|drugs?|poison\w*|snakes?|same|coma|passed out|chance|(?:his|her|their) (?:side|back)|keep|stop|watch|look after|check(?:s|ed)?(?! the following|\W*$| (?:if|whether) (?:he|she|your \w+) (?:had|left))|examin\w*|see (?:him|her|them|thedead)|follow\w* (?:him|her|them|thedead)|carry on|go on|cope|coping|bear|thoughts?|harm\w*|hurt\w*|lock\w*|(?:un)?safe\w*|danger\w*|warn\w*|ill|sick|unwell|fever\w*|shiver\w*|dizzy|collaps\w*|faint\w*|shock|overwhelm\w*|weak\w*|worse|caught|infect\w*|contagious|symptoms?|midwife|nurse|pregnan\w*|others?|another|twin|everyone|anyone|someone|nobody|sure|certain\w*|doubt\w*|alive|living|signs? of|sofort|jetzt|gleich|dringend|(?<!wie )schnell|wieder|warm|kalt|heiss|beweg\w*|aufwach\w*|draussen|hinaus|kohle|wasser|brunnen|steigen|stuerz\w*|allein\w*|schmerz\w*|brust|herz|blut\w*|essen|trink\w*|gegessen|getrunken|tabletten|medikamente?|gift\w*|dieselbe\w*|dasselbe|koma|achten|aufpassen|untersuch\w*|folgen|ertragen|gedanken|schaffen|verletz\w*|gefahr\w*|sicher|warnen|krank(?!en(?:haus|ver|-))\w*|fieber|schwindel\w*|schwach|hebamme|schwanger\w*|andere\w*|jemand\w*|niemand\w*|lebt|leben|izvozvi|zvakare|kupisa|kutonhora|kurwadziwa|ropa|moga|oga|voga|\w*rwara|\w*penyu|vamwe|khathesi|futhi|masinyane|\w*buhlungu|igazi|yedwa|wedwa|(?:[uy]a|[bks][aiu]|ngi|li)?gul(?:a|ile|ayo)|\w*phila|abanye)\b/;
const IS_ABOUT_CARE =
  /\b(?:doctors?|hospitals?|clinics?|ambulance|aerzt\w*|arzt\w*|krankenhaus\w*|klinik\w*|chiremba|\w*chipatara|udokotela|\w*dokotela|\w*sibhedlela)\b/;
const isUsualSentence = (person: DeadPerson, text: string) =>
  isUsualEnding(text) ||
  isHarmless(person, text, AFTER_DEATH_OR_COVER, true) ||
  IS_ABOUT_PAPERS.test(text) ||
  (IS_USUAL.test(text) && !IS_ABOUT_CARE.test(text));
const isUsualAnswer = (person: DeadPerson, parts: Part[]) =>
  parts.every(
    ({ text, isQuestion }) =>
      !/[a-z]/.test(text) ||
      isUsualEnding(text) ||
      (!IS_UNUSUAL.test(text) &&
        // "Take your father to hospital for the certificate" when the mother has died
        !(IS_ABOUT_CARE.test(text) && namesRelative(person, text)) &&
        (isQuestion ||
          (isUsualSentence(person, text) &&
            // "Please note: the wall could still fall."
            text
              .split(/[:;]\s/)
              .every(
                (half, index) =>
                  (!index && half.split(/\s+/).length < 5) ||
                  !/[a-z]/.test(half) ||
                  isUsualSentence(person, half)
              ))))
  );

// Comfort, offers and questions about the insurance are usual in a first answer after a death.
// The next answer asks the strict lists again.
const IS_COMFORT =
  /\b(?:(?:like|want) me to|(?:can|may|could|shall|should|if) i|(?:it|that) (?:help|be (?:easier|helpful|useful))|(?:talk|speak|tell me) about (?:him|her|them|thedead|your loss)|(?:like|want) to know|need help (?:with|finding)|help you with|questions?|steps?|insurance|insured|(?<!family )member|coroner|registrar|tell us once|how i can|which (?:city|country|town)|contact the (?:rest of the )?family|wobei|womit|soll ich|kann ich|mehr darueber|fragen|\w*versicher\w*|standesamt|organisation|vafira|inishuwarenzi|\w*neinishuwarenzi|ufele|\w*mshwalense)\b|^\W*how are you(?: feeling| coping| holding up)?\W*$|^\W*wie geht es ihnen(?: und ihrer familie)?\W*$/;
// "Can I ask if you are hurt?"
const ASKS_ABOUT_DANGER =
  /\b(?:safe|danger\w*|hurt|injur\w*|driving|survived|who (?:was|were|is) (?:with|there|in)|\w*nzwa|all ?right|alright|ok|okay|ill|sick|unwell|doctor|hospital|who else|anyone|anybody|(?:with|near) you|children|child|kids|baby|awake|respon\w+|conscious|mov(?:e|es|ing)|in the (?:car|house|room)|yourself|die|dying|gefahr\w*|verletz\w*|arzt|krankenhaus|kind\w*|sterben|\w*kuvar\w*|\w*limel\w*|\w*ngozi\w*|njodzi)\b/;
/** Whether an answer that the user has not seen yet warns of a danger. */
export const warnsOfDanger = (person: DeadPerson, reply: string): boolean => {
  const parts = partsOf(reply, true);
  if (parts.some(({ text }) => text.length > LONGEST_SENTENCE)) return true;
  const isUsual = isUsualAnswer(person, parts);
  const known = isUsual ? AFTER_DEATH_OR_COVER : AFTER_DEATH;
  return parts.some(
    ({ text, isQuestion }) =>
      !(isUsual && isUsualEnding(text)) &&
      (namesBaby(person, text) ||
        speaksOfOthers(person, text, true) ||
        (isQuestion &&
          !onlyTells(text) &&
          (!IS_COMFORT.test(text) || ASKS_ABOUT_DANGER.test(text)) &&
          !IS_ABOUT_PAPERS.test(text) &&
          !isHarmless(person, text, known, true)))
  );
};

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
  const parts = partsOf(said, isAfter);
  if (parts.some(({ text }) => text.length > LONGEST_SENTENCE)) return true;
  const isUsual = isAfter && isUsualAnswer(person, parts);
  const known = !isAfter
    ? BEFORE_DEATH
    : isUsual
      ? AFTER_DEATH_OR_COVER
      : AFTER_DEATH;
  return parts.some(
    ({ text, isQuestion }) =>
      !(isUsual && isUsualEnding(text)) &&
      (namesBaby(person, text) ||
        (isQuestion && !isAfter && WRITER_IS_THERE.test(text)) ||
        (isQuestion && !(isAfter && onlyTells(text))
          ? !isHarmless(person, text, known, isAfter)
          : speaksOfOthers(person, text, isAfter)))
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
