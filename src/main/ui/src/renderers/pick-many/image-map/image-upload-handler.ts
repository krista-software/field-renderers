import { WritableSignal } from '@angular/core';
import { ImageMapRegion } from './image-map-models';

/** Maximum image width in pixels before client-side downscale. */
const MAX_IMAGE_WIDTH = 800;

/**
 * Encapsulates all image upload and processing logic for the image-map designer.
 *
 * This is a plain TypeScript class with no Angular dependency — it operates
 * entirely through the writable signals injected via the constructor.
 */
export class ImageUploadHandler {

  constructor(
    private readonly imageData: WritableSignal<string | null>,
    private readonly imageAspectRatio: WritableSignal<number>,
    private readonly regions: WritableSignal<ImageMapRegion[]>,
    private readonly selectedRegionId: WritableSignal<string | null>,
  ) {
  }

  onDragOver(event: DragEvent): void {

    event.preventDefault();
    event.stopPropagation();
  }

  onDrop(event: DragEvent): void {

    event.preventDefault();
    event.stopPropagation();
    const file = event.dataTransfer?.files[0];
    if (file && file.type.startsWith('image/')) {

      this.loadImageFile(file);
    }
  }

  onFileSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {

      this.loadImageFile(file);
    }
    input.value = '';
  }

  changeImage(): void {

    this.imageData.set(null);
    this.regions.set([]);
    this.selectedRegionId.set(null);
  }

  private loadImageFile(file: File): void {

    const reader = new FileReader();
    reader.onload = () => {

      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {

        if (img.naturalWidth > MAX_IMAGE_WIDTH) {

          // Downscale
          const scale = MAX_IMAGE_WIDTH / img.naturalWidth;
          const canvas = document.createElement('canvas');
          canvas.width = MAX_IMAGE_WIDTH;
          canvas.height = Math.round(img.naturalHeight * scale);
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          this.imageData.set(canvas.toDataURL(file.type || 'image/png', 0.85));
          this.imageAspectRatio.set(canvas.width / canvas.height);
        } else {

          this.imageData.set(dataUrl);
          this.imageAspectRatio.set(img.naturalWidth / img.naturalHeight);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }
}
