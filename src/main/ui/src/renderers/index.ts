/**
 * Public API for Angular-based tenant renderers.
 *
 * Tenants using other tech (React, Vue, plain JS) only need @krista/types
 * plus the event contract — no Angular dependency required.
 */

export { BaseRenderer } from './base-renderer';
export { FieldIconPipe } from './field-icon.pipe';
export { resolveOptionIcon } from './emoji-utils';

// Re-export Type so tenants don't need a separate @krista/types import.
export { Type } from '@krista/types/core/src/Type';
