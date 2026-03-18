/**
 * Canonical SVG body part definitions for the PickManyBodyRenderer.
 *
 * Extracted from the original static template so the template can render
 * parts dynamically via @for, keeping geometry data in one place.
 */

export interface SvgBodyPart {

  name: string;
  element: 'ellipse' | 'rect';
  attrs: Record<string, number>;
  strokeDasharray?: string;
  nonInteractive?: boolean;
}

export const BODY_SVG_PARTS: SvgBodyPart[] = [
  {
    name: 'Head',
    element: 'ellipse',
    attrs: { cx: 100, cy: 38, rx: 26, ry: 32 },
  },
  {
    name: 'Neck',
    element: 'rect',
    attrs: { x: 89, y: 68, width: 22, height: 18, rx: 4 },
  },
  {
    name: 'Left Shoulder',
    element: 'ellipse',
    attrs: { cx: 67, cy: 90, rx: 18, ry: 13 },
  },
  {
    name: 'Right Shoulder',
    element: 'ellipse',
    attrs: { cx: 133, cy: 90, rx: 18, ry: 13 },
  },
  {
    name: 'Chest',
    element: 'rect',
    attrs: { x: 80, y: 86, width: 40, height: 40, rx: 4 },
  },
  {
    name: 'Abdomen',
    element: 'rect',
    attrs: { x: 80, y: 128, width: 40, height: 38, rx: 4 },
  },
  {
    name: 'Upper Back',
    element: 'rect',
    attrs: { x: 82, y: 89, width: 36, height: 17, rx: 3 },
    strokeDasharray: '4 2',
  },
  {
    name: 'Lower Back',
    element: 'rect',
    attrs: { x: 82, y: 131, width: 36, height: 17, rx: 3 },
    strokeDasharray: '4 2',
  },
  {
    name: 'Left Upper Arm',
    element: 'rect',
    attrs: { x: 45, y: 98, width: 18, height: 44, rx: 9 },
  },
  {
    name: 'Right Upper Arm',
    element: 'rect',
    attrs: { x: 137, y: 98, width: 18, height: 44, rx: 9 },
  },
  {
    name: 'Left Lower Arm',
    element: 'rect',
    attrs: { x: 46, y: 146, width: 16, height: 42, rx: 8 },
  },
  {
    name: 'Right Lower Arm',
    element: 'rect',
    attrs: { x: 138, y: 146, width: 16, height: 42, rx: 8 },
  },
  {
    name: 'Left Hand',
    element: 'ellipse',
    attrs: { cx: 54, cy: 200, rx: 10, ry: 12 },
  },
  {
    name: 'Right Hand',
    element: 'ellipse',
    attrs: { cx: 146, cy: 200, rx: 10, ry: 12 },
  },
  {
    name: '',
    element: 'rect',
    attrs: { x: 82, y: 166, width: 36, height: 20, rx: 4 },
    nonInteractive: true,
  },
  {
    name: 'Left Upper Leg',
    element: 'rect',
    attrs: { x: 81, y: 188, width: 22, height: 60, rx: 11 },
  },
  {
    name: 'Right Upper Leg',
    element: 'rect',
    attrs: { x: 97, y: 188, width: 22, height: 60, rx: 11 },
  },
  {
    name: 'Left Lower Leg',
    element: 'rect',
    attrs: { x: 82, y: 252, width: 20, height: 58, rx: 10 },
  },
  {
    name: 'Right Lower Leg',
    element: 'rect',
    attrs: { x: 98, y: 252, width: 20, height: 58, rx: 10 },
  },
  {
    name: 'Left Foot',
    element: 'ellipse',
    attrs: { cx: 92, cy: 318, rx: 14, ry: 10 },
  },
  {
    name: 'Right Foot',
    element: 'ellipse',
    attrs: { cx: 108, cy: 318, rx: 14, ry: 10 },
  },
];
