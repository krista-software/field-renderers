import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';

/**
 * NumberRenderer — renders a styled number input with stepper controls.
 *
 * Registered as <number-renderer> custom element.
 * Supports min, max, step from field attrs.
 */
@Component({
  selector: 'app-number-renderer',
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
        <button
          class="stepper stepper-minus"
          type="button"
          (click)="onStep(-1)"
          [attr.disabled]="isReadOnly() || isDisabled() || isAtMin() ? '' : null"
          aria-label="Decrease"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </button>
        <input
          type="number"
          class="field-input"
          [attr.min]="min()"
          [attr.max]="max()"
          [attr.step]="step()"
          [attr.placeholder]="placeholder()"
          [attr.readonly]="isReadOnly() ? '' : null"
          [attr.disabled]="isDisabled() ? '' : null"
          [attr.required]="isRequired() ? '' : null"
          [attr.aria-label]="label()"
          [value]="selectedValue() ?? ''"
          (input)="onInput($event)"
          (focus)="focused = true"
          (blur)="focused = false"
        />
        <button
          class="stepper stepper-plus"
          type="button"
          (click)="onStep(1)"
          [attr.disabled]="isReadOnly() || isDisabled() || isAtMax() ? '' : null"
          aria-label="Increase"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 3v8M3 7h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
      @if (min() !== undefined || max() !== undefined) {
        <div class="range-hint">
          @if (min() !== undefined && max() !== undefined) {
            Range: {{ min() }} – {{ max() }}
          } @else if (min() !== undefined) {
            Min: {{ min() }}
          } @else {
            Max: {{ max() }}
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
      display: flex;
      align-items: center;
      gap: 0;
    }

    .stepper {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 42px;
      background: #f3f4f6;
      border: 1.5px solid #d1d5db;
      color: #374151;
      cursor: pointer;
      transition: all 0.2s;
      flex-shrink: 0;
    }

    .stepper:hover:not([disabled]) {
      background: #e5e7eb;
      color: #111;
    }

    .stepper:active:not([disabled]) {
      background: #d1d5db;
    }

    .stepper[disabled] {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .stepper-minus {
      border-radius: 10px 0 0 10px;
      border-right: none;
    }

    .stepper-plus {
      border-radius: 0 10px 10px 0;
      border-left: none;
    }

    .field-input {
      flex: 1;
      min-width: 0;
      padding: 10px 14px;
      font-size: 14px;
      line-height: 1.5;
      color: #1a1a1a;
      background: #fff;
      border: 1.5px solid #d1d5db;
      border-radius: 0;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      font-family: inherit;
      text-align: center;
      -moz-appearance: textfield;
    }

    .field-input::-webkit-inner-spin-button,
    .field-input::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }

    .field-input::placeholder {
      color: #9ca3af;
    }

    .field-input:focus {
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
      z-index: 1;
    }

    .field-input:hover:not(:focus):not([readonly]):not([disabled]) {
      border-color: #9ca3af;
    }

    .range-hint {
      font-size: 11px;
      color: #9ca3af;
      margin-top: 4px;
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

    .readonly .stepper {
      opacity: 0.4;
      cursor: default;
      pointer-events: none;
    }

    .disabled .field-input {
      background: #f3f4f6;
      color: #9ca3af;
      cursor: not-allowed;
    }

    .disabled .stepper {
      cursor: not-allowed;
    }
  `],
})
export class NumberRendererComponent extends BaseRenderer<string | null> {

  focused = false;

  constructor() {
    super(null);
  }

  protected override label(): string {
    return super.label();
  }

  protected placeholder(): string {
    return this.fieldAttr('placeholder') ?? '';
  }

  protected min(): number | undefined {
    const v = this.fieldAttr('min');
    return typeof v === 'number' ? v : undefined;
  }

  protected max(): number | undefined {

    const v = this.fieldAttr('max');
    return typeof v === 'number' ? v : undefined;
  }

  protected step(): number {

    return this.fieldAttr('step') ?? 1;
  }

  protected isAtMin(): boolean {

    const minVal = this.min();
    const current = this.numericValue();
    return minVal !== undefined && current !== null && current <= minVal;
  }

  protected isAtMax(): boolean {

    const maxVal = this.max();
    const current = this.numericValue();
    return maxVal !== undefined && current !== null && current >= maxVal;
  }

  private numericValue(): number | null {

    const v = this.selectedValue();
    if (v === null || v === '') return null;
    const n = parseFloat(v);
    return isNaN(n) ? null : n;
  }

  onInput(event: Event): void {

    if (this.isReadOnly() || this.isDisabled()) return;
    const value = (event.target as HTMLInputElement).value;
    this.selectedValue.set(value || null);
    this.emitValue(value || null);
  }

  onStep(direction: number): void {

    if (this.isReadOnly() || this.isDisabled()) return;

    const current = this.numericValue() ?? 0;
    const stepVal = this.step();
    let next = current + direction * stepVal;

    const minVal = this.min();
    const maxVal = this.max();
    if (minVal !== undefined && next < minVal) next = minVal;
    if (maxVal !== undefined && next > maxVal) next = maxVal;

    const str = String(next);
    this.selectedValue.set(str);
    this.emitValue(str);
  }
}
