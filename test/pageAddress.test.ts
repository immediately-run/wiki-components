import { expect, test } from 'vitest';
import { addressOfPage } from '../src/pageAddress.ts';

const find = (fields: Record<string, unknown>, id: unknown = 'abc') => addressOfPage({ '/w/a/b.mdx': fields }, '/w/', id);

test('the ID may be under the key of any tool', () => {
  for (const key of ['x-widger-id', 'x-baton-id', 'x-my-tool-id']) expect(find({ type: 'Note', [key]: 'abc' })).toBe('/./a/b.mdx');
});

test('no other key counts', () => {
  for (const key of ['id', 'x-id', 'x--id', 'widger-id', 'x-widger-ids', 'x-widger-id.id']) expect(find({ [key]: 'abc' }), key).toBeUndefined();
  expect(find({ 'x-vitrina': { id: 'abc' } })).toBeUndefined();
});

test('one page that has the ID under two keys is still one page', () => {
  expect(find({ 'x-widger-id': 'abc', 'x-baton-id': 'abc' })).toBe('/./a/b.mdx');
});

test('case makes no difference', () => {
  expect(find({ 'x-widger-id': 'aBc' }, 'AbC')).toBe('/./a/b.mdx');
});

test('only textual IDs count: a parsed 7 could have been written as 007', () => {
  expect(find({ 'x-widger-id': 7 }, '007')).toBeUndefined();
  expect(find({ 'x-widger-id': 7 }, '7')).toBeUndefined();
  expect(find({ 'x-widger-id': '007' }, '007')).toBe('/./a/b.mdx');
});

test('something that is not an ID finds nothing', () => {
  for (const id of [123, null, '', ' abc', '-abc', 'a/b', 'a'.repeat(129)]) expect(find({ 'x-widger-id': id }, id)).toBeUndefined();
});

test('only pages of this wiki count', () => {
  const pages = { '/w/a.md': { 'x-widger-id': 'abc' }, '/other/b.md': { 'x-widger-id': 'abc' }, '/wx/c.md': { 'x-widger-id': 'abc' } };
  expect(addressOfPage(pages, '/w/', 'abc')).toBe('/./a.md');
  expect(addressOfPage(pages, '/w', 'abc')).toBe('/./a.md');
});

test('layouts, starter directories and non-page files do not count as pages', () => {
  const fields = { 'x-widger-id': 'abc' };
  const structure = { '/w/nested/_layout.mdx': fields, '/w/_layouts/starter.mdx': fields, '/w/metadata.json': fields };
  expect(addressOfPage(structure, '/w/', 'abc')).toBeUndefined();
  expect(addressOfPage({ ...structure, '/w/nested/page.mdx': fields }, '/w/', 'abc')).toBe('/./nested/page.mdx');
});

test('a page without fields does no harm', () => {
  expect(addressOfPage({ '/w/a.md': undefined, '/w/b.md': { 'x-widger-id': 'abc' } }, '/w/', 'abc')).toBe('/./b.md');
});

test('a file name that would end the path of a link gives no address', () => {
  for (const name of ['c#.md', 'why?.md']) expect(addressOfPage({ [`/w/${name}`]: { 'x-widger-id': 'abc' } }, '/w/', 'abc')).toBeUndefined();
});
