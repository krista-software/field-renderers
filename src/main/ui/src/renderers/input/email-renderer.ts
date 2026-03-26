import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';

/**
 * EmailRenderer — renders a styled email input with validation feedback.
 *
 * Registered as <email-renderer> custom element.
 */
@Component({
  selector: 'app-email-renderer',
  standalone: true,
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="field-wrapper" [class.readonly]="isReadOnly()" [class.disabled]="isDisabled()" [class.focused]="focused">
      <label class="field-label" [class.focused]="focused">
        {{ label() }}
        @if (isRequired()) {
          <span class="required">*</span>
        }
      </label>
      <div class="input-wrapper">
        <span class="input-icon">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <rect x="2" y="4" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.4"/>
            <path d="M2 6l7 4.5L16 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
        <input
          type="email"
          class="field-input"
          [class.invalid]="showError() || hasHostErrors()"
          [attr.placeholder]="placeholder()"
          [attr.readonly]="isReadOnly() ? '' : null"
          [attr.disabled]="isDisabled() ? '' : null"
          [attr.required]="isRequired() ? '' : null"
          [attr.aria-label]="label()"
          [value]="selectedValue() ?? ''"
          (input)="onInput($event)"
          (focus)="focused = true"
          (blur)="onBlur()"
        />
        @if (selectedValue() && !isReadOnly() && !isDisabled()) {
          <button class="clear-btn" type="button" (click)="onClear()" aria-label="Clear">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" fill="#ccc"/>
              <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </button>
        }
      </div>
      @if (showError()) {
        <div class="error-text">Please enter a valid email address</div>
      }
      @if (hasHostErrors()) {
        @for (error of hostErrorMessages(); track error) {
          <div class="error-text">{{ error }}</div>
        }
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }

    .field-wrapper {
      position: relative;
      padding: 4px 0;
    }

    .field-label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: #555;
      margin-bottom: 6px;
      transition: color 0.2s;
    }

    .field-label.focused {
      color: #2563eb;
    }

    .required {
      color: #ef4444;
      margin-left: 2px;
    }

    .input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .input-icon {
      position: absolute;
      left: 12px;
      display: flex;
      align-items: center;
      color: #9ca3af;
      pointer-events: none;
      transition: color 0.2s;
    }

    .focused .input-icon {
      color: #2563eb;
    }

    .field-input {
      width: 100%;
      padding: 10px 36px 10px 38px;
      font-size: 14px;
      line-height: 1.5;
      color: #1a1a1a;
      background: #fff;
      border: 1.5px solid #d1d5db;
      border-radius: 10px;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      font-family: inherit;
    }

    .field-input::placeholder {
      color: #9ca3af;
    }

    .field-input:focus {
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    }

    .field-input:hover:not(:focus):not([readonly]):not([disabled]) {
      border-color: #9ca3af;
    }

    .field-input.invalid {
      border-color: #ef4444;
    }

    .field-input.invalid:focus {
      box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
    }

    .clear-btn {
      position: absolute;
      right: 10px;
      background: none;
      border: none;
      cursor: pointer;
      padding: 2px;
      display: flex;
      align-items: center;
      opacity: 0.6;
      transition: opacity 0.2s;
    }

    .clear-btn:hover {
      opacity: 1;
    }

    .error-text {
      font-size: 12px;
      color: #ef4444;
      margin-top: 4px;
    }

    .readonly .field-input {
      background: #f9fafb;
      cursor: default;
    }

    .disabled .field-input {
      background: #f3f4f6;
      color: #9ca3af;
      cursor: not-allowed;
    }
  `],
})
export class EmailRendererComponent extends BaseRenderer<string | null> {

  focused = false;
  touched = false;

  private readonly emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  constructor() {

    super(null);
  }

  protected override label(): string {

    return super.label();
  }

  protected placeholder(): string {

    return this.fieldAttr('placeholder') ?? 'name@example.com';
  }

  protected showError(): boolean {

    const val = this.selectedValue();
    return this.touched && !!val && !this.emailRegex.test(val);
  }

  onInput(event: Event): void {

    if (this.isReadOnly() || this.isDisabled()) return;
    const value = (event.target as HTMLInputElement).value;
    this.selectedValue.set(value || null);
    this.emitValue(value || null);
  }

  onBlur(): void {

    this.focused = false;
    this.touched = true;
  }

  onClear(): void {

    if (this.isReadOnly() || this.isDisabled()) return;
    this.selectedValue.set(null);
    this.touched = false;
    this.emitValue(null);
  }
}
