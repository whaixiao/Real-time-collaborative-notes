export function SetupScreen({ missing }: { missing: string[] }) {
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="max-w-lg w-full bg-white border border-stone-200 rounded-2xl p-8 shadow-sm">
        <h1 className="text-xl font-bold mb-2">Falta configurar Firebase</h1>
        <p className="text-stone-600 mb-4">
          Copia <code className="bg-stone-100 px-1 rounded">.env.example</code> a{' '}
          <code className="bg-stone-100 px-1 rounded">.env</code> y rellena los datos de tu proyecto. Faltan:
        </p>
        <ul className="font-mono text-sm bg-stone-100 rounded-lg p-4 space-y-1">
          {missing.map((key) => (
            <li key={key}>{key}</li>
          ))}
        </ul>
        <p className="text-sm text-stone-500 mt-4">Las instrucciones completas están en el README.</p>
      </div>
    </div>
  );
}
