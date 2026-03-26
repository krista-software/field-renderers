import { Component, ViewEncapsulation, signal, computed, effect } from '@angular/core';
import { PickManyBaseRenderer } from '../pick-many-base';
import { ImageMapConfig, ImageMapRegion } from './image-map-models';
import { FALLBACK_CHIPS_CSS, SUMMARY_PANEL_CSS } from '../shared-styles';

/**
 * CustomImageMapRenderer — renders a multi-select field as an interactive
 * image with clickable regions (circles/rectangles) overlaid on a
 * user-provided image.
 *
 * Registered as <custom-image-map-renderer> custom element.
 *
 * Configuration is read from `field.attrs.imageMapConfig` which contains
 * the image (base64 data URI) and the region definitions produced by the
 * companion designer component.
 *
 * Options without a mapped region fall back to a chip list below the image.
 */
@Component({
  selector: 'app-custom-image-map-renderer',
  standalone: true,
  imports: [],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="image-map-renderer" [class.readonly]="isReadOnly()">

      @if (imageUrl(); as url) {

        <div class="view-panel">
          <div class="view-container" [style.aspect-ratio]="config()?.imageAspectRatio ?? 'auto'">
            @if (imageLoading()) {
              <div class="skeleton-placeholder"></div>
            }
            <img
              [src]="url"
              alt="Custom image map"
              class="map-image"
              [class.loading]="imageLoading()"
              draggable="false"
              (load)="onImageLoaded()"
              (error)="onImageLoaded()"
            >

            <!-- ── Region overlays ──────────────────────────────── -->
            @for (region of activeRegions(); track region.id) {
              <button
                class="region-hotspot"
                [class.circle]="region.shape === 'circle'"
                [class.rectangle]="region.shape === 'rectangle'"
                [class.dot]="region.shape === 'dot'"
                [class.selected]="isSelected(region.mappedOption)"
                [class.disabled]="isOptionDisabled(region.mappedOption)"
                [style.left.%]="region.shape === 'dot' ? region.x : region.x - region.width / 2"
                [style.top.%]="region.shape === 'dot' ? region.y : region.y - region.height / 2"
                [style.width.%]="region.shape === 'dot' ? null : region.width"
                [style.height.%]="region.shape === 'dot' ? null : region.height"
                (click)="onRegionClick(region)"
                (mouseenter)="onMouseEnter(region)"
                (mouseleave)="onMouseLeave()"
                [attr.aria-label]="region.mappedOption + (isSelected(region.mappedOption) ? ' — selected' : '')"
                [attr.aria-pressed]="isSelected(region.mappedOption)"
                type="button"
              >
                @if (isSelected(region.mappedOption)) {
                  <svg class="region-check" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6L5 9L10 3" stroke="white" stroke-width="2"
                          stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                }
              </button>
            }

            <!-- ── Tooltip ──────────────────────────────────────── -->
            @if (hoveredRegion(); as hovered) {
              <div
                class="tooltip"
                [style.top.%]="hovered.y - hovered.height / 2"
                [style.left.%]="hovered.x"
              >
                @if (isSelected(hovered.mappedOption)) {
                  <svg class="tooltip-check" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6L5 9L10 3" stroke="currentColor" stroke-width="2"
                          stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                }
                {{ hovered.mappedOption }}
              </div>
            }
          </div>
        </div>

      } @else {

        <div class="no-config">
          No image map configured for this field.
        </div>
      }

      <!-- ── Fallback chip list for unmapped options ──────────────── -->
      @if (fallbackOptions().length > 0) {
        <div class="fallback-section">
          <div class="fallback-label">Additional options</div>
          <div class="fallback-chips">
            @for (option of fallbackOptions(); track option) {
              <button
                class="chip"
                [class.selected]="isSelected(option)"
                [class.disabled]="isOptionDisabled(option)"
                (click)="onToggle(option)"
                [attr.aria-label]="option"
                [attr.aria-pressed]="isSelected(option)"
                type="button"
              >
                {{ option }}
              </button>
            }
          </div>
        </div>
      }

      <!-- ── Selected summary chips ──────────────────────────────── -->
      @if (selectedValue().length > 0) {
        <div class="selected-summary">
          <div class="summary-header">
            <svg class="summary-icon" viewBox="0 0 16 16" fill="none">
              <path d="M13.5 4.5L6.5 11.5L2.5 7.5" stroke="currentColor"
                    stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span class="summary-count">{{ selectionSummary(selectedValue().length) }}</span>
          </div>
          <div class="summary-chips">
            @for (part of selectedValue(); track part) {
              <span class="summary-chip">
                {{ part }}
                @if (!isReadOnly()) {
                  <button
                    class="summary-chip-remove"
                    (click)="onToggle(part)"
                    [attr.aria-label]="'Remove ' + part"
                    type="button"
                  >
                    <svg viewBox="0 0 10 10" fill="none">
                      <path d="M2 2L8 8M8 2L2 8" stroke="currentColor"
                            stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                  </button>
                }
              </span>
            }
          </div>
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

      /* ── Layout ─────────────────────────────────────────────────── */

      .error-text {
        font-size: 12px;
        color: #ef4444;
        margin-top: 4px;
        padding: 0 4px;
      }

      .image-map-renderer {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        padding: 12px 8px 16px;
      }

      /* ── View panel ─────────────────────────────────────────────── */

      .view-panel {
        width: 100%;
        background: #ffffff;
        border-radius: 12px;
        box-shadow:
          0 1px 3px rgba(0, 0, 0, 0.08),
          0 1px 2px rgba(0, 0, 0, 0.06);
        overflow: hidden;
        padding: 12px;
        user-select: none;
      }

      .view-container {
        position: relative;
      }

      .map-image {
        width: 100%;
        height: auto;
        display: block;
        pointer-events: none;
        border-radius: 8px;
      }

      .no-config {
        padding: 32px;
        text-align: center;
        color: #94a3b8;
        font-size: 14px;
        background: #f8fafc;
        border: 2px dashed #e2e8f0;
        border-radius: 12px;
        width: 100%;
      }

      /* ── Region hotspot overlays ────────────────────────────────── */

      .region-hotspot {
        position: absolute;
        border: 2px solid rgba(229, 57, 53, 0.6);
        background: rgba(229, 57, 53, 0.15);
        cursor: pointer;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          background 0.2s ease,
          border-color 0.2s ease,
          box-shadow 0.2s ease,
          transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        outline: none;
        z-index: 2;
      }

      .region-hotspot.circle {
        border-radius: 50%;
      }

      .region-hotspot.rectangle {
        border-radius: 4px;
      }

      .region-hotspot.dot {
        border-radius: 50%;
        width: 18px !important;
        height: 18px !important;
        transform: translate(-50%, -50%);
      }

      /* Pulsing ring to draw attention */
      .region-hotspot::before {
        content: '';
        position: absolute;
        inset: -3px;
        border: 1.5px solid rgba(229, 57, 53, 0.3);
        animation: idle-pulse 2s ease-in-out infinite;
      }

      .region-hotspot.circle::before,
      .region-hotspot.dot::before {
        border-radius: 50%;
      }

      .region-hotspot.rectangle::before {
        border-radius: 6px;
      }

      @keyframes idle-pulse {
        0%, 100% { transform: scale(1); opacity: 0.6; }
        50%      { transform: scale(1.05); opacity: 0; }
      }

      /* ── Hover ──────────────────────────────────────────────────── */

      .region-hotspot:hover {
        background: rgba(229, 57, 53, 0.3);
        border-color: rgba(220, 50, 50, 0.85);
        box-shadow:
          0 0 0 3px rgba(229, 57, 53, 0.12),
          0 3px 12px rgba(229, 57, 53, 0.25);
        z-index: 5;
      }

      .region-hotspot:hover::before {
        animation: none;
        opacity: 0;
      }

      /* Focus ring */
      .region-hotspot:focus-visible {
        box-shadow:
          0 0 0 2px white,
          0 0 0 4px #e53935;
      }

      /* ── Selected ───────────────────────────────────────────────── */

      .region-hotspot.selected {
        background: rgba(229, 57, 53, 0.4);
        border-color: #c62828;
        box-shadow:
          0 0 0 3px rgba(229, 57, 53, 0.15),
          0 3px 10px rgba(198, 40, 40, 0.3);
        animation: region-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .region-hotspot.selected::before {
        border-color: rgba(255, 255, 255, 0.4);
        animation: ripple 1.8s ease-out infinite;
      }

      .region-hotspot.selected:hover {
        background: rgba(229, 57, 53, 0.55);
        border-color: #b71c1c;
        box-shadow:
          0 0 0 4px rgba(229, 57, 53, 0.12),
          0 5px 16px rgba(198, 40, 40, 0.4);
      }

      .region-check {
        width: 20px;
        height: 20px;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
      }

      /* ── Disabled (max reached) ─────────────────────────────────── */

      .region-hotspot.disabled {
        opacity: 0.3;
        cursor: not-allowed;
        pointer-events: none;
      }

      .region-hotspot.disabled::before {
        animation: none;
      }

      /* ── Animations ─────────────────────────────────────────────── */

      @keyframes region-pop {
        0%   { transform: scale(1); }
        40%  { transform: scale(1.06); }
        70%  { transform: scale(0.98); }
        100% { transform: scale(1); }
      }

      @keyframes ripple {
        0%   { transform: scale(1); opacity: 1; }
        100% { transform: scale(1.15); opacity: 0; }
      }

      /* ── Tooltip ────────────────────────────────────────────────── */

      .tooltip {
        position: absolute;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 6px 12px;
        background: rgba(15, 23, 42, 0.92);
        color: #f1f5f9;
        font-size: 12px;
        font-weight: 600;
        border-radius: 8px;
        white-space: nowrap;
        pointer-events: none;
        z-index: 20;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
        backdrop-filter: blur(8px);
        animation: tooltip-in 0.15s ease;
        transform: translateX(-50%) translateY(calc(-100% - 12px));
        letter-spacing: 0.3px;
      }

      .tooltip::after {
        content: '';
        position: absolute;
        bottom: -5px;
        left: 50%;
        transform: translateX(-50%);
        border: 5px solid transparent;
        border-bottom: none;
        border-top-color: rgba(15, 23, 42, 0.92);
      }

      .tooltip-check {
        width: 12px;
        height: 12px;
        color: #4ade80;
        flex-shrink: 0;
      }

      @keyframes tooltip-in {
        from { opacity: 0; transform: translateX(-50%) translateY(calc(-100% - 6px)); }
        to   { opacity: 1; transform: translateX(-50%) translateY(calc(-100% - 12px)); }
      }

      /* ── Readonly ───────────────────────────────────────────────── */

      .readonly .region-hotspot {
        cursor: default;
      }

      .readonly .chip {
        pointer-events: none;
        cursor: default;
      }

      /* ── Reduced motion ─────────────────────────────────────────── */

      @media (prefers-reduced-motion: reduce) {

        .region-hotspot {
          transition-duration: 0.1s;
        }

        .region-hotspot::before,
        .region-hotspot.selected,
        .region-hotspot.selected::before {
          animation: none;
        }

        .tooltip {
          animation: none;
        }

        .summary-chip {
          animation: none;
        }
      }

      .skeleton-placeholder {
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
        background-size: 200% 100%;
        animation: shimmer 1.5s infinite;
        border-radius: 8px;
      }

      .map-image.loading {
        opacity: 0;
      }

      @keyframes shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
    `,
    FALLBACK_CHIPS_CSS,
    SUMMARY_PANEL_CSS,
  ],
})
export class CustomImageMapRendererComponent extends PickManyBaseRenderer {

  /** The currently hovered region (for tooltip display). */
  readonly hoveredRegion = signal<ImageMapRegion | null>(null);

  readonly imageLoading = signal<boolean>(false);

  /** Parsed image map configuration from field attrs. */
  readonly config = computed<ImageMapConfig | null>(() => {

    const f = this.field();
    const raw = f?.attributes?.get?.('supportingAttributes')?.imageMapConfig;
    if (!raw || !raw.regions || !raw.imageUrl) return null;
    return raw as ImageMapConfig;
  });

  /** Image URL from the config. */
  readonly imageUrl = computed<string | null>(() => this.config()?.imageUrl ?? null);

  /**
   * Active regions: only regions whose mappedOption is in the field's options list.
   * This ensures stale regions (from removed options) are not displayed.
   */
  readonly activeRegions = computed<ImageMapRegion[]>(() => {

    const cfg = this.config();
    if (!cfg?.regions) return [];

    const opts = new Set(this.options().map(o => o.toLowerCase()));
    return cfg.regions.filter(r => r.mappedOption && opts.has(r.mappedOption.toLowerCase()));
  });

  constructor() {

    super();
    effect(() => {

      if (this.config()) {
        this.imageLoading.set(true);
      }
    });
  }

  onImageLoaded(): void {

    this.imageLoading.set(false);
  }

  // ── Fallback options ─────────────────────────────────────────────

  /** Options not covered by any mapped region — shown as chips below the image. */
  fallbackOptions(): string[] {

    const mappedLower = new Set(this.activeRegions().map(r => r.mappedOption.toLowerCase()));
    return this.options().filter(opt => !mappedLower.has(opt.toLowerCase()));
  }

  // ── Interaction handlers ─────────────────────────────────────────

  onRegionClick(region: ImageMapRegion): void {

    if (this.isReadOnly()) return;
    const canonical = this.resolveCanonical(region.mappedOption);
    if (canonical === null) return;
    this.onToggle(canonical);
  }

  onMouseEnter(region: ImageMapRegion): void {

    this.hoveredRegion.set(region);
  }

  onMouseLeave(): void {

    this.hoveredRegion.set(null);
  }
}
