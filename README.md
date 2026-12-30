# 🎉 ¡PRINGAO! — Party Game 3D Móvil en Tiempo Real

Juego web **Mobile-First** tipo *¿Quién es más probable?* inspirado en **Nintendo (Tomodachi Life / Mii)**, listo para jugar con hasta **15 amigos** desde **iOS y Android sin descargar ninguna app y sin configurar base de datos**.

---

## 🎮 ¡Jugar ahora directamente desde GitHub Pages!

Abre este enlace en el móvil y compártelo por WhatsApp con tus amigos:

**👉 https://coffeemr13.github.io/pringao-party-game/**

1. Uno pulsa **Crear Sala**, crea su Mii y comparte el **código de 4 letras** (o el enlace directo `?room=ABCD`).
2. Los demás pulsan **Unirse a Sala**, escriben el código, crean su Mii y entran al instante en la sala 3D.
3. ¡No hace falta Firebase ni servidores externos! Funciona en tiempo real mediante **WebRTC P2P cifrado (PeerJS)**: el móvil del anfitrión coordina la sala durante la partida.

---

## 🌿 Ramas de este repositorio

| Rama | Descripción |
| :--- | :--- |
| **`main`** *(producción / GitHub Pages)* | **Versión final completa** sin botón de bots ni etiquetas de prueba/`Demo local`, publicada automáticamente en GitHub Pages con multijugador P2P sin base de datos. |
| **`demo-local`** | Versión **con bots de prueba** (`+ Bot`) y respaldo local (`BroadcastChannel` + `localStorage`) para probar en solitario. |

---

## ✨ Características Principales

- **Sala 3D estilo Tomodachi Life** con hasta **15 Miis simultáneos** (sillas + cojines + cámara adaptable al número de jugadores e interacciones secretas 1 a 1).
- **Creador de Mii 3D con cámara libre** (`OrbitControls`):
  - **8 tonos de piel**, **6 formas de cabeza**, **16 estilos de ojos** (sprites oficiales *Tomodachi Life*), **12 bocas**, **10 cejas**, **6 narices 2D/3D** y lunar opcional.
  - **14 peinados 3D** (incluyendo cabeza **Calvo** lisa de una sola pieza con orejas 3D).
  - **9 prendas** con texturas mapeadas correctamente (Sudadera 33, Bufón, Bandana, Blazer, Suéter Mii, Jersey, Camiseta, Rayas, Chaleco).
  - **Accesorios 3D/papel** y **modo Selfie opcional** comprimido en cliente.
- **300 preguntas en español** (**100 Sencillo 😇**, **100 Picante 🌶️**, **100 Caótico 🌪️**) con **buscador**, activación/desactivación y preguntas personalizadas por sala.
- **Música y voces estilo Tomodachi Life**: pista de fondo en loop (`/audio/tomodachi_bgm.mp3`), SFX de marimba y síntesis vocal por formantes para cada Mii.
- **Votación 100% anónima**, cuenta atrás `3... 2... 1...` y **Pantalla Roja** (`¡PRINGADO/A!`) con vibración y sirena.

---

## 🛡️ Seguridad Implementada (Anti-Bot / Anti-XSS)

- **Cabeceras HTTP + CSP estricta** en [next.config.ts](next.config.ts) (en despliegues Node/Vercel) y `public/robots.txt` (`Disallow: /`).
- **Blindaje del anfitrión P2P** ([src/lib/peerRoomService.ts](src/lib/peerRoomService.ts)):
  - Límite de conexiones activas, límite de tamaño de paquete (`60 KB`) y *rate limit* por conexión.
  - **Identidad fijada por conexión**: ningún invitado puede suplantar el voto de otro ni ejecutar acciones exclusivas del anfitrión (cambiar tema, empezar ronda o saltar votación).
  - Si un jugador pierde conexión en mitad de una votación, se libera automáticamente para no congelar la partida.
- **Sanitización y anti-XSS** en [src/lib/security.ts](src/lib/security.ts) y [src/lib/imageUtils.ts](src/lib/imageUtils.ts): validación de `playerId`, limpieza de nombres/preguntas y bloqueo de `SVG` / payloads grandes en selfies.
- **Reglas opcionales de Firebase** ([database.rules.json](database.rules.json)) por si en algún momento decides conectar `NEXT_PUBLIC_FIREBASE_*` en Vercel (el juego cambia automáticamente de P2P a Firebase cuando esas variables existen).

---

## 💻 Desarrollo Local

```bash
npm install
npm run dev
```

Para generar el export estático igual que GitHub Pages:

```bash
GITHUB_PAGES=true npm run build
```
