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

  /** Whether this renderer has an authoring/designer component. */
  hasAuthoring: boolean;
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

/** Result returned by `createDesigner()`. */
export interface CreateDesignerResult {

  /** The designer custom element. */
  element: HTMLElement;

  /** Removes event listeners and the element from the DOM. */
  destroy: () => void;
}

export interface DynamicFieldRenderersAPI extends RendererManifest {

  getTypes(): Type[];
  getRenderersByType(type: Type): RendererManifestEntry[];
  createElement(tagName: string, field: Record<string, unknown>, value?: string | string[] | null): HTMLElement | null;
  createRenderer(tagName: string, field: Record<string, unknown>, onChange: (detail: { fieldId: string; value: string | string[] }) => void, value?: string | string[] | null): CreateRendererResult | null;

  /** Returns true if the given renderer tag name has an authoring/designer component. */
  hasDesigner(tagName: string): boolean;

  /**
   * Creates the image-map designer element for building a custom image map.
   *
   * @param field The field config (must include `attrs.options` for mapping).
   * @param onSave Called when the user saves — receives the `ImageMapConfig`.
   * @param onCancel Called when the user cancels.
   * @returns A result with the element and a destroy function, or null if the designer is not available.
   */
  createDesigner(
    field: Record<string, unknown>,
    onSave: (config: unknown) => void,
    onCancel: () => void,
  ): CreateDesignerResult | null;
}
