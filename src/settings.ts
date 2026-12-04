import { App, Notice, PluginSettingTab, Setting, TextComponent } from 'obsidian';
import type NoseyBlockPlugin from './main';
import { isValidDelimiter } from './matcher';
import { MASK_METHOD_LABELS, MaskMethod, NoseySettings } from './types';

type DelimiterKey = 'openDelimiter' | 'closeDelimiter';

export class NoseySettingTab extends PluginSettingTab {
  private readonly plugin: NoseyBlockPlugin;

  constructor(app: App, plugin: NoseyBlockPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const settings = this.plugin.settings;

    new Setting(containerEl)
      .setName('Masking style')
      .setDesc('How hidden text is drawn.')
      .addDropdown((dropdown) =>
        dropdown
          .addOptions(MASK_METHOD_LABELS)
          .setValue(settings.method)
          .onChange((value) => this.save({ method: value as MaskMethod }))
      );

    new Setting(containerEl)
      .setName('Reveal on hover')
      .setDesc('Show hidden text while the pointer is over it. Has no effect on touch screens.')
      .addToggle((toggle) =>
        toggle.setValue(settings.revealOnHover).onChange((value) => this.save({ revealOnHover: value }))
      );

    new Setting(containerEl).setName('Delimiters').setHeading();

    containerEl.createEl('p', {
      cls: 'setting-item-description mod-warning',
      text:
        'Changing the delimiters does not rewrite existing notes: text wrapped in the old delimiters becomes visible.',
    });

    this.addDelimiterSetting(containerEl, 'openDelimiter', 'Opening delimiter', 'Marks the start of hidden text.');
    this.addDelimiterSetting(containerEl, 'closeDelimiter', 'Closing delimiter', 'Marks the end of hidden text.');

    new Setting(containerEl).setName('Where to hide').setHeading();

    new Setting(containerEl)
      .setName('Reading view')
      .addToggle((toggle) =>
        toggle.setValue(settings.readingView).onChange((value) => this.save({ readingView: value }))
      );

    new Setting(containerEl)
      .setName('Live Preview')
      .addToggle((toggle) =>
        toggle.setValue(settings.livePreview).onChange((value) => this.save({ livePreview: value }))
      );

    new Setting(containerEl)
      .setName('Source mode')
      .addToggle((toggle) =>
        toggle.setValue(settings.sourceMode).onChange((value) => this.save({ sourceMode: value }))
      );
  }

  // Delimiters are committed on `change` (blur or Enter) rather than on every
  // keystroke, so half-typed values never re-render every open note.
  private addDelimiterSetting(containerEl: HTMLElement, key: DelimiterKey, name: string, desc: string): void {
    new Setting(containerEl)
      .setName(name)
      .setDesc(desc)
      .addText((text: TextComponent) => {
        text.setValue(this.plugin.settings[key]);
        text.inputEl.addEventListener('change', () => {
          const value = text.getValue();
          if (value === this.plugin.settings[key]) return;
          if (!isValidDelimiter(value)) {
            new Notice('Delimiters must not be empty or contain line breaks.');
            text.setValue(this.plugin.settings[key]);
            return;
          }
          void this.save({ [key]: value });
        });
      });
  }

  private save(patch: Partial<NoseySettings>): Promise<void> {
    return this.plugin.updateSettings(patch);
  }
}
