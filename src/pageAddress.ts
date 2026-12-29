// Finds a page by its ID (R-WID-5 to R-WID-7 and R-WID-11 in Widger's SPEC.md).

/** A page's path → its frontmatter, as `useAllMetadata` returns it. */
export type Pages = Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>>;

/**
 * The frontmatter keys that may hold a page's ID, such as `x-widger-id` and `x-baton-id`. A
 * repository chooses the key in a file that a component can't always read, so any tool's counts.
 */
const ID_KEY = /^x-.+-id$/;

const VALID_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

/** YAML reads an ID such as 1234 as a number. From 2^53, a number no longer says which digits were written. */
function textOf(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  return Number.isSafeInteger(value) ? String(value) : undefined;
}

/**
 * The address of the only page under `root` that has this ID, as a link that starts at `root`.
 * Undefined when no page or more than one has it. IDs that differ only in case are the same.
 */
export function addressOfPage(pages: Pages, root: string, id: string): string | undefined {
  if (!VALID_ID.test(id)) return undefined;
  const folder = root.endsWith('/') ? root : `${root}/`;
  const wanted = id.toLowerCase();
  const found = Object.entries(pages).filter(
    ([path, fields]) =>
      path.startsWith(folder) &&
      Object.entries(fields ?? {}).some(([key, value]) => ID_KEY.test(key) && textOf(value)?.toLowerCase() === wanted),
  );
  if (found.length !== 1) return undefined;
  const path = found[0][0].slice(folder.length);
  // A link can't name a file with these characters, because they end its path.
  return /[#?]/.test(path) ? undefined : `/${path}`;
}
