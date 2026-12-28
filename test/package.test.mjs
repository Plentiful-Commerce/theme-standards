import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const exists = (rel) => existsSync(new URL(`../${rel}`, import.meta.url));

test('every export and bin points at a file', () => {
  for (const target of [...Object.values(pkg.exports), ...Object.values(pkg.bin)]) {
    assert.ok(exists(target), `${target} is missing`);
  }
});

test('lint tool versions are exact pins', () => {
  for (const [name, version] of Object.entries(pkg.dependencies)) {
    assert.match(version, /^\d+\.\d+\.\d+$/, `${name}@${version} is not an exact version`);
  }
});

// The Liquid plugin parses these as HTML and joins lines, so a // comment swallows the
// code after it. `rangeEnd: 0` leaves the file as it is.
test('Prettier leaves JS and CSS Liquid assets untouched', () => {
  const { overrides } = JSON.parse(readFileSync(new URL('../prettier.json', import.meta.url), 'utf8'));
  for (const ext of ['js', 'css', 'scss']) {
    const rule = overrides.find((o) => o.files.includes(`*.${ext}.liquid`));
    assert.equal(rule?.options.rangeEnd, 0, `*.${ext}.liquid is not protected`);
  }
});
