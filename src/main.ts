import { Extension } from '@codemirror/state';
import { MarkdownView, Plugin, setIcon, setTooltip } from 'obsidian';
import { applyBodyClasses, clearBodyClasses } from './dom/bodyClasses';
import { NoseyEditorConfig, noseyConfig } from './editor/config';
import { createEditorExtensions } from './editor/maskPlugin';
import { isValidDelimiter } from './matcher';
import { createPostProcessor } from './reading/postProcessor';
import { NoseySettingTab } from './settings';
import { DEFAULT_SETTINGS, MASK_METHOD_LABELS, NoseySettings } from './types';

export default class NoseyBlockPlugin extends Plugin {
  settings: NoseySettings = { ...DEFAULT_SETTINGS };
  /** Registered once and mutated in place; see applySettings. */
  private readonly editorExtensions: Extension[] = [];
  /** The main window plus any popouts; each needs its own body classes. */
  private readonly windows = new Set<Window>();
  /** Deliberately not saved: every session starts with everything hidden. */
  private revealAll = false;
  private ribbonIcon: HTMLElement | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();
    // Notes already rendered before the plugin was enabled need re-rendering.
    const enabledLate = this.app.workspace.layoutReady;

    this.addSettingTab(new NoseySettingTab(this.app, this));

    this.registerMarkdownPostProcessor(createPostProcessor(() => this.settings));

    this.editorExtensions.push(...createEditorExtensions(this.editorConfig()));
    this.registerEditorExtension(this.editorExtensions);

    this.ribbonIcon = this.addRibbonIcon('eye-off', 'Reveal hidden text', () => this.toggleRevealAll());
    this.addCommand({
      id: 'toggle-reveal-all',
      name: 'Toggle reveal all',
      callback: () => this.toggleRevealAll(),
    });

    this.addWindow(window);
    this.registerEvent(this.app.workspace.on('window-open', (_workspaceWindow, win) => this.addWindow(win)));
    this.registerEvent(this.app.workspace.on('window-close', (_workspaceWindow, win) => this.windows.delete(win)));
    this.app.workspace.onLayoutReady(() => {
      // Popouts restored with the layout, or open before the plugin was enabled.
      this.app.workspace.iterateAllLeaves((leaf) => this.addWindow(leaf.view.containerEl.win));
      if (enabledLate) this.rerenderReadingViews();
    });
  }

  onunload(): void {
    for (const win of this.windows) clearBodyClasses(win);
    // Post-processors are unregistered by now, so this restores the raw delimiters.
    this.rerenderReadingViews();
  }

  async updateSettings(patch: Partial<NoseySettings>): Promise<void> {
    const previous = this.settings;
    this.settings = { ...this.settings, ...patch };
    await this.saveData(this.settings);
    this.applySettings(previous);
  }

  private toggleRevealAll(): void {
    this.revealAll = !this.revealAll;
    this.applyBodyClasses();
    if (!this.revealAll) {
      // Turning reveal-all off is the panic button: re-hide spans revealed one by one too.
      for (const win of this.windows) {
        win.document.querySelectorAll('.nosey-span.is-revealed').forEach((span) => span.removeClass('is-revealed'));
      }
    }
    if (this.ribbonIcon) {
      setIcon(this.ribbonIcon, this.revealAll ? 'eye' : 'eye-off');
      setTooltip(this.ribbonIcon, this.revealAll ? 'Hide revealed text' : 'Reveal hidden text');
    }
  }

  private applySettings(previous: NoseySettings): void {
    this.applyBodyClasses();

    const now = this.settings;
    const delimitersChanged =
      now.openDelimiter !== previous.openDelimiter || now.closeDelimiter !== previous.closeDelimiter;

    if (delimitersChanged || now.livePreview !== previous.livePreview || now.sourceMode !== previous.sourceMode) {
      // Obsidian re-reads the registered extension array on updateOptions().
      this.editorExtensions[0] = noseyConfig.of(this.editorConfig());
      this.app.workspace.updateOptions();
    }
    if (delimitersChanged || now.readingView !== previous.readingView) {
      this.rerenderReadingViews();
    }
  }

  /** Re-runs post-processors in every open note (rendered tabs and Live Preview widgets). */
  private rerenderReadingViews(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof MarkdownView) leaf.view.previewMode.rerender(true);
    });
  }

  private addWindow(win: Window): void {
    this.windows.add(win);
    this.applyBodyClassesTo(win);
  }

  private applyBodyClasses(): void {
    for (const win of this.windows) this.applyBodyClassesTo(win);
  }

  private applyBodyClassesTo(win: Window): void {
    applyBodyClasses(win, {
      method: this.settings.method,
      revealAll: this.revealAll,
      revealOnHover: this.settings.revealOnHover,
    });
  }

  private editorConfig(): NoseyEditorConfig {
    return {
      open: this.settings.openDelimiter,
      close: this.settings.closeDelimiter,
      livePreview: this.settings.livePreview,
      source: this.settings.sourceMode,
    };
  }

  private async loadSettings(): Promise<void> {
    const loaded = { ...DEFAULT_SETTINGS, ...((await this.loadData()) as Partial<NoseySettings> | null) };
    // data.json is user-editable; fall back to defaults rather than masking with garbage.
    if (!(loaded.method in MASK_METHOD_LABELS)) loaded.method = DEFAULT_SETTINGS.method;
    if (!isValidDelimiter(loaded.openDelimiter)) loaded.openDelimiter = DEFAULT_SETTINGS.openDelimiter;
    if (!isValidDelimiter(loaded.closeDelimiter)) loaded.closeDelimiter = DEFAULT_SETTINGS.closeDelimiter;
    this.settings = loaded;
  }
}
