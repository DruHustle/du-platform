import { onesaProductLinks } from "./onesaProductLinks";

export type ReplyPiece = ReturnType<typeof onesaProductLinks>[number] & { bold?: boolean };
export type ReplyBlock = { pieces: ReplyPiece[] } & (
  | { type: "heading"; level: number }
  | { type: "paragraph" }
  | { type: "bullet"; depth: number }
  | { type: "number"; depth: number; mark: string }
);

/** Stands for a link or a literal piece while the marks around it are read. */
const HELD = "\uFFFC";
// Code, links this app does not open and web addresses keep every star and underscore.
const literal = /(`+).*?\1|[!\\]?\[[^\[\]]+\]\([^\s()]+\)|https?:\/\/[^\s*)]+|\uFFFC/g;
// Bold (**, *** or __), then single-star emphasis. The website reads the same marks in FormattedChatMessage.
const marked = /(\*\*\*?|__)(?!\s|\*|__)(\S|\S.*?\S)\1(?!\*)|\*((?:\*\*[^*]+\*\*|[^*])+)\*/g;
const letterOrDigit = /[\p{L}\p{N}]/u;

// Stars and underscores inside a word or a sum, such as 5*3*2, are ordinary text.
function isOrdinaryText(text: string, match: RegExpExecArray) {
  const [all, mark, , emphasis = ""] = match;
  const before = letterOrDigit.test(text.charAt(match.index - 1));
  const after = letterOrDigit.test(text.charAt(match.index + all.length));
  if (mark?.startsWith("**")) return before && after;
  return before || after || emphasis.trim() !== emphasis;
}

/** Neighbouring words that look the same become one piece. */
function append(pieces: ReplyPiece[], { text, bold, destination }: ReplyPiece) {
  const last = pieces.at(-1);
  if (!text) return;
  if (last && !last.destination && !destination && !last.bold === !bold) last.text += text;
  else pieces.push({ text, ...(bold && { bold }), ...(destination && { destination }) });
}

function readMarks(text: string, held: ReplyPiece[] = [], pieces: ReplyPiece[] = [], bold = false) {
  const add = (words: string) => {
    for (const part of words.split(/(\uFFFC)/)) {
      const piece = part === HELD && held.shift() || { text: part };
      append(pieces, { ...piece, bold: bold || piece.bold });
    }
  };
  const pattern = new RegExp(marked);
  let start = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const [, mark, strong, emphasis] = match;
    if (isOrdinaryText(text, match)) {
      pattern.lastIndex = match.index + (mark?.length ?? 1);
      continue;
    }
    add(text.slice(start, match.index));
    readMarks(strong ?? emphasis, held, pieces, bold || !!mark);
    start = pattern.lastIndex;
  }
  add(text.slice(start));
  return pieces;
}

/** The same link with a plain name. A website page also takes its title from that name. */
function plainLink({ text, destination }: ReplyPiece): ReplyPiece {
  const words = readMarks(text);
  const name = words.map(piece => piece.text).join("");
  return {
    text: name, bold: words.every(piece => piece.bold),
    destination: destination?.screen === "External" && destination.params.title === text
      ? { ...destination, params: { ...destination.params, title: name } } : destination,
  };
}

function readLine(line: string) {
  const held: ReplyPiece[] = [];
  const hold = (piece: ReplyPiece) => { held.push(piece); return HELD; };
  const text = onesaProductLinks(line).map(part => part.destination ? hold(plainLink(part))
    : part.text.replace(literal, code => hold({ text: code }))).join("");
  return readMarks(text, held);
}

/** Splits one of Onesa's replies into headings, paragraphs and list lines, without the marks that format them. */
export function replyBlocks(content: string): ReplyBlock[] {
  const blocks: ReplyBlock[] = [];
  const lines = content.split(/\r\n|\r|\n/);
  let indents: number[] = [];
  let afterGap = true;

  // A list line further to the right than the one above belongs to it.
  function depth(indent: number) {
    while (indents.length && indent < indents[indents.length - 1]) indents.pop();
    if (!indents.length || indent > indents[indents.length - 1] + 1) indents.push(indent);
    return indents.length - 1;
  }

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    const codeEnd = /^```[^`]*$/.test(line) ? lines.findIndex((other, at) => at > index && other.trim() === "```") : -1;
    if (codeEnd > 0) {
      blocks.push({ type: "paragraph", pieces: [{ text: lines.slice(index, codeEnd + 1).join("\n") }] });
      index = codeEnd;
      afterGap = true;
      continue;
    }
    // Blank lines and divider lines only separate paragraphs.
    if (!line || /^([-*])(?:\s*\1){2,}$/.test(line)) {
      afterGap = true;
      continue;
    }
    const indent = lines[index].replaceAll("\t", "    ").search(/\S/);
    const heading = line.match(/^(#{1,6})\s+(.+?)(?:\s+#+)?$/);
    const bullet = line.match(/^(?:[-*+]\s+|•\s*)(.+)$/);
    const number = line.match(/^(\d{1,3}[.)])\s+(.+)$/);
    const above = afterGap ? undefined : blocks.at(-1);
    afterGap = false;
    if (bullet) blocks.push({ type: "bullet", depth: depth(indent), pieces: readLine(bullet[1]) });
    else if (number) blocks.push({ type: "number", depth: depth(indent), mark: number[1], pieces: readLine(number[2]) });
    else if (heading) {
      indents = [];
      blocks.push({ type: "heading", level: heading[1].length, pieces: readLine(heading[2]) });
    } else if (above?.type === "paragraph") addLine(above, lines[index]);
    // An indented line right below a list line continues it.
    else if (above && above.type !== "heading" && indent > 1) addLine(above, line);
    else {
      if (indent < 2) indents = [];
      blocks.push({ type: "paragraph", pieces: readLine(lines[index]) });
    }
  }
  return blocks;
}

function addLine(block: ReplyBlock, line: string) {
  for (const piece of [{ text: "\n" }, ...readLine(line)]) append(block.pieces, piece);
}
