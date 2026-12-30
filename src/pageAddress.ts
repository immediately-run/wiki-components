// Finds a page by its ID (R-WID-5 to R-WID-7 and R-WID-11 in Widger's SPEC.md).

/** A page's path → its frontmatter, as `useAllMetadata` returns it. */
export type Pages = Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>>;

/**
 * The frontmatter keys that may hold a page's ID, such as `x-widger-id` and `x-baton-id`. A
 * repository chooses the key in a file that a component can't always read, so any tool's counts.
 */
const ID_KEY = /^x-.+-id$/;

const VALID_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

/**
 * The bundle-rooted address of the only reader-facing page under `root` with this ID.
 * Undefined when no page or more than one has it. IDs that differ only in case are the same.
 */
export function addressOfPage(pages: Pages, root: string, id: unknown): string | undefined {
  if (typeof id !== 'string' || !VALID_ID.test(id)) return undefined;
  const folder = root.endsWith('/') ? root : `${root}/`;
  const wanted = id.toLowerCase();
  let match: string | undefined;
  for (const [key, fields] of Object.entries(pages)) {
    if (!key.startsWith(folder)) continue;
    const path = key.slice(folder.length);
    // Grove indexes layouts and starter files but does not list them as pages.
    if (!/\.mdx?$/.test(path) || path.split('/').some((part) => part.startsWith('_'))) continue;
    // A parsed number cannot distinguish an ID like "007" from "7".
    const hasId = Object.entries(fields ?? {}).some(
      ([field, value]) => ID_KEY.test(field) && typeof value === 'string' && value.toLowerCase() === wanted,
    );
    if (!hasId) continue;
    if (match !== undefined) return undefined;
    match = path;
  }
  if (match === undefined || /[#?]/.test(match)) return undefined;
  // Grove rewrites leading /files and legacy /content before the SDK normalizes the path.
  // Start with a dot segment so the root-relative href reaches the shared resolver intact.
  return `/./${match}`;
}
