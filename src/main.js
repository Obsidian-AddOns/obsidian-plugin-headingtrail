const { MarkdownView, Menu, Plugin, PluginSettingTab, Setting } = require('obsidian');

function ancestors(headings, current) {
  const path = [];
  for (const heading of headings) {
    if (!current(heading)) break;
    while (path.length && path[path.length - 1].level >= heading.level) path.pop();
    path.push(heading);
  }
  return path;
}

/** Headings of the same level that share the nearest higher-level heading with `target` (including `target`). */
function siblings(headings, target) {
  const parents = new Map();
  const stack = [];
  for (const heading of headings) {
    while (stack.length && stack[stack.length - 1].level >= heading.level) stack.pop();
    parents.set(heading, stack[stack.length - 1]);
    stack.push(heading);
  }
  return headings.filter(heading =>
    heading.level === target.level && parents.get(heading) === parents.get(target));
}

class HeadingTrailSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    this.containerEl.empty();
    new Setting(this.containerEl)
      .setName('Layout')
      .setDesc('Display headings side by side or stacked with indentation.')
      .addDropdown(dropdown => dropdown
        .addOption('inline', 'Side by side')
        .addOption('stacked', 'Stacked (indented)')
        .setValue(this.plugin.settings.layout)
        .onChange(async layout => {
          this.plugin.settings.layout = layout;
          await this.plugin.saveData(this.plugin.settings);
          this.plugin.refresh();
        }));
    new Setting(this.containerEl)
      .setName('Position')
      .setDesc('Overlay covers the top of the note. Floating sits in the top left or top right corner. Above the note covers nothing but moves the text down when the trail changes height.')
      .addDropdown(dropdown => dropdown
        .addOption('overlay', 'Overlay (full width)')
        .addOption('floating-left', 'Floating (top left)')
        .addOption('floating-right', 'Floating (top right)')
        .addOption('pushed', 'Above the note')
        .setValue(this.plugin.settings.position)
        .onChange(async position => {
          this.plugin.settings.position = position;
          await this.plugin.saveData(this.plugin.settings);
          this.plugin.refresh();
        }));
    new Setting(this.containerEl)
      .setName('Collapse')
      .setDesc('Show only the current heading. The full path appears on hover or keyboard focus.')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.collapse)
        .onChange(async collapse => {
          this.plugin.settings.collapse = collapse;
          await this.plugin.saveData(this.plugin.settings);
          this.plugin.refresh();
        }));
    new Setting(this.containerEl)
      .setName('Sibling menu')
      .setDesc('Clicking a heading opens a list of the headings on the same level. When off, clicking jumps to the heading.')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.siblingMenu)
        .onChange(async siblingMenu => {
          this.plugin.settings.siblingMenu = siblingMenu;
          await this.plugin.saveData(this.plugin.settings);
          this.plugin.refresh();
        }));
  }
}

module.exports = class HeadingTrail extends Plugin {
  async onload() {
    this.settings = { layout: 'inline', position: 'overlay', collapse: false, siblingMenu: false, ...await this.loadData() };
    // Earlier builds saved the right-hand floating card as 'floating'.
    if (this.settings.position === 'floating') this.settings.position = 'floating-right';
    this.panes = new Map();
    this.addSettingTab(new HeadingTrailSettings(this.app, this));
    this.registerEvent(this.app.workspace.on('layout-change', () => this.refresh()));
    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.refresh()));
    this.registerEvent(this.app.workspace.on('editor-change', () => this.updateAll()));
    this.registerEvent(this.app.metadataCache.on('changed', () => this.updateAll()));
    this.app.workspace.onLayoutReady(() => this.refresh());
  }

  onunload() {
    for (const pane of this.panes.values()) this.removePane(pane);
    this.panes.clear();
  }

  refresh() {
    const leaves = this.app.workspace.getLeavesOfType('markdown');
    for (const [leaf, pane] of this.panes) {
      if (!leaves.includes(leaf)) {
        this.removePane(pane);
        this.panes.delete(leaf);
      }
    }
    for (const leaf of leaves) {
      const view = leaf.view;
      if (!(view instanceof MarkdownView)) continue;
      const editor = view.getMode() === 'source';
      const scroll = editor ? view.editor.cm?.scrollDOM : view.contentEl.querySelector('.markdown-preview-view');
      const old = this.panes.get(leaf);
      if (old && (old.view !== view || old.scroll !== scroll || !old.bar.isConnected)) {
        this.removePane(old);
        this.panes.delete(leaf);
      }
      if (!scroll) continue;
      if (!this.panes.has(leaf)) {
        const bar = document.createElement('nav');
        bar.className = 'heading-trail';
        bar.setAttribute('aria-label', 'Current heading path');
        view.contentEl.prepend(bar);
        view.contentEl.classList.add('heading-trail-container');
        const pane = { view, scroll, bar, editor, frame: 0, key: '' };
        pane.onScroll = () => this.schedule(pane);
        scroll.addEventListener('scroll', pane.onScroll, { passive: true });
        if (!editor) {
          pane.observer = new MutationObserver(() => {
            pane.key = '';
            this.schedule(pane);
          });
          pane.observer.observe(scroll, { childList: true, subtree: true, characterData: true });
        }
        this.panes.set(leaf, pane);
      }
      this.schedule(this.panes.get(leaf));
    }
  }

  removePane(pane) {
    cancelAnimationFrame(pane.frame);
    pane.scroll.removeEventListener('scroll', pane.onScroll);
    pane.observer?.disconnect();
    pane.bar.remove();
    pane.view.contentEl.classList.remove('heading-trail-container', 'heading-trail-pushed');
  }

  schedule(pane) {
    if (!pane.frame) pane.frame = requestAnimationFrame(() => {
      pane.frame = 0;
      this.update(pane);
    });
  }

  updateAll() {
    for (const pane of this.panes.values()) this.schedule(pane);
  }

  update(pane) {
    const { view, scroll, editor } = pane;
    if (!view.file || !pane.bar.isConnected || (editor !== (view.getMode() === 'source'))) {
      this.refresh();
      return;
    }
    const top = scroll.getBoundingClientRect().top + 2;
    let path;
    if (editor) {
      const cm = view.editor.cm;
      const pos = cm.posAtCoords({ x: scroll.getBoundingClientRect().left + 20, y: top }, false);
      if (pos == null) return;
      const line = cm.state.doc.lineAt(pos).number - 1;
      const headings = this.fileHeadings(view.file);
      path = ancestors(headings, h => h.line <= line).filter(h => {
        const rect = cm.coordsAtPos(cm.state.doc.line(h.line + 1).from);
        return !rect || rect.bottom < top;
      });
    } else {
      const headings = [...scroll.querySelectorAll('h1, h2, h3, h4, h5, h6')]
        .filter(el => !el.closest('.internal-embed'))
        .map(el => ({ text: el.textContent.trim(), level: Number(el.tagName[1]), el }));
      path = ancestors(headings, h => h.el.getBoundingClientRect().top < top)
        .filter(h => h.el.getBoundingClientRect().bottom < top);
    }
    const { layout, position, collapse, siblingMenu } = this.settings;
    view.contentEl.classList.toggle('heading-trail-pushed', position === 'pushed' && path.length > 0);
    const key = view.file.path + JSON.stringify([layout, position, collapse, siblingMenu, path.map(h => [h.level, h.text, h.line])]);
    if (pane.key === key) return;
    pane.key = key;
    pane.bar.replaceChildren();
    pane.bar.classList.toggle('is-stacked', layout === 'stacked');
    pane.bar.classList.toggle('is-floating', position.startsWith('floating-'));
    pane.bar.classList.toggle('is-floating-left', position === 'floating-left');
    pane.bar.classList.toggle('is-pushed', position === 'pushed');
    pane.bar.classList.toggle('is-collapsed', collapse);
    pane.bar.hidden = path.length === 0;
    for (const heading of path) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'heading-trail-item';
      button.style.setProperty('--heading-level', heading.level - 1);
      button.textContent = heading.text;
      button.title = heading.text;
      button.setAttribute('aria-label', `H${heading.level}: ${heading.text}`);
      if (siblingMenu) button.setAttribute('aria-haspopup', 'menu');
      button.addEventListener('click', () => {
        if (siblingMenu && this.openSiblingMenu(view, heading, button)) return;
        if (editor) {
          this.jumpTo(view, heading.line);
        } else {
          heading.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      pane.bar.append(button);
    }
  }

  fileHeadings(file) {
    return (this.app.metadataCache.getFileCache(file)?.headings || [])
      .map(h => ({ text: h.heading, level: h.level, line: h.position.start.line }));
  }

  jumpTo(view, line) {
    if (view.getMode() === 'source') {
      view.editor.scrollIntoView({ from: { line, ch: 0 }, to: { line, ch: 0 } }, true);
    } else {
      view.previewMode.applyScroll(line);
    }
  }

  /** Returns false when the clicked heading cannot be found in the metadata cache. */
  openSiblingMenu(view, heading, button) {
    const headings = this.fileHeadings(view.file);
    let target = headings.find(h => h.line === heading.line);
    if (!target) {
      // Reading view headings come from the DOM and carry no line number. The heading path has
      // one heading per level, so the level identifies the matching cache entry.
      const topLine = view.previewMode.getScroll();
      target = ancestors(headings, h => h.line <= topLine).find(h => h.level === heading.level)
        || headings.find(h => h.level === heading.level && h.text === heading.text);
    }
    if (!target) return false;
    const menu = new Menu();
    for (const sibling of siblings(headings, target)) {
      menu.addItem(item => item
        .setTitle(sibling.text)
        .setChecked(sibling === target)
        .onClick(() => this.jumpTo(view, sibling.line)));
    }
    const rect = button.getBoundingClientRect();
    menu.showAtPosition({ x: rect.left, y: rect.bottom });
    return true;
  }
};
