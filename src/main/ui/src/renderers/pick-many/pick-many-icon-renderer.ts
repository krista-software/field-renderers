import { Component, ViewEncapsulation, signal } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { FieldIconPipe } from '../field-icon.pipe';
import { resolveOptionImageUrl } from '../emoji-utils';

/**
 * Soft tinted background palette for icon tiles.
 */
const TILE_BG_PALETTE = [
  '#e3f2fd', '#e8f5e9', '#fff3e0', '#fce4ec',
  '#f3e5f5', '#e0f7fa', '#fff8e1', '#efebe9',
  '#ede7f6', '#e1f5fe', '#fbe9e7', '#e0f2f1',
];

/**
 * PickManyIconRenderer — renders a multi-select icon tile grid
 * with high-quality Twemoji SVG images.
 *
 * Registered as <pick-many-icon-renderer> custom element.
 * Displays options as rounded tiles with Twemoji images,
 * checkmark overlays for selected items, and smooth animations.
 * Falls back to text emoji if an image fails to load.
 *
 * Ideal for fields like: Road Conditions, Symptoms, Features.
 */
@Component({
  selector: 'app-pick-many-icon-renderer',
  standalone: true,
  imports: [FieldIconPipe],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="tile-grid" [class.readonly]="isReadOnly()">
      @for (option of options(); track option; let i = $index) {
        <button
          class="tile"
          [class.selected]="isSelected(option)"
          [class.disabled]="isOptionDisabled(option)"
          (click)="onToggle(option)"
          [attr.aria-label]="option"
          [attr.aria-pressed]="isSelected(option)"
          [attr.aria-disabled]="isOptionDisabled(option)"
          type="button"
        >
          <div class="tile-inner" [style.background]="isSelected(option) ? '' : getTileBg(i)">
            @if (!isImageFailed(option)) {
              <img
                [src]="getImageUrl(option)"
                [alt]="option"
                class="tile-img"
                (error)="onImgError(option)"
              >
            } @else {
              <span class="tile-icon">{{ option | fieldIcon }}</span>
            }
            <span class="tile-label">{{ option }}</span>
          </div>
          @if (isSelected(option)) {
            <span class="tile-check">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 6L5 9L10 3" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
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

      .tile-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        padding: 12px 4px;
      }

      .tile {
        position: relative;
        display: block;
        background: none;
        border: none;
        padding: 0;
        cursor: pointer;
        border-radius: 16px;
        transition: transform 0.2s ease;
      }

      .tile:hover {
        transform: translateY(-2px);
      }

      .tile:active {
        transform: scale(0.97);
      }

      /* ── Inner tile body ───────────────────────────────── */

      .tile-inner {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 18px 10px 14px;
        border-radius: 16px;
        border: 2px solid #e4e4e7;
        background: #fafafa;
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        min-height: 80px;
      }

      .tile:hover .tile-inner {
        border-color: #bbb;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
      }

      .tile.selected .tile-inner {
        border-color: #1976d2;
        background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
        box-shadow: 0 6px 24px rgba(25, 118, 210, 0.18);
      }

      .tile.selected:hover .tile-inner {
        box-shadow: 0 8px 28px rgba(25, 118, 210, 0.28);
      }

      /* ── Image icon ────────────────────────────────────── */

      .tile-img {
        width: 40px;
        height: 40px;
        object-fit: contain;
        filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.1));
        transition: transform 0.25s ease;
      }

      .tile:hover .tile-img {
        transform: scale(1.12);
      }

      .tile.selected .tile-img {
        transform: scale(1.15);
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.15));
      }

      /* ── Emoji fallback ────────────────────────────────── */

      .tile-icon {
        font-size: 32px;
        line-height: 1;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.08));
        transition: transform 0.25s ease;
      }

      .tile:hover .tile-icon {
        transform: scale(1.12);
      }

      .tile.selected .tile-icon {
        transform: scale(1.15);
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.12));
      }

      /* ── Label ─────────────────────────────────────────── */

      .tile-label {
        font-size: 12px;
        font-weight: 600;
        color: #555;
        text-align: center;
        user-select: none;
        line-height: 1.3;
        transition: color 0.2s ease;
      }

      .tile.selected .tile-label {
        color: #0d47a1;
        font-weight: 700;
      }

      .tile:hover .tile-label {
        color: #333;
      }

      /* ── Check badge ───────────────────────────────────── */

      .tile-check {
        position: absolute;
        top: -4px;
        right: -4px;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: linear-gradient(135deg, #1976d2, #1565c0);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(21, 101, 192, 0.4);
        animation: check-pop 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        border: 2px solid white;
      }

      @keyframes check-pop {
        0% { transform: scale(0) rotate(-45deg); opacity: 0; }
        60% { transform: scale(1.2) rotate(0deg); }
        100% { transform: scale(1) rotate(0deg); opacity: 1; }
      }

      /* ── Selection summary ─────────────────────────────── */

      .selection-summary {
        font-size: 11px;
        font-weight: 600;
        color: #1976d2;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        padding: 6px 12px 8px;
      }

      /* ── Readonly / disabled states ────────────────────── */

      .readonly .tile {
        cursor: default;
        opacity: 0.65;
        pointer-events: none;
      }

      .tile.disabled {
        cursor: not-allowed;
        opacity: 0.4;
        pointer-events: none;
      }
    `,
  ],
})
export class PickManyIconRendererComponent extends BaseRenderer<string[]> {

  /** Tracks options whose Twemoji image failed to load. */
  private readonly failedImages = signal(new Set<string>());

  constructor() {

    super([]);
  }

  /** Soft tinted background for each tile. */
  getTileBg(index: number): string {

    return TILE_BG_PALETTE[index % TILE_BG_PALETTE.length];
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
