import { mayBeInDanger } from "./catalogueContext";
import {
  countriesIn,
  emergencyLine,
  type Country,
  type ReplyLanguage,
} from "./emergencyNumbers";

/**
 * Onesa has no source for phone numbers, and the AI services do not always follow the
 * rule against writing them. This hides each number that is neither on the checked list
 * nor typed by the user.
 *
 * Only the number goes. Cutting out its sentence could also cut "do NOT" from a warning,
 * and putting a checked number in its place could turn "there is no 911 here" into a
 * lie. The checked numbers go above the reply instead.
 */
type ChatMessage = { role: string; content: string };
type Found = { start: number; end: number; raw: string; digits: string };

const removedNumber: Record<ReplyLanguage, string> = {
  en: "[number removed]",
  de: "[Nummer entfernt]",
  sn: "[nhamba yabviswa]",
  nd: "[inombolo isusiwe]",
};
const removedNote: Record<ReplyLanguage, string> = {
  en: "I removed a phone number because I could not check it.",
  de: "Ich habe eine Telefonnummer entfernt, weil ich sie nicht prüfen konnte.",
  sn: "Ndabvisa nhamba yefoni nokuti handina kukwanisa kuiongorora.",
  nd: "Ngisuse inombolo yefoni ngoba angikwazanga ukuyihlola.",
};
const lookItUp: Record<ReplyLanguage, string> = {
  en: "Please look it up on the official website.",
  de: "Bitte sehen Sie auf der offiziellen Website nach.",
  sn: "Ndapota itsvage pawebhusaiti yepamutemo.",
  nd: "Ngicela uyidinge kuwebhusayithi esemthethweni.",
};

// ---- Finding numbers

// What people put between digits: "+263 (0)242 251-180", "030/206 22 63".
const SEPARATOR =
  "[ \\t\\u00a0\\u2000-\\u200b\\u202f\\u2060.()\\[\\]/\\u2010-\\u2015\\u2212-]";
// Shona and Ndebele can write a short word against the number: "pa994".
const NUMBER = new RegExp(
  `(?:(?<![A-Za-z0-9/#]|\\d[.,:])|(?<=(?<!\\d)(?:112|911|99\\d),)|(?<=[A-Za-z]/)|(?<=(?<![A-Za-z])[a-z]{1,5}))` +
    `[+(\\[]{0,3}\\d(?:${SEPARATOR}{0,3}\\d){0,150}(?![A-Za-z0-9])`,
  "g"
);
const DAY = "(?:0?[1-9]|[12]\\d|3[01])";
const MONTH = "(?:0?[1-9]|1[0-2])";
const YEAR = "(?:19|20)\\d\\d";
const MASKED = new RegExp(
  [
    // Addresses of pages
    "\\]\\([^)]*\\)|\\bhttps?://\\S+|\\bwww\\.\\S+",
    // Dates: 05.03.2027, 5/3/27, 05 03 1990, 2027-03-05, 05.-19.03.2027, 03/2027
    `(?<![\\d+]|\\d[ .])${DAY}\\.?\\s?[\\u2013-]\\s?${DAY}[./]${MONTH}[./](?:${YEAR}|\\d\\d)?(?!\\d)`,
    `(?<![\\d+]|\\d[ .])${DAY}([./-])${MONTH}\\1(?:${YEAR}|\\d\\d)(?!\\d)`,
    `(?<![\\d+]|\\d )${DAY} ${MONTH} ${YEAR}(?! ?\\d)`,
    `(?<![\\d+]|\\d[ .])${DAY}([./])${MONTH}\\.?\\s?[\\u2013-]\\s?${DAY}\\2${MONTH}(?:\\2${YEAR})?(?!\\d)`,
    `(?<![\\d+])${YEAR}-\\d\\d-\\d\\d(?!\\d)`,
    `(?<![\\d+])${MONTH}/${YEAR}(?!\\d)`,
    // Bank accounts
    "\\b[A-Z]{2}\\d\\d(?: ?[\\dA-Z]{4}){3,7}(?: ?\\d{1,3})?\\b",
  ].join("|"),
  "g"
);

// Short emergency numbers in use somewhere in the world. The second list is so typical
// that in danger it needs no word such as "call": "until 911 arrives".
const EMERGENCY =
  /^(?:000|11[0-9]|12[23]|144|155|19[0-9]|911|99[1-9]|10111|10177)$/;
const ALWAYS_EMERGENCY = /^(?:000|911|99[1-9]|10111|10177)$/;
const ALTERNATIVE = /^(?:000|11[0-9]|911|99[1-9])$/;

const digitsOf = (text: string) => text.replace(/\D/g, "");

/** Splits "0242 771 221 / 0772 123 456" and "999/994", but not "030/206 22 63". */
function splitNumbers(raw: string, start: number): Found[] {
  const found: Found[] = [];
  let from = 0;
  let to = 0;
  const add = () => {
    // In "(995)" and "(MARS 0242 771 221)" the bracket belongs to the sentence.
    if (/^[([]+[^)\]]*$/.test(raw.slice(from, to)))
      from += /^[([]+/.exec(raw.slice(from, to))![0].length;
    const text = raw.slice(from, to);
    found.push({
      start: start + from,
      end: start + to,
      raw: text,
      digits: digitsOf(text).replace(/^00(?=\d{7})/, ""),
    });
  };
  for (const { 0: group, index } of Array.from(raw.matchAll(/[+(\[]*\d+/g))) {
    const between = raw.slice(to, index!);
    const current = raw.slice(from, to).replace(/^[([]+/, "");
    const { length } = digitsOf(current);
    const isLocal = !/^[+0]/.test(current);
    const startsAnew = /^[([]*(?:\+|0(?!00$)\d\d)/.test(group);
    const isNew =
      group.includes("+") ||
      // "+263 242 771 221 (24 hours)", "0242 771 221 - 24 hours"
      (length >= 9 &&
        (startsAnew || /^[([]/.test(group) || /\s\S\s/.test(between))) ||
      (length >= 7 && (startsAnew ? /\// : /\s\/\s/).test(between)) ||
      // "1. 0772 123 456", "995 (24 hours)", but not "1 (800) 222 1222"
      (isLocal &&
        startsAnew &&
        /[\s/]/.test(between) &&
        digitsOf(raw.slice(index!)).length >= 9) ||
      (isLocal && length >= 3 && /^[([]/.test(group)) ||
      // "999/994", but not "190/110"
      (/^\s?[/\u2013-]\s?$/.test(between) &&
        /^\d{3}$/.test(current) &&
        /^\d{3}$/.test(group) &&
        ((ALTERNATIVE.test(current) && ALTERNATIVE.test(group)) ||
          ALWAYS_EMERGENCY.test(current) ||
          ALWAYS_EMERGENCY.test(group))) ||
      // "995 / 0800 4 4 4 4", "994 24 hours a day", "995 – 24/7", "993 / 783981"
      (ALWAYS_EMERGENCY.test(current) &&
        (startsAnew ||
          (/^\d{1,2}$/.test(group) && /^[ /\u2010-\u2015-]+$/.test(between)) ||
          (/^\d{5,}$/.test(group) && /[/\u2010-\u2015-]/.test(between))));
    if (length && isNew) {
      add();
      from = index!;
    }
    to = index! + group.length;
  }
  add();
  return found;
}

function numbersIn(text: string): Found[] {
  const visible = text.replace(MASKED, match => "#".repeat(match.length));
  return Array.from(visible.matchAll(NUMBER)).flatMap(match =>
    splitNumbers(match[0], match.index!)
  );
}

// ---- Deciding which of them are phone numbers

const CALL =
  "call|calling|dial|diall?ing|ring|phone|text|sms|whatsapp|contact|reach(?:ed)?(?![\\s*_]*$)|try|trying|tel|telephone|mobile|cell|anrufen|rufen|rufe?|ruft|wähle|wählen|wählt|[a-z]*telefon|[a-z]*foner\\w*|fonai?|📞|☎️?|[a-z]*fonel\\w*|[a-z]*shayel\\w*|ucingo|hotline|helpline|erreich\\w*|daidz\\w*|runhare|nhare";
const SERVICE =
  "(?:ye|ne|we)?-?ambulances?|ambulanz|(?:[a-z]{1,3}-?)?ambulensi|[a-z]{0,3}amburenzi|ems|paramedics?|police|polizei|[a-z]{0,3}mapurisa|[a-z]{0,3}mapholisa|zrp|fire|moto|umlilo|feuerwehr|emergency|emergencies|[a-z]*notruf\\w*|notfall|notarzt|rettung\\w*|krankenwagen|hospital|clinic|klinik|krankenhaus|chipatara|isibhedlela|[a-z]*helpline|hotline|lifeline|childline|crisis line|poisons?(?: \\w+){0,2}|sanität\\w*|samaritans|telefonseelsorge|(?:ye|dze|re)rubatsiro|chechimbichimbi|rwechimbichimbi|eziphuthumayo";
// Words that may stand between those and the number. Any other word ends the link:
// "call an ambulance if the lower number is 110" is about blood pressure.
const FILLER =
  "now|immediately|right|away|straight|directly|again|them|us|me|him|her|it|the|an?|your|our|their|for|on|at|via|to|is|are|there|you need|lautet|hat die nummer|ndi|yi|idzi|of|under|local|national|toll|free|emergency|numbers?|no\\.?|services?|line|brigade|department|central|control|desk|nhs|ambulances?|police|fire|hotline|helpline|and|or|out|home|shout|hello|sofort|jetzt|bitte|sie|den|die|das|der|dem|ist|unter|mit|einen?|nummer|notruf\\w*|krankenwagen|polizei|feuerwehr|rettungs\\w*|und|oder|izvozvi|zvino|pa|ku|u|kana|nhamba|panhamba|amburenzi|mapurisa|khathesi|manje|kumbe|inombolo|engu|ngu|i-ambulensi|amapholisa";
const MARKS = '[\\s*_:=,;(\\["“„|\\u2013\\u2014-]';
const linked = (words: string) =>
  new RegExp(
    `(?<![A-Za-z])(?:${words})(?![A-Za-zäöüß])(?:${MARKS}|\\)|[.](?= ?\\S*$)){0,6}(?:(?:${FILLER})(?![A-Za-zäöüß])${MARKS}{0,5}){0,9}(?:${MARKS}{0,5}|[a-z]{1,5}-?)$`,
    "i"
  );
const AFTER_CALL = linked(CALL);
const AFTER_SERVICE = linked(SERVICE);
// "995 (police)", "999 for an ambulance". Not "115 police stations".
const BEFORE_SERVICE = new RegExp(
  `^[*_]*\\s*(?:[(:=\\u2013\\u2014-]|for|is|für|ist)\\s*(?:(?:${FILLER}|public|private)\\s+){0,3}(?:${SERVICE})(?![A-Za-zäöüß])`,
  "i"
);
// "Call the Kenya Red Cross on 1199". Not "call a doctor if the pulse stays at 110".
const CALL_SOMEONE_ON = new RegExp(
  `(?<![A-Za-z])(?:${CALL})(?![A-Za-zäöüß])(?:(?!\\b(?:if|when|while|because|wenn|falls|weil|kana|nxa|uma)\\b)[^.!?;\\d]){1,60}\\s(?:(?:on|at|unter)[\\s*_:]+|(?:pa|ku|panhamba|ngo|ko)[\\s*_:-]*)$`,
  "i"
);
// Countries that are not on the checked list, as in "Schweiz 144"
const OTHER_COUNTRY =
  /(?:schweiz|switzerland|(?:ö|oe)sterreich|austria|ken[yi]a|malawi|tan[sz]ania|uganda|rwanda|nigeria|ghana|lesotho|eswatini|swaziland|ethiopia|dubai|uae|emirates|qatar|saudi arabia|china|japan|india|indien|thailand|turkey|t(?:ü|ue)rkei)[\s:*_(\u2013-]*$/i;
const HAS_SERVICE = new RegExp(
  `(?<![A-Za-z])(?:${SERVICE})(?![A-Za-zäöüß])`,
  "i"
);
const FOR_HELP =
  /ambul|amburenz|paramedic|emergenc|notruf|notarzt|rettung|krankenwagen|chimbichimbi|eziphuthumayo|\bmars\b/i;
const NAME_BEFORE =
  /[A-Za-z)][*_]*\s*(?:[:(|\u2013\u2014]|\s-|\son\s)[\s*_|(]*$/;
const ENDS =
  /^[\s*_)\]"”’]*(?:$|[.,;:!?|/([=\u2192\u2013\u2014-]|(?:erreich\w*|connects?|now|or|and|for|to|from|if|is|will|immediately|at|any|day or night|per|24|sofort|an|oder|und|für|izvozvi|khathesi|manje|kana|kumbe)\b)/i;
const UNIT =
  /^[\s*_-]*(?:(?:to|bis|or|oder|kusvika|kusiya|kuya)(?: ku)?[\s-]+\d+[\s-]*)?(?:[%°€$£×#]|\/\s?(?:min\w*|h|hour|dl|kg|l)\b|of (?:19|20)\d\d|(?:per|pro|a|an) (?:min\w*|hour|day|night|week|month|stunde|tag|kg|person)|(?:us[ -]?)?dollars?|(?:mg|mcg|µg|g|kg|gram\w*|ml|cl|l|cm|m|km|mm|mmhg|mmol|bpm|kcal|mah|c|f|v|volts?|watts?|inch\w*|degrees|grad|eur|euros?|usd|gbp|pounds?|zar|rand|zig|percent|prozent|times|mal|fach|min|minut\w*|paminit\w*|maminit\w*|ngomzuzu|imizuzu|hours?|hrs|uhr|stunden?|seconds?|sekunden?|days?(?! (?:or|and) night)|tagen?|tage|weeks?|wochen?|months?|monaten?|monate|years?|jahren?|jahre|beats?|pushes|compressions?|kompressionen|people|personen|metres?|meters?|metern?|miles?|kilomet\w+|milli\w+|micro\w+|mikro\w+)(?![\wäöüß]))/i;
// "Above 110 is an emergency" and "Emergency: 180 or higher" tell when to go to hospital.
const LIMIT_BEFORE =
  /(?:\b(?:above|over|below|than|exceeds?|reaches|über|als|pamusoro pe|ngaphezu kuka-?)|[<>≤≥])[\s*_]*$/i;
const LIMIT_AFTER =
  /^[\s*_]*(?:\+|(?:(?:or|and) (?:higher|more|above|over|greater|lower|less|below|under)|(?:oder|und) (?:höher|mehr|darüber|niedriger|weniger|darunter)|kana (?:kupfuura|pamusoro|pasi)|kumbe (?:ngaphezulu|ngaphansi)|(?:is|are) an? (?:medical )?emergency(?! (?:number|line|service|call)))(?![\wäöüß]))/i;
// "For example, 0772 123 456", "numbers look like +263 77 123 4567"
const EXAMPLE =
  /\b(?:example|e\.g\.|like|as|format|beispiel(?:sweise)?|B\.|wie|als|muenzaniso|isibonelo)[\s:,*_("“„]*$/i;
const CURRENCY = /(?:[$€£]|\b(?:USD|EUR|GBP|ZAR|ZiG))[\s*_]*$/;
const STREET =
  /^\s+(?:[A-ZÄÖÜ][\wäöüß'’-]*\s+){1,3}(?:Road|Rd|Street|St|Avenue|Ave|Drive|Dr|Way|Lane|Close|Strand|House)\b/;
const ADDRESS =
  /\b(?:house|flat|stand|erf|plot|room|unit|block|apartment|apt|ward|zimmer|hausnummer|imba|indlu)\s*(?:number|no\.?|nhamba|inombolo)?\s*$/i;
const CODE =
  /\b(?:(?:company|registration|account|tracking|policy|reference|passport|tariff|customs|hs|id)\s(?:code|number|no\.?)|(?:zolltarif|konto|firmen|ausweis|pass)nummer|(?:branch|sort) code|isbn|hs)\b[^.]{0,45}$/i;
const TIMES =
  /^(?:(?:[01]\d|2[0-4])[.:]?|\d[.:])[0-5]\d(?:\s?[/\u2013-]\s?(?:[01]\d|2[0-4])[.:]?[0-5]\d)+$/;
// "771221/2" and "251705 / 707721" are two lines of one office.
const WITH_EXTRA_LINES =
  /^(?:\d{5,7}|\d{3} \d{3})(?:\s?\/\s?(?:\d{1,2}|\d{5,7}|\d{3} \d{3}))+$/;
// "in Zimbabwe", "(Zimbabwe)" and "muZimbabwe" in "The emergency number in Zimbabwe is 119"
const PLACE_PHRASE =
  /\s*(?:\b(?:in|im|for|of|für|across|throughout)\s+(?:the\s+|der\s+)?|\b(?:e|[km]u|(?:si)?se)(?=[A-Z])|\((?=[A-Z][\w ]*\)))[A-Z][\w’'-]*(?: [A-Z][\w’'-]*){0,2}\)?/g;

/** "100–160" for a pulse: a range rises. Phone numbers are written with a hyphen. */
function isRange(raw: string): boolean {
  const [, from, dash, to] =
    /^(\d{2,3}(?:\.\d)?)\s?([\u2010-\u2015-])\s?(\d{2,3}(?:\.\d)?)$/.exec(
      raw
    ) ?? [];
  return Number(from) < Number(to) && (dash === "\u2013" || Number(to) <= 250);
}

function isPhoneNumber(
  { start, end, raw, digits }: Found,
  sentence: string,
  inDanger: boolean
): boolean {
  // The words near the number decide. Reading more of a long line takes too long.
  const before = sentence.slice(Math.max(0, start - 150), start);
  const after = sentence.slice(end, end + 80);
  const { length } = digits;
  // Codes for mobile money: *111#
  if (/^#|^\*\d/.test(after) || length > 15) return false;
  const withoutPlace = before.replace(PLACE_PHRASE, " ");
  const follows = (words: RegExp) =>
    words.test(before) || words.test(withoutPlace);
  const isCalled = follows(AFTER_CALL) || CALL_SOMEONE_ON.test(before);
  const isNamed = isCalled || follows(AFTER_SERVICE);

  // "Klinik: 08.00–17.00 Uhr", "Clinic: 0800-1700", but not "Clinic: 0800-1234"
  if (TIMES.test(raw))
    return (
      isNamed &&
      !UNIT.test(after) &&
      ((isCalled && !/\./.test(raw)) || /[1-46-9](?![\d.:])/.test(raw))
    );
  if (/^[([]*(?:\+|00\d?)/.test(raw) && digits !== "000") return length >= 8;
  // HS codes, exchange rates and Zimbabwean identity numbers
  if (/^\d{4}(?:\.\d\d){1,3}$|^0\.\d+$/.test(raw)) return false;
  if (/^\d\d-\d{6,7}$/.test(raw) && /^ ?[A-Z] ?\d\d\b/.test(after))
    return false;
  // "From the USA, dial 011 263"
  if (/^0\d{0,3} ?(?:263|27|44|49)$/.test(raw)) return false;
  if (/^[([]*0\d/.test(raw) && digits !== "000") {
    if (length <= 8 && CODE.test(before)) return false;
    return length >= 7 || (length === 6 && (isNamed || inDanger));
  }
  // American numbers, and others with the country code but no plus sign
  if (/^(?:1[ .-]?)?[([]?\d{3}[)\]]?[ .-]\d{3}[ .-]\d{4}$/.test(raw))
    return true;
  if (/^(?:263|27|44|49)\d{9,10}$/.test(digits) && !digits.endsWith("000"))
    return true;
  // Not "130–139/80–89", which has ten digits
  if (/^1(?:\d{10}|[38]00[ -]?\d{2,3}[ -]?\d{2,4})$/.test(raw)) return true;

  if (UNIT.test(after) || STREET.test(after) || CURRENCY.test(before))
    return false;
  if (!isNamed && isRange(raw)) return false;
  if (length >= 5 && !EMERGENCY.test(digits)) {
    const isAmount = /^\d{1,3}(?:[ .]\d{3})*$/.test(raw);
    if (
      (/\//.test(raw) && !WITH_EXTRA_LINES.test(raw)) ||
      /^\d+\.\d+$/.test(raw) ||
      /^(?:19|20)\d\d\s?[\u2013-]\s?(?:19|20)\d\d$/.test(raw) ||
      (!ENDS.test(after) && !(isCalled && length >= 6))
    )
      return false;
    if (/000$/.test(raw) && (isAmount || /^\d+$/.test(raw)))
      return inDanger && HAS_SERVICE.test(before) && NAME_BEFORE.test(before);
    if (isNamed) return true;
    // "Avenues Clinic: 251 180", "MRI Botswana 390 3066"
    return (
      inDanger &&
      (NAME_BEFORE.test(before) ||
        (!isAmount && /^\d{2,4}[ -]\d{3,4}(?:[ -]\d{3,4})?$/.test(raw)))
    );
  }

  if (!/^[([]?(?:\d{3,5}|\d([ -])\d\1\d)$/.test(raw)) return false;
  if (
    !ALWAYS_EMERGENCY.test(digits) &&
    (LIMIT_BEFORE.test(before) || LIMIT_AFTER.test(after))
  )
    return false;
  if (EMERGENCY.test(digits)) {
    if (isNamed || BEFORE_SERVICE.test(after)) return true;
    const isAlone = /^[\s*_|•-]*$/.test(before) && /^[\s*_|.]*$/.test(after);
    if (ADDRESS.test(before)) return false;
    return inDanger
      ? isAlone || ALWAYS_EMERGENCY.test(digits) || OTHER_COUNTRY.test(before)
      : // "Police (general): 995", "| 995 | Police |"
        ALWAYS_EMERGENCY.test(digits) &&
          ENDS.test(after) &&
          HAS_SERVICE.test(`${before} ${after}`);
  }
  // Other short numbers, such as 988 or 1199
  if (digits.endsWith("00") || !ENDS.test(after)) return false;
  const isYear = /^(?:19|20)\d\d$/.test(digits);
  return (
    (isCalled && (inDanger || !isYear)) ||
    (isNamed && !isYear) ||
    (inDanger && BEFORE_SERVICE.test(after))
  );
}

// "0242 251180 bis 8" and "251180-5" are several lines of one office.
const LAST_LINE =
  /^\s?(?:bis|to|[-\u2013/])\s?\d{1,2}(?=[\s*_]*(?:[).,;:!?|]|$))(?![.:]\d)/i;
// "911, 999 or 112": these belong together.
const BETWEEN =
  /^[\s*_,/)]*(?:(?:or|oder|and|und|kana|kumbe|loba|&)[\s*_(]+(?:pa|ku|u)?-?)?$/i;

function phoneNumbersIn(sentence: string, inDanger: boolean): Found[] {
  const numbers = numbersIn(sentence);
  const isPhone = numbers.map(number =>
    isPhoneNumber(number, sentence, inDanger)
  );
  // The other half of "0242 771 221 or 701 555" and of "995 or 1199"
  const isNextTo = (index: number, other: number) => {
    if (!isPhone[other]) return false;
    const [{ start, end, raw, digits }, near] = [
      numbers[index],
      numbers[other],
    ];
    const isAlike =
      near.digits.length > 5
        ? digits.length > 5
        : // Not the "24/7" of "999, 24/7"
          /^[([]?\d{3,6}$/.test(raw) && !/[1-9]00$/.test(digits);
    const between =
      index < other
        ? sentence.slice(end, near.start)
        : sentence.slice(near.end, start);
    return (
      isAlike &&
      BETWEEN.test(between) &&
      !UNIT.test(sentence.slice(end, end + 80))
    );
  };
  for (let i = 1; i < numbers.length; i += 1)
    isPhone[i] = isPhone[i] || isNextTo(i, i - 1);
  for (let i = numbers.length - 2; i >= 0; i -= 1)
    isPhone[i] = isPhone[i] || isNextTo(i, i + 1);
  return numbers.filter((_number, index) => isPhone[index]);
}

// ---- Where the user is

/** What the user said. The voice guides wrap it in a prompt that always names Zimbabwe. */
export function ownWords(message: string): string {
  if (!/^You are Onesa AI\b/.test(message)) return message;
  return (
    /^Visitor voice prompt: ([\s\S]*?)(?:\nAnswer with |$)/m.exec(
      message
    )?.[1] ?? ""
  );
}

// "We are in Harare", "my mother lives in Leeds". Not "What is the weather in Sydney?",
// "Can I work in the UK?" or "I am looking for a flat in Berlin".
const PERSON =
  "(?:i|we|he|she|they|(?:my|our)(?: (?!to\\b)\\w+){1,3}|ich|wir|er|sie|(?:meine?|unsere?)(?: [\\wäöüß]+){1,2})";
const NOW =
  "(?:(?:an? \\w+|all|both|back|still|now|right now|currently|here|based|living|staying|camping|working|studying|at (?:home|work|school|university|college)|noch|jetzt|gerade|derzeit|momentan|heute|seit \\w+|hier|zu hause)\\s+){0,2}";
// "at a lodge in", "on holiday in"
const STAY =
  "(?:(?:on|in|at|im|am|auf|zu)\\s+(?:(?:an?|the|our|my|einem|einer|dem|der)\\s+)?(?:[\\w'’]+\\s+){0,2}(?:holidays?|vacation|honeymoon|trip|safari|hotel|lodge|(?:guest ?)?house|flat|airport|wedding|funeral|urlaub|ferien|flughafen|besuch)\\s+)?";
// "We are in Cape Town next month" is a plan, not an address.
const NOT_LATER =
  "(?!\\s+(?:(?!(?:and|but|until|till|und|bis)\\b)[\\w'’äöüß-]+\\s+){1,4}(?:next\\s+(?!to\\b|door\\b)|nächste|in\\s+\\w+\\s+(?:weeks?|days|months?|wochen|tagen|monaten)\\b|(?:in|on|from|over|during|this|im|ab)\\s+(?:[\\w.]+\\s+)?(?:januar|februar|march|märz|april|ma[iy]\\b|jun[ei]\\b|jul[iy]\\b|august|september|o[ck]tober|november|de[cz]ember|summer|winter|christmas|easter|sommer)))";
const IS_THERE = new RegExp(
  `(?<!\\b(?:can|could|should|may|do|does|did|will|would|must|if|when|while|where|how|kann|darf|soll|muss|wenn|falls|wo)\\s)\\b(?:` +
    `(?:${PERSON}(?:\\s+(?:am|are|is|bin|sind|ist)|['’](?:m|re|s))|im|am)\\s+${NOW}${STAY}(?:in|near(?!\\s+the)|outside|bei|at(?!\\s+(?:home|work|school|church|an?|my|our|the|least|risk)\\b))${NOT_LATER}|` +
    `${PERSON}(?:\\s+(?:have|has)|['’](?:ve|s))\\s+been\\s+in(?=[^.!?\\n]{1,60}\\s(?:for|since)\\s)|` +
    `just\\s+(?:arrived|landed)\\s+(?:in|at)|(?<=^\\W*)(?:arrived|landed|currently)\\s+in|` +
    `${PERSON}\\s+(?:currently\\s+|now\\s+)?(?:live|lives|stay|stays|work|works|wohnen?|wohnt|leben?|lebt)\\s+(?:[\\w'’äöüß]+\\s+){0,3}in|` +
    `${PERSON}\\s+(?:(?:just|recently|have|has|finally)\\s+){0,2}(?:arrived|landed|moved|returned|got back|came(?= (?:back )?to\\b))\\s+(?:back\\s+)?(?:in|at|to))\\s|` +
    `\\b(?:ngi|si|u|ba)hlala\\b`,
  "i"
);
// "Ndiri kuHarare", "ndiri kushanda kuUK". Not "ndiri kutsvaga basa kuAmerica": I am looking for work there.
const IS_THERE_SHONA =
  /\b(?:tiri|ndiri|ari|vari|tinogara|ndinogara|ndasvika|tasvika)\s+(?:(?!ku(?!gara|ita|shanda|dzidza|rarama|rwara|rapwa|swera|shanya|zorora|mba|musha|basa|chikoro|chipatara)\w)\w+\s+){0,2}[km]u\w+(?:\s+(?![km]u|nezve)\w+)?/i;
// Not the English "use" and "used"
const IS_THERE_NDEBELE =
  /\b(?:[Nn]gi|[Ss]i|[Kk]u|[Bb]a|[Uu])se(?:[A-Z]|[a-z]{5})/;
const ASKS_WHERE =
  /\b(?:are you|is (?:he|she|it|this)|are they|you live|you based|you located|bist du|sind sie|ist (?:er|sie|das)|wohnen sie|wohnst du|uri|muri|ari|ukuphi|likuphi|ungaphi|lingaphi|use|lise)\b(?!(?: \w+)? (?:going|travel|visit|fly|plan|look|interest|head|mov))/i;
const BACK_HOME =
  /(?<!\b(?:got|get|came|come|coming|went|go|going|gone|brought|took|taken|arrived|am|are|was|were|be|been|just|['’]m|['’]re) )\bback home\b(?! (?:in|from|to|at)\b)|\bkumusha\b|\bekhaya\b/i;

/**
 * The places the user gave. In an emergency, a place from an earlier question does not
 * count unless the user said that someone is there: a flight to Sydney is no address.
 */
export function countriesNamedByUser(
  messages: ChatMessage[],
  inDanger: boolean
): Country[] {
  const firstDanger = messages.findIndex(
    ({ role, content }) =>
      role === "user" && mayBeInDanger(ownWords(content), [])
  );
  const dangerStarts = !inDanger
    ? 0
    : firstDanger < 0
      ? messages.length - 1
      : firstDanger;
  const placesSaid = ({ role, content }: ChatMessage, index: number) => {
    if (role !== "user") return "";
    const words = ownWords(content);
    const isEarlier = index < dangerStarts;
    const previous = messages[index - 1];
    const questions =
      previous?.role === "assistant"
        ? (previous.content.match(/[^.!?\n]*\?/g) ?? []).filter(
            text => !isEarlier || ASKS_WHERE.test(text)
          )
        : [];
    // "Yes, please hurry" answers "Are you in Zimbabwe?".
    if (/^\W*(?:yes|yeah|yep|ja|hongu|ehe|yebo)\b/i.test(words)) {
      const place = questions.find(text => countriesIn(text).length === 1);
      if (place) return `${words}\n${place}`;
    }
    // "Harare" answers "Where are you?".
    const isShort = /^\s*(?:[^\s?]+\s+){0,2}[^\s?]+\s*$/.test(words);
    if (!isEarlier || (isShort && questions.length)) return words;
    return words
      .split(/[.!?\n]+/)
      .filter(
        part =>
          IS_THERE.test(part) ||
          IS_THERE_NDEBELE.test(part) ||
          countriesIn(IS_THERE_SHONA.exec(part)?.[0] ?? "").length
      )
      .join("\n");
  };
  const said = messages.map(placesSaid).join("\n");
  // "My father back home has collapsed": for these users, home is Zimbabwe.
  return countriesIn(
    inDanger && BACK_HOME.test(said) ? `${said}\nZimbabwe` : said
  );
}

// ---- The language of the reply

const wordsOf: Record<ReplyLanguage, RegExp> = {
  en: /\b(?:the|and|is|are|you|your|to|of|for|if|not|with|a|this|now|call|where|immediately|address|phone|email|on|can|please|at)\b/gi,
  de: /\b(?:der|die|das|und|ist|sie|ihr|ihre|nicht|den|ein|eine|wenn|mit|zu|bitte|sofort|rufen|rufe?|wo|adresse|telefon|botschaft|unter|du|hier|notruf|wählen)\b/gi,
  sn: /\b(?:here|daidza|vakamuka|vari|fonai|ndine|chiri|pedyo|kuenda|mungafonera|panhamba|musati|ehe|unogona|kutora|runhare|kuona|kare|inzvimbo|nguva|ndeye|kana|kuti|uye|zvino|iyi|iri|pane|munhu|izvozvi|kuchipatara|fonera\w?|nhamba|ndapota|uri|muri|chaizvo|kwazvo|nekukurumidza|yakanaka|amburenzi|mhoro|pa)\b/gi,
  nd: /\b(?:lesi|shaya|ucingo|uye|loba|ungathinta|khangela|yebo|ungathola|yindawo|enhle|ezimbili|bhukha|kuqala|hamba|uphathe|ngokuphangisa|mbizele|tshayela|nxa|njalo|ukuthi|kumbe|futhi|khathesi|lokhu|umuntu|esibhedlela|fonela|inombolo|yakho|manje|noma|uma|sicela|kakhulu|masinyane|laye|ngicela|shayela|ushayele|likuphi)\b/gi,
};
/** The phone app does not say which language it uses. */
function languageOf(text: string): ReplyLanguage | null {
  const [first, second] = (Object.keys(wordsOf) as ReplyLanguage[])
    .map(language => ({
      language,
      hits: text.match(wordsOf[language])?.length ?? 0,
    }))
    .sort((a, b) => b.hits - a.hits);
  return first.hits > second.hits ? first.language : null;
}

// ---- The reply

const BUDGET_LINE =
  /(?:^|[^a-zäöüß])(?:phone|telefon|emergenc(?:y|ies)|notfall|notfälle|hospital|clinic|klinik|krankenhaus)[\s*_]*[:|][\s*_]*$/i;
// "If you have been to Zimbabwe, call 111" is said to someone who is back.
const PAST_TRIP =
  /\b(?:(?:been|(?:you|he|she|they|we) (?:\w+ )?(?:was|were)|travell?ed|returned|(?:after|since|recent|last|about) (?:\w+ ){0,3}(?:trip|visit|stay|travel(?:l?ing)?)|gewesen|gereist)(?: \w+){0,2} (?:to|in|nach)|visited|[Mm]alaria (?:\w+ ){0,4}in) (?:the )?[A-Z]\w+/g;
// "Zimbabwe" alone in a line, also with a flag or in a list
const FEW_WORDS = new RegExp("^[^\\p{L}]*(?:\\p{L}+[^\\p{L}]*){1,3}$", "u");
const PHONE_LINK =
  /\[([^\]]*)\]\((?:tel:|sms:|https?:\/\/(?:wa\.me|api\.whatsapp\.com)[^)\d]*)\+?((?:\d|\s|-|%20)+)[^)]*\)|\b(?:https?:\/\/)?(?:wa\.me\/|api\.whatsapp\.com\/\S*?phone=)\+?(\d+)/gi;
const SENTENCE_BREAK =
  /(?<=[.!?…][)"'”*_]*)(?<!\b(?:Tel|No|Nr|St|Dr|approx|ca|e\.g|z\. ?B|B)\.[*_]*)(\s+)/;

/** A number of a phone link, written so that the check below can read it. */
function linkedNumber(label: string, target: string): string {
  const digits = digitsOf(target.replace(/%20/g, ""));
  // The label can show the number itself, but "24/7 ambulance line" does not.
  const shown = digitsOf(label);
  if (shown.length >= 3 && digits.endsWith(shown.slice(-9))) return label;
  return `${label} ${/^0|^\d{1,6}$/.test(digits) ? "" : "+"}${digits}`.trim();
}

export function hideUncheckedPhoneNumbers(
  reply: string,
  options: {
    messages: ChatMessage[];
    inDanger: boolean;
    language?: ReplyLanguage;
    /** For one field of a trip plan, where a note under the text would look odd. */
    withoutNote?: boolean;
    /** The reply does not tell someone in danger to call for help. */
    withoutHelp?: boolean;
    /** With inDanger: the person has died, and nobody else seems to need help. */
    withoutEmergencyLine?: boolean;
  }
): string {
  const { messages, inDanger } = options;
  const byUser = countriesNamedByUser(messages, inDanger);
  // Someone in danger must say where they are. Travel tips may name the country themselves.
  const named = inDanger || byUser.length ? byUser : countriesIn(reply);
  const typed = messages
    .filter(message => message.role === "user")
    .flatMap(message => numbersIn(ownWords(message.content)))
    .map(number => number.digits)
    .filter(digits => digits.length >= 7);
  const language =
    options.language ??
    languageOf(reply) ??
    languageOf(messages.at(-1)?.content ?? "");

  let hasHidden = false;
  // Perhaps an emergency in words that mayBeInDanger does not know
  let hidesHelp = false;
  // A number that is right in only one of the countries the user named
  let isUnclear = false;
  // The user sees a checked number that is right in every country they named.
  let hasChecked = false;
  // The country in a heading above a list of numbers
  let heading: Country[] = [];
  let isNumberedHeading = false;
  let wasListItem = false;
  let isAfterList = false;

  const isChecked = (
    { start, end, digits }: Found,
    sentence: string,
    inSentence: Country[]
  ) => {
    if (
      typed.some(
        number =>
          number === digits ||
          (number.length >= 9 && number.slice(-9) === digits.slice(-9))
      )
    )
      return true;
    const isFrom = (country: Country) =>
      country.numbers.some(([number]) => number === digits) ||
      Boolean(country.other?.includes(digits));
    // "In Zimbabwe, call 911" is wrong even for a user who lives in the USA.
    const nearby = countriesIn(
      `${sentence.slice(Math.max(0, start - 150), start)} \n ${/^\D{0,30}/.exec(sentence.slice(end, end + 30))![0]}`.replace(
        PAST_TRIP,
        " "
      )
    );
    const decides = [nearby, heading, named].find(list => list.length) ?? [];
    if (!decides.some(isFrom))
      return decides === named || !decides.length
        ? inSentence.some(isFrom)
        : false;
    if (byUser.length && !decides.every(isFrom)) isUnclear = true;
    // 10177 is only for an ambulance, but 112 and 999 bring any help.
    const isForAll = (country: Country) =>
      country.numbers.some(
        ([number, note]) =>
          number === digits &&
          !["ambulance", "police", "fire"].includes(note ?? "")
      );
    if (byUser.every(isForAll)) hasChecked = true;
    return true;
  };

  // "Phone: 110" in a budget, "0804 40 00 10" in a list of customs codes
  const isBudget =
    !inDanger &&
    /[$€£]|\b(?:usd|zar|zig|eur|gbp|rand|budget\w*|costs?|fees?|kosten|gebühr\w*)\b/i.test(
      reply
    );
  const isTariff =
    !inDanger &&
    /\b(?:hs|commodity|tariff|customs)[ -](?:code|number|heading|tariff)|zolltarif|warennummer/i.test(
      `${reply}\n${messages.at(-1)?.content}`
    );
  const isAmountOrCode = ({ start, raw }: Found, sentence: string) => {
    const before = sentence.slice(Math.max(0, start - 150), start);
    return (
      (isBudget &&
        /^\d{2,3}[05]$/.test(raw) &&
        !ALWAYS_EMERGENCY.test(raw) &&
        BUDGET_LINE.test(before)) ||
      (isTariff &&
        /^0[1-9](?:0\d|1[0-4])(?: ?\d\d){1,3}$/.test(raw) &&
        !AFTER_CALL.test(before))
    );
  };

  // "0772 123 456 becomes +263 772 123 456" shows how to dial. Nobody has this number.
  const samples = (inDanger ? [] : numbersIn(reply))
    .map(({ digits }) => digits)
    .filter(digits => /23456|34567/.test(digits));
  const isSample = ({ start, digits }: Found, sentence: string) =>
    samples.includes(digits) &&
    !HAS_SERVICE.test(sentence) &&
    (EXAMPLE.test(sentence.slice(Math.max(0, start - 150), start)) ||
      samples.some(
        other =>
          /^0/.test(other) !== /^0/.test(digits) &&
          other.slice(-7) === digits.slice(-7)
      ));

  const checkSentence = (sentence: string) => {
    const found = phoneNumbersIn(sentence, inDanger).filter(
      number => !isAmountOrCode(number, sentence) && !isSample(number, sentence)
    );
    if (!found.length) return sentence;
    const inSentence = countriesIn(sentence);
    let text = "";
    let done = 0;
    for (let i = 0; i < found.length; i += 1) {
      if (isChecked(found[i], sentence, inSentence)) continue;
      const { start } = found[i];
      // One mark is enough for "995, 994 or 993".
      while (
        found[i + 1] &&
        BETWEEN.test(sentence.slice(found[i].end, found[i + 1].start)) &&
        !isChecked(found[i + 1], sentence, inSentence)
      )
        i += 1;
      hasHidden = true;
      hidesHelp ||= EMERGENCY.test(found[i].digits) || FOR_HELP.test(sentence);
      text += sentence.slice(done, start) + removedNumber[language ?? "en"];
      done = found[i].end;
      if (found[i].digits.length >= 6)
        done += LAST_LINE.exec(sentence.slice(done))?.[0].length ?? 0;
    }
    return text + sentence.slice(done);
  };

  const checked = reply
    .replace(PHONE_LINK, (_link, label = "", linkedTo, plain) =>
      linkedNumber(label, linkedTo ?? plain)
    )
    .split("\n")
    .map(line => {
      // "1. **Zimbabwe:**" and "### 2. South Africa" are headings too.
      const title = line.replace(
        /^([\s#*_]*)\d{1,2}(?:\uFE0F?\u20E3|[.)])\s*/,
        "$1"
      );
      const isNumbered = title !== line;
      const isListItem = isNumbered || /^\s*(?:[-*•|]\s|\|)/.test(line);
      if (line.trim()) {
        const isTitle =
          !/\d/.test(title) &&
          title.length < 80 &&
          (/[:*#]\s*$|^\s*#/.test(title) || FEW_WORDS.test(title));
        const places = isTitle ? countriesIn(title) : [];
        const isHeading =
          places.length || (isTitle && /[:*#]\s*$|^\s*#/.test(title));
        // A numbered step without a country does not end the country above it.
        if (isHeading && (places.length || !isNumbered || isNumberedHeading)) {
          heading = places;
          isNumberedHeading = isNumbered;
        } else if (!isListItem && (!/\d/.test(line) || isAfterList))
          heading = [];
        isAfterList = false;
      } else isAfterList = isAfterList || wasListItem;
      wasListItem = isListItem;
      return line
        .split(SENTENCE_BREAK)
        .map((part, index) => (index % 2 ? part : checkSentence(part)))
        .join("");
    })
    .join("\n");

  const each = (note: (language: ReplyLanguage) => string) =>
    (language ? [language] : (["en", "de", "sn", "nd"] as const))
      .map(note)
      .join("\n\n");
  // "The ambulance ([number removed]) will come"
  const mark = removedNumber[language ?? "en"].replace(/[[\]]/g, "\\$&");
  const tidy = checked.replace(
    new RegExp(`\\s?\\([*_]*${mark}[*_]*\\)`, "g"),
    ""
  );
  const parts = [hasHidden ? tidy : reply];
  // Some unchecked number may still get through. So whoever may be in danger and named a
  // place always sees a checked number for it, here or in an earlier answer.
  const isMissing =
    byUser.length > 0 &&
    !hasChecked &&
    !messages.some(
      ({ role, content }) =>
        role === "assistant" &&
        (["en", "de", "sn", "nd"] as const).some(name =>
          content.includes(emergencyLine(name, byUser))
        )
    );
  const needsLine = inDanger && !options.withoutEmergencyLine;
  if (needsLine && (hasHidden || isUnclear || isMissing || options.withoutHelp))
    parts.unshift(each(name => emergencyLine(name, byUser)));
  if (hidesHelp && !inDanger && !options.withoutNote) {
    const places = countriesNamedByUser(messages, true);
    if (places.length) parts.push(each(name => emergencyLine(name, places)));
  }
  if (hasHidden && !options.withoutNote)
    parts.push(
      each(name =>
        needsLine ? removedNote[name] : `${removedNote[name]} ${lookItUp[name]}`
      )
    );
  return parts.join("\n\n");
}
