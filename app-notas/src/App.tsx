import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, missingConfig } from './firebase';
import { Login } from './components/Login';
import { SetupScreen } from './components/SetupScreen';
import { NotesList } from './pages/NotesList';
import { NoteEditor } from './pages/NoteEditor';

function Spinner() {
  return (
    <div className="min-h-screen grid place-items-center text-stone-500" role="status">
      Cargando…
    </div>
  );
}

function AuthenticatedApp() {
  // undefined = todavía no sabemos si hay sesión
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) return <Spinner />;
  if (!user) return <Login />;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/80 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <Link to="/" className="font-bold text-lg tracking-tight">
            📝 Notas<span className="text-indigo-600">Live</span>
          </Link>
          <div className="flex items-center gap-3">
            {user.photoURL && (
              <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full" />
            )}
            <span className="hidden sm:inline text-sm text-stone-600">{user.displayName ?? user.email}</span>
            <button
              onClick={() => signOut(auth)}
              className="text-sm px-3 py-1.5 rounded-md border border-stone-300 hover:bg-stone-100 transition-colors"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<NotesList user={user} />} />
          <Route path="/note/:noteId" element={<NoteEditor user={user} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  if (missingConfig.length > 0) return <SetupScreen missing={missingConfig} />;
  return (
    <BrowserRouter>
      <AuthenticatedApp />
    </BrowserRouter>
  );
}
