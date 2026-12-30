import { Children, cloneElement, isValidElement, use, useMemo } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { useAllMetadata } from '@immediately-run/sdk';
import { LinkSpaceContext } from '@immediately-run/sdk/linkSpace';
import { addressOfPage } from './pageAddress.ts';

interface Props {
  /** The ID of a page in the same wiki. */
  id?: string;
  /** One Markdown link, whose path is used when the ID finds no page. */
  children?: ReactNode;
}

type WithChildren = ReactElement<{ children?: ReactNode }>;
type LinkElement = ReactElement<{ href: string }>;

// The viewer has already turned the Markdown link into an element of its own link component.
const isLink = (node: ReactNode): node is LinkElement =>
  isValidElement<{ href?: unknown }>(node) && typeof node.props.href === 'string';

const childrenOf = (node: ReactNode): ReactNode => (isValidElement(node) ? (node as WithChildren).props.children : undefined);

/** The links in `nodes`, also inside a paragraph, which is where a link on a line of its own is. */
function linksIn(nodes: ReactNode): LinkElement[] {
  return Children.toArray(nodes).flatMap((node) => (isLink(node) ? [node] : linksIn(childrenOf(node))));
}

/** The same nodes, with `href` on each link. */
function withHref(nodes: ReactNode, href: string): ReactNode {
  return Children.map(nodes, (node) => {
    if (isLink(node)) return cloneElement(node, { href });
    const inner = childrenOf(node);
    return inner === undefined ? node : cloneElement(node as WithChildren, undefined, withHref(inner, href));
  });
}

/** Whether the link leaves the wiki, such as `https://…`. Such a link has no page of the wiki to follow. */
const leavesTheWiki = (href: string): boolean => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(href);

/**
 * A link that still finds its page after the page was moved:
 *
 *     <PageLink id="k7m2p9xq4t">[Stubbed fetch](../lessons/stubbed-fetch.md#why)</PageLink>
 *
 * It makes no link of its own. It gives the viewer's link the address of the page with this ID, and
 * keeps the section. In every other case the viewer's link stays as it was written.
 */
export function PageLink({ id = '', children }: Props): ReactNode {
  const pages = useAllMetadata();
  const space = use(LinkSpaceContext);
  const bundleRoot = space.bundleRoot !== undefined ? space.bundleRoot : space.corpusRoot ?? null;
  const address = useMemo(() => (bundleRoot ? addressOfPage(pages, bundleRoot, id) : undefined), [pages, bundleRoot, id]);
  if (address === undefined) return children;
  const links = linksIn(children);
  if (links.length !== 1) return children;
  const { href } = links[0].props;
  // Keep local anchors local: Grove renders a path link to the current page as non-clickable.
  if (href.startsWith('#') || leavesTheWiki(href)) return children;
  const section = href.indexOf('#');
  return withHref(children, section === -1 ? address : address + href.slice(section));
}
