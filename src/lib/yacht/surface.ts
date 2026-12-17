/** Textures are built in the same realm as the renderer. */
export type BrandImage = HTMLImageElement | ImageBitmap;
export type Surface = HTMLCanvasElement | OffscreenCanvas;
export type Ink = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function surface(): Surface {
  return typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
}
