import interestCopy from "../../../resources/productInterestCopy.json";
import { publicShopReadiness } from "../../shop/shopReadiness";
import { readPublishedProductDetails } from "../../shop/productDetailsStore";
import answerCopy from "../../../resources/catalogueAnswerCopy.json";
import type { ProductDetails } from "../../../domain/productDetails";
import { listShopProducts } from "../../../shared/persistence/shopStore";
import {
  convertShopCents,
  isShopCurrency,
} from "../../../domain/shopCurrency";
const copy = {
  en: {
    intro: "From the published DU catalogue (availability can change):",
    out: "currently unavailable",
    stock: "available now",
    failed:
      "I cannot retrieve the current catalogue. Please check [the shop](/shop/products); I cannot confirm stock or prices right now.",
    none: "No published product matches that request. Browse [the catalogue](/shop/products).",
  },
  de: {
    intro:
      "Aus dem veröffentlichten DU-Katalog (Verfügbarkeit kann sich ändern):",
    out: "derzeit nicht verfügbar",
    stock: "jetzt verfügbar",
    failed:
      "Der aktuelle Katalog ist nicht abrufbar. Bitte [den Shop](/shop/products) prüfen; Bestand und Preise sind derzeit nicht bestätigbar.",
    none: "Kein veröffentlichtes Produkt passt. [Katalog ansehen](/shop/products).",
  },
  sn: {
    intro: "Kubva mukatalogi yeDU yakaburitswa (huwandu hunogona kuchinja):",
    out: "hachipo pari zvino",
    stock: "chiripo iye zvino",
    failed:
      "Handikwanisi kuwana katalogi yazvino. Ona [chitoro](/shop/products); handisimbisi huwandu kana mitengo pari zvino.",
    none: "Hapana chigadzirwa chakaburitswa chaenderana nazvo. Ona [katalogi](/shop/products).",
  },
  nd: {
    intro: "Kuvela kukhathalogi yeDU ebekiweyo (impahla ingatshintsha):",
    out: "akukho khathesi",
    stock: "kukhona khathesi",
    failed:
      "Angikwazi ukuthola ikhathalogi yamanje. Bona [isitolo](/shop/products); angiqinisekisi impahla kumbe intengo khathesi.",
    none: "Akulamkhiqizo obekiweyo ofana lesicelo. Bona [ikhathalogi](/shop/products).",
  },
};
type History = Array<{ role: string; content: string }>;
const fieldPatterns: Partial<Record<keyof ProductDetails, RegExp>> = {
  ingredients:
    /ingredient|contain|zutaten|inhaltsstoff|zvinoumba|zvirimo|izithako/i,
  allergens:
    /allergen|allerg|gluten|peanut|lactose|nut.free|ukungezwani|\b(nuts?|milk|eggs?|soy)\b/i,
  sizes:
    /\bsize|\b(small|medium|large|xl|xxl)\b|\bgro(?:ss|ß)e|größ|saizi|ubukhulu/i,
  variants: /variant|option|sarudzo|okukheth/i,
  origin:
    /origin|provenance|herkunft|made in|where.*(?:made|from)|wo.*hergestellt|kwakabva|imvelaphi/i,
  supplier:
    /supplier|sourcing|manufacturer|producer|lieferant|hersteller|mutengesi|umthengisi/i,
  deliveryEligibility: /deliver|dhl|versand|liefer|kutumir|ukuthumel/i,
  materials: /material|made of|zvakagadzir|okwenziw/i,
  netQuantity:
    /volume|quantity|net weight|capacity|netto|pack size|huwandu|ubunengi/i,
  storage: /storage|store it|lager|kuchenget|ukugcin/i,
  handling: /handling|handle|handhab|kubata|ukuphath/i,
};
const followUp =
  /\b(it|its|that|those|this one|them|sie|das|diese|zvacho|icho|yakhona|lokho)\b|^\s*(?:what about|and|und|ko|futhi)\b/i;
const explicitProduct =
  /\b(shop|stock|products?|catalogue|catalog|mazoe|kapenta|cerevita|chevrons|sables|maheu|cascade|dovi|colcom|basket|groceries|katalog|produkte|bestand|zvigadzirwa|chitoro|imikhiqizo|isitolo)\b/i;
// Someone may be in danger. Only the assistant has the rules for that, so naming a
// product ("ate dovi and cannot breathe") must not lead to a product list.
const danger = new RegExp(
  [
    // English
    "\\bbreath(?:e|es|ed|ing|less)?\\b|turning blue|(?:n['’]?t|not) wak(?:e|ing)",
    "\\bchoc?k(?:e|ed|es|ing)\\b(?! hazard)|stuck in (?:my|his|her|their|the) throat|uncon\\w*ous|unresponsive|not (?:conscious|responding)|passed out|collapsed|\\bfaint(?:ed|ing)",
    "poison|overdos|\\bbleeding|chest (?:pain|hurts|is tight)|pain in (?:my|his|her|their|the) chest|heart attack|\\bstroke\\b|seizure|siezure|(?:vomit\\w*|throwing up|coughing up) blood|convuls",
    "(?:took|taken|swallowed|drank|drunk)\\W+(?:\\w+\\W+){0,6}(?:tablets?|pills?|medicines?|medication|paracetamol|bleach|paraffin|batter(?:y|ies))\\b",
    "suicid|self[- ]?harm|(?:kill|hurt|harm|cut)(?:t?ing)? (?:my|him|her|them)sel(?:f|ves)|(?:end|tak)(?:e|ing)? (?:my|his|her|their) (?:own )?life",
    "(?:want to|wants to|wanna|going to|ready to) die\\b|(?:n['’]?t|not|no longer) want to (?:live|be alive)",
    "anaphyla|(?:throat|tongue|face|lips?) (?:is |are )?(?:swell|swoll|clos)|swollen (?:throat|tongue|face|lips?)|allergic reaction\\b",
    "\\bdrown|electrocut|stabbed|been shot|attacked|on fire\\b|snake ?bit|bitten by|(?:medical|an|this is) emergency\\b(?! (?:travel|passport|visa|certificate|document|fund|savings|contact|kit))|emergency (?:number|services|room)",
    "there(?:['’]s| is| was| has) (?:been )?an accident|\\b(?:we|i|he|she|they|husband|wife|son|daughter|child|mother|father|brother|sister|friend|bus|car|kombi|taxi)\\b(?: \\w+){0,2} (?:had|been in|was in|were in|is in) an? (?:(?:car|bus|road|bad|serious|terrible|bike) )?(?:crash|accident)\\b(?! course| (?:back )?in (?:19|20)\\d\\d\\b)",
    "(?:house|kitchen|car|roof|shop) is burning|there is a fire\\b|caught fire\\b|bone is sticking|(?:['’](?:m|s)|\\b(?:am|is|went|gone)) in(?:to)? labou?r\\b(?! \\w*(?:law|market|dispute|relation|court|econom|union))|\\bwaters? (?:has |have )?bro(?:k|ke|ken)\\b",
    "\\braped\\b|(?:man|men|someone|somebody|intruder|robber)s? (?:has|have|with|pointing) (?:a )?(?:gun|knife)|(?:breaking|broke|broken) into (?:my|our) (?:house|home|flat)|\\b(?:he|she|they|husband|wife|boyfriend|girlfriend|partner|father|mother|uncle|brother|man|men|someone|somebody)\\b(?: \\w+){0,3} (?:beat|beats|beating|hit|hits|hitting|strangl\\w+) (?:me|her|him)\\b(?! (?:at|in) (?:chess|soccer|football|cards|pool|darts|tennis|fifa|draughts|golf|scrabble)\\b)",
    // German
    "\\batme(?:n|t)\\b|atemnot|(?:keine|kaum|schlecht|nach) luft|erstick|bewu(?:ss|ß)t(?:los|sein)|ohnm(?:ä|ae)chtig|ohnmacht|zusammengebrochen|(?:reagiert|wacht) nicht",
    "vergift|(?:ü|ue)berdosis|(?:tabletten|pillen) (?:\\S+ ){0,4}(?:genommen|geschluckt)|verschluckt|\\bblutet|brustschmerz|schmerzen in der brust|herzinfarkt|schlaganfall|kr(?:ä|ae)mpfe|krampft|\\banfall(?!en)|krampfanfall|allergische[rn]? (?:schock|reaktion)|verbrannt|verbr(?:ü|ue)ht",
    "suizid|selbstmord|selbst verletz|umbringen|nicht mehr leben|leben nehmen|sterben (?:will|m(?:ö|oe)chte)|(?:will|m(?:ö|oe)chte) (?:\\S+ )?sterben",
    "(?:hatte|hatten|hat|gab|haben) (?:\\w+ ){0,3}einen (?:\\w+ )?unfall\\b|(?:haus|wohnung|k(?:ü|ue)che|auto|dach) brennt|es brennt|\\b(?:er|mann|freund|partner|vater|frau|jemand) (?:\\w+ )?(?:schl(?:ä|ae)gt|bedroht|w(?:ü|ue)rgt) (?:mich|uns|sie|ihn)\\b(?![^.?!,]*\\bvor\\b\\W*(?:$|[.?!]))|vergewaltigt|einbrecher (?:ist|sind|im)\\b",
    "notarzt|notruf|notfall(?!s?(?:pass|reise|ausweis|dokument|visum|kontakt|fonds|geld|reserve|budget))|krankenwagen|rettungs(?:wagen|dienst)|schlangenbiss|ertrink",
    // Shona
    "\\Bfem[aei]|kumuka|mapiritsi|chepfu|zviuraya|oda kufa\\b|buda ropa|dzipwa|fenda\\b|amburenzi|rumwa nenyoka|(?:pane|taita|vaita|aita|yaita) tsaona|\\bkutsva\\b|(?:andi|ari kundi|vari kundi)rova\\b|ndarohwa|chibharo|mbavha (?:dziri|iri)|a(?:va|ve|ri|noda) ?(?:kuda )?kusununguka\\b",
    // Ndebele
    "phefumul|zibulal|funa ukufa\\b|ubuthi\\b|opha igazi|qulek|buhlungu esifubeni|amaphilisi|lunywe yinyoka|sengozini\\b|kulengozi\\b|iyatsha\\b|uyangitshaya|ngidlweng|uyabeletha\\b",
    // The word for ambulance in all four languages
    "ambul[ae]n",
    // "What number do I call for the police?" asks for the checked numbers.
    "\\b(?:numbers?|call|phone|ring|dial|reach|nummer|rufe?n?|erreiche?n?|nhamba|inombolo|\\w{0,8}(?:foner|fonel|shayel)\\w*)\\b[^.?!\\n]{0,25}\\b(?:police|fire brigade|polizei|feuerwehr|\\w{0,3}mapurisa|\\w{0,3}mapholisa)\\b(?! (?:clearance|certificate|report|officer|check))|\\b(?:police|fire brigade|polizei|feuerwehr) ?(?:phone |telephone |contact )?(?:numbers?|nummer)\\b",
  ].join("|"),
  "i"
);
const shopping =
  /\b(in stock|sell|products|catalogue|catalog|buy|prices?|katalog|produkte|kaufen|preise?|zvigadzirwa|kutenga|mutengo|imikhiqizo|ukuthenga|intengo)\b/i;
// "She ate dovi" on its own reports something that happened. With a question for the
// shop, as in "my kids ate it all, can I order more?", it is a product question.
const ateOrDrank =
  /\b(?:he|she|(?:my|our) (?:\w+ ){0,2}\w+)(?: \w+)? (?:ate|eaten|drank|drunk|swallowed)\b|\bhat\b.*\b(?:gegessen|getrunken|geschluckt)\b|\b(?:adya|akadya|amwa|akamwa|vakamwa|udle|unathe)\b/i;
const askingTheShop =
  /\b(shop|stock|order|available|how much|verfügbar|kostet|kosten|bestellen|chitoro|chiripo|iripo|riripo|marii|isitolo|kukhona|malini)\b/i;
// "My father died of a stroke. How do I bring his body home?" tells what is over. Without
// such a question it can still be danger: "She died of poisoning and now he is sick."
const DIED_OF =
  /\b(?:died|dead|passed (?:away|on)|death|gestorben|verstorben)(?:\s+\w+){0,3}?\s+(?:of|from|after|due to|an|nach)\s+(?:\w+\s+){0,2}?(?:strokes?|heart attack|seizures?|overdose|poisoning|schlaganfall|herzinfarkt)\b|\b(?:nach|an) (?:einem|einer) (?:schlaganfall|herzinfarkt) (?:gestorben|verstorben)\b/gi;
const AFTER_DEATH =
  /\b(?:body|remains|repatriat\w*|funeral|burial|bury|ashes|certificate|estate|leichnam|beerdig\w*|bestatt\w*|sterbeurkunde)\b|(?:ü|ue)berf(?:ü|ue)hr/i;
const isDanger = (text: string) =>
  danger.test(AFTER_DEATH.test(text) ? text.replace(DIED_OF, " ") : text);
export function mayBeInDanger(prompt: string, history: History) {
  if (isDanger(prompt)) return true;
  if (shopping.test(prompt)) return false;
  if (
    ateOrDrank.test(prompt) &&
    !askingTheShop.test(prompt) &&
    !requestedFields(prompt).length
  )
    return true;
  // "He ate dovi" can still belong to an emergency a few messages earlier: the
  // assistant first asks where the person is.
  return history
    .filter(message => message.role === "user")
    .slice(-8)
    .some(message => isDanger(message.content));
}
export function asksAboutCatalogue(prompt: string, history: History = []) {
  if (mayBeInDanger(prompt, history)) return false;
  if (
    /stock market|stock exchange|stocks and shares/i.test(prompt) &&
    !/shop|products|catalogue/i.test(prompt)
  )
    return false;
  if (explicitProduct.test(prompt)) return true;
  if (
    /flight|hotel|rooms?|tickets?|visiting hours|lake|national park|itinerary|weather/i.test(
      prompt
    )
  )
    return false;
  if (
    requestedFields(prompt).length ||
    /\b(available|verfügbar|zviripo|kukhona|price|preis)\b/i.test(prompt)
  )
    return true;
  return (
    followUp.test(prompt) &&
    history
      .slice(-6)
      .some(m => m.role === "user" && explicitProduct.test(m.content))
  );
}
const normalize = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// Recognize the same public field names customers see in each supported locale,
// including multiword Shona/Ndebele labels rather than only English keywords.
function requestedFields(prompt: string) {
  const query = ` ${normalize(prompt)} `;
  return Object.entries(fieldPatterns)
    .filter(
      ([field, pattern]) =>
        pattern!.test(prompt) ||
        Object.values(answerCopy).some(locale =>
          query.includes(
            ` ${normalize(locale.fields[field as keyof typeof locale.fields])} `
          )
        )
    )
    .map(([field]) => field as keyof ProductDetails);
}
const commonNameWords = new Set(
  "the a an of and with zimbabwe zimbabwean home world cup kit set pack case bottle single traditional product products mama".split(
    " "
  )
);
const genericWords = new Set(
  "which what show me list browse available availability current all your do you have tell about please in stock products product shop catalogue catalog now are there is any can i buy sell the and it its their ingredients allergens price prices for of a an food crafts sports welche was zeigen sie mir produkte sind verfugbar bestand zutaten allergene preis im katalog gibt es bitte ndezvipi zvigadzirwa zviripo chitoro katalogi imikhiqizo isitolo yiphi ekhona kukhona".split(
    " "
  )
);
const followUpWords = new Set([
  ...Array.from(genericWords),
  ...Object.values(answerCopy).flatMap(locale =>
    Object.values(locale.fields).flatMap(label => normalize(label).split(" "))
  ),
  ..."does contain contains that those this one them has sizes size small medium large xl xxl variants variant options origin provenance supplier sourcing manufacturer producer delivery eligibility materials material storage handling volume quantity net weight capacity pack from where made in hat haben und das diese deren welche herkunft grossen lagerung zvacho icho chii uye mune yakhona lokho izithako ko futhi".split(
    " "
  ),
]);
const isUnambiguousFollowUp = (prompt: string) =>
  followUp.test(prompt) &&
  normalize(prompt)
    .split(" ")
    .every(
      w =>
        followUpWords.has(w) ||
        Object.values(fieldPatterns).some(pattern => pattern!.test(w))
    );
function matchingProducts(prompt: string, products: any[]) {
  const quantities = Array.from(
    prompt.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(ml|l|kg|g)\b/gi)
  ).map(m => normalize(m[1] + m[2]));
  if (quantities.length)
    products = products.filter(p =>
      quantities.some(
        q =>
          (" " + normalize(p.name) + " ").includes(" " + q + " ") ||
          (" " + normalize(p.slug) + " ").includes(" " + q + " ")
      )
    );
  const query = " " + normalize(prompt) + " ";
  const exact = products.filter(p =>
    [p.name, p.slug].some(name =>
      query.includes(" " + normalize(String(name)) + " ")
    )
  );
  if (exact.length)
    return exact.filter(
      p =>
        !exact.some(
          other =>
            other !== p && normalize(other.name).includes(normalize(p.name))
        )
    );
  const words = new Set(normalize(prompt).split(" "));
  const scores = products.map(p => ({
    p,
    score: Array.from(new Set(normalize(p.name).split(" "))).filter(
      w => w.length >= 4 && !commonNameWords.has(w) && words.has(w)
    ).length,
  }));
  const best = Math.max(0, ...scores.map(s => s.score));
  return best ? scores.filter(s => s.score === best).map(s => s.p) : [];
}
const plain = (value: unknown) =>
  String(value ?? "")
    .replace(/[\[\]\\\r\n]/g, " ")
    .trim();

// Broad wording such as "options", "handling" or "available" also appears in
// general questions. These replies carry no product, so the caller can let the
// assistant answer the actual question instead.
export function isCatalogueMiss(reply: string, language: string) {
  const l = copy[language as keyof typeof copy] || copy.en;
  return reply.startsWith(l.none) || reply === l.failed;
}

export async function catalogueReply(
  prompt: string,
  language: string,
  currency: unknown = "EUR",
  retrieve = listShopProducts,
  retrieveDetails = readPublishedProductDetails,
  history: History = []
) {
  const l = copy[language as keyof typeof copy] || copy.en;
  const interest =
    interestCopy[language as keyof typeof interestCopy] || interestCopy.en;
  const facts =
    answerCopy[language as keyof typeof answerCopy] || answerCopy.en;
  try {
    const result = await retrieve();
    if (result.source !== "db") return l.failed;
    const products = result.products.filter(p => Number(p.is_active) === 1);
    let named = matchingProducts(prompt, products);
    // Only prior user questions can resolve a follow-up. Assistant text is never
    // trusted as evidence of a product, and a new named target overrides history.
    if (!named.length && isUnambiguousFollowUp(prompt)) {
      for (const message of history
        .filter(m => m.role === "user")
        .slice(-6)
        .reverse()) {
        named = matchingProducts(message.content, products);
        if (named.length) break;
      }
    }
    const generic = normalize(prompt)
      .split(" ")
      .every(w => genericWords.has(w));
    if (!named.length && !generic) return `${l.none}\n\n${interest.scope}`;
    const requested = requestedFields(prompt);
    if (!named.length && requested.length)
      return `${facts.choose}\n\n[${facts.information}](/shop/products)`;
    const availableOnly =
      /\b(available|stock|verfügbar|zviripo|kukhona)\b/i.test(prompt);
    let candidates = named.length ? named : products;
    if (!named.length && availableOnly && candidates.some(p => p.stock_qty > 0))
      candidates = candidates.filter(p => p.stock_qty > 0);
    const selected = candidates
      .slice()
      .sort((a, b) => Number(b.stock_qty > 0) - Number(a.stock_qty > 0))
      .slice(0, 8);
    if (!selected.length) return `${l.none}\n\n${interest.scope}`;
    const readiness = await publicShopReadiness();
    const eligible = (p: any) =>
      readiness.commercialReady &&
      readiness.approvedProductIds?.includes(p.id) &&
      p.stock_qty > 0;
    const target = isShopCurrency(currency) ? currency : "EUR";
    const blocks = await Promise.all(
      selected.map(async p => {
        const lines = [
          `- [${plain(p.name)}](/shop/product/${encodeURIComponent(p.slug)}) · ${(convertShopCents(p.price_cents, p.currency, target) / 100).toFixed(2)} ${target} · ${eligible(p) ? l.stock : l.out}`,
        ];
        if (!eligible(p))
          lines.push(
            `[${interest.action}](/shop/product/${encodeURIComponent(p.slug)}#interest) — ${interest.scope}`
          );
        if (requested.length) {
          let details: ProductDetails | undefined,
            failed = false;
          try {
            const published = await retrieveDetails(p.id);
            if (!published) return ""; // A product hidden since retrieval exposes no details.
            details = published.details;
          } catch {
            failed = true;
          }
          for (const field of requested) {
            const label = (facts.fields as Record<string, string>)[field];
            const value = details?.[field];
            lines.push(
              `${label}: ${failed ? facts.failed : typeof value === "string" && value.trim() ? plain(value) : field === "allergens" ? facts.missingAllergens : facts.missing}`
            );
          }
          if (requested.includes("allergens") && details?.allergens)
            lines.push(facts.allergenCaution);
          lines.push(
            `[${facts.information}](/shop/product/${encodeURIComponent(p.slug)}) · ${facts.next}`
          );
        }
        return lines.join("\n");
      })
    );
    const visible = blocks.filter(Boolean);
    if (!visible.length) return l.none;
    return `${l.intro}${named.length > 1 ? ` ${facts.choose}` : ""}\n\n${visible.join("\n\n")}\n\n${interest.price_note}\n\n${interest.scope}`;
  } catch {
    return l.failed;
  }
}
