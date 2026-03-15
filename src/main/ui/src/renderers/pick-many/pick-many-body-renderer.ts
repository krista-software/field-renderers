import { Component, ViewEncapsulation, signal } from '@angular/core';
import { BaseRenderer } from '../base-renderer';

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
          <!-- ── Head ─────────────────────────────────────────────────── -->
          <ellipse
            cx="100" cy="38" rx="26" ry="32"
            [class]="getPartClass('Head')"
            [attr.data-part]="'Head'"
            (click)="onPartClick('Head')"
            (mouseenter)="onMouseEnter('Head', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Head' + (isSelected('Head') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Head') ? 0 : -1"
            (keydown.enter)="onPartClick('Head')"
            (keydown.space)="onPartClick('Head')"
          />

          <!-- ── Neck ─────────────────────────────────────────────────── -->
          <rect
            x="89" y="68" width="22" height="18" rx="4"
            [class]="getPartClass('Neck')"
            [attr.data-part]="'Neck'"
            (click)="onPartClick('Neck')"
            (mouseenter)="onMouseEnter('Neck', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Neck' + (isSelected('Neck') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Neck') ? 0 : -1"
            (keydown.enter)="onPartClick('Neck')"
            (keydown.space)="onPartClick('Neck')"
          />

          <!-- ── Left Shoulder (viewer's right, anatomical left) ───────── -->
          <ellipse
            cx="67" cy="90" rx="18" ry="13"
            [class]="getPartClass('Left Shoulder')"
            [attr.data-part]="'Left Shoulder'"
            (click)="onPartClick('Left Shoulder')"
            (mouseenter)="onMouseEnter('Left Shoulder', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Left Shoulder' + (isSelected('Left Shoulder') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Left Shoulder') ? 0 : -1"
            (keydown.enter)="onPartClick('Left Shoulder')"
            (keydown.space)="onPartClick('Left Shoulder')"
          />

          <!-- ── Right Shoulder ──────────────────────────────────────── -->
          <ellipse
            cx="133" cy="90" rx="18" ry="13"
            [class]="getPartClass('Right Shoulder')"
            [attr.data-part]="'Right Shoulder'"
            (click)="onPartClick('Right Shoulder')"
            (mouseenter)="onMouseEnter('Right Shoulder', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Right Shoulder' + (isSelected('Right Shoulder') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Right Shoulder') ? 0 : -1"
            (keydown.enter)="onPartClick('Right Shoulder')"
            (keydown.space)="onPartClick('Right Shoulder')"
          />

          <!-- ── Chest ────────────────────────────────────────────────── -->
          <rect
            x="80" y="86" width="40" height="40" rx="4"
            [class]="getPartClass('Chest')"
            [attr.data-part]="'Chest'"
            (click)="onPartClick('Chest')"
            (mouseenter)="onMouseEnter('Chest', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Chest' + (isSelected('Chest') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Chest') ? 0 : -1"
            (keydown.enter)="onPartClick('Chest')"
            (keydown.space)="onPartClick('Chest')"
          />

          <!-- ── Abdomen ──────────────────────────────────────────────── -->
          <rect
            x="80" y="128" width="40" height="38" rx="4"
            [class]="getPartClass('Abdomen')"
            [attr.data-part]="'Abdomen'"
            (click)="onPartClick('Abdomen')"
            (mouseenter)="onMouseEnter('Abdomen', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Abdomen' + (isSelected('Abdomen') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Abdomen') ? 0 : -1"
            (keydown.enter)="onPartClick('Abdomen')"
            (keydown.space)="onPartClick('Abdomen')"
          />

          <!-- ── Upper Back (overlay badge on torso — back indicator) ── -->
          <!--
            Upper/Lower Back regions are anatomically posterior. We represent
            them as semi-transparent overlay badges on the torso so users can
            distinguish front from back without a dual-view layout.
          -->
          <rect
            x="82" y="89" width="36" height="17" rx="3"
            [class]="getPartClass('Upper Back')"
            [attr.data-part]="'Upper Back'"
            (click)="onPartClick('Upper Back')"
            (mouseenter)="onMouseEnter('Upper Back', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Upper Back' + (isSelected('Upper Back') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Upper Back') ? 0 : -1"
            (keydown.enter)="onPartClick('Upper Back')"
            (keydown.space)="onPartClick('Upper Back')"
            stroke-dasharray="4 2"
          />

          <!-- ── Lower Back ─────────────────────────────────────────── -->
          <rect
            x="82" y="131" width="36" height="17" rx="3"
            [class]="getPartClass('Lower Back')"
            [attr.data-part]="'Lower Back'"
            (click)="onPartClick('Lower Back')"
            (mouseenter)="onMouseEnter('Lower Back', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Lower Back' + (isSelected('Lower Back') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Lower Back') ? 0 : -1"
            (keydown.enter)="onPartClick('Lower Back')"
            (keydown.space)="onPartClick('Lower Back')"
            stroke-dasharray="4 2"
          />

          <!-- ── Left Upper Arm ──────────────────────────────────────── -->
          <rect
            x="45" y="98" width="18" height="44" rx="9"
            [class]="getPartClass('Left Upper Arm')"
            [attr.data-part]="'Left Upper Arm'"
            (click)="onPartClick('Left Upper Arm')"
            (mouseenter)="onMouseEnter('Left Upper Arm', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Left Upper Arm' + (isSelected('Left Upper Arm') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Left Upper Arm') ? 0 : -1"
            (keydown.enter)="onPartClick('Left Upper Arm')"
            (keydown.space)="onPartClick('Left Upper Arm')"
          />

          <!-- ── Right Upper Arm ─────────────────────────────────────── -->
          <rect
            x="137" y="98" width="18" height="44" rx="9"
            [class]="getPartClass('Right Upper Arm')"
            [attr.data-part]="'Right Upper Arm'"
            (click)="onPartClick('Right Upper Arm')"
            (mouseenter)="onMouseEnter('Right Upper Arm', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Right Upper Arm' + (isSelected('Right Upper Arm') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Right Upper Arm') ? 0 : -1"
            (keydown.enter)="onPartClick('Right Upper Arm')"
            (keydown.space)="onPartClick('Right Upper Arm')"
          />

          <!-- ── Left Lower Arm ──────────────────────────────────────── -->
          <rect
            x="46" y="146" width="16" height="42" rx="8"
            [class]="getPartClass('Left Lower Arm')"
            [attr.data-part]="'Left Lower Arm'"
            (click)="onPartClick('Left Lower Arm')"
            (mouseenter)="onMouseEnter('Left Lower Arm', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Left Lower Arm' + (isSelected('Left Lower Arm') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Left Lower Arm') ? 0 : -1"
            (keydown.enter)="onPartClick('Left Lower Arm')"
            (keydown.space)="onPartClick('Left Lower Arm')"
          />

          <!-- ── Right Lower Arm ─────────────────────────────────────── -->
          <rect
            x="138" y="146" width="16" height="42" rx="8"
            [class]="getPartClass('Right Lower Arm')"
            [attr.data-part]="'Right Lower Arm'"
            (click)="onPartClick('Right Lower Arm')"
            (mouseenter)="onMouseEnter('Right Lower Arm', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Right Lower Arm' + (isSelected('Right Lower Arm') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Right Lower Arm') ? 0 : -1"
            (keydown.enter)="onPartClick('Right Lower Arm')"
            (keydown.space)="onPartClick('Right Lower Arm')"
          />

          <!-- ── Left Hand ───────────────────────────────────────────── -->
          <ellipse
            cx="54" cy="200" rx="10" ry="12"
            [class]="getPartClass('Left Hand')"
            [attr.data-part]="'Left Hand'"
            (click)="onPartClick('Left Hand')"
            (mouseenter)="onMouseEnter('Left Hand', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Left Hand' + (isSelected('Left Hand') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Left Hand') ? 0 : -1"
            (keydown.enter)="onPartClick('Left Hand')"
            (keydown.space)="onPartClick('Left Hand')"
          />

          <!-- ── Right Hand ──────────────────────────────────────────── -->
          <ellipse
            cx="146" cy="200" rx="10" ry="12"
            [class]="getPartClass('Right Hand')"
            [attr.data-part]="'Right Hand'"
            (click)="onPartClick('Right Hand')"
            (mouseenter)="onMouseEnter('Right Hand', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Right Hand' + (isSelected('Right Hand') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Right Hand') ? 0 : -1"
            (keydown.enter)="onPartClick('Right Hand')"
            (keydown.space)="onPartClick('Right Hand')"
          />

          <!-- ── Hip / Pelvis connector ─────────────────────────────── -->
          <rect
            x="82" y="166" width="36" height="20" rx="4"
            class="body-part non-interactive"
            fill="#f0f0f0"
            stroke="#d0d5dd"
            stroke-width="1.5"
          />

          <!-- ── Left Upper Leg ──────────────────────────────────────── -->
          <rect
            x="81" y="188" width="22" height="60" rx="11"
            [class]="getPartClass('Left Upper Leg')"
            [attr.data-part]="'Left Upper Leg'"
            (click)="onPartClick('Left Upper Leg')"
            (mouseenter)="onMouseEnter('Left Upper Leg', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Left Upper Leg' + (isSelected('Left Upper Leg') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Left Upper Leg') ? 0 : -1"
            (keydown.enter)="onPartClick('Left Upper Leg')"
            (keydown.space)="onPartClick('Left Upper Leg')"
          />

          <!-- ── Right Upper Leg ─────────────────────────────────────── -->
          <rect
            x="97" y="188" width="22" height="60" rx="11"
            [class]="getPartClass('Right Upper Leg')"
            [attr.data-part]="'Right Upper Leg'"
            (click)="onPartClick('Right Upper Leg')"
            (mouseenter)="onMouseEnter('Right Upper Leg', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Right Upper Leg' + (isSelected('Right Upper Leg') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Right Upper Leg') ? 0 : -1"
            (keydown.enter)="onPartClick('Right Upper Leg')"
            (keydown.space)="onPartClick('Right Upper Leg')"
          />

          <!-- ── Left Lower Leg ──────────────────────────────────────── -->
          <rect
            x="82" y="252" width="20" height="58" rx="10"
            [class]="getPartClass('Left Lower Leg')"
            [attr.data-part]="'Left Lower Leg'"
            (click)="onPartClick('Left Lower Leg')"
            (mouseenter)="onMouseEnter('Left Lower Leg', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Left Lower Leg' + (isSelected('Left Lower Leg') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Left Lower Leg') ? 0 : -1"
            (keydown.enter)="onPartClick('Left Lower Leg')"
            (keydown.space)="onPartClick('Left Lower Leg')"
          />

          <!-- ── Right Lower Leg ─────────────────────────────────────── -->
          <rect
            x="98" y="252" width="20" height="58" rx="10"
            [class]="getPartClass('Right Lower Leg')"
            [attr.data-part]="'Right Lower Leg'"
            (click)="onPartClick('Right Lower Leg')"
            (mouseenter)="onMouseEnter('Right Lower Leg', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Right Lower Leg' + (isSelected('Right Lower Leg') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Right Lower Leg') ? 0 : -1"
            (keydown.enter)="onPartClick('Right Lower Leg')"
            (keydown.space)="onPartClick('Right Lower Leg')"
          />

          <!-- ── Left Foot ───────────────────────────────────────────── -->
          <ellipse
            cx="92" cy="318" rx="14" ry="10"
            [class]="getPartClass('Left Foot')"
            [attr.data-part]="'Left Foot'"
            (click)="onPartClick('Left Foot')"
            (mouseenter)="onMouseEnter('Left Foot', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Left Foot' + (isSelected('Left Foot') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Left Foot') ? 0 : -1"
            (keydown.enter)="onPartClick('Left Foot')"
            (keydown.space)="onPartClick('Left Foot')"
          />

          <!-- ── Right Foot ──────────────────────────────────────────── -->
          <ellipse
            cx="108" cy="318" rx="14" ry="10"
            [class]="getPartClass('Right Foot')"
            [attr.data-part]="'Right Foot'"
            (click)="onPartClick('Right Foot')"
            (mouseenter)="onMouseEnter('Right Foot', $event)"
            (mouseleave)="onMouseLeave()"
            [attr.aria-label]="'Right Foot' + (isSelected('Right Foot') ? ' — selected' : '')"
            role="button"
            [attr.tabindex]="isPartInteractive('Right Foot') ? 0 : -1"
            (keydown.enter)="onPartClick('Right Foot')"
            (keydown.space)="onPartClick('Right Foot')"
          />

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

      /* ── Fallback chips ──────────────────────────────────────────────── */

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
        border-color: #1e88e5;
        background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
        color: #1e40af;
        font-weight: 600;
        box-shadow: 0 2px 8px rgba(30, 136, 229, 0.2);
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
        background: #f0f7ff;
        border: 1px solid #bfdbfe;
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
        color: #1e88e5;
        flex-shrink: 0;
      }

      .summary-count {
        font-size: 11px;
        font-weight: 700;
        color: #1565c0;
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
        background: #1e88e5;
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
  ],
})
export class PickManyBodyRendererComponent extends BaseRenderer<string[]> {

  /**
   * Canonical list of body part names that have SVG regions in the template.
   * Used to route options not covered by the SVG to the fallback chip list.
   */
  readonly svgPartNames: string[] = [
    'Head',
    'Neck',
    'Left Shoulder',
    'Right Shoulder',
    'Chest',
    'Abdomen',
    'Upper Back',
    'Lower Back',
    'Left Upper Arm',
    'Right Upper Arm',
    'Left Lower Arm',
    'Right Lower Arm',
    'Left Hand',
    'Right Hand',
    'Left Upper Leg',
    'Right Upper Leg',
    'Left Lower Leg',
    'Right Lower Leg',
    'Left Foot',
    'Right Foot',
  ];

  /** The body part name currently under the pointer (for tooltip display). */
  readonly hoveredPart = signal<string | null>(null);

  /** Tooltip position relative to the :host element. */
  readonly tooltipX = signal(0);
  readonly tooltipY = signal(0);

  constructor() {

    super([]);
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

  // ── Selection helpers ──────────────────────────────────────────────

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

  // ── Interaction handlers ───────────────────────────────────────────

  onPartClick(partName: string): void {

    // Resolve the canonical casing from options() so the emitted value
    // always matches the option string exactly as the host provided it.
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
   * Resolves the canonical option string (as provided by the host) that
   * case-insensitively matches partName. Returns null if not found in options.
   */
  private resolveCanonical(partName: string): string | null {

    const lower = partName.toLowerCase();
    return this.options().find(opt => opt.toLowerCase() === lower) ?? null;
  }

  /**
   * Converts a body part name to a URL-safe slug for SVG href usage.
   * e.g. "Left Upper Arm" → "left-upper-arm"
   */
  slugify(name: string): string {

    return name.toLowerCase().replace(/\s+/g, '-');
  }
}
