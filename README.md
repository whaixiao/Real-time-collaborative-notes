# 📝 NotasLive · Notas colaborativas en tiempo real

[![CI](https://github.com/whaixiao/Real-time-collaborative-notes/actions/workflows/ci.yml/badge.svg)](https://github.com/whaixiao/Real-time-collaborative-notes/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)

Aplicación de notas donde varias personas editan la misma nota a la vez y ven los cambios de los demás al instante. Construida con React + TypeScript sobre Firebase Realtime Database y Authentication.

| Lista de notas | Editor con colaboradores conectados |
| :---: | :---: |
| ![Lista de notas con búsqueda, vista previa y número de colaboradores](docs/screenshots/lista.png) | ![Editor con tres personas conectadas, estado de guardado y último editor](docs/screenshots/editor.png) |

<sub>Capturas con datos y usuarios de ejemplo.</sub>

## ✨ Funcionalidades

- **Varias notas por usuario**: crear, buscar (por título y contenido), vista previa y borrar.
- **Colaboración por enlace**: el botón *Compartir* copia la URL de la nota. Quien la abre con su cuenta de Google pasa a ser colaborador.
- **Sincronización en tiempo real** del título y el contenido entre todos los dispositivos.
- **Presencia**: avatares de quién tiene la nota abierta. Se limpian solos al cerrar la pestaña o perder la conexión (`onDisconnect`).
- **Guardado automático con *debounce*** (600 ms). Muestra el estado (*Guardando… / Guardado*) y quién hizo la última edición. Al salir de la nota se guarda lo pendiente y el navegador avisa si intentas cerrar con cambios sin guardar.
- **Permisos**: solo el propietario puede borrar una nota; un colaborador solo puede salir de ella.
- **Reglas de seguridad** de Realtime Database, probadas con tests contra el emulador de Firebase.
- **Login con Google** con mensajes claros (por ejemplo, si el navegador bloquea la ventana emergente).

## 🏗️ Modelo de datos y seguridad

```
notes/{noteId}            { title, content, ownerId, members: { uid: true }, createdAt, updatedAt, updatedBy }
userNotes/{uid}/{noteId}  true                 ← índice de las notas de cada usuario
presence/{noteId}/{uid}   { name, photoURL }   ← quién está conectado
```

Las reglas ([`database.rules.json`](app-notas/database.rules.json)) garantizan que:

| Acción | Quién |
| :-- | :-- |
| Leer o editar una nota | Solo sus miembros |
| Unirse a una nota (`members/{uid}`) | Un usuario autenticado, solo a sí mismo y solo si la nota existe (el ID es imposible de adivinar, así que funciona como enlace privado) |
| Borrar la nota o cambiar `ownerId` | Solo el propietario / nadie |
| Leer `userNotes/{uid}` | Solo ese usuario |
| Ver la presencia de una nota | Solo sus miembros |

Además se valida el tipo y el tamaño de los campos (título ≤ 200 caracteres y contenido ≤ 100 000).

### Concurrencia

La escritura es *last-write-wins* a nivel de campo. Mientras escribes, los cambios remotos no sobrescriben tu texto. Si dos personas editan exactamente a la vez, gana el último guardado. El siguiente paso natural sería un CRDT (por ejemplo, [Yjs](https://yjs.dev)) para fusionar ediciones a nivel de carácter.

## 🚀 Puesta en marcha

1. Crea un proyecto en [Firebase](https://console.firebase.google.com) y activa:
   - **Authentication** → proveedor **Google**
   - **Realtime Database**
2. Configura la app:
   ```bash
   cd app-notas
   cp .env.example .env    # rellena los valores de tu proyecto (Configuración del proyecto → Tus apps)
   pnpm install
   pnpm dev                # http://localhost:5173
   ```
   Si falta alguna variable, la app muestra qué hay que configurar en lugar de fallar.
3. Publica las reglas de seguridad y, si quieres, despliega en Firebase Hosting:
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add
   pnpm build && npx firebase-tools deploy
   ```

## 🧪 Tests

```bash
pnpm lint
pnpm test          # utilidades (node:test)
pnpm test:rules    # reglas de seguridad en el emulador de Firebase (requiere Java 25+)
```

GitHub Actions ejecuta todo en cada push y pull request.

## 📁 Estructura

```
app-notas/
├── database.rules.json     # Reglas de seguridad
├── firebase.json           # Configuración de Hosting y Database
├── tests/                  # Tests de las reglas (emulador)
└── src/
    ├── firebase.ts         # Inicialización y comprobación del .env
    ├── lib/notes.ts        # Capa de datos (crear, unirse, guardar, borrar)
    ├── lib/time.ts         # Formato de fechas relativas y vista previa
    ├── pages/              # NotesList, NoteEditor
    └── components/         # Login, Presence, SetupScreen
```

## 🛠️ Tecnologías

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Firebase Realtime Database · Firebase Authentication · pnpm
