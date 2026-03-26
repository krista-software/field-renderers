import {
  Directive,
  ElementRef,
  WritableSignal,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { resolveOptionIcon } from './emoji-utils';
import {KristaAttributes, KristaTypeField, KristaValue, RENDERER_EVENTS} from '@krista/types';

/**
 * Generic abstract base class for field renderers.
 *
 * Handles all Angular plumbing — signal sync, event emission, readOnly guards,
 * icon resolution, ElementRef injection — so tenant renderers only need
 * template + styles + selection logic.
 *
 * `T` is the value type: `string | null` for single-select, `string[]` for
 * multi-select, etc.
 *
 * The `field()` input receives a KristaTypeField instance from the host.
 * The `readonly`, `required`, and `disabled` inputs receive form-level state.
 */
@Directive()
export abstract class BaseRenderer<T> {

  /** KristaTypeField instance from the host — contains field data, attributes, and value. */
  readonly field = input<KristaTypeField<KristaAttributes, KristaValue>>();

  /** Current field value pushed from the host. */
  readonly value = input<T>();

  /** Whether the field is read-only (visible but not editable). */
  readonly readonly = input<boolean>(false);

  /** Whether the field is required for form submission. */
  readonly required = input<boolean>(false);

  /** Whether the field is disabled (non-interactive). */
  readonly disabled = input<boolean>(false);

  /** Validation error messages pushed from the host (e.g. submit-level errors). */
  readonly errors = input<string[]>([]);

  /** Local selection state, auto-synced from the value input. */
  readonly selectedValue: WritableSignal<T>;

  private readonly el = inject(ElementRef);

  protected constructor(initialValue: T) {
    this.selectedValue = signal<T>(initialValue);
    effect(() => {
      const v = this.value();
      if (v === undefined) return;
      this.selectedValue.set(
        Array.isArray(v) ? ([...v] as unknown as T) : v,
      );
    });
  }

  // ── Accessors ─────────────────────────────────────────────────────────

  protected isReadOnly(): boolean {
    return this.readonly();
  }

  protected isRequired(): boolean {
    return this.required();
  }

  protected isDisabled(): boolean {
    return this.disabled();
  }

  /** Whether the host has pushed validation errors for this field. */
  protected hasHostErrors(): boolean {
    return this.errors().length > 0;
  }

  /** Host-provided validation error messages. */
  protected hostErrorMessages(): string[] {
    return this.errors();
  }

  /** Options from the field attributes (string[]) for PickMany and PickOne. */
  protected options(): string[] {

    const f = this.field();
    if (!f) return [];
    const attrs = f.attributes;
    return attrs?.get?.('options') ?? [];
  }

  protected fieldId(): string {
    const f = this.field();
    return f?.id ?? '';
  }

  /** Minimum number of selections required (pick-many fields). */
  protected minSelection(): number | undefined {
    const f = this.field();
    if (!f) return undefined;
    const attrs = f.attributes;
    const v = (attrs as any)?.minSelection ?? attrs?.get?.('minSelection');
    return typeof v === 'number' && v >= 0 ? v : undefined;
  }

  /** Maximum number of selections allowed (pick-many fields). */
  protected maxSelection(): number | undefined {
    const f = this.field();
    if (!f) return undefined;
    const attrs = f.attributes;
    const v = (attrs as any)?.maxSelection ?? attrs?.get?.('maxSelection');
    return typeof v === 'number' && v < Number.MAX_VALUE ? v : undefined;
  }

  /** Selection summary text showing count and constraints. */
  protected selectionSummary(count: number): string {
    const min = this.minSelection();
    const max = this.maxSelection();

    if (min !== undefined && max !== undefined) {
      return `${count} selected (${min}–${max} allowed)`;
    }

    if (min !== undefined) {
      return `${count} selected (min ${min})`;
    }

    if (max !== undefined) {
      return `${count} selected (max ${max})`;
    }

    return `${count} selected`;
  }

  /** Generic attribute accessor — reads from KristaTypeField.attributes by name. */
  protected fieldAttr(name: string): any {
    return this.field()?.attributes?.get?.(name);
  }

  /** Field label from KristaTypeField. */
  protected label(): string {
    return this.field()?.label ?? '';
  }

  // ── Icon resolution ─────────────────────────────────────────────────

  protected getIcon(label: string, icon?: string): string {
    return resolveOptionIcon(label, icon);
  }

  // ── Event emission ──────────────────────────────────────────────────

  /** Dispatches a `field-value-change` CustomEvent with bubbles + composed. */
  protected emitValue(value: T): void {
    const event = new CustomEvent(RENDERER_EVENTS.VALUE_CHANGE, {
      bubbles: true,
      composed: true,
      detail: {
        fieldId: this.fieldId(),
        value,
      },
    });
    this.el.nativeElement.dispatchEvent(event);
  }
}
