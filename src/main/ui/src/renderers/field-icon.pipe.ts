import { Pipe, PipeTransform } from '@angular/core';
import { resolveOptionIcon } from './emoji-utils';

/**
 * Standalone pipe that resolves an emoji icon from an option label.
 *
 * Usage:
 *   {{ label | fieldIcon }}
 *   {{ label | fieldIcon:explicitIcon }}
 */
@Pipe({

  name: 'fieldIcon',
  standalone: true,
})
export class FieldIconPipe implements PipeTransform {

  transform(label: string, icon?: string): string {

    return resolveOptionIcon(label, icon);
  }
}
