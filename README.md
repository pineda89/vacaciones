# Me voy de vacaciones

Landing animada en pixel art: un fontanero bigotudo cruza el mapa arrastrando la
maleta, se va cruzando con compañeros de trabajo que le preguntan cosas, él
contesta, y acaba en la playa con confeti. Luego vuelve a empezar. Con los ocho
personajes de serie, la vuelta completa dura algo más de un minuto.

Sin dependencias, sin build, sin npm. Todo el pixel art está dibujado por código,
así que no hay ningún asset de terceros.

## Editar los textos

Todo lo que se lee en la web sale de [`dialogos.yaml`](dialogos.yaml). No hace
falta tocar código ni reconstruir nada: se edita el fichero y se recarga el
navegador.

```yaml
title: "ME VOY DE VACACIONES"
subtitle: "Fuera de cobertura. Fuera de Slack. Fuera."

hero:
  name: "Dani"
  text_speed: 45      # caracteres por segundo
  bubble_hold: 1.3    # segundos que aguanta el bocadillo ya escrito

encounters:
  - npc: "El jefe"
    style: tie
    question: "¿Y el deploy del viernes?"
    answer: "El viernes yo ya soy agua salada."

ending:
  sign: "VACACIONES"
  message: "Vuelvo el 1 de septiembre."
  hold: 5.5           # segundos de fiesta antes de reiniciar

footer: "Si has llegado hasta aquí, tú también necesitas vacaciones."
```

Añadir, quitar o reordenar personajes es añadir, quitar o reordenar elementos de
`encounters`: el mapa se hace más largo o más corto solo. Las claves están en
inglés por convención del proyecto; los textos, en español.

**Los nombres son opcionales.** Tanto `npc` como `hero.name` se pueden dejar en
`""` o quitar directamente: el bocadillo sale sin etiqueta y se ajusta al texto.
No hay nombre de relleno. Lo único obligatorio de cada encuentro es `question` y
`answer`; si falta alguno, la página lo dice en pantalla.

Estilos disponibles para `style`:

| Estilo             | Aspecto                                       |
|--------------------|-----------------------------------------------|
| `tie`              | camisa blanca y corbata                       |
| `hoodie`           | sudadera con capucha y cascos                 |
| `bun`              | moño                                          |
| `cap`              | gorra                                         |
| `bald`             | calvo                                         |
| `plain`            | pelo normal (valor por defecto)               |
| `ponytail_blonde`  | coleta rubia                                  |
| `ponytail_dark`    | coleta morena                                 |
| `loose_blonde`     | melena rubia suelta, complexión más ancha     |

Los estilos se componen de tres piezas en `src/sprites.js`: `head` (las tres
filas de arriba), `hair` (el pelo que cae por debajo de la cabeza, opcional) y
`body` (`standard` o `round`). Para inventar un personaje nuevo basta con
combinarlas de otra manera y darle una paleta.

Un par de detalles del YAML: `message` admite `\n` entre comillas dobles para
partir la línea, y si `dialogos.yaml` tiene un error se ve el motivo en pantalla
en lugar de una página en blanco.

Lo único que no sale del YAML es el enlace a GitHub del pie: está en
`index.html`, con el icono como SVG en línea para que no dependa de internet.

## Ver en local

La página carga `dialogos.yaml` con `fetch`, así que necesita servirse por HTTP:
abrir `index.html` a pelo con `file://` no funciona.

```sh
./run.sh          # http://localhost:8000
```

## Desplegar con Docker

Imagen estática sobre `nginx:alpine`, que publica arm64 y arm/v7, así que
construye en la Raspberry sin flags raros.

```sh
docker compose up -d --build     # http://<raspberry>:8080
```

`dialogos.yaml` se monta como volumen, no se hornea en la imagen: se edita el
fichero en la Raspberry, se recarga el navegador y ya está. Solo hace falta
reconstruir si se toca el código.

Para cambiar el puerto, se edita `ports` en `docker-compose.yml`.

## Cómo está montado

| Fichero            | Qué hace                                                        |
|--------------------|-----------------------------------------------------------------|
| `dialogos.yaml`    | todos los textos                                                 |
| `src/yaml.js`      | parser YAML mínimo (el subconjunto que usa el fichero anterior)  |
| `src/sprites.js`   | sprites como matrices de caracteres + paletas                    |
| `src/scene.js`     | motor: cámara, parallax, costa, máquina de estados de diálogo    |
| `src/main.js`      | carga y valida la configuración, arranca la escena               |
| `index.html`       | estructura                                                       |
| `style.css`        | marco retro y bocadillos                                         |
| `docker/nginx.conf`| configuración de nginx                                           |

La escena se dibuja en un canvas de 320×180 que CSS escala con
`image-rendering: pixelated`. Los bocadillos no se dibujan en el canvas: son
elementos del DOM posicionados sobre él, así el texto se lee nítido y se ajusta
solo sin necesidad de una fuente de mapa de bits.
