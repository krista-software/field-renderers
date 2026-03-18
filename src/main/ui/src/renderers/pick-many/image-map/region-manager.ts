import { WritableSignal } from '@angular/core';
import { ImageMapRegion } from './image-map-models';

/**
 * Encapsulates region CRUD and option-mapping operations for the image-map designer.
 *
 * This is a plain TypeScript class with no Angular dependency. All mutations are
 * performed through the writable signals injected via the constructor.
 */
export class RegionManager {

  constructor(
    private readonly regions: WritableSignal<ImageMapRegion[]>,
    private readonly selectedRegionId: WritableSignal<string | null>,
  ) {
  }

  deleteSelected(): void {

    const id = this.selectedRegionId();
    if (!id) return;

    this.regions.update(list => list.filter(r => r.id !== id));
    this.selectedRegionId.set(null);
  }

  mapOptionToRegion(option: string): void {

    const id = this.selectedRegionId();
    if (!id) return;

    this.regions.update(list =>
      list.map(r => r.id === id ? { ...r, mappedOption: option } : r),
    );
  }

  isMappedToOther(option: string, currentRegionId: string): boolean {

    return this.regions().some(
      r => r.id !== currentRegionId && r.mappedOption === option,
    );
  }
}
