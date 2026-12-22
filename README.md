# Heading Trail

[![Tests](https://github.com/Obsidian-AddOns/obsidian-plugin-headingtrail/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/Obsidian-AddOns/obsidian-plugin-headingtrail/actions/workflows/release.yml)
[![Latest release](https://img.shields.io/github/v/release/Obsidian-AddOns/obsidian-plugin-headingtrail?label=release)](https://github.com/Obsidian-AddOns/obsidian-plugin-headingtrail/releases/latest)

Keep the current heading path visible while scrolling through a long Obsidian note. For example, a section under three headings shows `Title › Chapter › Section`. Click a heading in the trail to jump back to it.

Works in Reading view and Live Preview, including split panes. The trail appears only after a heading has scrolled out of view.

## Layout

The default layout places headings side by side. In **Settings → Community plugins → Heading Trail**, switch **Layout** to **Stacked (indented)** to show a hierarchy with `↳` markers. The choice is saved per vault.

**Position** controls where the trail appears:

- **Overlay (full width)**: across the top of the note. It covers the first lines.
- **Floating (top left / top right)**: a compact card in the top left or top right corner. On wide windows with a limited line length, it usually sits in the empty margin.
- **Above the note**: the note moves down, so nothing is covered. The text shifts whenever the trail changes height.

Turn on **Collapse** to show only the current heading (`… › Section`). The full path appears on hover or keyboard focus.

Turn on **Sibling menu** to open a list of the headings on the same level when you click a heading in the trail. The current heading is checked; choose another one to jump to it. When the setting is off, clicking jumps to the clicked heading.

## Local installation

Copy `main.js`, `manifest.json`, and `styles.css` into `<vault>/.obsidian/plugins/heading-trail/`. Restart Obsidian, then enable **Heading Trail** under **Settings → Community plugins**. Disable other sticky-heading plugins if their bars overlap.

This repository is not published to the Obsidian community directory. A GitHub checkout alone does not install or update the plugin in a vault.

## Development

The plugin source is `src/main.js`. `npm run build` bundles it with esbuild into the root `main.js`, which is committed because Obsidian loads it. Install dependencies with `npm ci`, then run the heading-path test with:

```sh
npm test
```

Pull requests and pushes to `main` run the test in GitHub Actions. For a release, run `npm version patch` (or `minor`/`major`) on a clean `main` branch. It raises the version in `package.json`, copies it into `manifest.json`, rebuilds `main.js`, and creates a commit and a tag named exactly like the version (for example, `0.1.0`). Push both with `git push --follow-tags`. GitHub Actions checks the tag and publishes `main.js`, `manifest.json`, and `styles.css` as GitHub release assets. It does not publish every commit automatically.

GitHub releases do not automatically update manual vault installations. Automatic updates through Obsidian require publishing the plugin in the Community directory.

To try a changed version, copy the three plugin files into the vault again and reload the plugin in Obsidian. The installed vault copy and this repository are separate.

Live Preview currently reads Obsidian's internal CodeMirror view via `editor.cm`; Obsidian changes to that internal property may require an update.

## License

MIT. See [LICENSE](LICENSE).
