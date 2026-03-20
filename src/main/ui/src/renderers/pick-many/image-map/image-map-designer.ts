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
            <path d="M24 32V16M24 16L18 22M24 16L30 22" stroke="#94a3b8" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M8 32V36C8 38.2091 9.79086 40 12 40H36C38.2091 40 40 38.2091 40 36V32"
                  stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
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

        <!-- Toolbar -->
        <div class="toolbar">
          <div class="tool-group">
            <button class="tool-btn" [class.active]="activeTool() === 'dot'"
                    (click)="toggleTool('dot')" title="Place Dot" type="button">
              <svg viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="3" fill="currentColor"/>
              </svg>
            </button>
            <button class="tool-btn" [class.active]="activeTool() === 'circle'"
                    (click)="toggleTool('circle')" title="Draw Circle" type="button">
              <svg viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="1.8"/>
              </svg>
            </button>
            <button class="tool-btn" [class.active]="activeTool() === 'rectangle'"
                    (click)="toggleTool('rectangle')" title="Draw Rectangle" type="button">
              <svg viewBox="0 0 20 20" fill="none">
                <rect x="3" y="4" width="14" height="12" rx="1.5" stroke="currentColor" stroke-width="1.8"/>
              </svg>
            </button>
          </div>

          <div class="tool-group">
            <button
              class="tool-btn danger"
              [class.disabled]="selectedRegionId() === null"
              (click)="regionMgr.deleteSelected()"
              title="Delete selected region"
              type="button"
            >
              <svg viewBox="0 0 20 20" fill="none">
                <path d="M5 6H15M8 6V4H12V6M9 9V14M11 9V14M6 6L7 16H13L14 6"
                      stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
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

          <div class="tool-group">
            <button class="action-btn save" [class.disabled]="uploading()" (click)="!uploading() && onSave()" type="button">
              @if (uploading()) { Uploading... } @else { Save }
            </button>
          </div>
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
              [style.left.%]="region.shape === 'dot' ? region.x : region.x - region.width / 2"
              [style.top.%]="region.shape === 'dot' ? region.y : region.y - region.height / 2"
              [style.width.%]="region.shape === 'dot' ? null : region.width"
              [style.height.%]="region.shape === 'dot' ? null : region.height"
              [attr.data-region-id]="region.id"
            >
              <span class="region-label">{{ region.mappedOption || '?' }}</span>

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

        <!-- ── Step 3: Option Mapping Panel ─────────────────────────── -->
        <div class="mapping-panel">
          @if (selectedRegion(); as region) {
            <div class="mapping-title">Map to option:</div>
            <div class="mapping-options">
              @for (opt of availableOptions(); track opt) {
                <button
                  class="mapping-option"
                  [class.active]="region.mappedOption === opt"
                  [class.taken]="regionMgr.isMappedToOther(opt, region.id)"
                  (click)="regionMgr.mapOptionToRegion(opt)"
                  type="button"
                >
                  {{ opt }}
                  @if (regionMgr.isMappedToOther(opt, region.id)) {
                    <span class="taken-badge">in use</span>
                  }
                </button>
              }
              @if (region.mappedOption) {
                <button
                  class="mapping-option clear"
                  (click)="regionMgr.mapOptionToRegion('')"
                  type="button"
                >
                  Clear mapping
                </button>
              }
            </div>
          } @else {
            <div class="mapping-hint">Select a region to map it to an option</div>
          }
        </div>

        <!-- ── Region count / warnings ──────────────────────────────── -->
        <div class="status-bar">
          <span class="region-count">{{ regions().length }} region{{ regions().length !== 1 ? 's' : '' }}</span>
          @if (unmappedCount() > 0) {
            <span class="warning">{{ unmappedCount() }} unmapped</span>
          }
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
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
          Helvetica, Arial, sans-serif;
      }

      .designer {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        height: 100%;
        box-sizing: border-box;
        overflow: hidden;
      }

      /* ── Upload zone ────────────────────────────────────────────── */

      .upload-zone {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 48px 24px;
        border: 2px dashed #cbd5e1;
        border-radius: 12px;
        background: #f8fafc;
        cursor: pointer;
        transition: all 0.2s ease;
        height: 100%;
      }

      .upload-zone:hover {
        border-color: #93c5fd;
        background: #eff6ff;
      }

      .upload-zone.drag-over {
        border-color: #3b82f6;
        background: #dbeafe;
      }

      .upload-icon {
        width: 48px;
        height: 48px;
      }

      .upload-title {
        font-size: 15px;
        font-weight: 600;
        color: #334155;
      }

      .upload-hint {
        font-size: 12px;
        color: #94a3b8;
      }

      /* ── Toolbar ─────────────────────────────────────────────────── */

      .toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .tool-group {
        display: flex;
        gap: 4px;
        align-items: center;
      }

      .tool-group:last-child {
        margin-left: auto;
      }

      .tool-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #ffffff;
        color: #475569;
        cursor: pointer;
        transition: all 0.15s ease;
        padding: 0;
      }

      .tool-btn svg {
        width: 18px;
        height: 18px;
      }

      .tool-btn:hover {
        border-color: #93c5fd;
        background: #eff6ff;
        color: #1d4ed8;
      }

      .tool-btn.active {
        border-color: #3b82f6;
        background: #3b82f6;
        color: white;
        box-shadow: 0 1px 3px rgba(59, 130, 246, 0.4);
      }

      .tool-btn.danger:hover {
        border-color: #fca5a5;
        background: #fef2f2;
        color: #dc2626;
      }

      .tool-btn.disabled {
        opacity: 0.4;
        cursor: not-allowed;
        pointer-events: none;
      }

      .action-btn {
        height: 32px;
        min-width: 80px;
        padding: 0 16px;
        border-radius: 4px;
        font-size: 14px;
        font-weight: 500;
        line-height: 18px;
        cursor: pointer;
        transition: all 0.15s ease;
        text-align: center;
      }

      .action-btn.save {
        background: #009BF4;
        color: #ffffff;
        border: 1px solid #009BF4;
      }

      .action-btn.save:hover {
        background: #0084d1;
      }

      .action-btn.disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      /* ── Canvas area ─────────────────────────────────────────────── */

      .canvas-area {
        flex: 1;
        min-height: 0;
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
        background: #f1f5f9;
        border: 1px solid #e2e8f0;
        user-select: none;
        touch-action: none;
        cursor: crosshair;
      }

      .canvas-image {
        width: 100%;
        height: 100%;
        display: block;
        pointer-events: none;
      }

      /* ── Region overlays ─────────────────────────────────────────── */

      .region {
        position: absolute;
        box-sizing: border-box;
        border: 2px solid rgba(59, 130, 246, 0.7);
        background: rgba(59, 130, 246, 0.12);
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
      }

      .region.selected {
        pointer-events: auto;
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
        border: none;
        background: rgba(229, 57, 53, 0.7);
        box-shadow: 0 0 0 2px rgba(229, 57, 53, 0.3);
        width: 14px !important;
        height: 14px !important;
        transform: translate(-50%, -50%);
        margin-left: 0;
        margin-top: 0;
      }

      .region.dot .region-label {
        display: none;
      }

      .region.selected {
        border-color: #3b82f6;
        background: rgba(59, 130, 246, 0.2);
        outline: 2px solid rgba(59, 130, 246, 0.4);
        outline-offset: -1px;
        z-index: 10;
      }

      .region.dot.selected {
        background: rgba(229, 57, 53, 0.9);
        box-shadow: 0 0 0 3px rgba(229, 57, 53, 0.4);
        outline: none;
      }

      .region.unmapped {
        border-color: rgba(245, 158, 11, 0.7);
        background: rgba(245, 158, 11, 0.12);
      }

      .region.unmapped.selected {
        border-color: #f59e0b;
        background: rgba(245, 158, 11, 0.2);
        outline: 2px solid rgba(245, 158, 11, 0.4);
        outline-offset: -1px;
      }

      .region.preview {
        border-style: dashed;
        border-color: rgba(59, 130, 246, 0.5);
        background: rgba(59, 130, 246, 0.08);
        z-index: 20;
      }

      .region-label {
        font-size: 10px;
        font-weight: 700;
        color: #1e3a5f;
        background: rgba(255, 255, 255, 0.85);
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 90%;
        pointer-events: none;
      }

      /* ── Resize handles ──────────────────────────────────────────── */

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

      /* ── Mapping panel ───────────────────────────────────────────── */

      .mapping-panel {
        flex-shrink: 0;
        flex-grow: 0;
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        padding: 10px 12px;
        height: 80px;
        overflow-y: auto;
      }

      .mapping-title {
        font-size: 12px;
        font-weight: 700;
        color: #475569;
        margin-bottom: 8px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .mapping-hint {
        font-size: 12px;
        color: #94a3b8;
        text-align: center;
        padding: 4px 0;
      }

      .mapping-options {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .mapping-option {
        padding: 6px 14px;
        border: 2px solid #e2e8f0;
        border-radius: 50px;
        background: #f8fafc;
        color: #475569;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.15s ease;
      }

      .mapping-option:hover {
        border-color: #93c5fd;
        background: #eff6ff;
        color: #1d4ed8;
      }

      .mapping-option.active {
        border-color: #3b82f6;
        background: #3b82f6;
        color: white;
        font-weight: 600;
      }

      .mapping-option.taken {
        opacity: 0.5;
      }

      .mapping-option.taken:hover {
        opacity: 0.7;
      }

      .mapping-option.clear {
        border-color: #fca5a5;
        color: #dc2626;
        background: #fef2f2;
      }

      .mapping-option.clear:hover {
        background: #fee2e2;
      }

      .taken-badge {
        font-size: 9px;
        font-weight: 700;
        color: #94a3b8;
        text-transform: uppercase;
        margin-left: 4px;
      }

      /* ── Status bar ──────────────────────────────────────────────── */

      .status-bar {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 12px;
        color: #94a3b8;
      }

      .region-count {
        font-weight: 600;
      }

      .warning {
        color: #f59e0b;
        font-weight: 600;
      }

      /* ── Reduced motion ─────────────────────────────────────────── */

      @media (prefers-reduced-motion: reduce) {

        .region,
        .tool-btn,
        .action-btn,
        .mapping-option {
          transition-duration: 0.05s;
        }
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
    return f?.['attrs']?.options ?? [];
  });

  readonly unmappedCount = computed(() =>
    this.regions().filter(r => !r.mappedOption).length,
  );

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
      (file: File) => this.dispatchEvent('image-map-file-selected', {file}),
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

  // ── Save / Cancel ────────────────────────────────────────────────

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
    this.dispatchEvent('image-map-designer-save', config);
  }

  onCancel(): void {

    this.dispatchEvent('image-map-designer-cancel', null);
  }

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
