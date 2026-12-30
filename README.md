# wiki-components

Components for wikis on [immediately.run](https://immediately.run). A wiki that holds only content
names this library in its `immediately.run.json`, and its pages can then use what is here.

> **Not usable yet.** immediately.run and [Grove](https://github.com/immediately-run/grove) don't load
> component libraries yet. How it will work is in the
> [specification](https://github.com/immediately-run/specifications/blob/main/content/specs/COMPONENT_LIBRARIES_SPEC.mdx).

```json
{
  "kind": "wiki",
  "libraries": {
    "core": "github:immediately-run/wiki-components#<all 40 characters of a commit on main>"
  }
}
```

## `PageLink`

A link that still finds its page after the page was moved:

```mdx
See <PageLink id="k7m2p9xq4t">[Stubbed fetch](../lessons/stubbed-fetch.md#why)</PageLink> first.
```

- **The ID decides.** The link opens the page that has this ID, at the section that the path names.
- **The ID is in the page's frontmatter**, under any key of the form `x-<tool>-id`, such as
  `x-widger-id` or `x-baton-id`. Capital and small letters count as the same. An ID in a nested key
  isn't found. Quote an ID that YAML would otherwise parse as a number, such as `"007"`.
- **The path is the fallback.** It is used when no page or more than one has the ID, and when the
  viewer doesn't know `PageLink`. A bare section link such as `#why` stays on the current page;
  use a path and section together to link to a section on another page.

[Widger](https://github.com/immediately-run/widger) writes and checks these links. Its
[rule R-WID-11](https://github.com/immediately-run/widger/blob/main/SPEC.md#3-links) defines them.

## Add a component

1. Export it from `src/index.ts`.
2. Describe it in `component-library.json`. Viewers and checkers read that file, and ignore an export
   that isn't in it.
3. Add tests, and run `npm ci --ignore-scripts` and `npm run verify`.

A component may import React, `@immediately-run/sdk` and files from this repository, and gets the
viewer's copies of the first two. Its text comes from the authors of a wiki, so it must check every
address and all HTML that it makes. Where it can, it should hand them to the viewer's components, as
`PageLink` does.

## License

[Apache 2.0](LICENSE)
