import { allowedOnesaHref } from "@/domain/publicSiteInfo";
import { Fragment, type ReactNode } from "react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

interface FormattedChatMessageProps {
  content: string;
  className?: string;
}

type Block =
  | { type: "heading"; text: string }
  | { type: "paragraph" | "bullets"; lines: string[] }
  | { type: "numbers"; lines: string[]; numbers: number[] };

// A site link, then bold (**, *** or __), then single-star emphasis.
const inlinePattern =
  /\[([^\]\n]+)\]\((\/[^\s)]+)\)|(\*\*\*?|__)(?!\s|\*|__)(\S|\S.*?\S)\3(?!\*)|\*((?:\*\*[^*]+\*\*|[^*])+)\*/g;
const letterOrDigit = new RegExp("[\\p{L}\\p{N}]", "u");

// Stars and underscores inside a word or a sum, such as 5*3*2, are ordinary text.
function isOrdinaryText(text: string, match: RegExpExecArray): boolean {
  const before = letterOrDigit.test(text[match.index - 1] ?? "");
  const after = letterOrDigit.test(text[match.index + match[0].length] ?? "");
  if (match[3]?.startsWith("**")) return before && after;
  return before || after || (match[5] ?? "").trim() !== (match[5] ?? "");
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = new RegExp(inlinePattern);
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const isLink = match[1] !== undefined;
    if (!isLink && isOrdinaryText(text, match)) {
      pattern.lastIndex = match.index + (match[3]?.length ?? 1);
      continue;
    }
    nodes.push(text.slice(lastIndex, match.index));
    const href = isLink ? allowedOnesaHref(match[2]) : null;
    if (href)
      nodes.push(
        <Link
          href={href}
          className="underline text-zim-gold underline-offset-4"
        >
          {renderInline(match[1])}
        </Link>
      );
    else if (isLink) nodes.push(match[0]);
    else if (match[3])
      nodes.push(
        <strong className="font-semibold">{renderInline(match[4])}</strong>
      );
    else nodes.push(...renderInline(match[5]));
    lastIndex = pattern.lastIndex;
  }

  nodes.push(text.slice(lastIndex));
  return nodes.map((node, index) => <Fragment key={index}>{node}</Fragment>);
}

function parseBlocks(content: string): Block[] {
  const blocks: Block[] = [];
  let afterGap = true;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    // Blank lines and divider lines only separate paragraphs.
    if (!line || /^-{3,}$/.test(line)) {
      afterGap = true;
      continue;
    }
    const last = blocks.at(-1);
    const heading = line.match(/^#{1,6}\s+(.+?)(?:\s+#+)?$/);
    const bullet = line.match(/^(?:[-*+]\s+|•\s*)(.+)$/);
    const numbered = line.match(/^(\d{1,3})[.)]\s+(.+)$/);
    if (heading) blocks.push({ type: "heading", text: heading[1] });
    else if (bullet) {
      if (last?.type === "bullets") last.lines.push(bullet[1]);
      else blocks.push({ type: "bullets", lines: [bullet[1]] });
    } else if (numbered) {
      const number = Number(numbered[1]);
      if (last?.type === "numbers") {
        last.lines.push(numbered[2]);
        last.numbers.push(number);
      } else
        blocks.push({
          type: "numbers",
          lines: [numbered[2]],
          numbers: [number],
        });
    } else if (last?.type === "paragraph" && !afterGap) last.lines.push(line);
    else blocks.push({ type: "paragraph", lines: [line] });
    afterGap = false;
  }
  return blocks;
}

export default function FormattedChatMessage({
  content,
  className,
}: FormattedChatMessageProps) {
  const blocks = parseBlocks(content);
  if (blocks.length === 0) return null;

  return (
    <div className={cn("space-y-3 break-words", className)}>
      {blocks.map((block, blockIndex) => {
        if (block.type === "heading") {
          return (
            <p key={blockIndex} className="font-semibold leading-relaxed">
              {renderInline(block.text)}
            </p>
          );
        }

        if (block.type === "numbers") {
          return (
            <ol key={blockIndex} className="list-decimal pl-5 space-y-1">
              {block.lines.map((line, lineIndex) => (
                // Keep the written number when other lines interrupt the list.
                <li key={lineIndex} value={block.numbers[lineIndex]}>
                  {renderInline(line)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === "bullets") {
          return (
            <ul key={blockIndex} className="list-disc pl-5 space-y-1">
              {block.lines.map((line, lineIndex) => (
                <li key={lineIndex}>{renderInline(line)}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={blockIndex} className="leading-relaxed">
            {block.lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                {renderInline(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
