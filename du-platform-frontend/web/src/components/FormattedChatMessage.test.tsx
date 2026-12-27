import { expect, it } from "vitest";
import { renderToStaticMarkup as renderMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { Router } from "wouter";
import FormattedChatMessage from "./FormattedChatMessage";

const renderToStaticMarkup = (node: ReactNode) =>
  renderMarkup(<Router ssrPath="/">{node}</Router>);

it("links catalogue facts while keeping external scripts and markup inert", () => {
  const html = renderToStaticMarkup(
    <FormattedChatMessage
      content={
        "[Mazoe](/shop/products?product=mazoe-orange)\n\n[x](javascript:alert(1)) <script>bad</script>"
      }
    />
  );
  expect(html).toContain('href="/shop/products?product=mazoe-orange"');
  expect(html).not.toContain('href="javascript:');
  expect(html).not.toContain("<script>");
  expect(html).toContain("&lt;script&gt;");
});

it("links known AR and travel routes but never protocol-relative or unknown destinations", () => {
  const html = renderToStaticMarkup(
    <FormattedChatMessage
      content={
        "[AR](/onesa-ai-tourism-augmented-experience) [evil](//evil.test) [unknown](/admin?access=secret)"
      }
    />
  );
  expect(html).toContain('href="/travel/augmented-experience"');
  expect(html).not.toContain('href="//');
  expect(html).not.toContain('href="/admin');
});
it("links every canonical Travel section without allowing private record IDs or travel criteria in URLs", () => {
  const paths = [
    "flights",
    "stays",
    "car-hire",
    "explore",
    "my-trips",
    "weather",
  ];
  const html = renderToStaticMarkup(
    <FormattedChatMessage
      content={[
        ...paths.map(path => `[Travel](/travel/${path})`),
        "[record](/travel/saved/someone-elses-id)",
        "[criteria](/travel/flights?departure=2027-01-15)",
        "[free-text criteria](/travel/flights?q=2027-01-15)",
      ].join(" ")}
    />
  );
  for (const path of paths) expect(html).toContain(`href="/travel/${path}"`);
  expect(html).not.toContain('href="/travel/saved/');
  expect(html).not.toContain('href="/travel/flights?');
});

const format = (content: string) =>
  renderToStaticMarkup(<FormattedChatMessage content={content} />).replace(
    / data-loc="[^"]*"/g,
    ""
  );
const text = (html: string) =>
  html
    .replace(/<\/(p|li)>|<br\/>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .trim();

it("formats headings, bullets, numbered lines and paragraphs that share one block", () => {
  const html = format(
    [
      "### Day 1: Victoria Falls",
      "Start early.",
      "Bring water.",
      "- Walk the rainforest",
      "* Visit the bridge",
      "+ Watch the sunset",
      "• Eat dinner",
      "---",
      "###### Costs ##",
      "1. Park fee",
      "2) Taxi",
    ].join("\n")
  );
  expect(html).toContain(
    'font-semibold leading-relaxed">Day 1: Victoria Falls</p>'
  );
  expect(html).toContain("Start early.<br/>Bring water.</p>");
  expect(html.match(/<ul/g)).toHaveLength(1);
  expect(html.match(/<ol/g)).toHaveLength(1);
  expect(text(html)).toBe(
    [
      "Day 1: Victoria Falls",
      "Start early.",
      "Bring water.",
      "Walk the rainforest",
      "Visit the bridge",
      "Watch the sunset",
      "Eat dinner",
      "Costs",
      "Park fee",
      "Taxi",
    ].join("\n")
  );
});

it("keeps the written numbers when bullets or blank lines interrupt a numbered list", () => {
  const html = format("1. Harare\n   - Museum\n\n2. Bulawayo\n\n3. Hwange");
  expect(html).toContain('<li value="1">Harare</li>');
  expect(html).toContain('<li value="2">Bulawayo</li>');
  expect(html).toContain('<li value="3">Hwange</li>');
  expect(html.match(/<ol/g)).toHaveLength(2);
});

it("shows bold text and drops single-star emphasis marks", () => {
  const html = format(
    "**Fees:** ask __first__, then *check again* and ***confirm***. *A **clear** answer*"
  );
  for (const bold of ["Fees:", "first", "confirm", "clear"])
    expect(html).toContain(`<strong class="font-semibold">${bold}</strong>`);
  expect(text(html)).toBe(
    "Fees: ask first, then check again and confirm. A clear answer"
  );
});

it("links a bold page name whichever way round the marks are written", () => {
  for (const content of [
    "**[Care page](/care)**",
    "[**Care page**](/care)",
    "- **[Care page](/care)**: start here",
  ]) {
    const html = format(content);
    expect(html).toMatch(/<a href="\/care"[^>]*>(<strong[^>]*>)?Care page/);
    expect(html).toContain("<strong");
    expect(text(html)).not.toMatch(/[*[\]()]/);
  }
  const unknown = format("**[Admin](/admin)** and [**Admin**](/admin)");
  expect(unknown).not.toContain("<a ");
  expect(text(unknown)).toBe("[Admin](/admin) and [**Admin**](/admin)");
});

it.each([
  "5 * 3 * 2",
  "5*3*2",
  "2**3**4",
  "#1 choice",
  "C# and F#",
  "snake__case__name",
  "Name: ______",
  "https://example.test/a__b__c",
  "Price* includes tax*",
  "-5 degrees",
  "+263 is the code for Zimbabwe",
  "2027. A good year",
  "**",
  "-",
  "#",
])("leaves ordinary text alone: %s", content => {
  expect(text(format(content))).toBe(content);
});

it("shows nothing for an empty reply", () => {
  expect(format(" \r\n --- \n")).toBe("");
});
