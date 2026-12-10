# PlayGround

## 🍕 5 Noches con tu Tío Alfredo

Fan game 3D de terror y humor inspirado en *Five Nights at Freddy's*, hecho con Three.js y Web Audio. Todo (escenario, animatrónicos, texturas, sonido) se genera por procedimientos en el navegador: no hay modelos ni archivos de audio externos.

### Cómo jugar

Abre `index.html` con un servidor local (por ejemplo `python3 -m http.server`) o ejecuta `./start.sh` si usas el entorno de OMGithub.

- **Ratón**: mirar (con bloqueo de puntero; si el navegador lo bloquea, arrastra para mirar y haz clic para disparar).
- **Clic**: disparar al animatrónico que entre en la oficina.
- **R**: recargar el revólver (6 balas + 18 de reserva).
- **C / Tab**: abrir y cerrar el monitor de cámaras.
- **1–6 o mapa**: cambiar de cámara.
- **P**: pausa. **M**: silencio.
- En móvil: arrastra para mirar y usa los botones en pantalla. El juego admite orientación vertical y horizontal.

### Mecánicas

- Cinco noches con dificultad creciente; el progreso se guarda en `localStorage`.
- Seis cámaras, animatrónicos que avanzan por rutas distintas y un temporizador de turno de 96 segundos por noche.
- Los animatrónicos pueden ponerse a **perrear** delante de una cámara: mientras lo hacen, se distraen y no avanzan.
- Cuando uno entra en la oficina aparece una flecha de aviso; gira, apunta y dispara antes de que te alcance.
- **Franco**, el pingüino secreto, aparece de forma muy poco probable. Si lo ves en la oficina, no hay nada que disparar: espera a morir.

### Créditos

Proyecto no oficial, sin relación con Scott Cawthon ni Steel Wool Studios. Hecho para navegador con Three.js (incluido en `vendor/`).

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Created using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/FrancoPingu/PlayGround)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/FrancoPingu/PlayGround)

- 🎮 [Open the project](https://go.ondev.store/FrancoPingu/PlayGround).
- ✨ [Remix this project](https://go.ondev.store/FrancoPingu/PlayGround?remix=1).
- 💻 [Explore the source](https://github.com/FrancoPingu/PlayGround).
- 🛠️ [Check build runs](https://github.com/FrancoPingu/PlayGround/actions).
- 🐛 [Report an issue](https://github.com/FrancoPingu/PlayGround/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/FrancoPingu).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
<!-- omgithub:readme:end -->
