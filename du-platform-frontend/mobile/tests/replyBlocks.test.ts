import { describe, expect, it } from "vitest";
import { replyBlocks } from "../src/replyBlocks";

const product = (slug: string) => ({ screen: "Product", params: { slug } });
const paragraph = (text: string) => ({ type: "paragraph", pieces: [{ text }] });

describe("blocks of an Onesa reply", () => {
  it("reads a trip plan the way Onesa writes one", () => {
    expect(replyBlocks([
      "Here is your plan.", "", "### Day 3", "", "**Morning:** Visit the market.",
      "- Take **cash**", "- See [Mazoe](/shop/product/mazoe)", "---", "1. Book a taxi", "2. Pack water",
    ].join("\n"))).toEqual([
      paragraph("Here is your plan."),
      { type: "heading", level: 3, pieces: [{ text: "Day 3" }] },
      { type: "paragraph", pieces: [{ text: "Morning:", bold: true }, { text: " Visit the market." }] },
      { type: "bullet", depth: 0, pieces: [{ text: "Take " }, { text: "cash", bold: true }] },
      { type: "bullet", depth: 0, pieces: [{ text: "See " }, { text: "Mazoe", destination: product("mazoe") }] },
      { type: "number", depth: 0, mark: "1.", pieces: [{ text: "Book a taxi" }] },
      { type: "number", depth: 0, mark: "2.", pieces: [{ text: "Pack water" }] },
    ]);
  });

  it("keeps the line breaks of a paragraph and starts a new one after a blank line", () => {
    expect(replyBlocks("First line\nSecond line\n \nNext")).toEqual([paragraph("First line\nSecond line"), paragraph("Next")]);
    expect(replyBlocks("One line")).toEqual([paragraph("One line")]);
    expect(replyBlocks("")).toEqual([]);
  });

  it("reads Windows line ends", () => {
    expect(replyBlocks("## Plan\r\n- One\r\n\r\nLast\r\nline\r\n")).toEqual([
      { type: "heading", level: 2, pieces: [{ text: "Plan" }] },
      { type: "bullet", depth: 0, pieces: [{ text: "One" }] },
      paragraph("Last\nline"),
    ]);
  });

  it.each([1, 2, 3, 4, 5, 6])("reads a heading of level %i, also one written in bold", level => {
    const marks = "#".repeat(level);
    expect(replyBlocks(`${marks} Day 3`)).toEqual([{ type: "heading", level, pieces: [{ text: "Day 3" }] }]);
    expect(replyBlocks(`${marks} **Day 3** ${marks}`)).toEqual([{ type: "heading", level, pieces: [{ text: "Day 3", bold: true }] }]);
  });

  it.each(["- ", "* ", "+ ", "• ", "•"])("reads the bullet %j", mark => {
    expect(replyBlocks(`${mark}Water`)).toEqual([{ type: "bullet", depth: 0, pieces: [{ text: "Water" }] }]);
  });

  it("nests list lines by their indent and returns to the level above", () => {
    const outline = (content: string) => replyBlocks(content)
      .map(block => "depth" in block ? `${block.depth} ${block.pieces[0].text}` : block.type);
    expect(outline("- a\n  - b\n    - c\n  - d\n- e")).toEqual(["0 a", "1 b", "2 c", "1 d", "0 e"]);
    expect(outline("1. a\n   - b\n\n2. c\n\t* d")).toEqual(["0 a", "1 b", "0 c", "1 d"]);
    expect(outline("  - a\n  - b")).toEqual(["0 a", "0 b"]);
    expect(outline("- a\n - b")).toEqual(["0 a", "0 b"]);
    expect(outline("- a\n### Next\n  - b")).toEqual(["0 a", "heading", "0 b"]);
  });

  it("keeps the number each line was given", () => {
    const marks = replyBlocks("3. Three\n\nA note\n\n4) Four\n10. Ten").map(block => block.type === "number" ? block.mark : block.type);
    expect(marks).toEqual(["3.", "paragraph", "4)", "10."]);
  });

  it("keeps an indented line with the list line above it, and no other line", () => {
    expect(replyBlocks("1. **Day 1**\n   Arrive in Harare.\nHave fun!")).toEqual([
      { type: "number", depth: 0, mark: "1.", pieces: [{ text: "Day 1", bold: true }, { text: "\nArrive in Harare." }] },
      paragraph("Have fun!"),
    ]);
  });

  it.each(["---", "-----", " --- ", "***", "****", "* * *"])("drops the divider %j and separates what it stands between", divider => {
    expect(replyBlocks(`Above\n${divider}\nBelow`)).toEqual([paragraph("Above"), paragraph("Below")]);
  });

  it.each([
    ["**Bold** end", [{ text: "Bold", bold: true }, { text: " end" }]],
    ["__Bold__ end", [{ text: "Bold", bold: true }, { text: " end" }]],
    ["***Bold*** end", [{ text: "Bold", bold: true }, { text: " end" }]],
    ["**Note**:**next**", [{ text: "Note", bold: true }, { text: ":" }, { text: "next", bold: true }]],
    ["**Morning:**Visit", [{ text: "Morning:", bold: true }, { text: "Visit" }]],
    ["An *easy* day", [{ text: "An easy day" }]],
    ["**Visit *Nyanga* today**", [{ text: "Visit Nyanga today", bold: true }]],
    ["*Visit **Nyanga** today*", [{ text: "Visit " }, { text: "Nyanga", bold: true }, { text: " today" }]],
    ["**Pay 5 * 3**", [{ text: "Pay 5 * 3", bold: true }]],
  ])("reads the marks in %j", (content, pieces) => {
    expect(replyBlocks(content)).toEqual([{ type: "paragraph", pieces }]);
  });

  it.each([
    ["**[Mazoe](/shop/product/mazoe)**", [{ text: "Mazoe", bold: true, destination: product("mazoe") }]],
    ["[**Mazoe**](/shop/product/mazoe)", [{ text: "Mazoe", bold: true, destination: product("mazoe") }]],
    ["**See [Mazoe](/shop/product/mazoe) now**", [
      { text: "See ", bold: true }, { text: "Mazoe", bold: true, destination: product("mazoe") }, { text: " now", bold: true },
    ]],
    ["[Mazoe](/shop/product/mazoe), [*Maheu*](/shop/product/maheu)", [
      { text: "Mazoe", destination: product("mazoe") }, { text: ", " }, { text: "Maheu", destination: product("maheu") },
    ]],
    ["[**Request an update**](/shop/product/mazoe#interest)", [{ text: "Request an update", bold: true,
      destination: { screen: "External", params: { path: "/shop/product/mazoe#interest", title: "Request an update" } } }]],
  ])("keeps the link in %j", (content, pieces) => {
    expect(replyBlocks(content)).toEqual([{ type: "paragraph", pieces }]);
  });

  it.each([
    "5 * 3 * 2", "5*3*2 = 30", "2 ** 3 ** 2", "2**3**2", "#1 choice", "C#", "C# and F#", "#", "###", "-5 °C", "+49 30", "1.5 million", "2027. A year",
    "**Morning: at the market", "Prices* may change", "*Prices may change", "** not bold **", "snake_case_name", "a__b__c",
    "Name: ____", "--", "-", "3.", "50% * 2", "A \uFFFC character",
    "[Mazoe](/shop/product/mazoe", "[Mazoe]", "`**code**` and `[Code](/shop/product/a)`", "``a * b * c``",
    "[Outside](https://example.org/shop/product/a)", "[**Outside**](https://example.org/a)", "![Image](/shop/product/a)",
    "\\[Escaped](/shop/product/a)", "https://example.org/__a__/b", "| a | b |", "> A quote", "**",
  ])("keeps the ordinary text %j", text => {
    expect(replyBlocks(text)).toEqual([paragraph(text)]);
  });

  it("keeps a link that does not open here as it was written, also in bold", () => {
    expect(replyBlocks("**[Outside](https://example.org/a)**")).toEqual([
      { type: "paragraph", pieces: [{ text: "[Outside](https://example.org/a)", bold: true }] },
    ]);
  });

  it("keeps a block of code whole", () => {
    const code = "```sh\n# not a heading\n- [Code](/shop/product/a)\n\n**x**\n```";
    expect(replyBlocks(`Before\n${code}\n# After`)).toEqual([
      paragraph("Before"), paragraph(code), { type: "heading", level: 1, pieces: [{ text: "After" }] },
    ]);
    expect(replyBlocks("```\n- One")).toEqual([paragraph("```"), { type: "bullet", depth: 0, pieces: [{ text: "One" }] }]);
  });

  it("never loses a letter or a digit", () => {
    const words = "**Day 1: *Harare*** 5*3 __x_ [Mazoe](/shop/product/mazoe) `a*b` ***c** d* **e";
    const seen = replyBlocks(words).flatMap(block => block.pieces.map(piece => piece.text)).join("");
    expect(seen.replace(/[^\p{L}\p{N}]/gu, "")).toBe("Day1Harare53xMazoeabcde");
  });
});
