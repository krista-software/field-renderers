import { Directive } from '@angular/core';
import { BaseRenderer } from '../base-renderer';

/**
 * Abstract base for all pick-many image/hotspot renderers.
 *
 * Consolidates the four methods that are identical across
 * PickManyBodyRenderer, PickManyBodyImageRenderer, PickManyCarImageRenderer,
 * and CustomImageMapRenderer so each subclass carries only its own logic.
 */
@Directive()
export abstract class PickManyBaseRenderer extends BaseRenderer<string[]> {

  protected constructor() {

    super([]);
  }

  // ── Selection helpers ──────────────────────────────────────────────

  isSelected(value: string): boolean {

    const lower = value.toLowerCase();
    return this.selectedValue().some(v => v.toLowerCase() === lower);
  }

  isOptionDisabled(option: string): boolean {

    const selected = this.isSelected(option);
    const count = this.selectedValue().length;
    const max = this.maxSelection();
    const min = this.minSelection();

    if (!selected && max !== undefined && count >= max) return true;
    if (selected && min !== undefined && count <= min) return true;

    return false;
  }

  onToggle(value: string): void {

    if (this.isReadOnly()) return;
    if (this.isOptionDisabled(value) && !this.isSelected(value)) return;

    const current = [...this.selectedValue()];
    const index = current.findIndex(v => v.toLowerCase() === value.toLowerCase());

    if (index >= 0) {

      const min = this.minSelection();
      if (min !== undefined && current.length <= min) return;
      current.splice(index, 1);
    } else {

      const max = this.maxSelection();
      if (max !== undefined && current.length >= max) return;
      current.push(value);
    }

    this.selectedValue.set(current);
    this.emitValue(current);
  }

  protected resolveCanonical(partName: string): string | null {

    const lower = partName.toLowerCase();
    return this.options().find(opt => opt.toLowerCase() === lower) ?? null;
  }
}
