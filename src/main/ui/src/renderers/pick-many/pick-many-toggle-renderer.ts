import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';

/**
 * PickManyToggleRenderer — renders a multi-select field as a list with toggle switches.
 *
 * Registered as <pick-many-toggle-renderer> custom element.
 * Each option is a row with a label, optional icon, and an iOS-style toggle switch.
 */
@Component({
  selector: 'app-pick-many-toggle-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="toggle-list" [class.readonly]="isReadOnly()">
      @for (option of options(); track option) {
        <button
          class="toggle-row"
          [class.active]="isSelected(option)"
          [class.disabled]="isOptionDisabled(option)"
          (click)="onToggle(option)"
          [attr.aria-label]="option"
          [attr.aria-pressed]="isSelected(option)"
          [attr.aria-disabled]="isOptionDisabled(option)"
          type="button"
        >
          <div class="toggle-content">
            <span class="toggle-icon">{{ option | fieldIcon }}</span>
            <span class="toggle-label">{{ option }}</span>
          </div>
          <span class="toggle-switch">
            <span class="toggle-thumb"></span>
          </span>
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

      .toggle-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 12px 8px;
      }

      .toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        border-radius: 10px;
        border: 1px solid #eee;
        background: #fafafa;
        cursor: pointer;
        transition: all 0.2s ease;
        text-align: left;
        font-size: inherit;
        width: 100%;
      }

      .toggle-row:hover {
        background: #f5f5f5;
        border-color: #ddd;
      }

      .toggle-row.active {
        background: #f3e5f5;
        border-color: #ce93d8;
      }

      .toggle-content {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .toggle-icon {
        font-size: 22px;
        line-height: 1;
      }

      .toggle-label {
        font-size: 14px;
        font-weight: 500;
        color: #444;
        user-select: none;
      }

      .toggle-row.active .toggle-label {
        color: #6a1b9a;
        font-weight: 600;
      }

      .toggle-switch {
        position: relative;
        width: 44px;
        height: 26px;
        border-radius: 13px;
        background: #ccc;
        transition: background 0.2s ease;
        flex-shrink: 0;
      }

      .toggle-row.active .toggle-switch {
        background: #ab47bc;
      }

      .toggle-thumb {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
        transition: transform 0.2s ease;
      }

      .toggle-row.active .toggle-thumb {
        transform: translateX(18px);
      }

      .selection-summary {
        font-size: 11px;
        font-weight: 600;
        color: #8e24aa;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        padding: 4px 12px 8px;
      }

      .readonly .toggle-row {
        cursor: default;
        opacity: 0.7;
        pointer-events: none;
      }

      .toggle-row.disabled {
        cursor: not-allowed;
        opacity: 0.45;
        pointer-events: none;
      }
    `,
  ],
})
export class PickManyToggleRendererComponent extends BaseRenderer<string[]> {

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
