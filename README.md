# 🎉 ¡PRINGAO! — Party Game 3D Móvil en Tiempo Real

Juego web **Mobile-First** tipo *¿Quién es más probable?* inspirado en **Nintendo (Tomodachi Life / Mii)**, pensado para jugar con hasta **15 amigos** desde **iOS y Android sin descargar ninguna app**.

---

## 🌿 Ramas de este repositorio

| Rama | Descripción |
| :--- | :--- |
| **`main`** *(producción)* | **Versión final completa** sin botón de bots ni etiquetas de prueba/`Demo local`, lista para desplegar en Vercel y jugar con amigos en el móvil. |
| **`demo-local`** | Versión con **Modo Demo Local** (`BroadcastChannel` + `localStorage`) y botón **`+ Bot`** para probar partidas en solitario o desde varias pestañas sin configurar Firebase. |

---

## ✨ Características Principales

- **Sala 3D estilo Tomodachi Life** con hasta **15 Miis simultáneos** (sillas + cojines + cámara adaptable al número de jugadores e interacciones secretas 1 a 1).
- **Creador de Mii 3D con cámara libre** (`OrbitControls`):
  - **8 tonos de piel**, **6 formas de cabeza**, **16 estilos de ojos** (sprites oficiales *Tomodachi Life*), **12 bocas**, **10 cejas**, **6 narices 2D/3D** y lunar opcional.
  - **14 peinados 3D** (incluyendo cabeza **Calvo** lisa de una sola pieza con orejas 3D).
  - **9 prendas** con texturas mapeadas correctamente (Sudadera 33, Bufón, Bandana, Blazer, Suéter Mii, Jersey, Camiseta, Rayas, Chaleco).
  - **Accesorios 3D/papel** (gafas Mii, redondas, de sol, gorra, corona, lazo, perilla 3D, bigote, barba) y **modo Selfie opcional** comprimido en cliente.
- **300 preguntas en español** (**100 Sencillo 😇**, **100 Picante 🌶️**, **100 Caótico 🌪️**) con **buscador**, activación/desactivación y preguntas personalizadas por sala.
- **Música y voces estilo Tomodachi Life**: pista de fondo en loop (`/audio/tomodachi_bgm.mp3`), SFX de marimba y síntesis vocal por formantes para cada Mii.
- **Votación 100% anónima**, cuenta atrás `3... 2... 1...` y **Pantalla Roja** (`¡PRINGADO/A!`) con vibración y sirena.

---

## 🛡️ Seguridad Implementada (Anti-Bot / Anti-XSS)

Esta web incluye varias capas de protección desde el código y para Firebase:

1. **Cabeceras HTTP de seguridad en [next.config.ts](next.config.ts)**:
   - `Content-Security-Policy` (CSP estricta sin orígenes externos no autorizados), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` y `poweredByHeader: false`.
2. **Bloqueo de rastreadores en [public/robots.txt](public/robots.txt)**: `Disallow: /` para evitar que bots e indexadores rastreen el juego.
3. **Validación, sanitización y límite de peticiones en [src/lib/security.ts](src/lib/security.ts)**:
   - Validación estricta de `playerId` y código de sala (previene *path traversal* en Firebase).
   - Limpieza de caracteres de control/invisibles en nombres y preguntas personalizadas.
   - Validación estricta de selfies (`data:image/jpeg|png|webp;base64,...`, bloqueo de `SVG`/XSS y tamaño máximo `45 KB` tras comprimir; `10 MB` máximo al subir).
   - **Rate limiting** en cliente para creación/búsqueda de salas, votos y preguntas personalizadas.
4. **Firebase Anonymous Auth** ([src/lib/firebase.ts](src/lib/firebase.ts)): autentica de forma invisible a cada jugador móvil para que las reglas rechacen bots sin sesión (`auth != null`).
5. **Reglas estrictas de Firebase Realtime Database** en [database.rules.json](database.rules.json):
   - Impide listar o raspar todas las salas activas (`.read: false` y `.write: false` en raíz y en `/rooms`).
   - Exige `auth != null` y códigos de 4 caracteres `[A-Z2-9]{4}`.
   - Valida estructura, longitudes de nombre/preguntas/selfie, máximo de rondas y que cada voto pertenezca a jugadores reales de esa sala.

> **Recomendación extra en producción (Firebase Console):**
> Activa **Firebase App Check** (con **reCAPTCHA v3**) y **Anonymous Sign-In** en **Authentication → Sign-in method** para blindar la base de datos contra bots automatizados fuera de tu dominio de Vercel.

---

## 🔥 Paso a Paso: Conectar Firebase Realtime Database (Gratis)

1. Ve a [console.firebase.google.com](https://console.firebase.google.com/) y crea un proyecto (ej. `pringao-party`).
2. Ve a **Compilación → Authentication → Comenzar → Anónimo** y actívalo.
3. Ve a **Compilación → Realtime Database → Crear base de datos** (elige `europe-west1` o tu región más cercana).
4. En **Realtime Database → Reglas**, pega exactamente el contenido de **`database.rules.json`** de este repositorio y pulsa **Publicar**.
5. En **Configuración del proyecto → Tus apps → Web (`</>`)**, registra la app y copia las 7 claves `firebaseConfig`.
6. Para ejecutar en local, duplica `.env.example` a `.env.local` y rellena las variables `NEXT_PUBLIC_FIREBASE_*`.

---

## ☁️ Desplegar Gratis en Vercel (para jugar en el móvil)

1. Entra en [vercel.com](https://vercel.com/) e inicia sesión con tu cuenta de GitHub (`coffeeMr13`).
2. Haz clic en **Add New → Project** e importa **`coffeeMr13/pringao-party-game`** (desplegará la rama **`main`** por defecto).
3. En **Environment Variables**, añade las 7 variables `NEXT_PUBLIC_FIREBASE_*` de tu proyecto de Firebase:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_DATABASE_URL`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
4. Pulsa **Deploy**. En ~1 minuto tendrás tu enlace HTTPS listo para compartir por WhatsApp y jugar con tus amigos desde cualquier móvil.
5. **Seguridad adicional en Google Cloud Console**: restringe tu `API Key` de Firebase por *HTTP referrer* a tu dominio `https://tu-proyecto.vercel.app/*`.

---

## 💻 Desarrollo Local

```bash
npm install
npm run dev
```

Para probar en solitario con **bots** sin Firebase, cambia a la rama `demo-local`:

```bash
git checkout demo-local
npm run dev
```
