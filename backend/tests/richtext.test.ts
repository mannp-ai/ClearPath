import { parseBlocks, splitLinks } from '../../frontend/src/lib/richtext';

it('turns only a YouTube link on its own line into a video', () => {
  expect(parseBlocks('https://youtu.be/abcdefghijk')).toEqual([{ kind: 'video', id: 'abcdefghijk' }]);
  expect(parseBlocks('https://www.youtube.com/watch?v=abcdefghijk&t=5')).toEqual([{ kind: 'video', id: 'abcdefghijk' }]);
  expect(parseBlocks('See https://youtu.be/abcdefghijk')[0].kind).toBe('p');
  expect(parseBlocks('https://evil.example/watch?v=abcdefghijk')[0].kind).toBe('p');
});

it('never leaves "##" showing when the blank line is missing', () => {
  expect(parseBlocks('## Title\nBody line\n- one\n- two').map((b) => b.kind)).toEqual(['h', 'p', 'ul']);
});

it('links only https and in-site addresses', () => {
  expect(splitLinks('See [RBI](https://rbi.org.in/x) now')).toEqual(['See ', { label: 'RBI', href: 'https://rbi.org.in/x' }, ' now']);
  expect(splitLinks('[x](javascript:alert(1))')).toEqual(['[x](javascript:alert(1))']);
});
