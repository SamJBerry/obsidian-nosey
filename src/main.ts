import { Extension } from '@codemirror/state';
import { MarkdownView, Plugin } from 'obsidian';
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
  private revealAll = false;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.addSettingTab(new NoseySettingTab(this.app, this));

    this.registerMarkdownPostProcessor(createPostProcessor(() => this.settings));

    this.editorExtensions.push(...createEditorExtensions(this.editorConfig()));
    this.registerEditorExtension(this.editorExtensions);

    this.applyBodyClasses();
  }

  onunload(): void {
    clearBodyClasses(window);
    // Post-processors are unregistered by now, so this restores the raw delimiters.
    this.rerenderReadingViews();
  }

  async updateSettings(patch: Partial<NoseySettings>): Promise<void> {
    const previous = this.settings;
    this.settings = { ...this.settings, ...patch };
    await this.saveData(this.settings);
    this.applySettings(previous);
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

  private applyBodyClasses(): void {
    applyBodyClasses(window, {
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
