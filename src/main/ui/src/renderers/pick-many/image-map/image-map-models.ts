/**
 * Shared data model for the Custom Image Map feature.
 *
 * All positional values are percentages (0-100) relative to the image
 * container dimensions, ensuring responsive scaling across viewports.
 */

/** Shape type for a custom image map region. */
export type ImageMapShapeType = 'circle' | 'rectangle' | 'dot';

/**
 * A single selectable region drawn on the image.
 *
 * `x` / `y` represent the center of the shape.
 * `width` / `height` represent the full span (not half).
 * All values are percentages of the image container.
 */
export interface ImageMapRegion {

  /** Unique region identifier. */
  id: string;

  /** Shape type: circle or rectangle. */
  shape: ImageMapShapeType;

  /** X-position of the center (percentage 0-100). */
  x: number;

  /** Y-position of the center (percentage 0-100). */
  y: number;

  /** Width as percentage of container width. */
  width: number;

  /** Height as percentage of container height. */
  height: number;

  /** The option label this region maps to. */
  mappedOption: string;
}

/** Image map configuration using a MediaStore URL reference. */
export interface ImageMapConfig {

  /** Publicly accessible URL returned by the MediaStore after upload. */
  imageUrl: string;

  /** Opaque identifier used to reference the stored media asset. */
  mediaId: string;

  /** Natural width / height ratio of the original image. */
  imageAspectRatio: number;

  /** All defined regions with their option mappings. */
  regions: ImageMapRegion[];
}
