import { Component, ViewEncapsulation, signal, computed, effect } from '@angular/core';
import { PickManyBaseRenderer } from './pick-many-base';
import { BODY_FRONT_PNG } from './body-image-assets';
import {
  FALLBACK_CHIPS_CSS,
  SUMMARY_PANEL_CSS,
  TOOLTIP_CSS,
  HOTSPOT_CSS,
  REDUCED_MOTION_HOTSPOT_CSS,
} from './shared-styles';
import { ImageMapConfig, ImageMapRegion } from './image-map/image-map-models';

/**
 * Position of a hotspot dot overlaid on the body image.
 * `top` and `left` are percentages relative to the image container.
 * The dot is centered on that position via CSS transform.
 */
interface HotspotPosition {

  name: string;
  top: number;
  left: number;
}

/**
 * Hotspot positions mapped to the body-front.png image (1024×1536).
 * Derived from pixel-level edge detection of the actual image.
 *
 * Person's left = viewer's right (standard anatomical orientation).
 */
const BODY_HOTSPOTS: HotspotPosition[] = [
  // ── Head & neck ───────────────────────────────
  { name: 'Head',             top: 10.1, left: 49.5 },
  { name: 'Neck',             top: 19.1, left: 49.5 },

  // ── Shoulders (person's L = viewer's R) ───────
  { name: 'Left Shoulder',    top: 22.4, left: 64.5 },
  { name: 'Right Shoulder',   top: 22.1, left: 35.5 },

  // ── Torso ─────────────────────────────────────
  { name: 'Chest',            top: 23.8, left: 49.5 },
  { name: 'Upper Back',       top: 27,   left: 49.5 },
  { name: 'Abdomen',          top: 38.4, left: 49.7 },
  { name: 'Lower Back',       top: 35,   left: 49.5 },

  // ── Arms (person's L = viewer's R) ────────────
  { name: 'Left Upper Arm',   top: 29.4, left: 65.3 },
  { name: 'Right Upper Arm',  top: 29.8, left: 34.2 },
  { name: 'Left Lower Arm',   top: 40.8, left: 67.6 },
  { name: 'Right Lower Arm',  top: 40.3, left: 32.6 },

  // ── Hands ─────────────────────────────────────
  { name: 'Left Hand',        top: 49.8, left: 68.4 },
  { name: 'Right Hand',       top: 49.6, left: 31.6 },

  // ── Legs (person's L = viewer's R) ────────────
  { name: 'Left Upper Leg',   top: 55,   left: 57.4 },
  { name: 'Right Upper Leg',  top: 55.4, left: 42.1 },
  { name: 'Left Lower Leg',   top: 73.3, left: 59.2 },
  { name: 'Right Lower Leg',  top: 73.1, left: 40.8 },

  // ── Feet ──────────────────────────────────────
  { name: 'Left Foot',        top: 88.6, left: 62.4 },
  { name: 'Right Foot',       top: 88.6, left: 38.2 },
];

/**
 * PickManyBodyImageRenderer — renders a multi-select field as an interactive
 * human body photograph/illustration with clickable hotspot dots overlaid
 * directly on each body part.
 *
 * Registered as <pick-many-body-image-renderer> custom element.
 *
 * When `field.attrs.imageMapConfig` is present the component switches to
 * custom image map mode: the user-uploaded image is displayed with
 * circle/rectangle region overlays (identical behaviour to
 * CustomImageMapRendererComponent).  When absent it falls back to the
 * default body diagram with fixed hotspot dots.
 *
 * The component accepts an optional `bodyImage` attribute in the field config
 * (`attrs.bodyImage`) to customize the background image URL. Defaults to
 * `body-front.png` served from the public assets.
 *
 * Each hotspot dot maps to option strings by case-insensitive name match.
 * Options without a mapped hotspot fall back to a chip list below the image.
 */
@Component({
  selector: 'app-pick-many-body-image-renderer',
  standalone: true,
  imports: [],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="body-renderer" [class.readonly]="isReadOnly()">

      @if (isCustomMode()) {

        <!-- ── Custom image map mode ────────────────────────── -->
        @if (customImageUrl(); as url) {
          <div class="view-panel">
            <div class="view-container" [style.aspect-ratio]="imageMapConfig()?.imageAspectRatio ?? 'auto'">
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

              <!-- ── Region overlays ──────────────────────────── -->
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
                  (mouseenter)="onRegionMouseEnter(region)"
                  (mouseleave)="onRegionMouseLeave()"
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

              <!-- ── Tooltip ──────────────────────────────────── -->
              @if (hoveredRegion(); as hovered) {
                <div
                  class="tooltip region-tooltip"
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

      } @else {

        <!-- ── Default body image mode ──────────────────────── -->
        <div class="body-container">
          <img
            [src]="bodyImageUrl()"
            alt="Human body diagram"
            class="body-image"
            draggable="false"
          >

          <!-- ── Hotspot dots ──────────────────────────────── -->
          @for (spot of hotspots; track spot.name) {
            @if (isPartInteractive(spot.name)) {
              <button
                class="hotspot"
                [class.selected]="isSelected(spot.name)"
                [class.disabled]="isOptionDisabled(spot.name)"
                [style.top.%]="spot.top"
                [style.left.%]="spot.left"
                (click)="onPartClick(spot.name)"
                (mouseenter)="onMouseEnter(spot.name)"
                (mouseleave)="onMouseLeave()"
                [attr.aria-label]="spot.name + (isSelected(spot.name) ? ' — selected' : '')"
                [attr.aria-pressed]="isSelected(spot.name)"
                type="button"
              >
                @if (isSelected(spot.name)) {
                  <svg class="hotspot-check" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6L5 9L10 3" stroke="white" stroke-width="2"
                          stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                }
              </button>
            }
          }

          <!-- ── Tooltip ────────────────────────────────────── -->
          @if (hoveredPart()) {
            <div
              class="tooltip"
              [style.top.%]="getHotspotTop(hoveredPart()!)"
              [style.left.%]="getHotspotLeft(hoveredPart()!)"
            >
              @if (isSelected(hoveredPart()!)) {
                <svg class="tooltip-check" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6L5 9L10 3" stroke="currentColor" stroke-width="2"
                        stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              }
              {{ hoveredPart() }}
            </div>
          }
        </div>
      }

      <!-- ── Fallback chip list for options not covered by hotspots/regions ── -->
      @if (fallbackOptions().length > 0) {
        <div class="fallback-section">
          <div class="fallback-label">Additional locations</div>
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

      <!-- ── Selected parts summary chips ──────────────────────────── -->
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

      /* ── Layout ─────────────────────────────────────────────────────── */

      .error-text {
        font-size: 12px;
        color: #ef4444;
        margin-top: 4px;
        padding: 0 4px;
      }

      .body-renderer {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        padding: 12px 8px 16px;
      }

      /* ── Default body image mode ─────────────────────────────────────── */

      .body-container {
        position: relative;
        width: 100%;
        max-width: 380px;
        user-select: none;
      }

      .body-image {
        width: 100%;
        height: auto;
        display: block;
        pointer-events: none;
        border-radius: 12px;
      }

      /* ── Readonly ───────────────────────────────────────────────────── */

      .readonly .hotspot {
        cursor: default;
      }

      .readonly .chip {
        pointer-events: none;
        cursor: default;
      }

      /* ── View panel (custom image map mode) ─────────────────────────── */

      .view-panel {
        width: 100%;
        max-width: 560px;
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
        max-width: 560px;
      }

      /* ── Region hotspot overlays (custom image map mode) ────────────── */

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

      .region-hotspot::before {
        content: '';
        position: absolute;
        inset: -3px;
        border: 1.5px solid rgba(229, 57, 53, 0.3);
        animation: region-idle-pulse 2s ease-in-out infinite;
      }

      .region-hotspot.circle::before,
      .region-hotspot.dot::before {
        border-radius: 50%;
      }

      .region-hotspot.rectangle::before {
        border-radius: 6px;
      }

      @keyframes region-idle-pulse {
        0%, 100% { transform: scale(1); opacity: 0.6; }
        50%      { transform: scale(1.05); opacity: 0; }
      }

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

      .region-hotspot:focus-visible {
        box-shadow:
          0 0 0 2px white,
          0 0 0 4px #e53935;
      }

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
        animation: region-ripple 1.8s ease-out infinite;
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

      .region-hotspot.disabled {
        opacity: 0.3;
        cursor: not-allowed;
        pointer-events: none;
      }

      .region-hotspot.disabled::before {
        animation: none;
      }

      @keyframes region-pop {
        0%   { transform: scale(1); }
        40%  { transform: scale(1.06); }
        70%  { transform: scale(0.98); }
        100% { transform: scale(1); }
      }

      @keyframes region-ripple {
        0%   { transform: scale(1); opacity: 1; }
        100% { transform: scale(1.15); opacity: 0; }
      }

      /* Override tooltip vertical offset for region mode (closer to region) */
      .region-tooltip {
        transform: translateX(-50%) translateY(calc(-100% - 12px));
      }

      @keyframes region-tooltip-in {
        from { opacity: 0; transform: translateX(-50%) translateY(calc(-100% - 6px)); }
        to   { opacity: 1; transform: translateX(-50%) translateY(calc(-100% - 12px)); }
      }

      .region-tooltip {
        animation: region-tooltip-in 0.15s ease;
      }

      .readonly .region-hotspot {
        cursor: default;
      }

      @media (prefers-reduced-motion: reduce) {

        .region-hotspot {
          transition-duration: 0.1s;
        }

        .region-hotspot::before,
        .region-hotspot.selected,
        .region-hotspot.selected::before {
          animation: none;
        }

        .region-tooltip {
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
    HOTSPOT_CSS,
    TOOLTIP_CSS,
    FALLBACK_CHIPS_CSS,
    SUMMARY_PANEL_CSS,
    REDUCED_MOTION_HOTSPOT_CSS,
  ],
})
export class PickManyBodyImageRendererComponent extends PickManyBaseRenderer {

  /** All hotspot definitions — filtered by options() in the template. */
  readonly hotspots = BODY_HOTSPOTS;

  /** The body part name currently hovered (for tooltip display in default mode). */
  readonly hoveredPart = signal<string | null>(null);

  /** Parsed custom image map config from field attrs. */
  readonly imageMapConfig = computed<ImageMapConfig | null>(() => {
    const f = this.field();
    const raw = f?.attributes?.get?.('supportingAttributes')?.imageMapConfig;
    if (!raw || !raw.regions || !raw.imageUrl) return null;
    return raw as ImageMapConfig;
  });

  /** Whether we're in custom image map mode. */
  readonly isCustomMode = computed<boolean>(() => !!this.imageMapConfig());

  /** Image URL from the custom config. */
  readonly customImageUrl = computed<string | null>(() => this.imageMapConfig()?.imageUrl ?? null);

  /**
   * Active regions from custom config — only those whose mappedOption is in
   * the field's options list. Stale regions from removed options are excluded.
   */
  readonly activeRegions = computed<ImageMapRegion[]>(() => {
    const cfg = this.imageMapConfig();
    if (!cfg?.regions) return [];
    const opts = new Set(this.options().map(o => o.toLowerCase()));
    return cfg.regions.filter(r => r.mappedOption && opts.has(r.mappedOption.toLowerCase()));
  });

  /** The currently hovered region in custom image map mode. */
  readonly hoveredRegion = signal<ImageMapRegion | null>(null);

  readonly imageLoading = signal<boolean>(false);

  constructor() {

    super();
    effect(() => {

      if (this.imageMapConfig()) {
        this.imageLoading.set(true);
      }
    });
  }

  onImageLoaded(): void {

    this.imageLoading.set(false);
  }

  // ── Image URL (default mode) ──────────────────────────────────────

  /**
   * Resolve the body image URL from field config or fall back to the inlined
   * base64 data URI so the bundle remains fully self-contained.
   */
  bodyImageUrl(): string {

    const f = this.field();
    return f?.attributes?.get?.('bodyImage') ?? BODY_FRONT_PNG;
  }

  // ── Option routing ────────────────────────────────────────────────

  /** Options not covered by any hotspot or region — shown as chips below. */
  fallbackOptions(): string[] {

    if (this.isCustomMode()) {
      const mappedLower = new Set(this.activeRegions().map(r => r.mappedOption.toLowerCase()));
      return this.options().filter(opt => !mappedLower.has(opt.toLowerCase()));
    }
    const hotspotNamesLower = this.hotspots.map(h => h.name.toLowerCase());
    return this.options().filter(
      opt => !hotspotNamesLower.includes(opt.toLowerCase()),
    );
  }

  /** Whether a hotspot name is present in options() (default mode only). */
  isPartInteractive(partName: string): boolean {

    const lower = partName.toLowerCase();
    return this.options().some(opt => opt.toLowerCase() === lower);
  }

  // ── Hotspot position helpers (for tooltip in default mode) ────────

  getHotspotTop(name: string): number {

    const spot = this.hotspots.find(h => h.name === name);
    return spot ? spot.top : 0;
  }

  getHotspotLeft(name: string): number {

    const spot = this.hotspots.find(h => h.name === name);
    return spot ? spot.left : 0;
  }

  // ── Interaction handlers (default mode) ──────────────────────────

  onPartClick(partName: string): void {

    if (this.isReadOnly()) return;
    const canonical = this.resolveCanonical(partName);
    if (canonical === null) return;
    this.onToggle(canonical);
  }

  onMouseEnter(partName: string): void {

    this.hoveredPart.set(partName);
  }

  onMouseLeave(): void {

    this.hoveredPart.set(null);
  }

  // ── Interaction handlers (custom image map mode) ──────────────────

  onRegionClick(region: ImageMapRegion): void {

    if (this.isReadOnly()) return;
    const canonical = this.resolveCanonical(region.mappedOption);
    if (canonical === null) return;
    this.onToggle(canonical);
  }

  onRegionMouseEnter(region: ImageMapRegion): void {

    this.hoveredRegion.set(region);
  }

  onRegionMouseLeave(): void {

    this.hoveredRegion.set(null);
  }
}
