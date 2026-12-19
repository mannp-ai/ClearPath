// The few formats editors need, parsed to data (never to HTML, so content cannot inject markup):
// "## Heading", "- list item", a YouTube link on its own line, and paragraphs separated by a blank line.
export type Block = { kind: 'h' | 'p'; text: string } | { kind: 'ul'; items: string[] } | { kind: 'video'; id: string };

const YOUTUBE = /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?:[?&]\S*)?$/;

// Headings and lists are recognised line by line, so a missing blank line never leaves "##" on the page.
export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  let text: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) blocks.push({ kind: 'ul', items });
    if (text.length) {
      const video = text.length === 1 && YOUTUBE.exec(text[0]);
      blocks.push(video ? { kind: 'video', id: video[1] } : { kind: 'p', text: text.join(' ') });
    }
    text = [];
    items = [];
  };
  for (const line of source.replace(/\r\n/g, '\n').split('\n').map((l) => l.trim())) {
    if (!line) flush();
    else if (line.startsWith('## ')) { flush(); blocks.push({ kind: 'h', text: line.slice(3).trim() }); }
    else if (line.startsWith('- ')) { if (text.length) flush(); items.push(line.slice(2).trim()); }
    else { if (items.length) flush(); text.push(line); }
  }
  flush();
  return blocks;
}

// "[label](https://…)" inside a paragraph or list item becomes a link; anything else stays plain text.
export type Inline = string | { label: string; href: string };
export const splitLinks = (text: string): Inline[] => {
  const parts = text.split(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+|\/[a-z0-9/-]*)\)/);
  return parts.flatMap<Inline>((part, i) => (i % 3 === 0 ? (part ? [part] : []) : i % 3 === 1 ? [{ label: part, href: parts[i + 1] }] : []));
};
