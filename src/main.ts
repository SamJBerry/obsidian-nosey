import { Plugin } from 'obsidian';
import { isValidDelimiter } from './matcher';
import { NoseySettingTab } from './settings';
import { DEFAULT_SETTINGS, MASK_METHOD_LABELS, NoseySettings } from './types';

export default class NoseyBlockPlugin extends Plugin {
  settings: NoseySettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
    await this.loadSettings();
    this.addSettingTab(new NoseySettingTab(this.app, this));
  }

  async updateSettings(patch: Partial<NoseySettings>): Promise<void> {
    this.settings = { ...this.settings, ...patch };
    await this.saveData(this.settings);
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
