import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';

/**
 * PickManyRenderer — renders a multi-select card grid with emoji icons.
 *
 * Registered as <pick-many-renderer> custom element.
 * Visually distinct from the built-in fallback (checkboxes) —
 * uses large icon cards in a grid layout.
 */
@Component({
  selector: 'app-pick-many-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="card-grid" [class.readonly]="isReadOnly()">
      @for (option of options(); track option) {
        <button
          class="card"
          [class.selected]="isSelected(option)"
          [class.disabled]="isOptionDisabled(option)"
          (click)="onToggle(option)"
          [attr.aria-label]="option"
          [attr.aria-pressed]="isSelected(option)"
          [attr.aria-disabled]="isOptionDisabled(option)"
          type="button"
        >
          <span class="card-icon">{{ option | fieldIcon }}</span>
          <span class="card-label">{{ option }}</span>
          @if (isSelected(option)) {
            <span class="card-check">✓</span>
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

      .card-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        padding: 12px 8px;
      }

      .card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 16px 8px;
        border-radius: 16px;
        border: 2px solid #e8e8e8;
        background: #fafafa;
        cursor: pointer;
        transition: all 0.2s ease;
        min-height: 90px;
      }

      .card:hover {
        border-color: #bbb;
        background: #f0f0f0;
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      }

      .card.selected {
        border-color: #1976d2;
        background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
        box-shadow: 0 4px 16px rgba(25, 118, 210, 0.2);
        transform: translateY(-2px);
      }

      .card.selected:hover {
        box-shadow: 0 6px 20px rgba(25, 118, 210, 0.3);
      }

      .card-icon {
        font-size: 36px;
        line-height: 1;
        transition: transform 0.2s ease;
      }

      .card:hover .card-icon {
        transform: scale(1.15);
      }

      .card.selected .card-icon {
        transform: scale(1.2);
      }

      .card-label {
        font-size: 12px;
        font-weight: 600;
        color: #555;
        text-align: center;
        user-select: none;
      }

      .card.selected .card-label {
        color: #0d47a1;
      }

      .card-check {
        position: absolute;
        top: 6px;
        right: 8px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #1976d2;
        color: white;
        font-size: 12px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
      }

      .selection-summary {
        font-size: 11px;
        font-weight: 600;
        color: #1976d2;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        padding: 4px 12px 8px;
      }

      .readonly .card {
        cursor: default;
        opacity: 0.7;
        pointer-events: none;
      }

      .card.disabled {
        cursor: not-allowed;
        opacity: 0.45;
        pointer-events: none;
      }
    `,
  ],
})
export class PickManyRendererComponent extends BaseRenderer<string[]> {

  constructor() {

    super([]);
  }

  isSelected(value: string): boolean {

    return this.selectedValue().includes(value);
  }

  /** Whether an option should be visually disabled due to min/max constraints. */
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
