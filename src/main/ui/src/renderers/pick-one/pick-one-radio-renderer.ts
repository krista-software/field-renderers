import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';

/**
 * PickOneRadioRenderer — renders a single-select field as styled radio button cards.
 *
 * Registered as <pick-one-radio-renderer> custom element.
 * Each option is a card with a radio indicator, label, and subtle color accent.
 */
@Component({
  selector: 'app-pick-one-radio-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="radio-list" [class.readonly]="isReadOnly()">
      @for (option of options(); track option) {
        <button
          class="radio-card"
          [class.selected]="selectedValue() === option"
          (click)="onSelect(option)"
          [attr.aria-label]="option"
          [attr.aria-pressed]="selectedValue() === option"
          type="button"
        >
          <span class="radio-indicator">
            @if (selectedValue() === option) {
              <span class="radio-dot"></span>
            }
          </span>
          <span class="radio-icon">{{ option | fieldIcon }}</span>
          <span class="radio-label">{{ option }}</span>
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

      .radio-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 8px;
      }

      .radio-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px;
        border-radius: 10px;
        border: 2px solid #e0e0e0;
        background: #fafafa;
        cursor: pointer;
        transition: all 0.2s ease;
        text-align: left;
        font-size: inherit;
      }

      .radio-card:hover {
        border-color: #bbb;
        background: #f5f5f5;
        transform: translateX(4px);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      }

      .radio-card.selected {
        border-color: #5c6bc0;
        background: linear-gradient(135deg, #e8eaf6 0%, #c5cae9 100%);
        box-shadow: 0 3px 12px rgba(92, 107, 192, 0.2);
      }

      .radio-indicator {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2px solid #bbb;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: all 0.2s ease;
        background: #fff;
      }

      .radio-card.selected .radio-indicator {
        border-color: #5c6bc0;
      }

      .radio-dot {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #5c6bc0;
        animation: pop-in 0.2s ease;
      }

      @keyframes pop-in {
        0% {
          transform: scale(0);
        }
        70% {
          transform: scale(1.2);
        }
        100% {
          transform: scale(1);
        }
      }

      .radio-icon {
        font-size: 22px;
        line-height: 1;
      }

      .radio-label {
        font-size: 14px;
        font-weight: 500;
        color: #444;
        user-select: none;
      }

      .radio-card.selected .radio-label {
        color: #283593;
        font-weight: 600;
      }

      .readonly .radio-card {
        cursor: default;
        opacity: 0.7;
        pointer-events: none;
      }
    `,
  ],
})
export class PickOneRadioRendererComponent extends BaseRenderer<string | null> {

  constructor() {

    super(null);
  }

  onSelect(value: string): void {

    if (this.isReadOnly()) return;
    this.selectedValue.set(value);
    this.emitValue(value);
  }
}
