import { Type } from '@krista/types/core/src/Type';

/**
 * Manifest and API interfaces for bundle registration.
 *
 * Field-level interfaces (RendererField, FieldOption, FieldValueChangeDetail)
 * are intentionally removed — @krista/types is the source of truth for the
 * field config shape. Renderers receive the full IUIFieldConfig spread and
 * dispatch a simple { fieldId, value } detail.
 */

/** Describes a single registered renderer element. */
export interface RendererManifestEntry {

  /** Custom element tag name. */
  tagName: string;

  /** Renderer type this element handles (e.g. Type.PICK_ONE_FIELD, Type.CHECKBOXES_FIELD). */
  type: Type;

  /** Human-readable label for UI display. */
  label: string;
}

/**
 * Runtime manifest exposed on `window.__DYNAMIC_FIELD_RENDERERS__`
 * after the bundle script executes.
 */
export interface RendererManifest {

  /** Bundle version. */
  version: string;

  /** All renderer elements registered by this bundle. */
  renderers: RendererManifestEntry[];
}

export interface CreateRendererResult {

  element: HTMLElement;
  destroy: () => void;
}

export interface DynamicFieldRenderersAPI extends RendererManifest {

  getTypes(): Type[];
  getRenderersByType(type: Type): RendererManifestEntry[];
  createElement(tagName: string, field: Record<string, unknown>, value?: string | string[] | null): HTMLElement | null;
  createRenderer(tagName: string, field: Record<string, unknown>, onChange: (detail: { fieldId: string; value: string | string[] }) => void, value?: string | string[] | null): CreateRendererResult | null;
}
