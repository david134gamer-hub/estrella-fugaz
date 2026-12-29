# estrella-fugaz

Juego arcade web **Estrella Fugaz**.

## Cómo jugar

Mueve la nave con las flechas o WASD, recoge estrellas y monedas, completa objetivos y evita los meteoritos. La dificultad aumenta gradualmente con la puntuación; cada 200 puntos subes un nivel y cada cinco niveles aparece un alien que te persigue. La frecuencia de meteoritos se mantiene tranquila hasta el nivel 2,5 y luego recupera gradualmente el ritmo anterior. El alien se vuelve más rápido con cada aparición y el contacto cuesta una vida. Pulsa **Espacio** para abrir la tienda: las monedas recogidas durante la partida sirven para comprar una torreta y mejorar sus salvas de cohetes y su rapidez de disparo. Cada cohete apunta a su propio objetivo: los meteoritos más cercanos a la nave y el alien. Al derrotar al alien desaparece y recompensa con 100 créditos y 5 monedas. El progreso se guarda en el navegador de cada jugador.

## Cómo modificar el juego

Puedes editar los archivos desde GitHub: abre `index.html`, `styles.css` o `game.js`, pulsa el lápiz (**Edit this file**) y guarda los cambios con **Commit changes**. También puedes clonar este repositorio y trabajar en tu ordenador.

- `index.html`: interfaz y contenido.
- `styles.css`: diseño y estilos.
- `game.js`: reglas, controles, objetivos y recompensas.

Para publicar el juego, activa GitHub Pages en **Settings → Pages → Build and deployment → Deploy from a branch**, selecciona la rama `main` y la carpeta `/(root)`, y pulsa **Save**. Cuando el despliegue termine, estará disponible en https://david134gamer-hub.github.io/estrella-fugaz/.

Después de activarlo, los cambios publicados en `main` se reflejan en el sitio cuando termine el despliegue.
