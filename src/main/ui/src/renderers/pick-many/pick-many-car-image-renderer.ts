import { Component, ViewEncapsulation, signal, computed } from '@angular/core';
import { BaseRenderer } from '../base-renderer';
import {
  CAR_FRONT_SVG,
  CAR_REAR_SVG,
  CAR_LEFT_SVG,
  CAR_RIGHT_SVG,
  CAR_TOP_SVG,
} from './car-image-assets';

/**
 * Position of a hotspot dot overlaid on a car view image.
 * `top` and `left` are percentages relative to the image container.
 * The dot is centered on that position via CSS transform.
 */
interface HotspotPosition {

  name: string;
  top: number;
  left: number;
}

/**
 * A single car view (Front, Rear, Left Side, Right Side, Top) with its
 * associated hotspot positions.
 */
interface CarView {

  id: string;
  label: string;
  imageUrl: string;
  hotspots: HotspotPosition[];
}

/**
 * All five car views with hotspot positions expressed as percentages of the
 * image container dimensions.  Left/Right labels follow vehicle convention
 * (driver's perspective), not viewer's perspective.
 */
const CAR_VIEWS: CarView[] = [
  {
    id: 'front',
    label: 'Front',
    imageUrl: CAR_FRONT_SVG,
    hotspots: [
      { name: 'Front Bumper',       top: 78, left: 50 },
      { name: 'Hood',               top: 45, left: 50 },
      { name: 'Windshield',         top: 25, left: 50 },
      { name: 'Left Headlight',     top: 65, left: 25 },
      { name: 'Right Headlight',    top: 65, left: 75 },
      { name: 'Grille',             top: 68, left: 50 },
      { name: 'Left Front Fender',  top: 55, left: 18 },
      { name: 'Right Front Fender', top: 55, left: 82 },
    ],
  },
  {
    id: 'rear',
    label: 'Rear',
    imageUrl: CAR_REAR_SVG,
    hotspots: [
      { name: 'Rear Bumper',        top: 78, left: 50 },
      { name: 'Trunk',              top: 42, left: 50 },
      { name: 'Rear Windshield',    top: 25, left: 50 },
      { name: 'Left Tail Light',    top: 60, left: 22 },
      { name: 'Right Tail Light',   top: 60, left: 78 },
      { name: 'Rear License Plate', top: 72, left: 50 },
    ],
  },
  {
    id: 'left',
    label: 'Left Side',
    imageUrl: CAR_LEFT_SVG,
    hotspots: [
      { name: 'Left Front Door',    top: 45, left: 35 },
      { name: 'Left Rear Door',     top: 45, left: 58 },
      { name: 'Left Side Mirror',   top: 32, left: 22 },
      { name: 'Left Front Wheel',   top: 75, left: 22 },
      { name: 'Left Rear Wheel',    top: 75, left: 72 },
      { name: 'Left Rocker Panel',  top: 68, left: 48 },
      { name: 'Left Quarter Panel', top: 50, left: 80 },
    ],
  },
  {
    id: 'right',
    label: 'Right Side',
    imageUrl: CAR_RIGHT_SVG,
    hotspots: [
      { name: 'Right Front Door',    top: 45, left: 65 },
      { name: 'Right Rear Door',     top: 45, left: 42 },
      { name: 'Right Side Mirror',   top: 32, left: 78 },
      { name: 'Right Front Wheel',   top: 75, left: 78 },
      { name: 'Right Rear Wheel',    top: 75, left: 28 },
      { name: 'Right Rocker Panel',  top: 68, left: 52 },
      { name: 'Right Quarter Panel', top: 50, left: 20 },
    ],
  },
  {
    id: 'top',
    label: 'Top',
    imageUrl: CAR_TOP_SVG,
    hotspots: [
      { name: 'Roof',    top: 50, left: 50 },
      { name: 'Sunroof', top: 45, left: 50 },
    ],
  },
];

/**
 * PickManyCarImageRenderer — renders a multi-select field as an interactive
 * car damage selector with five orthographic views (Front, Rear, Left Side,
 * Right Side, Top) displayed in a two-column grid.
 *
 * Registered as <app-pick-many-car-image-renderer> custom element.
 *
 * Each view image has clickable hotspot dots overlaid directly on each
 * damage zone.  Options without a mapped hotspot fall back to a chip list
 * below the grid.
 *
 * Image URLs can be customised per-view via `attrs.carImages` (object keyed
 * by view id) in the field config; otherwise the defaults from CAR_VIEWS are
 * used — these are inlined base64 data URIs so the bundle is self-contained.
 */
@Component({
  selector: 'app-pick-many-car-image-renderer',
  standalone: true,
  imports: [],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="car-renderer" [class.readonly]="isReadOnly()">

      <!-- ── Tab bar ──────────────────────────────────────────────────── -->
      <div class="tab-bar" role="tablist">
        @for (view of carViews; track view.id) {
          <button
            class="tab"
            [class.active]="activeViewId() === view.id"
            (click)="activeViewId.set(view.id)"
            role="tab"
            [attr.aria-selected]="activeViewId() === view.id"
            type="button"
          >
            {{ view.label }}
            @if (getViewSelectedCount(view) > 0) {
              <span class="tab-badge">{{ getViewSelectedCount(view) }}</span>
            }
          </button>
        }
      </div>

      <!-- ── Active view panel ────────────────────────────────────────── -->
      @if (activeView(); as view) {
        <div class="view-panel">
          <div class="view-container">
            <img
              [src]="resolveImageUrl(view)"
              alt="{{ view.label }} view"
              class="car-image"
              draggable="false"
            >

            <!-- ── Hotspot dots ──────────────────────────────────── -->
            @for (spot of view.hotspots; track spot.name) {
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

            <!-- ── Tooltip ─────────────────────────────────────── -->
            @if (hoveredPart() && isHotspotInView(hoveredPart()!, view)) {
              <div
                class="tooltip"
                [style.top.%]="getHotspotTop(hoveredPart()!, view)"
                [style.left.%]="getHotspotLeft(hoveredPart()!, view)"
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
        </div>
      }

      <!-- ── Fallback chip list for options not covered by any view ─────── -->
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

      <!-- ── Selected parts summary chips ──────────────────────────────── -->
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

      .car-renderer {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        padding: 12px 8px 16px;
      }

      /* ── Tab bar ─────────────────────────────────────────────────────── */

      .tab-bar {
        display: flex;
        gap: 4px;
        width: 100%;
        background: #f1f5f9;
        border-radius: 10px;
        padding: 4px;
      }

      .tab {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 12px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: #64748b;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
        white-space: nowrap;
      }

      .tab:hover {
        color: #334155;
        background: rgba(255, 255, 255, 0.5);
      }

      .tab.active {
        background: #ffffff;
        color: #0f172a;
        box-shadow:
          0 1px 3px rgba(0, 0, 0, 0.1),
          0 1px 2px rgba(0, 0, 0, 0.06);
      }

      .tab-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 9px;
        background: #e53935;
        color: white;
        font-size: 10px;
        font-weight: 700;
        line-height: 1;
      }

      .tab.active .tab-badge {
        background: #c62828;
      }

      /* ── View panel ─────────────────────────────────────────────────── */

      .view-panel {
        width: 100%;
        max-width: 520px;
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

      .car-image {
        width: 100%;
        height: auto;
        display: block;
        pointer-events: none;
        border-radius: 8px;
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
export class PickManyCarImageRendererComponent extends BaseRenderer<string[]> {

  /** All car view definitions including their hotspot positions. */
  readonly carViews = CAR_VIEWS;

  /** The currently active tab view id. */
  readonly activeViewId = signal<string>('front');

  /** The currently active CarView object, derived from activeViewId. */
  readonly activeView = computed(() => CAR_VIEWS.find(v => v.id === this.activeViewId()) ?? CAR_VIEWS[0]);

  /** The car part name currently hovered (for tooltip display). */
  readonly hoveredPart = signal<string | null>(null);

  constructor() {

    super([]);
  }

  // ── Tab helpers ──────────────────────────────────────────────────

  /** Count of selected parts that belong to a given view. */
  getViewSelectedCount(view: CarView): number {

    const viewPartNames = new Set(view.hotspots.map(h => h.name.toLowerCase()));
    return this.selectedValue().filter(v => viewPartNames.has(v.toLowerCase())).length;
  }

  // ── Image URL ─────────────────────────────────────────────────────

  /**
   * Resolve the image URL for a given view.  Checks `attrs.carImages[view.id]`
   * in the field config first so callers can supply custom asset URLs; falls
   * back to the inlined base64 data URI stored on the CarView definition.
   */
  resolveImageUrl(view: CarView): string {

    const f = this.field();
    return f?.['attrs']?.carImages?.[view.id] ?? view.imageUrl;
  }

  // ── Option routing ────────────────────────────────────────────────

  /** Options not covered by any view hotspot — shown as chips below the grid. */
  fallbackOptions(): string[] {

    const allHotspotNamesLower = CAR_VIEWS.flatMap(v => v.hotspots).map(h => h.name.toLowerCase());
    return this.options().filter(
      opt => !allHotspotNamesLower.includes(opt.toLowerCase()),
    );
  }

  /** Whether a hotspot name is present in options(). */
  isPartInteractive(partName: string): boolean {

    const lower = partName.toLowerCase();
    return this.options().some(opt => opt.toLowerCase() === lower);
  }

  // ── Hotspot view membership helpers (for tooltip scoping) ─────────

  /** Returns true when the named hotspot belongs to the given view. */
  isHotspotInView(name: string, view: CarView): boolean {

    const lower = name.toLowerCase();
    return view.hotspots.some(h => h.name.toLowerCase() === lower);
  }

  // ── Hotspot position helpers (for tooltip placement) ──────────────

  getHotspotTop(name: string, view: CarView): number {

    const spot = view.hotspots.find(h => h.name.toLowerCase() === name.toLowerCase());
    return spot ? spot.top : 0;
  }

  getHotspotLeft(name: string, view: CarView): number {

    const spot = view.hotspots.find(h => h.name.toLowerCase() === name.toLowerCase());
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
