import { Fragment, type ReactNode } from 'react';

interface ChatMarkdownProps {
  content: string;
}

const INLINE_TOKEN_RE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;

/**
 * Renders inline Markdown tokens (**bold**, *italic*, `code`) safely as React nodes.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(INLINE_TOKEN_RE);

  return parts
    .filter((part) => part.length > 0)
    .map((part, idx) => {
      const key = `${keyPrefix}-${idx}`;

      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={key} className="font-semibold text-[#032D60]">
            {part.slice(2, -2)}
          </strong>
        );
      }

      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={key}
            className="rounded bg-[#F3F3F3] px-1 py-0.5 font-mono text-[11px] text-[#032D60]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }

      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={key} className="italic text-[#444444]">
            {part.slice(1, -1)}
          </em>
        );
      }

      return <Fragment key={key}>{part}</Fragment>;
    });
}

function isHorizontalRule(line: string): boolean {
  return /^(\*{3,}|-{3,}|_{3,})$/.test(line.trim());
}

function isTableRow(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.includes('|') && (trimmed.startsWith('|') || trimmed.split('|').length >= 2);
}

function isTableSeparator(line: string): boolean {
  const cells = parseTableCells(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function parseTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function parseHeading(line: string): { level: number; text: string } | null {
  const match = /^(#{1,4})\s+(.+)$/.exec(line.trim());
  if (!match) return null;
  return {
    level: match[1].length,
    text: match[2].trim(),
  };
}

function isUnorderedListItem(line: string): string | null {
  const match = /^\s*[-*]\s+(.+)$/.exec(line);
  return match ? match[1] : null;
}

function isOrderedListItem(line: string): string | null {
  const match = /^\s*\d+\.\s+(.+)$/.exec(line);
  return match ? match[1] : null;
}

/**
 * XSS-safe Markdown renderer tailored for Assistant Bloom IA chat bubbles.
 * Supports headings, bold/italic/code, lists, horizontal rules, and GFM tables.
 */
export function ChatMarkdown({ content }: ChatMarkdownProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed.length === 0) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const startIndex = i;
      const codeLines: string[] = [];
      i += 1;

      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }

      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1;
      }

      blocks.push(
        <pre
          key={`code-${startIndex}`}
          className="my-1.5 overflow-x-auto rounded-lg border border-[#E5E5E5] bg-[#F3F3F3] p-2 font-mono text-[11px] text-[#032D60]"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    if (isHorizontalRule(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-2 border-[#E5E5E5]" />);
      i += 1;
      continue;
    }

    const heading = parseHeading(rawLine);
    if (heading) {
      const headingClasses =
        heading.level <= 2
          ? 'text-[13px] font-bold text-[#032D60]'
          : heading.level === 3
            ? 'text-xs font-bold text-[#032D60]'
            : 'text-xs font-semibold text-[#0176D3]';

      blocks.push(
        <div key={`h-${i}`} className={`mt-1.5 mb-1 first:mt-0 ${headingClasses}`}>
          {renderInline(heading.text, `h-${i}`)}
        </div>
      );
      i += 1;
      continue;
    }

    if (
      i + 1 < lines.length &&
      isTableRow(rawLine) &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableCells(rawLine);
      const rows: string[][] = [];
      let rowIndex = i + 2;

      while (rowIndex < lines.length && lines[rowIndex].trim().length > 0 && isTableRow(lines[rowIndex])) {
        rows.push(parseTableCells(lines[rowIndex]));
        rowIndex += 1;
      }

      const startIndex = i;
      blocks.push(
        <div
          key={`tbl-${startIndex}`}
          className="my-1.5 overflow-x-auto rounded-lg border border-[#E5E5E5]"
        >
          <table className="w-full border-collapse text-left text-[11px]">
            <thead className="bg-[#F3F3F3] text-[#032D60]">
              <tr>
                {headers.map((header, colIdx) => (
                  <th
                    key={`th-${startIndex}-${colIdx}`}
                    className="border-b border-[#E5E5E5] px-2 py-1.5 font-semibold whitespace-nowrap"
                  >
                    {renderInline(header, `th-${startIndex}-${colIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((cells, rIdx) => (
                <tr
                  key={`tr-${startIndex}-${rIdx}`}
                  className={rIdx % 2 === 1 ? 'bg-[#FAFAFB]' : 'bg-white'}
                >
                  {headers.map((_, colIdx) => (
                    <td
                      key={`td-${startIndex}-${rIdx}-${colIdx}`}
                      className="border-b border-[#F0F0F0] px-2 py-1 align-top text-[#181818]"
                    >
                      {renderInline(cells[colIdx] ?? '', `td-${startIndex}-${rIdx}-${colIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

      i = rowIndex;
      continue;
    }

    const firstBullet = isUnorderedListItem(rawLine);
    if (firstBullet !== null) {
      const items: string[] = [firstBullet];
      const startIndex = i;
      i += 1;

      while (i < lines.length) {
        const nextBullet = isUnorderedListItem(lines[i]);
        if (nextBullet === null) break;
        items.push(nextBullet);
        i += 1;
      }

      blocks.push(
        <ul key={`ul-${startIndex}`} className="my-1 list-disc space-y-0.5 pl-4">
          {items.map((item, idx) => (
            <li key={`uli-${startIndex}-${idx}`}>
              {renderInline(item, `uli-${startIndex}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    const firstOrdered = isOrderedListItem(rawLine);
    if (firstOrdered !== null) {
      const items: string[] = [firstOrdered];
      const startIndex = i;
      i += 1;

      while (i < lines.length) {
        const nextOrdered = isOrderedListItem(lines[i]);
        if (nextOrdered === null) break;
        items.push(nextOrdered);
        i += 1;
      }

      blocks.push(
        <ol key={`ol-${startIndex}`} className="my-1 list-decimal space-y-0.5 pl-4">
          {items.map((item, idx) => (
            <li key={`oli-${startIndex}-${idx}`}>
              {renderInline(item, `oli-${startIndex}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paragraphLines: string[] = [trimmed];
    const startIndex = i;
    i += 1;

    while (i < lines.length) {
      const nextRaw = lines[i];
      const nextTrimmed = nextRaw.trim();
      if (
        nextTrimmed.length === 0 ||
        nextTrimmed.startsWith('```') ||
        isHorizontalRule(nextTrimmed) ||
        parseHeading(nextRaw) !== null ||
        isUnorderedListItem(nextRaw) !== null ||
        isOrderedListItem(nextRaw) !== null ||
        (i + 1 < lines.length && isTableRow(nextRaw) && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paragraphLines.push(nextTrimmed);
      i += 1;
    }

    blocks.push(
      <p key={`p-${startIndex}`} className="my-1 first:mt-0 last:mb-0">
        {paragraphLines.map((lineText, idx) => (
          <Fragment key={`pl-${startIndex}-${idx}`}>
            {idx > 0 && <br />}
            {renderInline(lineText, `pl-${startIndex}-${idx}`)}
          </Fragment>
        ))}
      </p>
    );
  }

  return <div className="space-y-1 break-words">{blocks}</div>;
}
