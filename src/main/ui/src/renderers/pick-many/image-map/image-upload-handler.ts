import { WritableSignal } from '@angular/core';
import { ImageMapRegion } from './image-map-models';

/**
 * Encapsulates all image upload and processing logic for the image-map designer.
 *
 * This is a plain TypeScript class with no Angular dependency — it operates
 * entirely through the writable signals injected via the constructor.
 *
 * The original image is kept at full resolution — no downscaling or
 * quality reduction is applied.
 */
export class ImageUploadHandler {

  private _mediaId: string | null = null;
  private _imageUrl: string | null = null;

  constructor(
    private readonly imageData: WritableSignal<string | null>,
    private readonly imageAspectRatio: WritableSignal<number>,
    private readonly regions: WritableSignal<ImageMapRegion[]>,
    private readonly selectedRegionId: WritableSignal<string | null>,
    private readonly onFileReady: (file: File) => void,
  ) {
  }

  get mediaId(): string | null {

    return this._mediaId;
  }

  get imageUrl(): string | null {

    return this._imageUrl;
  }

  setMediaResult(mediaId: string, imageUrl: string): void {

    this._mediaId = mediaId;
    this._imageUrl = imageUrl;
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
    this._mediaId = null;
    this._imageUrl = null;
  }

  private loadImageFile(file: File): void {

    const reader = new FileReader();
    reader.onload = () => {

      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {

        this.imageData.set(dataUrl);
        this.imageAspectRatio.set(img.naturalWidth / img.naturalHeight);
        this.onFileReady(file);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }
}
