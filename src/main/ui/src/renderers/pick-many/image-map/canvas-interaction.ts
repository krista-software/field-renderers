import { WritableSignal } from '@angular/core';
import { ImageMapRegion, ImageMapShapeType } from './image-map-models';
import {
  clampRegion,
  clampResize,
  isPointInRegion,
  pixelToPercent,
  generateRegionId,
} from './image-map-shape-utils';

/** Active interaction mode for the pointer state machine. */
type DragMode = 'idle' | 'drawing' | 'moving' | 'resizing';

/** Resize handle positions. */
export type HandlePosition = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export const HANDLE_POSITIONS: HandlePosition[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
export const CIRCLE_HANDLES: HandlePosition[] = ['n', 'e', 's', 'w'];

/**
 * Encapsulates the pointer event state machine for draw, move, and resize operations
 * on the image-map canvas.
 *
 * This is a plain TypeScript class with no Angular dependency. All state mutations
 * are performed through the writable signals injected via the constructor.
 * Non-reactive drag state (dragMode, snapshot, handle) is stored as plain fields
 * since it is only relevant during an active pointer gesture.
 */
export class CanvasInteraction {

  private dragMode: DragMode = 'idle';
  private dragStartPercent = { x: 0, y: 0 };
  private dragRegionSnapshot: ImageMapRegion | null = null;
  private dragHandle: HandlePosition | null = null;

  constructor(
    private readonly regions: WritableSignal<ImageMapRegion[]>,
    private readonly selectedRegionId: WritableSignal<string | null>,
    private readonly activeTool: WritableSignal<'select' | 'circle' | 'rectangle' | 'dot'>,
    private readonly drawingPreview: WritableSignal<Partial<ImageMapRegion> | null>,
    private readonly getSelectedRegion: () => ImageMapRegion | null,
  ) {
  }

  onPointerDown(event: PointerEvent, container: HTMLElement): void {

    const rect = container.getBoundingClientRect();
    const pct = pixelToPercent(event.clientX, event.clientY, rect);

    // Check if clicking on a resize handle (not for dots — they have no handles)
    const handle = this.getHandleFromTarget(event.target as HTMLElement);
    const selected = this.getSelectedRegion();
    if (handle && selected && selected.shape !== 'dot') {

      this.dragMode = 'resizing';
      this.dragHandle = handle;
      this.dragStartPercent = pct;
      this.dragRegionSnapshot = { ...selected };
      container.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }

    // Check if clicking on an existing region (works with any tool — for select/move)
    const hit = this.findRegionAt(pct.x, pct.y);
    if (hit) {

      this.selectedRegionId.set(hit.id);
      this.dragMode = 'moving';
      this.dragStartPercent = pct;
      this.dragRegionSnapshot = { ...hit };
      container.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }

    // Clicked on empty area — always deselect first
    this.selectedRegionId.set(null);

    const tool = this.activeTool();

    // Dot: create immediately at click position, no drag needed
    if (tool === 'dot') {

      this.createDot(pct);
      return;
    }

    // Select mode: just deselect (already done above)
    if (tool === 'select') {

      return;
    }

    // Drawing mode (circle or rectangle)
    this.dragMode = 'drawing';
    this.dragStartPercent = pct;
    container.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  onPointerMove(event: PointerEvent, container: HTMLElement): void {

    if (this.dragMode === 'idle') return;

    const rect = container.getBoundingClientRect();
    const pct = pixelToPercent(event.clientX, event.clientY, rect);

    if (this.dragMode === 'drawing') {

      this.handleDrawingMove(pct);
    } else if (this.dragMode === 'moving') {

      this.handleMovingMove(pct);
    } else if (this.dragMode === 'resizing') {

      this.handleResizingMove(pct);
    }
  }

  onPointerUp(_event: PointerEvent): void {

    if (this.dragMode === 'idle') return;

    if (this.dragMode === 'drawing') {

      this.finalizeDrawing();
    }

    this.dragMode = 'idle';
    this.dragRegionSnapshot = null;
    this.dragHandle = null;
    this.drawingPreview.set(null);
  }

  /**
   * Returns the handle position encoded in a DOM element's data-handle attribute,
   * or null if the element is not a resize handle.
   */
  getHandleFromTarget(target: HTMLElement): HandlePosition | null {

    const attr = target.getAttribute?.('data-handle');
    if (attr && HANDLE_POSITIONS.includes(attr as HandlePosition)) {

      return attr as HandlePosition;
    }
    return null;
  }

  /**
   * Returns the appropriate set of resize handles for the given region's shape.
   * Circles only expose the four cardinal handles to enforce aspect-ratio locking.
   */
  getHandles(region: ImageMapRegion): HandlePosition[] {

    if (region.shape === 'dot') return [];
    return region.shape === 'rectangle' ? HANDLE_POSITIONS : CIRCLE_HANDLES;
  }

  private handleDrawingMove(pct: { x: number; y: number }): void {

    const tool = this.activeTool() as ImageMapShapeType;
    const startX = this.dragStartPercent.x;
    const startY = this.dragStartPercent.y;

    let width = Math.abs(pct.x - startX);
    let height = Math.abs(pct.y - startY);

    if (tool === 'circle') {

      // Force square bounding box for circles
      const size = Math.max(width, height);
      width = size;
      height = size;
    }

    const cx = (startX + pct.x) / 2;
    const cy = (startY + pct.y) / 2;

    this.drawingPreview.set({
      shape: tool,
      x: cx,
      y: cy,
      width: Math.max(2, width),
      height: Math.max(2, height),
    });
  }

  private finalizeDrawing(): void {

    const preview = this.drawingPreview();
    if (!preview || !preview.width || preview.width < 2 || !preview.height || preview.height < 2) {

      this.drawingPreview.set(null);
      return;
    }

    const newRegion: ImageMapRegion = clampRegion({
      id: generateRegionId(),
      shape: preview.shape!,
      x: preview.x!,
      y: preview.y!,
      width: preview.width!,
      height: preview.height!,
      mappedOption: '',
    });

    this.regions.update(list => [...list, newRegion]);
    this.selectedRegionId.set(newRegion.id);
  }

  private handleMovingMove(pct: { x: number; y: number }): void {

    const snap = this.dragRegionSnapshot;
    if (!snap) return;

    const dx = pct.x - this.dragStartPercent.x;
    const dy = pct.y - this.dragStartPercent.y;

    const moved = clampRegion({
      ...snap,
      x: snap.x + dx,
      y: snap.y + dy,
    });

    this.updateRegion(snap.id, moved);
  }

  private handleResizingMove(pct: { x: number; y: number }): void {

    const snap = this.dragRegionSnapshot;
    const handle = this.dragHandle;
    if (!snap || !handle) return;

    const left = snap.x - snap.width / 2;
    const top = snap.y - snap.height / 2;
    const right = snap.x + snap.width / 2;
    const bottom = snap.y + snap.height / 2;

    let newLeft = left;
    let newTop = top;
    let newRight = right;
    let newBottom = bottom;

    // Adjust edges based on which handle is being dragged
    if (handle.includes('w')) newLeft = pct.x;
    if (handle.includes('e')) newRight = pct.x;
    if (handle.includes('n')) newTop = pct.y;
    if (handle.includes('s')) newBottom = pct.y;

    // For circle, keep aspect ratio (force to square) using the dragged axis
    if (snap.shape === 'circle') {

      const w = Math.abs(newRight - newLeft);
      const h = Math.abs(newBottom - newTop);
      // Use the dimension of the axis being dragged, not the max
      const size = (handle === 'e' || handle === 'w') ? w : h;

      if (handle.includes('w')) newLeft = newRight - size;
      else newRight = newLeft + size;

      if (handle.includes('n')) newTop = newBottom - size;
      else newBottom = newTop + size;
    }

    // Ensure correct order (no negative sizes)
    if (newLeft > newRight) [newLeft, newRight] = [newRight, newLeft];
    if (newTop > newBottom) [newTop, newBottom] = [newBottom, newTop];

    const newWidth = newRight - newLeft;
    const newHeight = newBottom - newTop;
    const newCx = (newLeft + newRight) / 2;
    const newCy = (newTop + newBottom) / 2;

    const clamped = clampResize(newCx, newCy, newWidth, newHeight);
    this.updateRegion(snap.id, {
      ...snap,
      x: clamped.x,
      y: clamped.y,
      width: clamped.width,
      height: clamped.height,
    });
  }

  private createDot(pct: { x: number; y: number }): void {

    const DOT_SIZE = 2; // 2% of container — matches body image hotspot scale
    const newRegion: ImageMapRegion = clampRegion({
      id: generateRegionId(),
      shape: 'dot',
      x: pct.x,
      y: pct.y,
      width: DOT_SIZE,
      height: DOT_SIZE,
      mappedOption: '',
    });
    this.regions.update(list => [...list, newRegion]);
    this.selectedRegionId.set(newRegion.id);
  }

  private findRegionAt(px: number, py: number): ImageMapRegion | null {

    // Search in reverse order (top-most / last-drawn first)
    const list = this.regions();
    for (let i = list.length - 1; i >= 0; i--) {

      if (isPointInRegion(px, py, list[i])) {

        return list[i];
      }
    }
    return null;
  }

  private updateRegion(id: string, updated: ImageMapRegion): void {

    this.regions.update(list =>
      list.map(r => r.id === id ? updated : r),
    );
  }
}
