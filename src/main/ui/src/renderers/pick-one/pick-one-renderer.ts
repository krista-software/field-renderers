import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';

/** Soft background palette for icon-based options. */
const ICON_BG_PALETTE = [
  '#e3f2fd', '#e8f5e9', '#fff3e0', '#fce4ec',
  '#f3e5f5', '#e0f7fa', '#fff8e1', '#efebe9',
];

/**
 * PickOneRenderer — renders a single-select color swatch picker.
 *
 * Registered as <pick-one-renderer> custom element.
 * Visually distinct from the built-in fallback (radio buttons) —
 * uses round color circles in a horizontal layout.
 */
@Component({
  selector: 'app-pick-one-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="swatch-container" [class.readonly]="isReadOnly()">
      @for (option of options(); track option; let i = $index) {
        <button
          class="swatch-item"
          [class.selected]="selectedValue() === option"
          (click)="onSelect(option)"
          [attr.aria-label]="option"
          [attr.aria-pressed]="selectedValue() === option"
          type="button"
        >
          <span
            class="swatch-circle icon-mode"
            [style.background-color]="resolveIconBg(i)"
          >
            <span class="swatch-icon">{{ option | fieldIcon }}</span>
          </span>
          <span class="swatch-label">{{ option }}</span>
        </button>
      }
    </div>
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

      .swatch-container {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        padding: 12px 8px;
        justify-content: flex-start;
      }

      .swatch-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        background: none;
        border: none;
        padding: 8px;
        border-radius: 12px;
        cursor: pointer;
        transition: all 0.2s ease;
        min-width: 72px;
      }

      .swatch-item:hover {
        background: rgba(0, 0, 0, 0.04);
        transform: translateY(-2px);
      }

      .swatch-item:active {
        transform: translateY(0);
      }

      .swatch-circle {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
        border: 3px solid transparent;
      }

      .swatch-item:hover .swatch-circle {
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
        transform: scale(1.08);
      }

      .swatch-item.selected .swatch-circle {
        border-color: #333;
        box-shadow: 0 0 0 3px white, 0 0 0 6px #333;
        transform: scale(1.1);
      }

      .swatch-circle.icon-mode {
        background: #f0f4ff !important;
        border: 2px solid #e0e0e0;
      }

      .swatch-item.selected .swatch-circle.icon-mode {
        border-color: #333;
        box-shadow: 0 0 0 3px white, 0 0 0 6px #333;
      }

      .swatch-icon {
        font-size: 28px;
        line-height: 1;
      }

      .swatch-label {
        font-size: 12px;
        font-weight: 500;
        color: #555;
        text-align: center;
        user-select: none;
        transition: color 0.2s;
      }

      .swatch-item.selected .swatch-label {
        color: #111;
        font-weight: 700;
      }

      .readonly .swatch-item {
        cursor: default;
        opacity: 0.7;
        pointer-events: none;
      }
    `,
  ],
})
export class PickOneRendererComponent extends BaseRenderer<string | null> {

  constructor() {

    super(null);
  }

  /** Resolve a soft background color for icon-based options. */
  resolveIconBg(index: number): string {

    return ICON_BG_PALETTE[index % ICON_BG_PALETTE.length];
  }

  onSelect(value: string): void {

    if (this.isReadOnly()) return;
    this.selectedValue.set(value);
    this.emitValue(value);
  }
}
