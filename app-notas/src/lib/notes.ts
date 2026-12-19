import { push, ref, remove, serverTimestamp, set, update } from 'firebase/database';
import type { User } from 'firebase/auth';
import { db } from '../firebase';

/**
 * Modelo de datos en Realtime Database:
 *   notes/{noteId}          { title, content, ownerId, members: { uid: true }, createdAt, updatedAt, updatedBy }
 *   userNotes/{uid}/{id}    true   → índice de las notas de cada usuario
 *   presence/{noteId}/{uid} { name, photoURL } → quién tiene la nota abierta
 * Las reglas de acceso están en database.rules.json.
 */
export interface Note {
  title: string;
  content: string;
  ownerId: string;
  members: Record<string, true>;
  createdAt: number;
  updatedAt: number;
  updatedBy?: string;
}

export interface PresenceUser {
  name: string;
  photoURL: string | null;
}

export const noteRef = (noteId: string) => ref(db, `notes/${noteId}`);
export const userNotesRef = (uid: string) => ref(db, `userNotes/${uid}`);
export const presenceRef = (noteId: string, uid?: string) =>
  ref(db, uid ? `presence/${noteId}/${uid}` : `presence/${noteId}`);

export const displayName = (user: User) => user.displayName ?? user.email ?? 'Anónimo';

export async function createNote(user: User): Promise<string> {
  const id = push(ref(db, 'notes')).key!;
  await set(noteRef(id), {
    title: '',
    content: '',
    ownerId: user.uid,
    members: { [user.uid]: true },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: displayName(user),
  });
  await set(ref(db, `userNotes/${user.uid}/${id}`), true);
  return id;
}

/** Se une a una nota compartida por enlace (falla si la nota no existe). */
export async function joinNote(noteId: string, uid: string): Promise<void> {
  await set(ref(db, `notes/${noteId}/members/${uid}`), true);
  await set(ref(db, `userNotes/${uid}/${noteId}`), true);
}

export function saveNote(noteId: string, user: User, patch: Partial<Pick<Note, 'title' | 'content'>>) {
  return update(noteRef(noteId), { ...patch, updatedAt: serverTimestamp(), updatedBy: displayName(user) });
}

/** El propietario borra la nota; un colaborador solo la quita de su lista. */
export async function deleteOrLeaveNote(noteId: string, note: Note | null, uid: string): Promise<void> {
  if (note?.ownerId === uid) {
    await remove(noteRef(noteId));
  } else if (note) {
    await remove(ref(db, `notes/${noteId}/members/${uid}`));
  }
  await forgetNote(noteId, uid);
}

export const forgetNote = (noteId: string, uid: string) => remove(ref(db, `userNotes/${uid}/${noteId}`));
