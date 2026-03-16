import { Component, ViewEncapsulation, signal } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import { BODY_FRONT_PNG } from './body-image-assets';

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

      /* ── Hotspot dot buttons ────────────────────────────────────────── */

      .hotspot {
        position: absolute;
        width: 18px;
        height: 18px;
        transform: translate(-50%, -50%);
        border: 2px solid rgba(229, 57, 53, 0.7);
        border-radius: 50%;
        background: rgba(229, 57, 53, 0.3);
        cursor: pointer;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          background 0.2s ease,
          border-color 0.2s ease,
          box-shadow 0.2s ease,
          width 0.2s ease,
          height 0.2s ease,
          transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        outline: none;
        z-index: 2;
      }

      /* Pulsing ring to draw attention */
      .hotspot::before {
        content: '';
        position: absolute;
        inset: -3px;
        border-radius: 50%;
        border: 1.5px solid rgba(229, 57, 53, 0.35);
        animation: idle-pulse 2s ease-in-out infinite;
      }

      @keyframes idle-pulse {
        0%, 100% { transform: scale(1); opacity: 0.6; }
        50%      { transform: scale(1.3); opacity: 0; }
      }

      /* ── Hover ──────────────────────────────────────────────────────── */

      .hotspot:hover {
        width: 26px;
        height: 26px;
        background: rgba(229, 57, 53, 0.45);
        border-color: rgba(220, 50, 50, 0.9);
        box-shadow:
          0 0 0 3px rgba(229, 57, 53, 0.15),
          0 3px 12px rgba(229, 57, 53, 0.3);
        z-index: 5;
      }

      .hotspot:hover::before {
        animation: none;
        opacity: 0;
      }

      /* Focus ring */
      .hotspot:focus-visible {
        box-shadow:
          0 0 0 2px white,
          0 0 0 4px #e53935;
      }

      /* ── Selected ───────────────────────────────────────────────────── */

      .hotspot.selected {
        width: 24px;
        height: 24px;
        background: rgba(229, 57, 53, 0.75);
        border-color: #c62828;
        box-shadow:
          0 0 0 3px rgba(229, 57, 53, 0.2),
          0 3px 10px rgba(198, 40, 40, 0.4);
        animation: hotspot-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .hotspot.selected::before {
        border-color: rgba(255, 255, 255, 0.5);
        animation: ripple 1.8s ease-out infinite;
      }

      .hotspot.selected:hover {
        width: 28px;
        height: 28px;
        background: rgba(229, 57, 53, 0.85);
        border-color: #b71c1c;
        box-shadow:
          0 0 0 4px rgba(229, 57, 53, 0.15),
          0 5px 16px rgba(198, 40, 40, 0.5);
      }

      .hotspot-check {
        width: 12px;
        height: 12px;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
      }

      /* ── Disabled (max reached) ─────────────────────────────────────── */

      .hotspot.disabled {
        opacity: 0.3;
        cursor: not-allowed;
        pointer-events: none;
      }

      .hotspot.disabled::before {
        animation: none;
      }

      /* ── Animations ─────────────────────────────────────────────────── */

      @keyframes hotspot-pop {
        0%   { transform: translate(-50%, -50%) scale(1); }
        40%  { transform: translate(-50%, -50%) scale(1.3); }
        70%  { transform: translate(-50%, -50%) scale(0.95); }
        100% { transform: translate(-50%, -50%) scale(1); }
      }

      @keyframes ripple {
        0%   { transform: scale(1); opacity: 1; }
        100% { transform: scale(1.8); opacity: 0; }
      }

      /* ── Tooltip ────────────────────────────────────────────────────── */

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
        transform: translateX(-50%) translateY(calc(-100% - 22px));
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
        from { opacity: 0; transform: translateX(-50%) translateY(calc(-100% - 16px)); }
        to   { opacity: 1; transform: translateX(-50%) translateY(calc(-100% - 22px)); }
      }

      /* ── Fallback chips ─────────────────────────────────────────────── */

      .fallback-section {
        width: 100%;
        max-width: 360px;
      }

      .fallback-label {
        font-size: 11px;
        font-weight: 600;
        color: #94a3b8;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 8px;
        padding: 0 2px;
      }

      .fallback-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .chip {
        display: inline-flex;
        align-items: center;
        padding: 6px 14px;
        border-radius: 50px;
        border: 2px solid #e2e8f0;
        background: #f8fafc;
        color: #475569;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.18s ease;
        white-space: nowrap;
      }

      .chip:hover {
        border-color: #93c5fd;
        background: #eff6ff;
        color: #1d4ed8;
      }

      .chip.selected {
        border-color: #e53935;
        background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%);
        color: #b71c1c;
        font-weight: 600;
        box-shadow: 0 2px 8px rgba(229, 57, 53, 0.2);
      }

      .chip.disabled {
        opacity: 0.4;
        cursor: not-allowed;
        pointer-events: none;
      }

      /* ── Selected summary panel ─────────────────────────────────────── */

      .selected-summary {
        width: 100%;
        max-width: 360px;
        background: #fff5f5;
        border: 1px solid #ffcdd2;
        border-radius: 10px;
        padding: 10px 12px;
      }

      .summary-header {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 8px;
      }

      .summary-icon {
        width: 14px;
        height: 14px;
        color: #e53935;
        flex-shrink: 0;
      }

      .summary-count {
        font-size: 11px;
        font-weight: 700;
        color: #c62828;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .summary-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .summary-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 8px 4px 10px;
        background: #e53935;
        color: white;
        font-size: 11px;
        font-weight: 600;
        border-radius: 20px;
        animation: chip-in 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      @keyframes chip-in {
        from { transform: scale(0.6); opacity: 0; }
        to   { transform: scale(1); opacity: 1; }
      }

      .summary-chip-remove {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        background: rgba(255, 255, 255, 0.25);
        border: none;
        border-radius: 50%;
        cursor: pointer;
        padding: 0;
        color: white;
        transition: background 0.15s ease;
        flex-shrink: 0;
      }

      .summary-chip-remove:hover {
        background: rgba(255, 255, 255, 0.45);
      }

      .summary-chip-remove svg {
        width: 8px;
        height: 8px;
      }

      /* ── Readonly ───────────────────────────────────────────────────── */

      .readonly .hotspot {
        cursor: default;
        pointer-events: none;
      }

      /* ── Reduced motion ─────────────────────────────────────────────── */

      @media (prefers-reduced-motion: reduce) {

        .hotspot {
          transition-duration: 0.1s;
        }

        .hotspot::before,
        .hotspot.selected,
        .hotspot.selected::before {
          animation: none;
        }

        .tooltip {
          animation: none;
        }

        .summary-chip {
          animation: none;
        }
      }
    `,
  ],
})
export class PickManyBodyImageRendererComponent extends BaseRenderer<string[]> {

  /** All hotspot definitions — filtered by options() in the template. */
  readonly hotspots = BODY_HOTSPOTS;

  /** The body part name currently hovered (for tooltip display). */
  readonly hoveredPart = signal<string | null>(null);

  constructor() {

    super([]);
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

  // ── Selection helpers ─────────────────────────────────────────────

  isSelected(value: string): boolean {

    const lower = value.toLowerCase();
    return this.selectedValue().some(v => v.toLowerCase() === lower);
  }

  isOptionDisabled(option: string): boolean {

    const selected = this.isSelected(option);
    const count = this.selectedValue().length;
    const max = this.maxSelection();
    const min = this.minSelection();

    if (!selected && max !== undefined && count >= max) return true;
    if (selected && min !== undefined && count <= min) return true;

    return false;
  }

  // ── Interaction handlers ──────────────────────────────────────────

  onPartClick(partName: string): void {

    const canonical = this.resolveCanonical(partName);
    if (canonical === null) return;

    this.onToggle(canonical);
  }

  onToggle(value: string): void {

    if (this.isReadOnly()) return;
    if (this.isOptionDisabled(value) && !this.isSelected(value)) return;

    const current = [...this.selectedValue()];
    const index = current.findIndex(v => v.toLowerCase() === value.toLowerCase());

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

  onMouseEnter(partName: string): void {

    this.hoveredPart.set(partName);
  }

  onMouseLeave(): void {

    this.hoveredPart.set(null);
  }

  // ── Utilities ─────────────────────────────────────────────────────

  private resolveCanonical(partName: string): string | null {

    const lower = partName.toLowerCase();
    return this.options().find(opt => opt.toLowerCase() === lower) ?? null;
  }
}
