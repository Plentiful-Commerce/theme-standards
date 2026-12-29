import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';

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
// code after it. `rangeEnd: 0` in prettier.json leaves the file as it is. Prettier doesn't
// document that as a way to skip a file, so this runs Prettier instead of reading the config.
test('Prettier leaves JS and CSS Liquid assets untouched', async () => {
  const config = fileURLToPath(new URL('../prettier.json', import.meta.url));
  const format = async (file, source) => {
    const options = await prettier.resolveConfig(file, { config, editorconfig: false });
    return prettier.format(source, { ...options, filepath: file });
  };
  const sources = {
    js: `const a = 1; // first\nconst url = "{{ 'a.css' | asset_url }}";\n`,
    css: `/* first */\n.a { color: {{ settings.color }}; }\n.b   { margin: 0 }\n`,
    scss: `// first\n.a { color: {{ settings.color }}; }\n.b   { margin: 0 }\n`,
  };
  for (const [ext, source] of Object.entries(sources)) {
    assert.equal(await format(`/theme/assets/file.${ext}.liquid`, source), source, ext);
    // The same source is changed in an ordinary .liquid file, so the check above means something.
    assert.notEqual(await format('/theme/snippets/file.liquid', source), source, ext);
  }
});
