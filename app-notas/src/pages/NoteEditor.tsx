import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { onValue } from 'firebase/database';
import type { User } from 'firebase/auth';
import { joinNote, noteRef, saveNote, type Note } from '../lib/notes';
import { formatRelative } from '../lib/time';
import { Presence } from '../components/Presence';

const SAVE_DELAY_MS = 600;

type Status = 'loading' | 'saved' | 'saving' | 'error' | 'notfound';
type Patch = Partial<Pick<Note, 'title' | 'content'>>;

const STATUS_LABEL: Record<Status, string> = {
  loading: 'Cargando…',
  saving: 'Guardando…',
  saved: 'Guardado',
  error: 'Error al guardar',
  notfound: '',
};

export function NoteEditor({ user }: { user: User }) {
  const { noteId = '' } = useParams();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [meta, setMeta] = useState<Pick<Note, 'updatedAt' | 'updatedBy' | 'ownerId'> | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [copied, setCopied] = useState(false);

  // Cambios locales aún no enviados. Mientras existan, no se pisa lo que escribe el usuario
  const pending = useRef<Patch>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const patch = pending.current;
    if (Object.keys(patch).length === 0) return;
    pending.current = {};
    saveNote(noteId, user, patch).then(
      () => setStatus(Object.keys(pending.current).length ? 'saving' : 'saved'),
      () => setStatus('error'),
    );
  }, [noteId, user]);

  // Unirse a la nota (por si llegamos con un enlace compartido) y escuchar cambios
  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;

    joinNote(noteId, user.uid).then(
      () => {
        if (cancelled) return;
        unsubscribe = onValue(
          noteRef(noteId),
          (snap) => {
            const note = snap.val() as Note | null;
            if (!note) return setStatus('notfound');
            // Un solo listener (con refs) evita volver a suscribirse en cada pulsación
            if (pending.current.title === undefined) setTitle(note.title ?? '');
            if (pending.current.content === undefined) setContent(note.content ?? '');
            setMeta({ updatedAt: note.updatedAt, updatedBy: note.updatedBy, ownerId: note.ownerId });
            setStatus((s) => (s === 'loading' ? 'saved' : s));
          },
          () => setStatus('notfound'),
        );
      },
      () => setStatus('notfound'),
    );

    return () => {
      cancelled = true;
      unsubscribe();
      flush(); // no perder lo último escrito al salir de la nota
    };
  }, [noteId, user.uid, flush]);

  // Aviso del navegador si se intenta cerrar con cambios sin guardar
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const schedule = (patch: Patch) => {
    pending.current = { ...pending.current, ...patch };
    setStatus('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copia este enlace para compartir la nota:', window.location.href);
    }
  };

  if (status === 'notfound') {
    return (
      <div className="text-center py-20">
        <p className="text-4xl mb-3" aria-hidden>🔍</p>
        <h1 className="text-xl font-semibold">Esta nota no existe o fue eliminada</h1>
        <Link to="/" className="mt-4 inline-block text-indigo-600 hover:underline">Volver a mis notas</Link>
      </div>
    );
  }

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="text-sm text-stone-600 hover:text-stone-900">← Mis notas</Link>
        <div className="flex items-center gap-3">
          {status !== 'loading' && <Presence noteId={noteId} user={user} />}
          <button
            onClick={share}
            className="px-3 py-1.5 text-sm rounded-md bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            {copied ? '¡Enlace copiado!' : 'Compartir'}
          </button>
        </div>
      </div>

      <article className="bg-white border border-stone-200 rounded-2xl shadow-sm p-5 sm:p-8">
        <label htmlFor="note-title" className="sr-only">Título</label>
        <input
          id="note-title"
          value={title}
          maxLength={200}
          disabled={status === 'loading'}
          onChange={(e) => {
            setTitle(e.target.value);
            schedule({ title: e.target.value });
          }}
          placeholder="Sin título"
          className="w-full text-2xl sm:text-3xl font-bold outline-none placeholder:text-stone-300 bg-transparent"
        />
        <label htmlFor="note-content" className="sr-only">Contenido</label>
        <textarea
          id="note-content"
          value={content}
          maxLength={100_000}
          disabled={status === 'loading'}
          onChange={(e) => {
            setContent(e.target.value);
            schedule({ content: e.target.value });
          }}
          placeholder="Empieza a escribir… los cambios se guardan y se sincronizan solos."
          className="mt-4 w-full min-h-[55vh] resize-y outline-none leading-relaxed text-stone-800 placeholder:text-stone-400 bg-transparent"
        />
      </article>

      <footer className="flex flex-wrap justify-between gap-2 text-xs text-stone-500">
        <span aria-live="polite" className={status === 'error' ? 'text-red-600' : undefined}>
          {STATUS_LABEL[status]}
          {meta?.updatedAt && status === 'saved' && ` · editado ${formatRelative(meta.updatedAt)} por ${meta.updatedBy ?? 'alguien'}`}
        </span>
        <span>
          {words} {words === 1 ? 'palabra' : 'palabras'} · {content.length} caracteres
        </span>
      </footer>
    </div>
  );
}
