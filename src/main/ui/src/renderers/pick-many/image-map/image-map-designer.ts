import {
  Component,
  ViewEncapsulation,
  ElementRef,
  inject,
  signal,
  computed,
  effect,
  input,
} from '@angular/core';
import { ImageMapConfig, ImageMapRegion } from './image-map-models';
import { ImageUploadHandler } from './image-upload-handler';
import { CanvasInteraction } from './canvas-interaction';
import { RegionManager } from './region-manager';
import {RENDERER_EVENTS} from '@krista/types';

/**
 * CustomImageMapDesigner — build-time component that lets the user:
 *
 * 1. Upload an image from local storage.
 * 2. Draw resizable circles or rectangles on the image.
 * 3. Map each shape to a pickMany option.
 * 4. Save the configuration as an ImageMapConfig.
 *
 * Registered as <custom-image-map-designer> custom element.
 *
 * It is NOT part of the runtime manifest — it is exposed via the
 * `createDesigner()` API method for webmono to mount on demand.
 *
 * This component is a thin orchestrator. The three helper classes
 * own the implementation details:
 *  - ImageUploadHandler  — image upload / processing
 *  - CanvasInteraction   — pointer event state machine
 *  - RegionManager       — region CRUD and option mapping
 */
@Component({
  selector: 'app-custom-image-map-designer',
  standalone: true,
  imports: [],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="designer">

      <!-- ── Step 1: Image Upload ─────────────────────────────────── -->
      @if (!imageData()) {
        <div
          class="upload-zone"
          (click)="fileInput.click()"
          (dragover)="upload.onDragOver($event)"
          (drop)="upload.onDrop($event)"
        >
          <svg class="upload-icon" viewBox="0 0 48 48" fill="none">
            <path d="M24 32V16M24 16L18 22M24 16L30 22" stroke="#A8B1BA" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M8 32V36C8 38.2091 9.79086 40 12 40H36C38.2091 40 40 38.2091 40 36V32"
                  stroke="#A8B1BA" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
          <div class="upload-title">Drop an image here or click to browse</div>
          <div class="upload-hint">PNG, JPG, SVG, WebP — max 4 MB</div>
          <input
            #fileInput
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            style="display: none"
            (change)="upload.onFileSelected($event)"
          >
        </div>
      }

      <!-- ── Step 2: Drawing Canvas ───────────────────────────────── -->
      @if (imageData()) {

        <div class="main-area">
          <!-- Left toolbar (vertical) -->
          <div class="toolbar">
            <button class="tool-btn" [class.active]="activeTool() === 'dot'"
                    (click)="toggleTool('dot')" title="Place Dot (click to place)" type="button">
              <svg viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="3" fill="currentColor"/>
              </svg>
            </button>
            <button class="tool-btn" [class.active]="activeTool() === 'circle'"
                    (click)="toggleTool('circle')" title="Draw Oval (click and drag)" type="button">
              <svg viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="1.8"/>
              </svg>
            </button>
            <button class="tool-btn" [class.active]="activeTool() === 'rectangle'"
                    (click)="toggleTool('rectangle')" title="Draw Rectangle (click and drag)" type="button">
              <svg viewBox="0 0 20 20" fill="none">
                <rect x="3" y="4" width="14" height="12" rx="1.5" stroke="currentColor" stroke-width="1.8"/>
              </svg>
            </button>
            <div class="tool-divider"></div>
            <button
              class="tool-btn danger"
              [class.disabled]="selectedRegionId() === null"
              (click)="regionMgr.deleteSelected()"
              title="Delete selected region (Del)"
              type="button"
            >
              <svg viewBox="0 0 20 20" fill="none">
                <path d="M4 6H16M8 6V3.5H12V6M9 9V15M11 9V15M5 6L6 16.5H14L15 6"
                      stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button
              class="tool-btn"
              (click)="upload.changeImage()"
              title="Change image"
              type="button"
            >
              <svg viewBox="0 0 20 20" fill="none">
                <path d="M3 10C3 6.13 6.13 3 10 3C12.39 3 14.51 4.21 15.77 6.06L14 7H18V3L16.36 4.64C14.79 2.41 12.57 1 10 1C5.03 1 1 5.03 1 10H3Z" fill="currentColor"/>
                <path d="M17 10C17 13.87 13.87 17 10 17C7.61 17 5.49 15.79 4.23 13.94L6 13H2V17L3.64 15.36C5.21 17.59 7.43 19 10 19C14.97 19 19 14.97 19 10H17Z" fill="currentColor"/>
              </svg>
            </button>
          </div>

          <!-- Canvas area -->
          <div class="canvas-area">
            <div
              class="canvas-inner"
              [style.aspect-ratio]="imageAspectRatio()"
              (pointerdown)="onPointerDown($event)"
              (pointermove)="onPointerMove($event)"
              (pointerup)="onPointerUp($event)"
              (pointerleave)="onPointerUp($event)"
            >
              <img
                [src]="imageData()"
                alt="Designer canvas"
                class="canvas-image"
                draggable="false"
              >

              <!-- Existing regions -->
              @for (region of regions(); track region.id) {
                <div
                  class="region"
                  [class.circle]="region.shape === 'circle'"
                  [class.rectangle]="region.shape === 'rectangle'"
                  [class.dot]="region.shape === 'dot'"
                  [class.selected]="selectedRegionId() === region.id"
                  [class.mapped]="!!region.mappedOption"
                  [class.unmapped]="!region.mappedOption"
                  [class.highlighted]="hoveredOption() && region.mappedOption === hoveredOption()"
                  [style.left.%]="region.shape === 'dot' ? region.x : region.x - region.width / 2"
                  [style.top.%]="region.shape === 'dot' ? region.y : region.y - region.height / 2"
                  [style.width.%]="region.shape === 'dot' ? null : region.width"
                  [style.height.%]="region.shape === 'dot' ? null : region.height"
                  [attr.data-region-id]="region.id"
                >
                  <span class="region-tooltip">{{ region.mappedOption || 'Unmapped' }}</span>

                  <!-- Resize handles when selected -->
                  @if (selectedRegionId() === region.id) {
                    @for (handle of canvas.getHandles(region); track handle) {
                      <div
                        class="resize-handle"
                        [class]="'handle-' + handle"
                        [attr.data-handle]="handle"
                      ></div>
                    }
                  }
                </div>
              }

              <!-- Drawing preview (transient shape while dragging) -->
              @if (drawingPreview(); as preview) {
                <div
                  class="region preview"
                  [class.circle]="preview.shape === 'circle'"
                  [class.rectangle]="preview.shape === 'rectangle'"
                  [style.left.%]="preview.x! - preview.width! / 2"
                  [style.top.%]="preview.y! - preview.height! / 2"
                  [style.width.%]="preview.width"
                  [style.height.%]="preview.height"
                ></div>
              }
            </div>
          </div>

          <!-- ── Right side: Option Mapping Panel ──────────────────── -->
          <div class="mapping-panel">
            <div class="mapping-title">Options</div>
            @if (availableOptions().length > 10) {
              <div class="mapping-search">
                <input
                  class="mapping-search-input"
                  type="text"
                  placeholder="Search options..."
                  [value]="searchQuery()"
                  (input)="searchQuery.set($any($event.target).value)"
                />
                @if (searchQuery()) {
                  <button class="mapping-search-clear" (click)="searchQuery.set('')" type="button">
                    <svg viewBox="0 0 10 10" fill="none">
                      <path d="M2 2L8 8M8 2L2 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                  </button>
                }
              </div>
            }
            <div class="mapping-content">
              <div class="mapping-options">
                @for (opt of filteredOptions(); track opt) {
                  @if (selectedRegion(); as region) {
                    <button
                      class="mapping-option"
                      [class.active]="region.mappedOption === opt"
                      [class.taken]="regionMgr.isMappedToOther(opt, region.id)"
                      (click)="regionMgr.mapOptionToRegion(opt)"
                      (mouseenter)="hoveredOption.set(opt)"
                      (mouseleave)="hoveredOption.set(null)"
                      type="button"
                    >
                      {{ opt }}
                      @if (regionMgr.isMappedToOther(opt, region.id)) {
                        <span class="taken-badge">in use</span>
                      }
                    </button>
                  } @else {
                    <button
                      class="mapping-option no-region"
                      [class.mapped-indicator]="isOptionMapped(opt)"
                      (click)="selectRegionByOption(opt)"
                      (mouseenter)="hoveredOption.set(opt)"
                      (mouseleave)="hoveredOption.set(null)"
                      type="button"
                    >
                      {{ opt }}
                      @if (isOptionMapped(opt)) {
                        <span class="mapped-badge">mapped</span>
                      }
                    </button>
                  }
                }
              </div>
            </div>
            @if (selectedRegion(); as region) {
              @if (region.mappedOption) {
                <button
                  class="mapping-clear-btn"
                  (click)="regionMgr.mapOptionToRegion('')"
                  type="button"
                >
                  Clear mapping
                </button>
              }
            }
            <div class="mapping-footer">
              <div class="mapping-status">
                <span class="region-count">{{ regions().length }} region{{ regions().length !== 1 ? 's' : '' }}</span>
                @if (unmappedCount() > 0) {
                  <span class="warning">{{ unmappedCount() }} unmapped</span>
                }
              </div>
              <div class="mapping-actions">
                @if (pendingSave()) {
                  <span class="save-warning">{{ unmappedCount() }} unmapped</span>
                  <button class="action-btn save-confirm" (click)="confirmSave()" type="button">Save anyway</button>
                  <button class="action-btn save-cancel" (click)="pendingSave.set(false)" type="button">Cancel</button>
                } @else {
                  <button class="action-btn save" [class.disabled]="uploading()" (click)="!uploading() && onSaveClick()" type="button">
                    @if (uploading()) { Uploading... } @else { Save and Close }
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
        font-family: "Roboto", Verdana, Arial, serif;
        outline: none;
      }

      .designer {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        height: 100%;
        overflow: hidden;
      }


      .upload-zone {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin: 12px;
        padding: 48px 24px;
        border: 2px dashed #cbd5e1;
        border-radius: 12px;
        background: #F4F6F9;
        cursor: pointer;
        transition: all 0.2s ease;
        height: 100%;
      }

      .upload-zone:hover {
        border-color: #009BF4;
        background: #e3f3fd;
      }

      .upload-zone.drag-over {
        border-color: #009BF4;
        background: #bae0fb;
      }

      .upload-icon {
        width: 48px;
        height: 48px;
      }

      .upload-title {
        font-size: 15px;
        font-weight: 600;
        color: #212B36;
      }

      .upload-hint {
        font-size: 12px;
        color: #A8B1BA;
      }


      .toolbar {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 4px;
        background: #F4F6F9;
        border: 1px solid #E1E1E1;
        border-radius: 6px;
      }

      .tool-divider {
        height: 1px;
        background: #E1E1E1;
        margin: 2px 0;
      }

      .tool-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        color: #455A64;
        cursor: pointer;
        transition: all 0.15s ease;
        padding: 0;
      }

      .tool-btn svg { width: 22px; height: 22px; }

      .tool-btn:hover {
        background: #e3f3fd;
        color: #009BF4;
      }

      .tool-btn.active {
        background: #009BF4;
        color: white;
      }

      .tool-btn.danger:hover {
        background: #fef2f2;
        color: #EC4D4D;
      }

      .tool-btn.disabled {
        opacity: 0.4;
        cursor: not-allowed;
        pointer-events: none;
      }

      .main-area {
        position: relative;
        flex: 1;
        min-height: 0;
        display: flex;
        gap: 16px;
        padding: 16px;
        overflow: hidden;
      }

      .canvas-area {
        flex: 1;
        min-width: 0;
        margin-right: 256px;
        height: 100%;
        display: flex;
        align-items: flex-start;
        justify-content: center;
      }

      .canvas-inner {
        position: relative;
        max-width: 100%;
        max-height: 100%;
        border-radius: 10px;
        overflow: hidden;
        background: #ECECEC;
        border: 1px solid #E1E1E1;
        user-select: none;
        touch-action: none;
        cursor: crosshair;
      }

      .canvas-image {
        width: 100%;
        height: auto;
        max-height: 100%;
        display: block;
        pointer-events: none;
        object-fit: contain;
      }


      .region {
        position: absolute;
        box-sizing: border-box;
        border: 2.5px solid rgba(59, 130, 246, 0.85);
        background: rgba(59, 130, 246, 0.15);
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: auto;
        filter: drop-shadow(0 0 2px rgba(255, 255, 255, 0.9)) drop-shadow(0 0 4px rgba(0, 0, 0, 0.3));
      }

      .region.selected {
        cursor: move;
      }

      .region.circle {
        border-radius: 50%;
      }

      .region.rectangle {
        border-radius: 3px;
      }

      .region.dot {
        border-radius: 50%;
        border: 2px solid #fff;
        background: rgba(229, 57, 53, 0.9);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
        width: 14px !important;
        height: 14px !important;
        transform: translate(-50%, -50%);
        filter: none;
      }

      .region.mapped { border-color: rgba(34, 197, 94, 0.85); background: rgba(34, 197, 94, 0.15); }
      .region.unmapped { border-color: rgba(245, 158, 11, 0.7); background: rgba(245, 158, 11, 0.12); }
      .region.dot.mapped, .region.dot.unmapped { box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4); }
      .region.dot.mapped { background: rgba(34, 197, 94, 0.9); }
      .region.dot.unmapped { background: rgba(245, 158, 11, 0.9); }
      .region.selected { border-color: #3b82f6; background: rgba(59, 130, 246, 0.2); outline: 2px solid rgba(59, 130, 246, 0.4); outline-offset: -1px; z-index: 10; }
      .region.mapped.selected { border-color: rgba(34, 197, 94, 0.9); background: rgba(34, 197, 94, 0.2); outline-color: rgba(34, 197, 94, 0.4); }
      .region.unmapped.selected { border-color: #FFA000; background: rgba(245, 158, 11, 0.2); outline-color: rgba(245, 158, 11, 0.4); }
      .region.dot.selected, .region.dot.mapped.selected { outline: none; }
      .region.dot.selected { background: rgba(229, 57, 53, 0.9); box-shadow: 0 0 0 3px rgba(229, 57, 53, 0.4); }
      .region.dot.mapped.selected { background: rgba(34, 197, 94, 0.9); box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.4); }
      .region.preview { border-style: dashed; border-color: rgba(59, 130, 246, 0.5); background: rgba(59, 130, 246, 0.08); z-index: 20; }
      .region.highlighted { border-color: #009BF4; background: rgba(0, 155, 244, 0.25); z-index: 8; }
      .region.dot.highlighted { background: #009BF4; box-shadow: 0 0 0 4px rgba(0, 155, 244, 0.3); }
      .region.highlighted .region-tooltip { opacity: 1; visibility: visible; }

      .region-tooltip {
        position: absolute;
        left: 50%;
        bottom: 100%;
        transform: translateX(-50%);
        margin-bottom: 6px;
        font-size: 11px;
        font-weight: 600;
        color: #ECECEC;
        background: rgba(15, 23, 42, 0.92);
        padding: 4px 10px;
        border-radius: 6px;
        white-space: nowrap;
        pointer-events: none;
        z-index: 25;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        backdrop-filter: blur(6px);
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.15s ease, visibility 0.15s ease;
        letter-spacing: 0.3px;
      }

      .region-tooltip::after {
        content: '';
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        border: 5px solid transparent;
        border-top-color: rgba(15, 23, 42, 0.92);
      }

      .region:hover .region-tooltip {
        opacity: 1;
        visibility: visible;
      }

      .resize-handle {
        position: absolute;
        width: 8px;
        height: 8px;
        background: #3b82f6;
        border: 2px solid #ffffff;
        border-radius: 50%;
        z-index: 15;
        box-shadow: 0 0 3px rgba(0, 0, 0, 0.3);
        pointer-events: auto;
      }

      .handle-nw { top: -5px; left: -5px; cursor: nw-resize; }
      .handle-n  { top: -5px; left: 50%; transform: translateX(-50%); cursor: n-resize; }
      .handle-ne { top: -5px; right: -5px; cursor: ne-resize; }
      .handle-e  { top: 50%; right: -5px; transform: translateY(-50%); cursor: e-resize; }
      .handle-se { bottom: -5px; right: -5px; cursor: se-resize; }
      .handle-s  { bottom: -5px; left: 50%; transform: translateX(-50%); cursor: s-resize; }
      .handle-sw { bottom: -5px; left: -5px; cursor: sw-resize; }
      .handle-w  { top: 50%; left: -5px; transform: translateY(-50%); cursor: w-resize; }


      .mapping-panel {
        position: absolute;
        top: 16px;
        right: 16px;
        bottom: 16px;
        width: 240px;
        background: #F4F6F9;
        border: 1px solid #E1E1E1;
        border-radius: 6px;
        padding: 10px 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .mapping-content { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; }
      .mapping-title { font-size: 11px; font-weight: 700; color: #455A64; padding: 0 12px 6px; text-transform: uppercase; letter-spacing: 0.5px; }
      .mapping-search { padding: 6px 8px 2px; position: relative; }
      .mapping-search-input {
        width: 100%;
        box-sizing: border-box;
        padding: 4px 24px 4px 8px;
        font-size: 11px;
        border: 1px solid #E1E1E1;
        border-radius: 4px;
        background: #ffffff;
        color: #212B36;
        outline: none;
        transition: border-color 0.1s ease;
      }
      .mapping-search-input:focus { border-color: #009BF4; }
      .mapping-search-clear {
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        width: 16px;
        height: 16px;
        padding: 0;
        border: none;
        background: #A8B1BA;
        color: #fff;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .mapping-search-clear svg { width: 8px; height: 8px; }
      .mapping-search-clear:hover { background: #64748b; }
      .mapping-options { display: flex; flex-direction: column; }
      .mapping-option {
        display: flex;
        align-items: center;
        width: 100%;
        padding: 5px 12px;
        border: none;
        background: transparent;
        color: #455A64;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.1s ease;
        text-align: left;
        word-break: break-word;
        box-sizing: border-box;
      }
      .mapping-option:hover { background: #e3f3fd; color: #009BF4; }
      .mapping-option.active { background: #e3f3fd; color: #009BF4; font-weight: 600; border-left: 3px solid #009BF4; padding-left: 9px; }
      .mapping-option.no-region { cursor: default; opacity: 0.6; }
      .mapping-option.no-region.mapped-indicator { opacity: 1; cursor: pointer; }
      .mapping-option.no-region.mapped-indicator:hover { background: #e3f3fd; color: #009BF4; }
      .mapped-badge { font-size: 9px; font-weight: 700; color: #40CE53; text-transform: uppercase; margin-left: 4px; }
      .mapping-option.taken { opacity: 0.5; }
      .mapping-option.taken:hover { opacity: 0.7; }
      .taken-badge { font-size: 9px; font-weight: 700; color: #A8B1BA; text-transform: uppercase; margin-left: 4px; }
      .mapping-clear-btn {
        flex-shrink: 0;
        width: 100%;
        padding: 6px 12px;
        border: none;
        border-top: 1px solid #E1E1E1;
        background: transparent;
        color: #EC4D4D;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        text-align: left;
      }
      .mapping-clear-btn:hover { background: #fee2e2; }

      .mapping-footer {
        flex-shrink: 0;
        border-top: 1px solid #E1E1E1;
        padding: 8px 12px;
      }
      .mapping-status {
        display: flex;
        gap: 12px;
        margin-bottom: 8px;
      }
      .mapping-status .region-count, .mapping-status .warning { font-size: 11px; font-weight: 600; }
      .mapping-status .region-count { color: #009BF4; }
      .mapping-status .warning { color: #FFA000; }
      .mapping-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .save-warning { font-size: 11px; font-weight: 600; color: #FFA000; }
      .action-btn {
        height: 32px;
        padding: 0 16px;
        border-radius: 4px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        text-align: center;
      }
      .action-btn.save { background: #009BF4; color: #fff; border: 1px solid #009BF4; width: 100%; }
      .action-btn.save:hover { background: #0084d1; }
      .action-btn.save.disabled { opacity: 0.5; cursor: not-allowed; }
      .action-btn.save-confirm { background: #FFA000; color: #fff; border: 1px solid #FFA000; }
      .action-btn.save-confirm:hover { background: #e08e00; }
      .action-btn.save-cancel { background: transparent; color: #455A64; border: 1px solid #E1E1E1; }
      .action-btn.save-cancel:hover { background: #ECECEC; }

      @media (prefers-reduced-motion: reduce) {
        .region, .tool-btn, .mapping-option { transition-duration: 0.05s; }
      }
    `,
  ],
})
export class CustomImageMapDesignerComponent {

  /** Full field config spread from the host (IUIFieldConfig shape). */
  readonly field = input<Record<string, any>>();

  private readonly el = inject(ElementRef);

  // ── Signals ──────────────────────────────────────────────────────

  readonly imageData = signal<string | null>(null);
  readonly imageAspectRatio = signal<number>(1);
  readonly regions = signal<ImageMapRegion[]>([]);
  readonly selectedRegionId = signal<string | null>(null);
  readonly activeTool = signal<'select' | 'circle' | 'rectangle' | 'dot'>('dot');
  readonly drawingPreview = signal<Partial<ImageMapRegion> | null>(null);
  readonly pendingSave = signal<boolean>(false);

  /** Set by host to indicate upload in progress. Mapped as a custom element property. */
  readonly uploading = input<boolean>(false);

  /** Set by host after media upload completes. Mapped as a custom element property. */
  readonly mediaResult = input<{mediaId: string; imageUrl: string} | null>(null);

  // ── Computed ─────────────────────────────────────────────────────

  readonly selectedRegion = computed<ImageMapRegion | null>(() => {

    const id = this.selectedRegionId();
    return id ? (this.regions().find(r => r.id === id) ?? null) : null;
  });

  readonly availableOptions = computed<string[]>(() => {

    const f = this.field();
    return f?.['attrs']?.options ?? f?.['attributes']?.get?.('options') ?? [];
  });

  readonly unmappedCount = computed(() =>
    this.regions().filter(r => !r.mappedOption).length,
  );

  readonly searchQuery = signal<string>('');
  readonly hoveredOption = signal<string | null>(null);

  readonly filteredOptions = computed<string[]>(() => {
    const opts = this.availableOptions();
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return opts;
    return opts.filter(o => o.toLowerCase().includes(q));
  });

  // ── Helper instances (exposed for direct template binding) ───────

  readonly upload: ImageUploadHandler;
  readonly canvas: CanvasInteraction;
  readonly regionMgr: RegionManager;

  constructor() {

    this.upload = new ImageUploadHandler(
      this.imageData,
      this.imageAspectRatio,
      this.regions,
      this.selectedRegionId,
      (file: File) => this.dispatchEvent(RENDERER_EVENTS.DESIGNER_FILE_SELECTED, {file}),
    );

    this.canvas = new CanvasInteraction(
      this.regions,
      this.selectedRegionId,
      this.activeTool,
      this.drawingPreview,
      () => this.selectedRegion(),
    );

    this.regionMgr = new RegionManager(
      this.regions,
      this.selectedRegionId,
    );

    // Pre-populate from existing config if editing an existing map.
    effect(() => {

      const f = this.field();
      const raw = f?.['attrs']?.supportingAttributes?.imageMapConfig;
      if (!raw || this.imageData()) return;
      if (!raw.regions || !raw.imageUrl) return;
      const cfg = raw as ImageMapConfig;
      this.imageData.set(cfg.imageUrl);
      this.imageAspectRatio.set(cfg.imageAspectRatio);
      this.regions.set([...cfg.regions]);
      this.upload.setMediaResult(cfg.mediaId, cfg.imageUrl);
    });

    // Watch for media upload result from host
    effect(() => {

      const result = this.mediaResult();
      if (result) {
        this.upload.setMediaResult(result.mediaId, result.imageUrl);
      }
    });

    // Register keyboard shortcuts once the image is loaded
    effect(() => {

      if (this.imageData()) {
        const host = this.el.nativeElement;
        host.setAttribute('tabindex', '0');
        host.addEventListener('keydown', this.onKeyDown);
      }
    });
  }

  // ── Pointer event bridge (resolves container then delegates) ─────

  onPointerDown(event: PointerEvent): void {

    const container = this.getCanvasContainer();
    if (!container) return;

    this.canvas.onPointerDown(event, container);
  }

  onPointerMove(event: PointerEvent): void {

    const container = this.getCanvasContainer();
    if (!container) return;

    this.canvas.onPointerMove(event, container);
  }

  onPointerUp(event: PointerEvent): void {

    this.canvas.onPointerUp(event);
  }

  // ── Tool toggle ──────────────────────────────────────────────────

  /** Toggle a tool on/off. Clicking the active tool deselects it (returns to select mode). */
  toggleTool(tool: 'dot' | 'circle' | 'rectangle'): void {

    this.activeTool.set(this.activeTool() === tool ? 'select' : tool);
  }

  // ── Option → Region helpers ──────────────────────────────────────

  isOptionMapped(opt: string): boolean {
    return this.regions().some(r => r.mappedOption === opt);
  }

  selectRegionByOption(opt: string): void {
    const region = this.regions().find(r => r.mappedOption === opt);
    if (region) {
      this.selectedRegionId.set(region.id);
    }
  }

  // ── Save / Cancel ────────────────────────────────────────────────

  onSaveClick(): void {

    if (this.unmappedCount() > 0) {
      this.pendingSave.set(true);
      return;
    }
    this.onSave();
  }

  confirmSave(): void {

    this.pendingSave.set(false);
    this.onSave();
  }

  onSave(): void {

    const mediaId = this.upload.mediaId;
    const imageUrl = this.upload.imageUrl;
    if (!mediaId || !imageUrl) return;
    const config: ImageMapConfig = {
      imageUrl,
      mediaId,
      imageAspectRatio: this.imageAspectRatio(),
      regions: this.regions(),
    };
    this.dispatchEvent(RENDERER_EVENTS.DESIGNER_SAVE, config);
  }

  onCancel(): void {

    this.dispatchEvent(RENDERER_EVENTS.DESIGNER_CANCEL, null);
  }

  // ── Keyboard shortcuts ───────────────────────────────────────────

  private readonly onKeyDown = (event: KeyboardEvent): void => {

    const origin = event.composedPath()[0] as HTMLElement;
    const tag = origin?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (this.selectedRegionId()) {
        event.preventDefault();
        this.regionMgr.deleteSelected();
      }
    } else if (event.key === 'Escape') {
      this.selectedRegionId.set(null);
      this.activeTool.set('select');
      this.pendingSave.set(false);
    }
  };

  // ── Private helpers ──────────────────────────────────────────────

  private getCanvasContainer(): HTMLElement | null {

    return this.el.nativeElement.shadowRoot?.querySelector('.canvas-inner') ?? null;
  }

  private dispatchEvent(name: string, detail: any): void {

    const event = new CustomEvent(name, {
      bubbles: true,
      composed: true,
      detail,
    });
    this.el.nativeElement.dispatchEvent(event);
  }
}
