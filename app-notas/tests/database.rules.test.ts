// Tests de las reglas de seguridad contra el emulador de Firebase.
// Ejecutar con: pnpm test:rules  (necesita Java para el emulador)
import { after, before, beforeEach, test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

let env: RulesTestEnvironment;

const note = (owner: string) => ({
  title: 'Nota',
  content: 'Hola',
  ownerId: owner,
  members: { [owner]: true },
  createdAt: 1,
  updatedAt: 1,
});

const as = (uid: string) => env.authenticatedContext(uid).database();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notas',
    database: { rules: readFileSync('database.rules.json', 'utf8'), host: '127.0.0.1', port: 9000 },
  });
});

after(() => env.cleanup());

beforeEach(async () => {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled((ctx) => ctx.database().ref('notes/n1').set(note('alice')));
});

test('solo se puede crear una nota como propietario de uno mismo', async () => {
  await assertSucceeds(as('alice').ref('notes/n2').set(note('alice')));
  await assertFails(as('alice').ref('notes/n3').set(note('bob')));
  await assertFails(env.unauthenticatedContext().database().ref('notes/n4').set(note('alice')));
});

test('quien no es miembro no puede leer ni editar', async () => {
  await assertFails(as('bob').ref('notes/n1').get());
  await assertFails(as('bob').ref('notes/n1').update({ content: 'pirata' }));
});

test('con el enlace, un usuario se une y puede editar', async () => {
  await assertSucceeds(as('bob').ref('notes/n1/members/bob').set(true));
  await assertSucceeds(as('bob').ref('notes/n1').get());
  await assertSucceeds(as('bob').ref('notes/n1').update({ content: 'editado por bob' }));
});

test('no se puede unir a una nota inexistente ni añadir a otros', async () => {
  await assertFails(as('bob').ref('notes/no-existe/members/bob').set(true));
  await assertFails(as('bob').ref('notes/n1/members/carol').set(true));
});

test('solo el propietario puede borrar la nota y nadie puede cambiar el propietario', async () => {
  await as('bob').ref('notes/n1/members/bob').set(true);
  await assertFails(as('bob').ref('notes/n1').remove());
  await assertFails(as('bob').ref('notes/n1/ownerId').set('bob'));
  await assertSucceeds(as('alice').ref('notes/n1').remove());
});

test('validación de tipos y tamaños', async () => {
  await assertFails(as('alice').ref('notes/n1/content').set(123));
  await assertFails(as('alice').ref('notes/n1/title').set('x'.repeat(201)));
});

test('el índice userNotes y la presencia son privados', async () => {
  await assertSucceeds(as('alice').ref('userNotes/alice/n1').set(true));
  await assertFails(as('bob').ref('userNotes/alice').get());
  await assertFails(as('bob').ref('userNotes/alice/n1').set(true));

  await assertSucceeds(as('alice').ref('presence/n1/alice').set({ name: 'Alice', photoURL: null }));
  await assertFails(as('bob').ref('presence/n1').get());
  await assertFails(as('bob').ref('presence/n1/alice').remove());
});
