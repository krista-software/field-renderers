/**
 * Entry point for the dynamic-field-renderers bundle.
 *
 * Uses `createApplication` (no NgModule, no bootstrapApplication) to obtain
 * an injector, then registers each renderer as a custom element via
 * Angular Elements `createCustomElement`.
 *
 * After registration, exposes a manifest on `window.__DYNAMIC_FIELD_RENDERERS__`
 * so the host application can discover available renderers at runtime.
 */
import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { provideZonelessChangeDetection } from '@angular/core';

import { PickOneRendererComponent } from './renderers/pick-one/pick-one-renderer';
import { PickOneRadioRendererComponent } from './renderers/pick-one/pick-one-radio-renderer';
import { PickOneDropdownRendererComponent } from './renderers/pick-one/pick-one-dropdown-renderer';
import { PickOneIconRendererComponent } from './renderers/pick-one/pick-one-icon-renderer';
import { PickManyRendererComponent } from './renderers/pick-many/pick-many-renderer';
import { PickManyChipRendererComponent } from './renderers/pick-many/pick-many-chip-renderer';
import { PickManyToggleRendererComponent } from './renderers/pick-many/pick-many-toggle-renderer';
import { PickManyIconRendererComponent } from './renderers/pick-many/pick-many-icon-renderer';
import { PickManyBodyRendererComponent } from './renderers/pick-many/pick-many-body-renderer';
import { PickManyBodyImageRendererComponent } from './renderers/pick-many/pick-many-body-image-renderer';
import { PickManyCarImageRendererComponent } from './renderers/pick-many/pick-many-car-image-renderer';
import { CustomImageMapDesignerComponent } from './renderers/pick-many/image-map/image-map-designer';
import { CustomImageMapRendererComponent } from './renderers/pick-many/image-map/image-map-runtime-renderer';

import { TextRendererComponent } from './renderers/input/text-renderer';
import { NumberRendererComponent } from './renderers/input/number-renderer';
import { ParagraphRendererComponent } from './renderers/input/paragraph-renderer';
import { EmailRendererComponent } from './renderers/input/email-renderer';
import { PhoneRendererComponent } from './renderers/input/phone-renderer';
import { DateRendererComponent } from './renderers/input/date-renderer';

import { Type } from '@krista/types/core/src/Type';
import {
  CreateDesignerResult,
  DynamicFieldRenderersAPI,
  RendererManifestEntry,
} from './renderers/models';

export interface ComponentRegistryEntry {
  renderer: any;
  authoring?: any;
}

(async () => {

  const app = await createApplication({
    providers: [
      provideZonelessChangeDetection(),
    ],
  });

  const registeredRenderers: RendererManifestEntry[] = [];
  const authoringRegistry = new Map<string, any>();

  // Helper to register a custom element and record it in the manifest.
  const register = (
    tagName: string,
    component: ComponentRegistryEntry,
    type: Type,
    label: string,
  ) => {

    const element = createCustomElement(component.renderer, {
      injector: app.injector,
    });
    if (!customElements.get(tagName)) {

      customElements.define(tagName, element);
    }
    const hasAuthoring = !!component.authoring;
    registeredRenderers.push({ tagName, type, label, hasAuthoring });
    if (component.authoring) {

      authoringRegistry.set(tagName, component.authoring);
    }
  };

  // ── Pick-One (PickOne) variants ──────────────────────────────────────
  register('pick-one-renderer', {renderer: PickOneRendererComponent}, Type.PICK_ONE_FIELD, 'Color Swatches');
  register('pick-one-radio-renderer', {renderer: PickOneRadioRendererComponent}, Type.PICK_ONE_FIELD, 'Radio Cards');
  register('pick-one-dropdown-renderer', {renderer: PickOneDropdownRendererComponent}, Type.PICK_ONE_FIELD, 'Dropdown Select');
  register('pick-one-icon-renderer', {renderer: PickOneIconRendererComponent}, Type.PICK_ONE_FIELD, 'Icon Cards');

  // ── Pick-Many (Checkboxes) variants ─────────────────────────────────
  register('pick-many-renderer', {renderer: PickManyRendererComponent}, Type.CHECKBOXES_FIELD, 'Emoji Grid');
  register('pick-many-chip-renderer', {renderer: PickManyChipRendererComponent}, Type.CHECKBOXES_FIELD, 'Chip Toggles');
  register('pick-many-toggle-renderer', {renderer: PickManyToggleRendererComponent}, Type.CHECKBOXES_FIELD, 'Toggle Switches');
  register('pick-many-icon-renderer', {renderer: PickManyIconRendererComponent}, Type.CHECKBOXES_FIELD, 'Icon Tiles');
  register('pick-many-body-renderer', {renderer: PickManyBodyRendererComponent}, Type.CHECKBOXES_FIELD, 'Body Map');
  register('pick-many-body-image-renderer', {renderer: PickManyBodyImageRendererComponent}, Type.CHECKBOXES_FIELD, 'Body Image Map');
  register('pick-many-car-image-renderer', {renderer: PickManyCarImageRendererComponent}, Type.CHECKBOXES_FIELD, 'Car Image Map');
  register('custom-image-map-renderer', {renderer: CustomImageMapRendererComponent, authoring: CustomImageMapDesignerComponent}, Type.CHECKBOXES_FIELD, 'Custom Image Map');

  // ── Designer (not in manifest — exposed via createDesigner API) ──
  const designerElement = createCustomElement(CustomImageMapDesignerComponent, {
    injector: app.injector,
  });
  if (!customElements.get('custom-image-map-designer')) {

    customElements.define('custom-image-map-designer', designerElement);
  }

  // ── Input field variants ──────────────────────────────────────────
  register('text-renderer', {renderer: TextRendererComponent}, Type.TEXT_FIELD, 'Text Input');
  register('number-renderer', {renderer: NumberRendererComponent}, Type.NUMBER_FIELD, 'Number Input');
  register('paragraph-renderer', {renderer: ParagraphRendererComponent}, Type.PARAGRAPH_FIELD, 'Paragraph');
  register('email-renderer', {renderer: EmailRendererComponent}, Type.EMAIL_FIELD, 'Email Input');
  register('phone-renderer', {renderer: PhoneRendererComponent}, Type.PHONE_FIELD, 'Phone Input');
  register('date-renderer', {renderer: DateRendererComponent}, Type.DATE_FIELD, 'Date Picker');

  // ── Expose runtime API ──────────────────────────────────────────────
  const api: DynamicFieldRenderersAPI = {

    version: '1.1.0',
    renderers: registeredRenderers,

    getTypes(): Type[] {

      return [...new Set(registeredRenderers.map(r => r.type))];
    },

    getRenderersByType(type: Type): RendererManifestEntry[] {

      return registeredRenderers.filter(r => r.type === type);
    },

    hasDesigner(tagName: string): boolean {

      return authoringRegistry.has(tagName);
    },

    createElement(tagName: string, field: Record<string, unknown>, value?: string | string[] | null): HTMLElement | null {

      const entry = registeredRenderers.find(r => r.tagName === tagName);
      if (!entry) {

        return null;
      }
      const el = document.createElement(tagName);
      (el as any).field = field;
      if (value !== undefined && value !== null) {

        (el as any).value = value;
      }
      return el;
    },

    createRenderer(tagName: string, field: Record<string, unknown>, onChange: (detail: { fieldId: string; value: string | string[] }) => void, value?: string | string[] | null) {

      const el = api.createElement(tagName, field, value);
      if (!el) {

        return null;
      }
      const listener = (event: Event) => onChange((event as CustomEvent).detail);
      el.addEventListener('field-value-change', listener);
      return {
        element: el,
        destroy: () => {

          el.removeEventListener('field-value-change', listener);
          el.remove();
        },
      };
    },

    createDesigner(
      field: Record<string, unknown>,
      onSave: (config: unknown) => void,
      onCancel: () => void,
    ): CreateDesignerResult | null {

      if (!customElements.get('custom-image-map-designer')) {

        return null;
      }
      const el = document.createElement('custom-image-map-designer');
      (el as any).field = field;

      const saveListener = (e: Event) => onSave((e as CustomEvent).detail);
      const cancelListener = () => onCancel();
      el.addEventListener('image-map-designer-save', saveListener);
      el.addEventListener('image-map-designer-cancel', cancelListener);

      return {
        element: el,
        destroy: () => {

          el.removeEventListener('image-map-designer-save', saveListener);
          el.removeEventListener('image-map-designer-cancel', cancelListener);
          el.remove();
        },
      };
    },
  };
  (window as any).__DYNAMIC_FIELD_RENDERERS__ = api;
})();
