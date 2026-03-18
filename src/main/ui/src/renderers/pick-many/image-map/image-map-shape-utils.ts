/**
 * Utility functions for image-map shape math.
 *
 * All coordinates are percentages (0-100) relative to the image container.
 */
import { ImageMapRegion } from './image-map-models';

/** Minimum region dimension (percentage). */
const MIN_SIZE = 3;

/**
 * Clamps a region so that no edge extends beyond the 0-100% bounds.
 * Adjusts the center position while preserving the requested size.
 * If the size itself exceeds the container, it is capped to 100%.
 */
export function clampRegion(region: ImageMapRegion): ImageMapRegion {

  let w = Math.max(MIN_SIZE, Math.min(100, region.width));
  let h = Math.max(MIN_SIZE, Math.min(100, region.height));

  const halfW = w / 2;
  const halfH = h / 2;

  const x = Math.max(halfW, Math.min(100 - halfW, region.x));
  const y = Math.max(halfH, Math.min(100 - halfH, region.y));

  return { ...region, x, y, width: w, height: h };
}

/**
 * Returns true if the point (px, py) is inside the given region.
 * For circles, uses an ellipse equation.
 * For rectangles, uses simple bounding-box test.
 */
export function isPointInRegion(px: number, py: number, region: ImageMapRegion): boolean {

  if (region.shape === 'rectangle') {

    return px >= region.x - region.width / 2
      && px <= region.x + region.width / 2
      && py >= region.y - region.height / 2
      && py <= region.y + region.height / 2;
  }

  // Circle / ellipse hit test
  const dx = (px - region.x) / (region.width / 2);
  const dy = (py - region.y) / (region.height / 2);
  return (dx * dx + dy * dy) <= 1;
}

/**
 * Converts a pixel coordinate within a container element to a percentage.
 */
export function pixelToPercent(
  pixelX: number,
  pixelY: number,
  containerRect: DOMRect,
): { x: number; y: number } {

  return {
    x: Math.max(0, Math.min(100, ((pixelX - containerRect.left) / containerRect.width) * 100)),
    y: Math.max(0, Math.min(100, ((pixelY - containerRect.top) / containerRect.height) * 100)),
  };
}

/**
 * Generates a short unique ID for a new region.
 */
export function generateRegionId(): string {

  return 'r-' + Math.random().toString(36).substring(2, 9);
}

/**
 * Clamps resize so the resulting size stays >= MIN_SIZE and within bounds.
 */
export function clampResize(
  centerX: number,
  centerY: number,
  newWidth: number,
  newHeight: number,
): { width: number; height: number; x: number; y: number } {

  const w = Math.max(MIN_SIZE, Math.min(100, newWidth));
  const h = Math.max(MIN_SIZE, Math.min(100, newHeight));

  const halfW = w / 2;
  const halfH = h / 2;

  const x = Math.max(halfW, Math.min(100 - halfW, centerX));
  const y = Math.max(halfH, Math.min(100 - halfH, centerY));

  return { width: w, height: h, x, y };
}
