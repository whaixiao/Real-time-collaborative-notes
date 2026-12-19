import { useEffect, useState } from 'react';
import { onDisconnect, onValue, remove, set } from 'firebase/database';
import type { User } from 'firebase/auth';
import { displayName, presenceRef, type PresenceUser } from '../lib/notes';

/** Registra al usuario como presente en la nota y muestra quién más la tiene abierta. */
export function Presence({ noteId, user }: { noteId: string; user: User }) {
  const [present, setPresent] = useState<[string, PresenceUser][]>([]);

  useEffect(() => {
    const mine = presenceRef(noteId, user.uid);
    // Si se cierra la pestaña o se pierde la conexión, Firebase borra la presencia
    onDisconnect(mine).remove();
    set(mine, { name: displayName(user), photoURL: user.photoURL });

    const unsubscribe = onValue(presenceRef(noteId), (snap) =>
      setPresent(Object.entries((snap.val() ?? {}) as Record<string, PresenceUser>)),
    );
    return () => {
      unsubscribe();
      remove(mine);
    };
  }, [noteId, user]);

  const others = present.filter(([uid]) => uid !== user.uid);

  return (
    <div className="flex items-center gap-2" aria-label="Personas conectadas">
      <div className="flex -space-x-2">
        {present.map(([uid, p]) =>
          p.photoURL ? (
            <img
              key={uid}
              src={p.photoURL}
              alt={p.name}
              title={p.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full ring-2 ring-white"
            />
          ) : (
            <span
              key={uid}
              title={p.name}
              className="w-8 h-8 rounded-full ring-2 ring-white bg-indigo-100 text-indigo-700 grid place-items-center text-sm font-semibold"
            >
              {p.name.charAt(0).toUpperCase()}
            </span>
          ),
        )}
      </div>
      <span className="text-xs text-stone-500 hidden sm:inline">
        {others.length === 0 ? 'Solo tú' : `${others.length + 1} conectados`}
      </span>
    </div>
  );
}
