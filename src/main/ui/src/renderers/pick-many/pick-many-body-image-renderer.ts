import { Component, ViewEncapsulation, signal } from '@angular/core';
import { PickManyBaseRenderer } from './pick-many-base';
import { BODY_FRONT_PNG } from './body-image-assets';
import {
  FALLBACK_CHIPS_CSS,
  SUMMARY_PANEL_CSS,
  TOOLTIP_CSS,
  HOTSPOT_CSS,
  REDUCED_MOTION_HOTSPOT_CSS,
} from './shared-styles';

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

      <!-- ── Body image with hotspot overlay ────────────────────────── -->
      <div class="body-container">
        <img
          [src]="bodyImageUrl()"
          alt="Human body diagram"
          class="body-image"
          draggable="false"
        >

        <!-- ── Hotspot dots ───────────────────────────────────────── -->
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

        <!-- ── Tooltip ──────────────────────────────────────────── -->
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

      <!-- ── Fallback chip list for options not covered by hotspots ── -->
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

      <!-- ── Selected parts summary chips ───────────────────────────── -->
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

      .body-renderer {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        padding: 12px 8px 16px;
      }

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
        pointer-events: none;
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

  /** The body part name currently hovered (for tooltip display). */
  readonly hoveredPart = signal<string | null>(null);

  constructor() {

    super();
  }

  // ── Image URL ─────────────────────────────────────────────────────

  /**
   * Resolve the body image URL from field config or fall back to the inlined
   * base64 data URI so the bundle remains fully self-contained.
   */
  bodyImageUrl(): string {

    const f = this.field();
    return f?.['attrs']?.bodyImage ?? BODY_FRONT_PNG;
  }

  // ── Option routing ────────────────────────────────────────────────

  /** Options not covered by any hotspot — shown as chips below. */
  fallbackOptions(): string[] {

    const hotspotNamesLower = this.hotspots.map(h => h.name.toLowerCase());
    return this.options().filter(
      opt => !hotspotNamesLower.includes(opt.toLowerCase()),
    );
  }

  /** Whether a hotspot name is present in options(). */
  isPartInteractive(partName: string): boolean {

    const lower = partName.toLowerCase();
    return this.options().some(opt => opt.toLowerCase() === lower);
  }

  // ── Hotspot position helpers (for tooltip) ────────────────────────

  getHotspotTop(name: string): number {

    const spot = this.hotspots.find(h => h.name === name);
    return spot ? spot.top : 0;
  }

  getHotspotLeft(name: string): number {

    const spot = this.hotspots.find(h => h.name === name);
    return spot ? spot.left : 0;
  }

  // ── Interaction handlers ──────────────────────────────────────────

  onPartClick(partName: string): void {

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
}
