export type ReplyLanguage = "en" | "de" | "sn" | "nd";
type Service = "ambulance" | "police" | "fire";
export type Country = {
  name: string;
  german?: string;
  named: RegExp;
  /** Also first names or ordinary words, so they count only after "in", "from" and the like. */
  onlyAsPlace?: string;
  numbers: Array<[number: string, note?: Service | "mobile" | "NetOne"]>;
  /** Health and crisis lines, which may stay in a reply. */
  other?: string[];
};

// Checked on 27 and 28 December 2026 on GOV.UK (the "Getting help" page of the travel
// advice for each country, and the page on 999 and 112), on the EU page about 112, on
// nhs.uk and 116117.de and, for 999 in Zimbabwe, on travel.gc.ca. Crisis lines are from
// the pages of the services that run them: childline.org.zw, sadag.org, gbv.org.za,
// samaritans.org, nationaldahelpline.org.uk, telefonseelsorge.de, hilfetelefon.de,
// 988lifeline.org and 988.ca. Add no number that such a page does not confirm.
export const EMERGENCY_COUNTRIES: Country[] = [
  {
    name: "Zimbabwe",
    german: "Simbabwe",
    named:
      /zimbabwe|simbabwe(?!r)|\bzim\b|harare|bulawayo|mutare|gweru|masvingo|chitungwiza|vic(?:toria)? ?falls|victoriaf(?:ä|ae)lle|kwekwe|kadoma|marondera|\bhwange|kariba|chinhoyi|bindura|beitbridge|rusape|chiredzi|zvishavane|gwanda|epworth|\bruwa\b|chegutu|karoi|chipinge|\bmbare\b|shurugwi|gokwe|plumtree|lupane|murehwa|mutoko|esigodini|murambinda|buhera|tsholotsho|(?:mount|mt\.?) darwin|filabusi|borrowdale|glen ?(?:view|norah)|warren park|budiriro|kuwadzana|dzivarasek\w+|mufakose|hatcliffe|hopley|domboshava|goromonzi|guruve|muzarabani|mvurwi|shamva|nyamapanda|\bh?wedza\b|\bgutu\b|bikita|jerera|mwenezi|rutenga|mberengwa|nkayi|maphisa|matobo|chimanimani|nyanyadzi|nkulumane|cowdray park|makokoba|entumbane|luveve|sakubva|mkoba/i,
    onlyAsPlace: "norton|nyanga|binga|triangle|highfield|zvimba|mazowe",
    numbers: [["112", "mobile"], ["114", "NetOne"], ["999"]],
    other: ["116"],
  },
  {
    name: "South Africa",
    german: "Südafrika",
    // East London is a South African city and also a part of London: name both countries.
    named:
      /south africa|ningizimu afrika|s(?:ü|ue)dafrika|mzansi|johannesburg|jo['’]?burg|cape town|kapstadt|pretoria|tshwane|durban|soweto|polokwane|bloemfontein|port elizabeth|gqeberha|east london|roodepoort|krugersdorp|vereeniging|witbank|gauteng|limpopo|mpumalanga|kwa[ -]?zulu|(?:eastern|western|northern) cape|sandton|midrand|randburg|centurion|benoni|boksburg|germiston|tembisa|kempton park|hillbrow|nelspruit|mbombela|rustenburg|pietermaritzburg|stellenbosch|musina (?:side|border|hospital)|beitbridge\W+(?:and\W+)?musina|musina\W+(?:and\W+)?beitbridge|\bkzn\b|diepsloot|khayelitsha|mitchells plain|gugulethu|katlehong|thokoza|vosloorus|mamelodi|soshanguve|atteridgeville|olievenhoutbosch|cosmo city|ivory park|orange farm|yeoville|umlazi|kwamashu|mdantsane|mahikeng|mafikeng|klerksdorp|potchefstroom|tzaneen|thohoyandou|makhado|louis trichardt|emalahleni|secunda|umhlanga|richards bay|\b(?:ku|mu|e|(?:si|ngi|ba|u)?se)?(?:jozi|joni|goli|thekwini)\b/i,
    onlyAsPlace: "kimberley|musina|alexandra|welkom",
    numbers: [
      ["112", "mobile"],
      ["10177", "ambulance"],
      ["10111", "police"],
    ],
    other: ["0800567567", "0800428428"],
  },
  {
    name: "United Kingdom",
    german: "Vereinigtes Königreich",
    named:
      /\b(?:ku|e)?u\.?k\b|united kingdom|great britain|\bbritain\b|gro(?:ß|ss)britannien|vereinigte[sn]? k(?:ö|oe)nigreich|england|ngilandi|scotland|schottland|(?<!new south )\bwales\b|northern ireland|nordirland|london|manchester|birmingham|\bleeds\b|glasgow|edinburgh|liverpool|bristol|leicester|sheffield|nottingham|coventry|cardiff|belfast|\bluton\b|slough|southend|bradford|newcastle|southampton|northampton|wolverhampton|milton keynes|swindon|portsmouth|plymouth|sunderland|middlesbrough|stoke-on-trent|peterborough|cambridge|oxford|norwich|exeter|swansea|aberdeen|dundee|doncaster|huddersfield|croydon|basingstoke|stockport|blackpool|ipswich|gloucester|\bessex\b|\bkent\b|surrey|sussex|cornwall|tyne and wear|west midlands|merseyside|telford|warrington|rotherham|barnsley|wigan|oldham|rochdale|walsall|solihull|west bromwich|colchester|chelmsford|basildon|harlow|watford|stevenage|maidstone|gillingham|eastbourne|bournemouth|cheltenham|wrexham|wakefield|grimsby|scunthorpe|hartlepool|gateshead|burnley|kettering|\bcorby\b|nuneaton|redditch|loughborough|inverness|(?<!new )\b[a-z]{3,}shire\b/i,
    onlyAsPlace:
      "brighton|darlington|bedford|blackburn|reading|hull|preston|bolton|crawley|derby|york|lincoln|chester",
    numbers: [["999"], ["112"]],
    other: ["111", "116123", "08082000247"],
  },
  {
    name: "Germany",
    german: "Deutschland",
    named:
      /germany|deutschland|jalimani|germani\b|berlin|hamburg|m(?:ü|ue)nchen|munich|frankfurt|k(?:ö|oe)ln\b|stuttgart|d(?:ü|ue)sseldorf|leipzig|dresden|hannover|n(?:ü|ue)rnberg|bremen|dortmund|duisburg|bochum|wuppertal|bielefeld|\bbonn\b|m(?:ü|ue)nster\b|mannheim|karlsruhe|wiesbaden|augsburg|aachen|\bkiel\b|l(?:ü|ue)beck|erfurt|rostock|\bmainz\b|kassel|freiburg|potsdam|heidelberg|darmstadt|regensburg|w(?:ü|ue)rzburg|magdeburg|ingolstadt|braunschweig|chemnitz|\bhalle\b|oldenburg|osnabr(?:ü|ue)ck|saarbr(?:ü|ue)cken|koblenz|g(?:ö|oe)ttingen|bremerhaven|heilbronn|pforzheim|paderborn|krefeld|m(?:ü|ue)lheim|oberhausen|solingen|leverkusen|remscheid|gelsenkirchen|m(?:ö|oe)nchengladbach|wolfsburg|salzgitter|hildesheim|recklinghausen|bottrop|cottbus|zwickau|schwerin|reutlingen|t(?:ü|ue)bingen|konstanz|bayreuth|bamberg|erlangen|kaiserslautern|ludwigshafen|offenbach|flensburg|nrw|nordrhein|bayern|bavaria|hessen|sachsen/i,
    onlyAsPlace: "essen|cologne|ulm",
    numbers: [["112"], ["110", "police"]],
    other: ["116117", "116123", "116016", "08001110111", "08001110222"],
  },
  {
    name: "EU",
    named:
      /\bE\.?U\b|european union|europ(?:ä|ae)ische union|austria|(?:ö|oe)sterreich|belgi(?:um|en)|bulgari(?:a|en)|croatia|kroatien|cyprus|zypern|czech|tschechi|denmark|d(?:ä|ae)nemark|estonia|estland|finland|finnland|france|frankreich|greece|griechenland|hungary|ungarn|(?<!northern )ireland|\birland|\bital(?:y|ien)|latvia|lettland|lithuania|litauen|luxemb(?:o)?urg|\bmalta\b|netherlands|niederlande|holland|poland|\bpolen\b|portugal|romania|rum(?:ä|ae)nien|slovakia|slowakei|slovenia|slowenien|\bspain|spanien|sweden|schweden|\bwien\b|\bgraz\b|salzburg|prague|\bprag\b|\brome?\b|\bmilano\b|mailand|naples|athens|budapest|bucharest|krak(?:o|ó)w|antwerp|marseille|helsinki|galway|limerick|brussels|br(?:ü|ue)ssel|copenhagen|dublin|amsterdam|rotterdam|warsaw|lisbon|madrid|barcelona|stockholm/i,
    onlyAsPlace: "milan|roma|paris|cork|vienna|lyon",
    numbers: [["112"]],
  },
  {
    name: "USA",
    named:
      /\be?(?:ku)?usa\b|\bu\.s\.|united states|vereinigte[n]? staaten|\b(?:in|to|from) the states\b|(?<!south |latin )\bamerica\b|\bamerika\b|\bmelika\b|texas|alabama|new york|new jersey|new hampshire|california|los angeles|san francisco|philadelphia|minnesota|minneapolis|michigan|detroit|illinois|pennsylvania|arizona|colorado|seattle|tennessee|kentucky|oklahoma|massachusetts|(?:north|south) carolina|atlanta|chicago|indianapolis|washington,? d\.? ?c/i,
    onlyAsPlace:
      "us|dallas|denver|houston|washington|boston|florida|georgia|ohio|maryland|virginia",
    numbers: [["911"]],
    other: ["988"],
  },
  {
    name: "Canada",
    german: "Kanada",
    named:
      /canada|kanada|ontario|british columbia|saskatchewan|manitoba|toronto|vancouver|calgary|edmonton|ottawa|montr(?:e|é)al|winnipeg|mississauga|brampton/i,
    onlyAsPlace: "alberta",
    numbers: [["911"]],
    other: ["988"],
  },
  {
    name: "Australia",
    german: "Australien",
    named:
      /australi(?:a|en)|melbourne|brisbane|canberra|new south wales|queensland/i,
    onlyAsPlace: "sydney|perth|adelaide",
    numbers: [["000"]],
  },
  {
    name: "New Zealand",
    german: "Neuseeland",
    named: /new zealand|neuseeland|auckland|christchurch/i,
    onlyAsPlace: "wellington|hamilton",
    numbers: [["111"]],
  },
  {
    name: "Botswana",
    german: "Botsuana",
    named: /botswana|botsuana|gaborone|francistown|kasane/i,
    onlyAsPlace: "maun",
    numbers: [
      ["997", "ambulance"],
      ["998", "fire"],
      ["999", "police"],
    ],
  },
  {
    name: "Zambia",
    german: "Sambia",
    named:
      /zambia|sambia|lusaka|ndola|\bkitwe\b|\blivingstone (?:side|town|city|central|hospital|airport|border)|falls\W+(?:and\W+)?livingstone\b/i,
    onlyAsPlace: "livingstone",
    numbers: [
      ["992", "ambulance"],
      ["993", "fire"],
      ["991", "police"],
    ],
  },
  {
    name: "Mozambique",
    german: "Mosambik",
    named: /mo(?:z|ç)ambique|mosambik|maputo|chimoio/i,
    onlyAsPlace: "beira",
    numbers: [["112"]],
  },
  {
    name: "Namibia",
    named: /namibia|windhoek|windhuk|swakopmund|walvis bay/i,
    numbers: [["112"], ["10111"], ["999"]],
  },
];

/** The list as Onesa's rules state it. */
export const EMERGENCY_NUMBER_RULE = EMERGENCY_COUNTRIES.map(
  ({ name, numbers }) =>
    `${name === "EU" ? "all other EU countries" : name} ${numbers
      .map(([number, note]) =>
        note === "NetOne"
          ? `${number} on NetOne`
          : note === "mobile"
            ? `${number} from a mobile`
            : note
              ? `${note} ${number}`
              : number
      )
      .join(", ")}`
).join("; ");

// "Zimbabwean" or "Romanians" says who someone is, not where. "The Zambian side" is a place.
const NATIONALITY =
  /\b(?:zimbabwea|south africa|america|australia|zambia|namibia|botswana|austria|bulgaria|croatia|estonia|latvia|lithuania|romania|slovakia|slovenia)ns?\b(?! (?:side|border|town|city|hospital|soil))/gi;
// Where someone comes from, or is not
const FROM_THERE =
  "(?:from|aus) (?:zimbabwe|simbabwe|south africa|s(?:ü|ue)dafrika|zambia|sambia|botswana|namibia|mozambique|mosambik|germany|the uk|england)\\b";
const LEFT_IT =
  "\\b(?:came|moved|arrived|flew|travell?ed)\\b[^.?!\\n]{0,40} from \\S+|\\b(?:not|nicht) (?:in )?(?:zimbabwe|simbabwe|south africa|s(?:ü|ue)dafrika)\\b";
const ELSEWHERE = new RegExp(
  `(?<!\\b(?:calling|phoning|writing|speaking|call) )\\b${FROM_THERE}|${LEFT_IT}`,
  "gi"
);
// "I am from Zimbabwe" says less than "Hello from Zimbabwe", which counts if no other place is named.
const BORN_THERE = new RegExp(
  `(?:\\b(?:am|are|is|be|come|comes|originally|also|komme|kommen|bin|sind)|['’](?:m|re|s)) ${FROM_THERE}|${LEFT_IT}`,
  "gi"
);
// Shona and Ndebele attach "in" and "to" to the name: kuUK, muHarare, siseJozi.
const PLACE_PREFIX =
  /(?<![A-Za-z])((?:[Ss]i|[Nn]gi|[Uu]|[Bb]a)?[Ss]e|[Kk]u|[Mm]u|[Kk]wa|[Kk]o|e)(?=[A-Z])/g;

/** The listed countries that a text names, by country or by town. */
export function countriesIn(text: string): Country[] {
  const found = placesIn(text, ELSEWHERE);
  return found.length ? found : placesIn(text, BORN_THERE);
}
function placesIn(text: string, elsewhere: RegExp): Country[] {
  const places = text
    // "We are in SA", "tiri kuSA", but not "USA" or "VISA"
    .replace(/(?<![A-Z])R?SA\b/g, "South Africa")
    .replace(/\bin r?sa\b/gi, "in South Africa")
    .replace(NATIONALITY, " ")
    .replace(elsewhere, " ")
    // Food, but not "am Hamburger Hauptbahnhof"
    .replace(
      /\b(?:hamburg|frankfurt)ers?\b(?! \w*(?:bahnhof|hafen|stra))/g,
      " "
    )
    // Football clubs
    .replace(/\b\w+ united\b(?! (?:kingdom|states|arab))/gi, " ")
    .replace(PLACE_PREFIX, "$1 ")
    // "Help us" is not the country. "In the US" and "the US number" are.
    .replace(/(?<!\bthe )\bus\b/g, " ")
    .replace(/\b(?:[A-Z]{3,}|help) US\b/g, " ")
    .replace(/\bUS\b(?! ?-?(?:\$|dollar))/g, "USA");
  return EMERGENCY_COUNTRIES.filter(({ named, onlyAsPlace }) => {
    if (named.test(places)) return true;
    if (!onlyAsPlace) return false;
    const place = `(?:${onlyAsPlace})\\b(?!\\$)`;
    return new RegExp(
      `^[^\\w\\n]*${place}[^\\w\\n]*$|,\\s*${place}[^\\w\\n]*$|\\b(?:in|at|near|from|to|around|outside|aus|bei|nach|ku|mu|ko|e|(?:si|ngi)?se)\\s+(?:the\\s+)?${place}`,
      "im"
    ).test(places);
  });
}

const notes: Record<ReplyLanguage, Record<string, string>> = {
  en: {},
  de: {
    ambulance: "Rettungsdienst",
    police: "Polizei",
    fire: "Feuerwehr",
    mobile: "Handy",
  },
  sn: {
    ambulance: "amburenzi",
    police: "mapurisa",
    fire: "moto",
    mobile: "nharembozha",
  },
  nd: {
    ambulance: "i-ambulensi",
    police: "amapholisa",
    fire: "umlilo",
    mobile: "umakhalekhukhwini",
  },
};
const callForHelp: Record<ReplyLanguage, string> = {
  en: "If someone is in danger, call the local emergency number or go to the nearest hospital now.",
  de: "Wenn jemand in Gefahr ist, rufen Sie jetzt den örtlichen Notruf an oder fahren Sie ins nächste Krankenhaus.",
  sn: "Kana pane munhu ari munjodzi, fonera nhamba yerubatsiro rwechimbichimbi yemunzvimbo yako kana kuenda kuchipatara chiri pedyo izvozvi.",
  nd: "Nxa kulomuntu osengozini, fonela inombolo yezimo eziphuthumayo yendawo yakho kumbe uye esibhedlela esiseduze khathesi.",
};

/** An answer without the line that `emergencyLine` has put above it */
export const withoutEmergencyLine = (answer: string): string =>
  Object.values(callForHelp).reduce((text, line) => {
    const start = text.indexOf(line);
    if (start < 0) return text;
    const rest = text.slice(start + line.length);
    // "Zimbabwe: 112 (mobile), 114 (NetOne), 999."
    return (
      text.slice(0, start) +
      rest.replace(/^(?: [^.:\n]{2,40}: \d[^.\n]*\.)+/, "")
    );
  }, answer);

/** Tells people in danger to call for help, with the checked numbers of each country. */
export function emergencyLine(
  language: ReplyLanguage,
  countries: Country[]
): string {
  const lists = countries.map(country => {
    const name = (language === "de" && country.german) || country.name;
    const numbers = country.numbers.map(([number, note]) =>
      note ? `${number} (${notes[language][note] ?? note})` : number
    );
    return `${name}: ${numbers.join(", ")}.`;
  });
  return [callForHelp[language], ...lists].join(" ");
}
