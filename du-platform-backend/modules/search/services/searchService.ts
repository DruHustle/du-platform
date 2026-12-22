import { TOURISM_SEARCH_DESTINATIONS } from "../../../domain/tourismSearch";
import { SearchRepository } from "../repositories/searchRepository";

const ROUTE_INDEX = [
  ...TOURISM_SEARCH_DESTINATIONS.map(({ title, id, aliases }) => ({
    title,
    href: `/travel#${id}`,
    category: "Destination",
    tags: ["travel", "destination", ...aliases],
  })),
  ...[
    ["Apparel", "category=sports", "jersey jerseys clothing clothes shirt rugby cricket football Kleidung Trikot"],
    ["Arts and crafts", "category=crafts", "sculpture basket gifts souvenirs handmade Kunsthandwerk Geschenke"],
    ["Food", "category=food", "groceries snacks cereals Lebensmittel chikafu ukudla"],
    ["Drinks", "category=food&segment=beverages", "beverages juice cordial Getränke"],
  ].map(([title, filters, aliases]) => ({
    title,
    href: `/shop/products?${filters}`,
    category: "Collection",
    tags: aliases.split(" "),
  })),
  {
    title: "Shop",
    href: "/shop",
    category: "Shop",
    tags: ["shopping", "products", "gifts", "marketplace"],
  },
  {
    title: "Browse products",
    href: "/shop/products",
    category: "Shop",
    tags: ["catalogue", "catalog", "browse products", "product updates", "product interest",
      "register interest", "back in stock", "buy online", "prices", "Produkte ansehen", "Produktinteresse",
      "Ona zvigadzirwa", "Kufarira chigadzirwa", "Bona imikhiqizo", "Intshisekelo yomkhiqizo"],
  },
  {
    title: "Request status",
    href: "/shop/order-status",
    category: "Shop",
    tags: ["order status", "track order", "track my order", "order tracking", "my order", "receipt",
      "Anfragestatus", "Bestellstatus", "Mamiriro echikumbiro", "Isimo sesicelo"],
  },
  {
    title: "Onesa AI",
    href: "/onesa-ai-chat",
    category: "Onesa",
    tags: ["chat", "assistant", "help"],
  },
  {
    title: "Travel Southern Africa",
    href: "/travel",
    category: "Tourism",
    tags: ["visit", "travel", "attractions", "victoria falls"],
  },
  {
    title: "Flights",
    href: "/travel/flights",
    category: "Tourism",
    tags: ["flight", "cheap flights", "compare flights", "airfare", "air tickets", "airline", "plane tickets",
      "Flüge", "Fluege", "Ndege", "Indizamtshina"],
  },
  {
    title: "Places to stay",
    href: "/travel/stays",
    category: "Tourism",
    tags: ["stays", "accommodation", "hotel", "hotels", "lodging", "lodge", "guest house", "where to stay",
      "Unterkünfte", "Unterkuenfte", "Pekugara", "Indawo zokuhlala"],
  },
  {
    title: "Car hire",
    href: "/travel/car-hire",
    category: "Tourism",
    tags: ["car rental", "car rentals", "rental car", "rental cars", "rent a car", "hire a car", "hire car",
      "Mietwagen", "Kurenda motokari", "Ukuqhatsha imota"],
  },
  {
    title: "My trips",
    href: "/travel/my-trips",
    category: "Tourism",
    tags: ["saved trips", "saved searches", "Meine Reisen", "Nzendo dzangu", "Uhambo lwami"],
  },
  {
    title: "Weather",
    href: "/travel/weather",
    category: "Tourism",
    tags: ["weather forecast", "temperature", "rainfall",
      "Wetter", "Mamiriro ekunze", "Isimo sezulu"],
  },
  {
    title: "Explore destinations",
    href: "/travel/explore",
    category: "Tourism",
    tags: ["destination guides", "places to visit", "holiday", "tour", "Urlaub", "Reiseziele", "Entdecken", "Ongorora", "Hlola"],
  },
  {
    title: "Plan a Zimbabwe itinerary",
    href: "/travel/planner",
    category: "Tourism",
    tags: ["trip planner", "travel planner", "itinerary planner", "plan a trip", "Reiseplaner",
      "Simbabwe-Reise mit Onesa entwerfen", "Ronga rwendo rweZimbabwe naOnesa",
      "Hlela uhambo lweZimbabwe loOnesa"],
  },
  {
    title: "Care",
    href: "/care",
    category: "Care",
    tags: ["insurance", "funeral", "funeral cover", "funeral policy", "burial", "body repatriation", "repatriation", "Zimbabwe", "Diaspora Insurance", "Doves", "ZB", "funeral cash plan", "Versicherung", "Bestattung", "Bestattungsvorsorge", "Bestattungsschutz", "Sterbegeld", "Überführung", "Rückführung", "mariro", "rufu", "umngcwabo"],
  },
  {
    title: "Business guides",
    href: "/business-guides",
    category: "Investment",
    tags: ["investment", "business", "guides", "checklist", "start a business", "small business", "invest", "funding", "capital", "projects", "masuwe", "sez"],
  },
  ...[
    ["farming", "Farming & food production", "agriculture Landwirtschaft kurima ukulima"],
    ["mining", "Mining supplies & services", "Bergbau migodhi imigodi"],
    ["construction", "Construction & home improvements", "Hausbau kuvaka ukwakha"],
    ["food", "Food processing & packaging", "Lebensmittelverarbeitung chikafu ukudla"],
    ["solar", "Solar & water services", "Solarenergie mvura amanzi"],
  ].map(([slug, title, terms]) => ({
    title,
    href: `/business-guides/${slug}`,
    category: "Investment",
    tags: ["business guide", ...terms.split(" ")],
  })),
  {
    title: "Onesa",
    href: "/onesa",
    category: "Onesa",
    tags: ["ai", "onesa", "innovation", "technology", "tech", "Technologie", "ubuchwepheshe", "ruzivo"],
  },
  {
    title: "Project profiles",
    href: "/investment/opportunities",
    category: "Investment",
    tags: ["investment opportunities", "investment projects", "Investitionsprojekte"],
  },
  {
    title: "NTIR Database",
    href: "/ntir",
    category: "Investment",
    tags: ["register", "ntir", "verification", "business directory", "companies", "Unternehmensverzeichnis"],
  },
  {
    title: "Regulations",
    href: "/regulations",
    category: "Compliance",
    tags: ["regulation", "compliance", "licensing", "import rules", "export rules", "certification"],
  },
  {
    title: "Before you travel to Zimbabwe",
    href: "/travel/explore#before-you-travel",
    category: "Tourism",
    tags: ["visa", "visas", "evisa", "e visa", "passport", "entry requirements", "border", "immigration",
      "travelling with children", "traveling with children", "travel documents", "customs", "duty free",
      "import duty", "rebate", "zimra", "Visum", "Reisepass", "Einreise", "Zoll", "Reisen mit Kindern",
      "pasipoti", "vhiza", "ipasipoti", "ivisa"],
  },
  {
    title: "Virtual experience",
    href: "/travel/virtual-experience",
    category: "Tourism",
    tags: ["virtual reality", "vr", "360", "virtual tour", "Virtuelle Realität"],
  },
  {
    title: "Augmented reality guide",
    href: "/travel/augmented-experience",
    category: "Tourism",
    tags: ["augmented reality", "ar", "ar guide", "camera guide", "Erweiterte Realität"],
  },
  {
    title: "Delivery, payment and returns",
    href: "/delivery-and-returns",
    category: "Help",
    tags: ["delivery", "deliver", "shipping", "refund", "refunds", "return", "returns", "payment",
      "pay", "cancel order", "dhl", "Lieferung", "Versand", "Rückgabe", "Erstattung", "Zahlung"],
  },
  {
    title: "Operator and contact details",
    href: "/legal-notice",
    category: "Help",
    tags: ["contact", "contact us", "phone", "email", "address", "support", "about us", "customer service",
      "legal notice", "Impressum", "Kontakt", "Telefon"],
  },
  {
    title: "Privacy policy",
    href: "/privacy-policy",
    category: "Help",
    tags: ["privacy", "data protection", "gdpr", "Datenschutz", "DSGVO"],
  },
  {
    title: "Terms of service",
    href: "/terms-of-service",
    category: "Help",
    tags: ["terms", "terms and conditions", "AGB", "Nutzungsbedingungen"],
  },
  {
    title: "Request account deletion",
    href: "/account-deletion",
    category: "Help",
    tags: ["delete account", "delete my account", "close account", "Konto löschen"],
  },
  {
    title: "Newsletter preferences",
    href: "/newsletter",
    category: "Help",
    tags: ["newsletter", "subscribe", "unsubscribe", "Abmelden"],
  },
  {
    title: "Cookie settings",
    href: "/cookie-settings",
    category: "Help",
    tags: ["cookies", "cookie preferences"],
  },
  {
    title: "Sign in",
    href: "/login",
    category: "Help",
    tags: ["login", "log in", "account", "my account", "password", "Anmelden", "Konto", "Passwort"],
  },
];

const separators = new RegExp("[^\\p{L}\\p{N}]+", "gu");

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(separators, " ")
    .trim();
}

// Words that carry no search intent on their own.
const functionWords = new Set(
  "a an and any are at best buy by can cheap do does find for from get have how i in is it me my near need of on or our please show some the there to want we what when where which who why will with you your am an auf aus bei brauche das der die ein eine einen es fur gibt ich im ist kann mein mit nach oder und von was wie wo zu zum zur".split(
    " "
  )
);
// The whole site is about Zimbabwe, so the name does not narrow a search.
const siteWords = new Set(["zimbabwe", "zimbabwean", "simbabwe", "zim"]);
const MAX_ROUTE_RESULTS = 12;

function searchWords(query: string) {
  const meaningful = Array.from(new Set(query.split(" "))).filter(
    word => !functionWords.has(word)
  );
  const specific = meaningful.filter(word => !siteWords.has(word));
  return specific.length ? specific : meaningful;
}
const singular = (word: string) =>
  word.length > 4 ? word.replace(/s$/, "") : word;

const routeTerms = ROUTE_INDEX.map(item => {
  const title = normalizeSearchText(item.title);
  const terms = [title, ...item.tags.map(normalizeSearchText)];
  return {
    item,
    title,
    terms,
    category: normalizeSearchText(item.category),
    words: Array.from(new Set(terms.flatMap(term => term.split(" ")))).filter(
      word => !functionWords.has(word)
    ),
  };
});

function rankRoute(
  { item, title, terms, category, words }: (typeof routeTerms)[number],
  phrase: string,
  queryWords: string[]
) {
  // A place name must not outrank the tool in "flights to Harare".
  const place = item.category === "Destination" ? 1 : 0;
  if (title === phrase) return 100;
  if (terms.includes(phrase)) return 90 - place;
  const contained = terms.filter(
    term =>
      !siteWords.has(term) &&
      !functionWords.has(term) &&
      ` ${phrase} `.includes(` ${term} `)
  );
  if (contained.length)
    return (
      60 + Math.max(...contained.map(term => term.split(" ").length)) - place
    );
  if (phrase.length >= 3 && terms.some(term => ` ${term}`.includes(` ${phrase}`)))
    return 50 - place;
  const matched = queryWords.filter(word => {
    const stem = singular(word);
    return words.some(
      candidate =>
        singular(candidate) === stem ||
        (stem.length >= 4 && candidate.startsWith(stem))
    );
  }).length;
  if (matched * 2 >= queryWords.length || (matched && queryWords.length > 3))
    return 10 + matched - place;
  return category === phrase ? 5 : 0;
}

export class SearchService {
  constructor(private readonly repository = new SearchRepository()) {}

  async search(query: string) {
    const normalizedQuery = String(query ?? "")
      .trim()
      .toLowerCase();
    if (!normalizedQuery) {
      return { query: "", count: 0, results: [] };
    }

    const routeQuery = normalizeSearchText(normalizedQuery);
    if (!routeQuery) return { query: normalizedQuery, count: 0, results: [] };
    const words = searchWords(routeQuery);
    if (!words.length) return { query: normalizedQuery, count: 0, results: [] };
    const routeMatches = routeTerms
      .map(route => ({ route, rank: rankRoute(route, routeQuery, words) }))
      .filter(match => match.rank > 0)
      .sort((a, b) => b.rank - a.rank)
      .slice(0, MAX_ROUTE_RESULTS)
      .map(match => match.route.item);
    const [directory, catalogue] = await Promise.allSettled([
      this.repository.searchNtir(normalizedQuery),
      this.repository.publishedProducts(),
    ]);
    const entities = directory.status === "fulfilled" ? directory.value : [];
    const products = catalogue.status === "fulfilled" ? catalogue.value : [];
    const productMatches = products
      .filter(product => Number(product.is_active) === 1)
      .map(product => {
        const name = normalizeSearchText(product.name);
        const identity = name + " " + normalizeSearchText(product.slug);
        const searchable = identity + " " + normalizeSearchText(
          [product.category, product.description].join(" ")
        );
        const matched = words.every(word => searchable.includes(singular(word)));
        const nameMatch = words.every(word => identity.includes(singular(word)));
        const rank = Number(matched) + Number(nameMatch) +
          Number(name.includes(routeQuery)) + Number(name === routeQuery);
        return { product, rank };
      })
      .filter(match => match.rank > 0)
      .sort((a, b) =>
        b.rank - a.rank ||
        Number(b.product.stock_qty > 0) - Number(a.product.stock_qty > 0)
      )
      .slice(0, 30)
      .map(({ product }) => ({
        title: product.name,
        href: `/shop/product/${encodeURIComponent(product.slug)}`,
        category: "Product",
        summary: product.description,
      }));
    const ntirMatches = entities.slice(0, 10).map((row: any) => ({
      title: row.name,
      href: `/ntir?q=${encodeURIComponent(row.name)}`,
      category: "NTIR",
      summary: `${row.sector} - ${row.location}`,
    }));
    const results = [...productMatches, ...routeMatches, ...ntirMatches];
    const unavailable = [directory, catalogue].find(source => source.status === "rejected");
    if (unavailable && results.length === 0) throw unavailable.reason;
    return {
      ...(unavailable && { partial: true }),
      query: normalizedQuery,
      count: results.length,
      results,
    };
  }
}
