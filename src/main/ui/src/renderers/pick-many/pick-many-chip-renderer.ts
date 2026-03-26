import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';

/**
 * PickManyChipRenderer — renders a multi-select field as rounded pill/chip toggles.
 *
 * Registered as <pick-many-chip-renderer> custom element.
 * Each option is a rounded chip that toggles between selected/unselected states.
 */
@Component({
  selector: 'app-pick-many-chip-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="chip-container" [class.readonly]="isReadOnly()">
      @for (option of options(); track option) {
        <button
          class="chip"
          [class.selected]="isSelected(option)"
          [class.disabled]="isOptionDisabled(option)"
          (click)="onToggle(option)"
          [attr.aria-label]="option"
          [attr.aria-pressed]="isSelected(option)"
          [attr.aria-disabled]="isOptionDisabled(option)"
          type="button"
        >
          <span class="chip-icon">{{ option | fieldIcon }}</span>
          <span class="chip-label">{{ option }}</span>
          @if (isSelected(option)) {
            <svg class="chip-close" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          }
        </button>
      }
    </div>

    @if (selectedValue().length > 0) {
      <div class="selection-summary">
        {{ selectionSummary(selectedValue().length) }}
      </div>
    }
    @if (hasHostErrors()) {
      @for (error of hostErrorMessages(); track error) {
        <div class="error-text">{{ error }}</div>
      }
    }
  `,
  styles: [
    `
      :host {
        display: block;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
          Helvetica, Arial, sans-serif;
      }

      .error-text {
        font-size: 12px;
        color: #ef4444;
        margin-top: 4px;
        padding: 0 4px;
      }

      .chip-container {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 12px 8px;
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border-radius: 50px;
        border: 2px solid #e0e0e0;
        background: #fafafa;
        cursor: pointer;
        transition: all 0.2s ease;
        font-size: 13px;
        white-space: nowrap;
      }

      .chip:hover {
        border-color: #bbb;
        background: #f0f0f0;
        transform: translateY(-1px);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
      }

      .chip.selected {
        border-color: #26a69a;
        background: linear-gradient(135deg, #e0f2f1 0%, #b2dfdb 100%);
        color: #00695c;
        box-shadow: 0 2px 8px rgba(38, 166, 154, 0.2);
      }

      .chip.selected:hover {
        box-shadow: 0 3px 12px rgba(38, 166, 154, 0.3);
      }

      .chip-icon {
        font-size: 16px;
        line-height: 1;
      }

      .chip-label {
        font-weight: 500;
        user-select: none;
      }

      .chip.selected .chip-label {
        font-weight: 600;
      }

      .chip-close {
        width: 14px;
        height: 14px;
        color: #00897b;
        margin-left: 2px;
      }

      .selection-summary {
        font-size: 11px;
        font-weight: 600;
        color: #00897b;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        padding: 4px 12px 8px;
      }

      .readonly .chip {
        cursor: default;
        opacity: 0.7;
        pointer-events: none;
      }

      .chip.disabled {
        cursor: not-allowed;
        opacity: 0.45;
        pointer-events: none;
      }
    `,
  ],
})
export class PickManyChipRendererComponent extends BaseRenderer<string[]> {

  constructor() {

    super([]);
  }

  isSelected(value: string): boolean {

    return this.selectedValue().includes(value);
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
    const current = [...this.selectedValue()];
    const index = current.indexOf(value);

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
}
