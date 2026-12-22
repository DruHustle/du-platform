type Location = { id: string; name: string; country: string };

// Local spellings visitors type for airports listed under their English name.
const localNames: Record<string, string> = {
  BRU: "Brüssel Bruxelles Brussel",
  CPH: "Kopenhagen København",
  CPT: "Kapstadt",
  EWR: "New York",
  FCO: "Rom Roma",
  GVA: "Genf Genève",
  LIS: "Lissabon Lisboa",
  MQP: "Nelspruit Kruger",
  MUC: "München",
  MXP: "Mailand Milano",
  PLZ: "Port Elizabeth",
  VIE: "Wien",
  WAW: "Warschau Warszawa",
};

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchingLocations<T extends Location>(
  query: string,
  locations: T[],
  countryName: (code: string) => string | undefined
): T[] {
  const term = normalize(query);
  if (!term) return locations;
  const matches = locations.filter(location =>
    [
      location.name,
      location.id,
      location.country,
      countryName(location.country),
      localNames[location.id],
    ].some(part => part && normalize(part).includes(term))
  );
  // An airport code is unambiguous, so offer it before incidental text matches.
  return matches.sort(
    (a, b) =>
      Number(b.id.toLowerCase() === term) - Number(a.id.toLowerCase() === term)
  );
}
