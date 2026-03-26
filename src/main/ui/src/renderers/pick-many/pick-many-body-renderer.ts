import { Component, ViewEncapsulation, signal } from '@angular/core';
import { PickManyBaseRenderer } from './pick-many-base';
import { BODY_SVG_PARTS } from './body-svg-parts';
import { FALLBACK_CHIPS_CSS, SUMMARY_PANEL_CSS } from './shared-styles';

/**
 * PickManyBodyRenderer — renders a multi-select field as an interactive
 * human body silhouette SVG (front-facing, medical/professional style).
 *
 * Registered as <pick-many-body-renderer> custom element.
 *
 * Each named body region in the SVG maps to option strings by case-insensitive
 * name match. Regions present in the SVG but absent from options() are rendered
 * non-interactive and visually dimmed. Options without an SVG region fall back
 * to a chip list displayed below the body diagram.
 *
 * Selection behaviour mirrors other pick-many renderers — min/max constraints
 * and readonly mode are fully respected.
 */
@Component({
  selector: 'app-pick-many-body-renderer',
  standalone: true,
  imports: [],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="body-renderer" [class.readonly]="isReadOnly()">

      <!-- ── Tooltip (positioned via inline style set in onMouseEnter) ── -->
      @if (hoveredPart()) {
        <div
          class="tooltip"
          [style.left.px]="tooltipX()"
          [style.top.px]="tooltipY()"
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

      <!-- ── SVG body diagram ──────────────────────────────────────────── -->
      <div class="svg-wrapper">
        <svg
          viewBox="0 0 200 480"
          xmlns="http://www.w3.org/2000/svg"
          class="body-svg"
          aria-label="Human body diagram — click regions to select"
          role="img"
        >
          @for (part of bodyParts; track part.name || $index) {
            @if (part.nonInteractive) {
              @if (part.element === 'ellipse') {
                <ellipse
                  [attr.cx]="part.attrs['cx']"
                  [attr.cy]="part.attrs['cy']"
                  [attr.rx]="part.attrs['rx']"
                  [attr.ry]="part.attrs['ry']"
                  class="body-part non-interactive"
                  fill="#f0f0f0"
                  stroke="#d0d5dd"
                />
              }
              @if (part.element === 'rect') {
                <rect
                  [attr.x]="part.attrs['x']"
                  [attr.y]="part.attrs['y']"
                  [attr.width]="part.attrs['width']"
                  [attr.height]="part.attrs['height']"
                  [attr.rx]="part.attrs['rx']"
                  class="body-part non-interactive"
                  fill="#f0f0f0"
                  stroke="#d0d5dd"
                />
              }
            } @else {
              @if (part.element === 'ellipse') {
                <ellipse
                  [attr.cx]="part.attrs['cx']"
                  [attr.cy]="part.attrs['cy']"
                  [attr.rx]="part.attrs['rx']"
                  [attr.ry]="part.attrs['ry']"
                  [class]="getPartClass(part.name)"
                  [attr.data-part]="part.name"
                  [attr.stroke-dasharray]="part.strokeDasharray ?? null"
                  (click)="onPartClick(part.name)"
                  (mouseenter)="onMouseEnter(part.name, $event)"
                  (mouseleave)="onMouseLeave()"
                  [attr.aria-label]="part.name + (isSelected(part.name) ? ' — selected' : '')"
                  role="button"
                  [attr.tabindex]="isPartInteractive(part.name) ? 0 : -1"
                  (keydown.enter)="onPartClick(part.name)"
                  (keydown.space)="onPartClick(part.name)"
                />
              }
              @if (part.element === 'rect') {
                <rect
                  [attr.x]="part.attrs['x']"
                  [attr.y]="part.attrs['y']"
                  [attr.width]="part.attrs['width']"
                  [attr.height]="part.attrs['height']"
                  [attr.rx]="part.attrs['rx']"
                  [class]="getPartClass(part.name)"
                  [attr.data-part]="part.name"
                  [attr.stroke-dasharray]="part.strokeDasharray ?? null"
                  (click)="onPartClick(part.name)"
                  (mouseenter)="onMouseEnter(part.name, $event)"
                  (mouseleave)="onMouseLeave()"
                  [attr.aria-label]="part.name + (isSelected(part.name) ? ' — selected' : '')"
                  role="button"
                  [attr.tabindex]="isPartInteractive(part.name) ? 0 : -1"
                  (keydown.enter)="onPartClick(part.name)"
                  (keydown.space)="onPartClick(part.name)"
                />
              }
            }
          }

          <!-- ── Selection pulse rings (rendered after parts so they layer on top) -->
          @for (part of selectedValue(); track part) {
            @if (svgPartNames.includes(part)) {
              <use
                [attr.href]="'#part-' + slugify(part)"
                class="pulse-ring"
              />
            }
          }
        </svg>
      </div>

      <!-- ── Fallback chip list for options not covered by SVG regions ── -->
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
        position: relative;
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
        position: relative;
      }

      .svg-wrapper {
        width: 100%;
        max-width: 240px;
        position: relative;
      }

      .body-svg {
        width: 100%;
        height: auto;
        display: block;
        overflow: visible;
      }

      /* ── Body part base styles ───────────────────────────────────────── */

      .body-part {
        fill: #e8edf2;
        stroke: #9aaab8;
        stroke-width: 1.5;
        cursor: pointer;
        transition:
          fill 0.22s cubic-bezier(0.4, 0, 0.2, 1),
          stroke 0.22s cubic-bezier(0.4, 0, 0.2, 1),
          filter 0.22s ease;
        outline: none;
      }

      /* Focus ring for keyboard nav — uses a filter so it works on SVG shapes */
      .body-part:focus-visible {
        filter: drop-shadow(0 0 0 2.5px #ffffff) drop-shadow(0 0 0 4.5px #1976d2);
      }

      /* Parts that are in the SVG but not in options() — dimmed, no pointer */
      .body-part.non-interactive {
        cursor: default;
        fill: #f0f2f5;
        stroke: #c8d0d8;
        stroke-width: 1;
        opacity: 0.55;
        pointer-events: none;
      }

      /* ── Hover state ────────────────────────────────────────────────── */

      .body-part.interactive:hover {
        fill: #cde8f8;
        stroke: #4da8da;
        stroke-width: 2;
        filter: drop-shadow(0 2px 6px rgba(25, 118, 210, 0.18));
      }

      /* ── Selected state ─────────────────────────────────────────────── */

      .body-part.selected {
        fill: #1e88e5;
        stroke: #1565c0;
        stroke-width: 2;
        filter: drop-shadow(0 2px 8px rgba(25, 118, 210, 0.35));
        animation: part-select 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .body-part.selected:hover {
        fill: #1976d2;
        stroke: #0d47a1;
        filter: drop-shadow(0 3px 10px rgba(25, 118, 210, 0.45));
      }

      /* ── Disabled state (max selection reached) ─────────────────────── */

      .body-part.part-disabled {
        cursor: not-allowed;
        opacity: 0.4;
        pointer-events: none;
      }

      /* ── Pulse animation on select ──────────────────────────────────── */

      @keyframes part-select {
        0%   { transform: scale(1); }
        40%  { transform: scale(1.04); }
        70%  { transform: scale(0.98); }
        100% { transform: scale(1); }
      }

      /* transform-origin on SVG elements is relative to the element — set it
         to centre of the bounding box. This is handled via CSS transform-box. */
      .body-part {
        transform-box: fill-box;
        transform-origin: center;
      }

      /* ── Readonly state ─────────────────────────────────────────────── */

      .readonly .body-part.interactive {
        cursor: default;
        pointer-events: none;
      }

      /* ── Tooltip ─────────────────────────────────────────────────────── */

      .tooltip {
        position: absolute;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        background: rgba(15, 23, 42, 0.88);
        color: #f1f5f9;
        font-size: 12px;
        font-weight: 500;
        border-radius: 6px;
        white-space: nowrap;
        pointer-events: none;
        z-index: 100;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
        backdrop-filter: blur(4px);
        animation: tooltip-in 0.14s ease;
        transform: translateX(-50%) translateY(-100%);
        margin-top: -6px;
      }

      .tooltip::after {
        content: '';
        position: absolute;
        bottom: -5px;
        left: 50%;
        transform: translateX(-50%);
        border: 5px solid transparent;
        border-bottom: none;
        border-top-color: rgba(15, 23, 42, 0.88);
      }

      .tooltip-check {
        width: 12px;
        height: 12px;
        color: #4ade80;
        flex-shrink: 0;
      }

      @keyframes tooltip-in {
        from { opacity: 0; transform: translateX(-50%) translateY(calc(-100% + 4px)); }
        to   { opacity: 1; transform: translateX(-50%) translateY(-100%); }
      }

      /* ── Reduced motion overrides ─────────────────────────────────────
         Honour the user's OS-level preference. All animations are stripped;
         transitions remain for state colour changes (perceptually cheap).
      ─────────────────────────────────────────────────────────────────── */
      @media (prefers-reduced-motion: reduce) {

        .body-part {
          transition: fill 0.1s ease, stroke 0.1s ease;
        }

        .body-part.selected {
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
    FALLBACK_CHIPS_CSS,
    SUMMARY_PANEL_CSS,
  ],
})
export class PickManyBodyRendererComponent extends PickManyBaseRenderer {

  /**
   * All body part definitions including the non-interactive hip/pelvis connector.
   */
  readonly bodyParts = BODY_SVG_PARTS;

  /**
   * Canonical list of body part names that have SVG regions in the template.
   * Used to route options not covered by the SVG to the fallback chip list.
   */
  readonly svgPartNames: string[] = BODY_SVG_PARTS
    .filter(p => !p.nonInteractive)
    .map(p => p.name);

  /** The body part name currently under the pointer (for tooltip display). */
  readonly hoveredPart = signal<string | null>(null);

  /** Tooltip position relative to the :host element. */
  readonly tooltipX = signal(0);
  readonly tooltipY = signal(0);

  constructor() {

    super();
  }

  // ── Option routing ─────────────────────────────────────────────────

  /**
   * Returns options that are NOT covered by any SVG region — these are
   * displayed in the fallback chip list below the body diagram.
   */
  fallbackOptions(): string[] {

    const svgNamesLower = this.svgPartNames.map(n => n.toLowerCase());
    return this.options().filter(
      opt => !svgNamesLower.includes(opt.toLowerCase()),
    );
  }

  /**
   * Whether a given SVG part name is present in the options() array.
   * Parts absent from options() are non-interactive.
   */
  isPartInteractive(partName: string): boolean {

    const lower = partName.toLowerCase();
    return this.options().some(opt => opt.toLowerCase() === lower);
  }

  // ── CSS class computation ──────────────────────────────────────────

  /**
   * Returns the CSS class string for an SVG body part element.
   * Drives fill/stroke transitions and cursor behaviour.
   */
  getPartClass(partName: string): string {

    const interactive = this.isPartInteractive(partName);

    if (!interactive) {

      return 'body-part non-interactive';
    }

    const selected = this.isSelected(partName);
    const disabled = !selected && this.isOptionDisabled(partName);

    const classes = ['body-part', 'interactive'];

    if (selected) classes.push('selected');
    if (disabled) classes.push('part-disabled');

    return classes.join(' ');
  }

  // ── Interaction handlers ───────────────────────────────────────────

  onPartClick(partName: string): void {

    const canonical = this.resolveCanonical(partName);
    if (canonical === null) return;

    this.onToggle(canonical);
  }

  onMouseEnter(partName: string, event: MouseEvent): void {

    if (!this.isPartInteractive(partName)) return;

    this.hoveredPart.set(partName);

    // Position the tooltip above the cursor, relative to the :host element.
    const hostEl = (event.currentTarget as Element).closest('svg')?.parentElement?.parentElement;
    if (hostEl) {

      const hostRect = hostEl.getBoundingClientRect();
      this.tooltipX.set(event.clientX - hostRect.left);
      this.tooltipY.set(event.clientY - hostRect.top);
    }
  }

  onMouseLeave(): void {

    this.hoveredPart.set(null);
  }

  // ── Utilities ──────────────────────────────────────────────────────

  /**
   * Converts a body part name to a URL-safe slug for SVG href usage.
   * e.g. "Left Upper Arm" → "left-upper-arm"
   */
  slugify(name: string): string {

    return name.toLowerCase().replace(/\s+/g, '-');
  }
}
