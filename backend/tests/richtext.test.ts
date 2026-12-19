import { parseBlocks } from '../../frontend/src/lib/richtext';

it('turns only a YouTube link on its own line into a video', () => {
  expect(parseBlocks('https://youtu.be/abcdefghijk')).toEqual([{ kind: 'video', id: 'abcdefghijk' }]);
  expect(parseBlocks('https://www.youtube.com/watch?v=abcdefghijk&t=5')).toEqual([{ kind: 'video', id: 'abcdefghijk' }]);
  expect(parseBlocks('See https://youtu.be/abcdefghijk')[0].kind).toBe('p');
  expect(parseBlocks('https://evil.example/watch?v=abcdefghijk')[0].kind).toBe('p');
});
