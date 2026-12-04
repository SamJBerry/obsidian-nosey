import { Facet } from '@codemirror/state';

/** The settings the editor extension needs, as one immutable snapshot. */
export interface NoseyEditorConfig {
  open: string;
  close: string;
  livePreview: boolean;
  source: boolean;
}

/**
 * Carries the current settings into every editor. Replacing the facet value
 * (via Workspace.updateOptions) is what makes the extension rebuild after a
 * settings change.
 */
export const noseyConfig = Facet.define<NoseyEditorConfig, NoseyEditorConfig | null>({
  combine: (values) => values[0] ?? null,
});
