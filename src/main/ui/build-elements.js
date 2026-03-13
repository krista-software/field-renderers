/**
 * Post-build script that concatenates all JS chunks from the Angular production
 * build into a single `dynamic-field-renderers.js` file.
 *
 * The output is wrapped in an IIFE that saves and restores `globalThis.ng`
 * so the bundle's Angular runtime does not overwrite the host application's
 * Angular globals (e.g. the JIT compiler facade).
 *
 * Order: polyfills -> chunks -> main (main must come last since it references the elements).
 *
 * Usage: node build-elements.js
 */
const fs = require('fs');
const path = require('path');

const browserDir = path.join(__dirname, 'dist', 'dynamic-field-renderers', 'browser');
const outputFile = path.join(browserDir, 'dynamic-field-renderers.js');

if (!fs.existsSync(browserDir)) {

  console.error('Build output not found. Run `npm run build` first.');
  process.exit(1);
}

const jsFiles = fs
  .readdirSync(browserDir)
  .filter((f) => f.endsWith('.js') && f !== 'dynamic-field-renderers.js')
  .sort((a, b) => {

    // polyfills first
    if (a.startsWith('polyfills')) return -1;
    if (b.startsWith('polyfills')) return 1;
    // main last
    if (a.startsWith('main')) return 1;
    if (b.startsWith('main')) return -1;
    // chunks in between
    return a.localeCompare(b);
  });

let rawCode = '';
for (const file of jsFiles) {

  rawCode += fs.readFileSync(path.join(browserDir, file), 'utf8') + '\n';
}

// Wrap in an IIFE that preserves the host app's globalThis.ng.
// The bundle's Angular runtime (potentially a different version) sets globalThis.ng
// during module evaluation, which would overwrite the host's JIT compiler facade.
// Since the bundle's components are AOT-compiled, they don't need the global facade.
const combined = `(function(){var _hostNg=globalThis.ng;\n${rawCode}\nglobalThis.ng=_hostNg;})();\n`;

fs.writeFileSync(outputFile, combined, 'utf8');

console.log(`Combined ${jsFiles.length} file(s) into:`);
console.log(`  ${outputFile}`);
console.log(`  Size: ${(Buffer.byteLength(combined) / 1024).toFixed(1)} KB`);