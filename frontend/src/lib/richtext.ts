// The few formats editors need, parsed to data (never to HTML, so content cannot inject markup):
// "## Heading", "- list item", a YouTube link on its own line, and paragraphs separated by a blank line.
export type Block = { kind: 'h' | 'p'; text: string } | { kind: 'ul'; items: string[] } | { kind: 'video'; id: string };

const YOUTUBE = /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?:[?&]\S*)?$/;

export function parseBlocks(source: string): Block[] {
  return source.replace(/\r\n/g, '\n').split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean).map((chunk) => {
    const lines = chunk.split('\n');
    if (lines.length === 1 && chunk.startsWith('## ')) return { kind: 'h', text: chunk.slice(3).trim() };
    const video = lines.length === 1 && YOUTUBE.exec(chunk);
    if (video) return { kind: 'video', id: video[1] };
    if (lines.every((line) => line.startsWith('- '))) return { kind: 'ul', items: lines.map((line) => line.slice(2).trim()) };
    return { kind: 'p', text: lines.join(' ') };
  });
}
