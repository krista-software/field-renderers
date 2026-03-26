import { Component, ViewEncapsulation, signal } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';
import { resolveOptionIcon } from '../emoji-utils';

/**
 * PickOneDropdownRenderer — renders a single-select field as a styled dropdown.
 *
 * Registered as <pick-one-dropdown-renderer> custom element.
 * Custom-styled select with a dropdown arrow and highlighted selected option.
 */
@Component({
  selector: 'app-pick-one-dropdown-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="dropdown-wrapper" [class.readonly]="isReadOnly()">
      <button
        class="dropdown-trigger"
        [class.open]="isOpen()"
        [class.has-value]="selectedValue() !== null"
        (click)="toggleOpen()"
        type="button"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="listbox"
      >
        <span class="trigger-text">
          @if (selectedValue()) {
            <span class="trigger-icon">{{ selectedIconResolved() }}</span>
          }
          {{ selectedValue() || 'Select an option…' }}
        </span>
        <svg class="chevron" viewBox="0 0 24 24" fill="none">
          <path d="M7 10l5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>

      @if (isOpen()) {
        <div class="dropdown-menu" role="listbox">
          @for (option of options(); track option) {
            <button
              class="dropdown-option"
              [class.selected]="selectedValue() === option"
              (click)="onSelect(option)"
              [attr.aria-selected]="selectedValue() === option"
              role="option"
              type="button"
            >
              <span class="option-content">
                <span class="option-icon">{{ option | fieldIcon }}</span>
                <span class="option-label">{{ option }}</span>
              </span>
              @if (selectedValue() === option) {
                <svg class="check-icon" viewBox="0 0 24 24" fill="none">
                  <path d="M5 13l4 4L19 7" stroke="#5c6bc0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              }
            </button>
          }
        </div>
      }
      @if (hasHostErrors()) {
        @for (error of hostErrorMessages(); track error) {
          <div class="error-text">{{ error }}</div>
        }
      }
    </div>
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

      .dropdown-wrapper {
        position: relative;
        padding: 12px 8px;
      }

      .dropdown-trigger {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        padding: 12px 16px;
        border: 2px solid #e0e0e0;
        border-radius: 10px;
        background: #fafafa;
        cursor: pointer;
        transition: all 0.2s ease;
        font-size: 14px;
        text-align: left;
      }

      .dropdown-trigger:hover {
        border-color: #bbb;
        background: #f5f5f5;
      }

      .dropdown-trigger.open {
        border-color: #5c6bc0;
        box-shadow: 0 0 0 3px rgba(92, 107, 192, 0.15);
        border-bottom-left-radius: 0;
        border-bottom-right-radius: 0;
      }

      .dropdown-trigger.has-value .trigger-text {
        color: #333;
        font-weight: 500;
      }

      .trigger-text {
        color: #999;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .trigger-icon {
        font-size: 18px;
        line-height: 1;
      }

      .chevron {
        width: 20px;
        height: 20px;
        color: #888;
        transition: transform 0.2s ease;
        flex-shrink: 0;
      }

      .dropdown-trigger.open .chevron {
        transform: rotate(180deg);
        color: #5c6bc0;
      }

      .dropdown-menu {
        position: absolute;
        top: calc(100% - 10px);
        left: 8px;
        right: 8px;
        border: 2px solid #5c6bc0;
        border-top: 1px solid #e0e0e0;
        border-radius: 0 0 10px 10px;
        background: #fff;
        z-index: 10;
        overflow: hidden;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
        animation: slide-down 0.15s ease;
      }

      @keyframes slide-down {
        from {
          opacity: 0;
          transform: translateY(-4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .dropdown-option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        padding: 11px 16px;
        border: none;
        background: none;
        cursor: pointer;
        transition: background 0.15s ease;
        font-size: 14px;
        text-align: left;
      }

      .option-content {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .option-icon {
        font-size: 18px;
        line-height: 1;
      }

      .dropdown-option:hover {
        background: #f0f0f8;
      }

      .dropdown-option.selected {
        background: #e8eaf6;
      }

      .dropdown-option.selected .option-label {
        color: #283593;
        font-weight: 600;
      }

      .option-label {
        color: #444;
      }

      .check-icon {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
      }

      .readonly .dropdown-trigger {
        cursor: default;
        opacity: 0.7;
        pointer-events: none;
      }
    `,
  ],
})
export class PickOneDropdownRendererComponent extends BaseRenderer<string | null> {

  isOpen = signal(false);

  constructor() {

    super(null);
  }

  /** Resolved icon for the selected value. */
  selectedIconResolved(): string {

    const val = this.selectedValue();
    if (!val) return '';
    return resolveOptionIcon(val);
  }

  toggleOpen(): void {

    if (this.isReadOnly()) return;
    this.isOpen.update((v) => !v);
  }

  onSelect(value: string): void {

    if (this.isReadOnly()) return;
    this.selectedValue.set(value);
    this.isOpen.set(false);
    this.emitValue(value);
  }
}
