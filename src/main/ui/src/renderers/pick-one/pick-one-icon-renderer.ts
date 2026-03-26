import { Component, ViewEncapsulation, signal } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';
import { resolveOptionImageUrl } from '../emoji-utils';

/**
 * Soft pastel background palette for icon circles.
 * Each option gets a unique tint based on its position.
 */
const ICON_BG_PALETTE = [
  '#fce4ec', '#e8eaf6', '#e0f2f1', '#fff8e1',
  '#f3e5f5', '#e1f5fe', '#fbe9e7', '#e8f5e9',
  '#ede7f6', '#fff3e0', '#e0f7fa', '#fce4ec',
];

/**
 * PickOneIconRenderer — renders a single-select icon-card picker
 * with high-quality Twemoji SVG images.
 *
 * Registered as <pick-one-icon-renderer> custom element.
 * Displays options as elegant icon cards with circular image avatars,
 * smooth hover animations, and a polished selection state.
 * Falls back to text emoji if an image fails to load.
 *
 * Ideal for fields like: Type of Accident, Vehicle Damage Level, Injuries Reported.
 */
@Component({
  selector: 'app-pick-one-icon-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="icon-grid" [class.readonly]="isReadOnly()">
      @for (option of options(); track option; let i = $index) {
        <button
          class="icon-card"
          [class.selected]="selectedValue() === option"
          (click)="onSelect(option)"
          [attr.aria-label]="option"
          [attr.aria-pressed]="selectedValue() === option"
          type="button"
        >
          <span class="icon-circle" [style.background]="getBackground(i)">
            @if (!isImageFailed(option)) {
              <img
                [src]="getImageUrl(option)"
                [alt]="option"
                class="icon-img"
                (error)="onImgError(option)"
              >
            } @else {
              <span class="icon-emoji">{{ option | fieldIcon }}</span>
            }
          </span>
          @if (selectedValue() === option) {
            <span class="check-badge">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 5L4.5 7.5L8 3" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
          }
          <span class="icon-label">{{ option }}</span>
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

      .icon-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        padding: 12px 4px;
        justify-content: flex-start;
      }

      .icon-card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        background: none;
        border: none;
        padding: 10px 12px 8px;
        border-radius: 16px;
        cursor: pointer;
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        min-width: 88px;
        max-width: 110px;
      }

      .icon-card:hover {
        background: rgba(0, 0, 0, 0.03);
      }

      .icon-card:active {
        transform: scale(0.96);
      }

      /* ── Circle with image ─────────────────────────────── */

      .icon-circle {
        position: relative;
        width: 64px;
        height: 64px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        border: 2.5px solid rgba(0, 0, 0, 0.06);
      }

      .icon-card:hover .icon-circle {
        transform: translateY(-4px) scale(1.06);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
      }

      .icon-card.selected .icon-circle {
        border-color: #1565c0;
        box-shadow:
          0 0 0 3px white,
          0 0 0 5.5px #1565c0,
          0 8px 24px rgba(21, 101, 192, 0.25);
        transform: scale(1.08);
      }

      .icon-card.selected:hover .icon-circle {
        transform: translateY(-2px) scale(1.1);
      }

      /* ── Image icon ────────────────────────────────────── */

      .icon-img {
        width: 36px;
        height: 36px;
        object-fit: contain;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1));
        transition: transform 0.25s ease;
      }

      .icon-card:hover .icon-img {
        transform: scale(1.08);
      }

      .icon-card.selected .icon-img {
        transform: scale(1.12);
      }

      /* ── Emoji fallback ────────────────────────────────── */

      .icon-emoji {
        font-size: 30px;
        line-height: 1;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1));
        transition: transform 0.25s ease;
      }

      .icon-card:hover .icon-emoji {
        transform: scale(1.08);
      }

      .icon-card.selected .icon-emoji {
        transform: scale(1.12);
      }

      /* ── Selection check badge ─────────────────────────── */

      .check-badge {
        position: absolute;
        top: 6px;
        right: 10px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: linear-gradient(135deg, #1976d2, #1565c0);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(21, 101, 192, 0.4);
        animation: badge-pop 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      }

      @keyframes badge-pop {
        0% { transform: scale(0); opacity: 0; }
        60% { transform: scale(1.2); }
        100% { transform: scale(1); opacity: 1; }
      }

      /* ── Label ─────────────────────────────────────────── */

      .icon-label {
        font-size: 11.5px;
        font-weight: 500;
        color: #666;
        text-align: center;
        user-select: none;
        transition: all 0.2s ease;
        line-height: 1.3;
        max-width: 100px;
      }

      .icon-card.selected .icon-label {
        color: #1565c0;
        font-weight: 700;
      }

      .icon-card:hover .icon-label {
        color: #333;
      }

      /* ── Readonly state ────────────────────────────────── */

      .readonly .icon-card {
        cursor: default;
        opacity: 0.65;
        pointer-events: none;
      }
    `,
  ],
})
export class PickOneIconRendererComponent extends BaseRenderer<string | null> {

  /** Tracks options whose Twemoji image failed to load. */
  private readonly failedImages = signal(new Set<string>());

  constructor() {

    super(null);
  }

  /** Soft pastel background for each icon circle. */
  getBackground(index: number): string {

    return ICON_BG_PALETTE[index % ICON_BG_PALETTE.length];
  }

  /** Resolve Twemoji SVG URL for an option label. */
  getImageUrl(option: string): string {

    return resolveOptionImageUrl(option);
  }

  /** Check if image load failed for this option. */
  isImageFailed(option: string): boolean {

    return this.failedImages().has(option);
  }

  /** Handle image load error — fall back to text emoji. */
  onImgError(option: string): void {

    this.failedImages.update(set => {

      const next = new Set(set);
      next.add(option);
      return next;
    });
  }

  onSelect(value: string): void {

    if (this.isReadOnly()) return;
    this.selectedValue.set(value);
    this.emitValue(value);
  }
}
