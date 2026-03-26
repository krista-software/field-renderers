import { Component, ViewEncapsulation } from '@angular/core';
import { BaseRenderer } from '../base-renderer';

/**
 * ParagraphRenderer — renders a styled textarea for multi-line text input.
 *
 * Registered as <paragraph-renderer> custom element.
 * Supports placeholder, maxLength, rows from field attrs.
 */
@Component({
  selector: 'app-paragraph-renderer',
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
      <textarea
        class="field-textarea"
        [attr.placeholder]="placeholder()"
        [attr.maxlength]="maxLength()"
        [attr.rows]="rows()"
        [attr.readonly]="isReadOnly() ? '' : null"
        [attr.disabled]="isDisabled() ? '' : null"
        [attr.required]="isRequired() ? '' : null"
        [attr.aria-label]="label()"
        [value]="selectedValue() ?? ''"
        (input)="onInput($event)"
        (focus)="focused = true"
        (blur)="focused = false"
      ></textarea>
      <div class="footer">
        @if (maxLength()) {
          <div class="char-count" [class.near-limit]="isNearLimit()">
            {{ (selectedValue() ?? '').length }} / {{ maxLength() }}
          </div>
        }
      </div>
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

    .field-textarea {
      width: 100%;
      padding: 10px 14px;
      font-size: 14px;
      line-height: 1.6;
      color: #1a1a1a;
      background: #fff;
      border: 1.5px solid #d1d5db;
      border-radius: 10px;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      font-family: inherit;
      resize: vertical;
      min-height: 80px;
    }

    .field-textarea::placeholder {
      color: #9ca3af;
    }

    .field-textarea:focus {
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    }

    .field-textarea:hover:not(:focus):not([readonly]):not([disabled]) {
      border-color: #9ca3af;
    }

    .footer {
      display: flex;
      justify-content: flex-end;
      margin-top: 4px;
    }

    .char-count {
      font-size: 11px;
      color: #9ca3af;
      transition: color 0.2s;
    }

    .char-count.near-limit {
      color: #f59e0b;
    }

    .error-text {
      font-size: 12px;
      color: #ef4444;
      margin-top: 4px;
    }

    .readonly .field-textarea {
      background: #f9fafb;
      cursor: default;
    }

    .disabled .field-textarea {
      background: #f3f4f6;
      color: #9ca3af;
      cursor: not-allowed;
    }
  `],
})
export class ParagraphRendererComponent extends BaseRenderer<string | null> {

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

  protected maxLength(): number | undefined {
    const v = this.fieldAttr('maxLength');
    return typeof v === 'number' ? v : undefined;
  }

  protected rows(): number {
    return this.fieldAttr('rows') ?? 4;
  }

  protected isNearLimit(): boolean {
    const max = this.maxLength();
    if (!max) return false;
    return (this.selectedValue() ?? '').length > max * 0.9;
  }

  onInput(event: Event): void {
    if (this.isReadOnly() || this.isDisabled()) return;
    const value = (event.target as HTMLTextAreaElement).value;
    this.selectedValue.set(value || null);
    this.emitValue(value || null);
  }
}
