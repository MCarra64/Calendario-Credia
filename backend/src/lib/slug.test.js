import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify } from './slug.js';

test('slugify elimina tildes y normaliza espacios', () => {
  assert.equal(slugify('Día Mundial de las Abejas'), 'dia-mundial-de-las-abejas');
});
test('slugify devuelve valor seguro para cadenas vacías', () => {
  assert.equal(slugify('   '), 'evento');
});
