import { Suspense } from 'react';
import type { ReactNode } from 'react';
import { MetadataSource } from '@immediately-run/sdk';
import { LinkSpaceContext } from '@immediately-run/sdk/linkSpace';
import { SafeContent } from '@immediately-run/sdk/safeContent/index';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { PageLink } from '../src/index.ts';

const ROOT = '/mnt/0a1b2c3d/';

/** Stands for the viewer's link component. The mark shows that the link is the viewer's own. */
const ViewerLink = ({ href, children }: { href?: string; children?: ReactNode }) => (
  <a data-viewer href={href}>
    {children}
  </a>
);

type Pages = Record<string, Record<string, unknown>>;

const inWiki = (pages: Pages, content: ReactNode, bundleRoot: string | null = ROOT) => (
  <LinkSpaceContext.Provider value={{ bundleRoot, bundleChrooted: true }}>
    <MetadataSource value={Object.fromEntries(Object.entries(pages).map(([path, fields]) => [ROOT + path, fields]))}>
      <Suspense>{content}</Suspense>
    </MetadataSource>
  </LinkSpaceContext.Provider>
);

/** The text is rendered as a wiki in safe mode renders it, by the SDK. */
const page = (text: string) => <SafeContent source={text} components={{ a: ViewerLink, PageLink }} />;

/** Where the only link of the page leads. */
async function hrefOf(text: string, pages: Pages, bundleRoot?: string | null): Promise<string | null> {
  render(inWiki(pages, page(text), bundleRoot));
  const link = await screen.findByRole('link');
  expect(link.hasAttribute('data-viewer')).toBe(true);
  return link.getAttribute('href');
}

afterEach(cleanup);

const LINK = 'See <PageLink id="k7m2p9xq4t">[Stubbed fetch](../lessons/stubbed-fetch.md#why)</PageLink> first.';
const WRITTEN = '../lessons/stubbed-fetch.md#why';

test('a page that moved is found by its ID, and the section is kept', async () => {
  const pages = { 'home.mdx': { 'x-widger-id': 'zzz' }, 'archive/2026/fetch.mdx': { 'x-widger-id': 'k7m2p9xq4t' } };
  expect(await hrefOf(LINK, pages)).toBe('/archive/2026/fetch.mdx#why');
  expect(document.body.textContent).toBe('See Stubbed fetch first.');
});

test('a link without a section gets none', async () => {
  expect(await hrefOf('<PageLink id="abc">[A](a.md)</PageLink>', { 'b.md': { 'x-widger-id': 'abc' } })).toBe('/b.md');
});

test('a link that is only a section leads to that section of the page', async () => {
  expect(await hrefOf('<PageLink id="abc">[A](#why)</PageLink>', { 'b.md': { 'x-widger-id': 'abc' } })).toBe('/b.md#why');
});

test('a link on a line of its own works too', async () => {
  expect(await hrefOf('<PageLink id="abc">\n\n[**A** page](a.md#x)\n\n</PageLink>', { 'b.md': { 'x-widger-id': 'abc' } })).toBe('/b.md#x');
  expect(document.querySelector('p a strong')?.textContent).toBe('A');
});

test('an unknown ID gives the ordinary link', async () => {
  expect(await hrefOf(LINK, { 'a.md': { 'x-widger-id': 'other' } })).toBe(WRITTEN);
});

test('an ID that two pages have gives the ordinary link', async () => {
  const pages = { 'a.md': { 'x-widger-id': 'k7m2p9xq4t' }, 'b.md': { 'x-widger-id': 'K7M2P9XQ4T' } };
  expect(await hrefOf(LINK, pages)).toBe(WRITTEN);
});

test('a link without an ID stays as it is', async () => {
  expect(await hrefOf('<PageLink>[A](a.md)</PageLink>', { 'b.md': { 'x-widger-id': '' } })).toBe('a.md');
});

test('a viewer that names no root for the wiki shows the ordinary link', async () => {
  expect(await hrefOf(LINK, { 'a.md': { 'x-widger-id': 'k7m2p9xq4t' } }, null)).toBe(WRITTEN);
});

test('a link to another site is left alone', async () => {
  for (const url of ['https://example.com/a', '//example.com/a', 'mailto:a@example.com']) {
    expect(await hrefOf(`<PageLink id="abc">[A](${url})</PageLink>`, { 'b.md': { 'x-widger-id': 'abc' } })).toBe(url);
    cleanup();
  }
});

test('two links are both left alone, because the ID says nothing about which is meant', async () => {
  render(inWiki({ 'c.md': { 'x-widger-id': 'abc' } }, page('<PageLink id="abc">[A](a.md) [B](b.md)</PageLink>')));
  const links = await screen.findAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual(['a.md', 'b.md']);
});

test('text without a link stays text', async () => {
  render(inWiki({ 'c.md': { 'x-widger-id': 'abc' } }, page('<PageLink id="abc">no link</PageLink>')));
  await waitFor(() => expect(document.body.textContent).toBe('no link'));
  expect(screen.queryByRole('link')).toBeNull();
});

test('the link follows the page when it moves while the wiki is open', async () => {
  const text = page(LINK);
  const { rerender } = render(inWiki({}, text));
  expect((await screen.findByRole('link')).getAttribute('href')).toBe(WRITTEN);
  rerender(inWiki({ 'new/place.md': { 'x-widger-id': 'k7m2p9xq4t' } }, text));
  expect(screen.getByRole('link').getAttribute('href')).toBe('/new/place.md#why');
});
