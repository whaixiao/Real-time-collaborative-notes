import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { onValue } from 'firebase/database';
import type { User } from 'firebase/auth';
import { createNote, deleteOrLeaveNote, forgetNote, noteRef, userNotesRef, type Note } from '../lib/notes';
import { formatRelative, preview } from '../lib/time';

export function NotesList({ user }: { user: User }) {
  const navigate = useNavigate();
  const [noteIds, setNoteIds] = useState<string[] | null>(null);
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Índice de notas del usuario
  useEffect(
    () => onValue(userNotesRef(user.uid), (snap) => setNoteIds(Object.keys(snap.val() ?? {}))),
    [user.uid],
  );

  // Una suscripción por nota para ver títulos y cambios de otros en tiempo real
  useEffect(() => {
    if (!noteIds) return;
    const unsubscribers = noteIds.map((id) =>
      onValue(
        noteRef(id),
        (snap) => {
          if (snap.exists()) setNotes((prev) => ({ ...prev, [id]: snap.val() }));
        },
        // Sin permiso = la nota se borró o nos quitaron el acceso: limpiamos el índice
        () => forgetNote(id, user.uid),
      ),
    );
    return () => unsubscribers.forEach((unsub) => unsub());
  }, [noteIds, user.uid]);

  const visibleNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (noteIds ?? [])
      .filter((id) => notes[id])
      .map((id) => ({ id, ...notes[id] }))
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  }, [noteIds, notes, query]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      navigate(`/note/${await createNote(user)}`);
    } catch {
      setError('No se pudo crear la nota.');
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, note: Note) => {
    const isOwner = note.ownerId === user.uid;
    const message = isOwner
      ? `¿Eliminar «${note.title || 'Sin título'}» para todos los colaboradores?`
      : `¿Quitar «${note.title || 'Sin título'}» de tu lista? Dejarás de tener acceso.`;
    if (!window.confirm(message)) return;
    try {
      await deleteOrLeaveNote(id, note, user.uid);
      setNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch {
      setError('No se pudo eliminar la nota.');
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold">Mis notas</h1>
        <div className="flex gap-2">
          <label htmlFor="search" className="sr-only">Buscar notas</label>
          <input
            id="search"
            type="search"
            placeholder="Buscar…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 sm:w-56 px-3 py-2 rounded-lg border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            onClick={handleCreate}
            disabled={creating}
            className="shrink-0 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium transition-colors"
          >
            + Nueva nota
          </button>
        </div>
      </div>

      <p role="alert" className="text-sm text-red-600 mb-2">{error}</p>

      {noteIds === null ? (
        <p className="text-stone-500" role="status">Cargando notas…</p>
      ) : visibleNotes.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-stone-300 rounded-2xl">
          <p className="text-4xl mb-3" aria-hidden>🗒️</p>
          <p className="text-stone-600">
            {query ? 'Ninguna nota coincide con la búsqueda.' : 'Todavía no tienes notas. ¡Crea la primera!'}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleNotes.map((note) => {
            const collaborators = Object.keys(note.members ?? {}).length;
            return (
              <li key={note.id} className="group relative bg-white border border-stone-200 rounded-xl p-4 hover:shadow-md hover:border-stone-300 transition-all">
                <Link to={`/note/${note.id}`} className="block after:absolute after:inset-0">
                  <h2 className="font-semibold truncate pr-8">{note.title || 'Sin título'}</h2>
                </Link>
                <p className="mt-2 text-sm text-stone-600 line-clamp-3 min-h-[3.75rem]">
                  {preview(note.content) || <span className="italic text-stone-400">Nota vacía</span>}
                </p>
                <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
                  <span>{note.updatedAt ? formatRelative(note.updatedAt) : ''}</span>
                  {collaborators > 1 && <span title="Colaboradores">👥 {collaborators}</span>}
                </div>
                <button
                  onClick={() => handleDelete(note.id, note)}
                  className="absolute top-3 right-3 z-10 p-1 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 opacity-100 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                  aria-label={note.ownerId === user.uid ? `Eliminar ${note.title || 'nota sin título'}` : `Salir de ${note.title || 'nota sin título'}`}
                  title={note.ownerId === user.uid ? 'Eliminar' : 'Salir de la nota'}
                >
                  🗑️
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
