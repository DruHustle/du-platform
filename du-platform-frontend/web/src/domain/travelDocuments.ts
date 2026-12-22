/** Preparation topics backed by the authority that sets or publishes the rule. */
export const travelDocuments = [
  { id: "entry", source: "https://www.evisa.gov.zw/faq.html" },
  {
    id: "children",
    source: "https://www.gov.uk/foreign-travel-advice/zimbabwe/entry-requirements",
  },
  {
    id: "customs",
    source: "https://www.zimra.co.zw/customs/customs-rebates/traveler-s-rebate",
  },
] as const;

export const showsTravelDocuments = (pathname: string) =>
  ["/travel", "/travel/explore", "/travel/flights"].includes(pathname);
