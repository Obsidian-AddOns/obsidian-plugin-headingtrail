# Heading Trail

Keep the current heading path visible while scrolling through a long Obsidian note. For example, a section under three headings shows `Title › Chapter › Section`. Click a heading in the trail to jump back to it.

Works in Reading view and Live Preview, including split panes. The trail appears only after a heading has scrolled out of view.

## Layout

The default layout places headings side by side. In **Settings → Community plugins → Heading Trail**, switch **Layout** to **Stacked (indented)** to show a hierarchy with `↳` markers. The choice is saved per vault.

## Local installation

Copy `main.js`, `manifest.json`, and `styles.css` into `<vault>/.obsidian/plugins/heading-trail/`. Restart Obsidian, then enable **Heading Trail** under **Settings → Community plugins**. Disable other sticky-heading plugins if their bars overlap.

This repository is not published to the Obsidian community directory. A GitHub checkout alone does not install or update the plugin in a vault.

## Development

The root `main.js` is the plugin source; no build step or npm dependencies are required. Run the heading-path test with:

```sh
node test.js
```

Pull requests and pushes to `main` run the test in GitHub Actions. For a release, update `version` in `manifest.json` to the next `x.y.z` version, commit the change, then push a tag with exactly the same version (for example, `0.1.0`). GitHub Actions checks the tag and publishes `main.js`, `manifest.json`, and `styles.css` as GitHub release assets. It does not publish every commit automatically.

GitHub releases do not automatically update manual vault installations. Automatic updates through Obsidian require publishing the plugin in the Community directory.

To try a changed version, copy the three plugin files into the vault again and reload the plugin in Obsidian. The installed vault copy and this repository are separate.

Live Preview currently reads Obsidian's internal CodeMirror view via `editor.cm`; Obsidian changes to that internal property may require an update.

## License

MIT. See [LICENSE](LICENSE).
