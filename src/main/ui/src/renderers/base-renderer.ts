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
 * The `field()` input receives the full IUIFieldConfig spread from the host.
 * Accessors use `@krista/types` property names directly.
 */
@Directive()
export abstract class BaseRenderer<T> {

  /** Full field config spread from the host (IUIFieldConfig shape). */
  readonly field = input<Record<string, any>>();

  /** Current field value pushed from the host. */
  readonly value = input<T>();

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

  // ── Accessors (use @krista/types property names) ────────────────────

  protected isReadOnly(): boolean {

    const f = this.field();
    return !!f?.['readonly'];
  }

  protected isRequired(): boolean {

    const f = this.field();
    return !!f?.['required'];
  }

  protected isDisabled(): boolean {

    const f = this.field();
    return !!f?.['disabled'];
  }

  /** Options from the field config (string[] from attrs.options). */
  protected options(): string[] {

    const f = this.field();
    return f?.['attrs']?.options ?? [];
  }

  protected fieldId(): string {

    const f = this.field();
    return f?.['fieldId'] ?? '';
  }

  /** Minimum number of selections required (pick-many fields). */
  protected minSelection(): number | undefined {

    const f = this.field();
    const v = f?.['attrs']?.minSelection;
    return typeof v === 'number' ? v : undefined;
  }

  /** Maximum number of selections allowed (pick-many fields). */
  protected maxSelection(): number | undefined {

    const f = this.field();
    const v = f?.['attrs']?.maxSelection;
    return typeof v === 'number' ? v : undefined;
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

  // ── Icon resolution ─────────────────────────────────────────────────

  protected getIcon(label: string, icon?: string): string {

    return resolveOptionIcon(label, icon);
  }

  // ── Event emission ──────────────────────────────────────────────────

  /** Dispatches a `field-value-change` CustomEvent with bubbles + composed. */
  protected emitValue(value: T): void {

    const event = new CustomEvent('field-value-change', {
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
