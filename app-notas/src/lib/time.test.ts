import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatRelative, preview } from './time.ts';

const NOW = Date.UTC(2026, 0, 10, 12);

test('formatRelative', () => {
  assert.equal(formatRelative(NOW - 10_000, NOW), 'ahora mismo');
  assert.equal(formatRelative(NOW - 5 * 60_000, NOW), 'hace 5 minutos');
  assert.equal(formatRelative(NOW - 3 * 3_600_000, NOW), 'hace 3 horas');
  assert.equal(formatRelative(NOW - 86_400_000, NOW), 'ayer');
});

test('preview compacta espacios y recorta', () => {
  assert.equal(preview('hola\n\n  mundo'), 'hola mundo');
  assert.equal(preview(undefined), '');
  assert.equal(preview('abcdef', 3), 'abc…');
});
