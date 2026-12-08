# Texturas del editor (selector de imágenes)

Esta carpeta alimenta el botón **"Explorar texturas"** que aparece junto a los
campos *Texture* de **Particles** y **Subparticles** en el editor.

## Cómo añadir imágenes

1. Copia aquí la imagen. Nómbrala con el **UUID** de la textura en Second Life,
   que es el valor que el HUD guarda. Por ejemplo:

   ```
   e80b271d-0a93-38eb-ad25-97eeb33e386a.png
   ```

2. Añade una entrada en [`manifest.json`](manifest.json) con su **nombre coloquial**
   (el que verás en el selector). GitHub Pages no puede listar la carpeta sola, por
   eso el manifest es la lista que lee el editor.

   ```json
   [
     { "file": "e80b271d-0a93-38eb-ad25-97eeb33e386a.png", "name": "Stars" },
     { "file": "a1b2c3d4-0000-1111-2222-333344445555.png", "name": "Sparkles" }
   ]
   ```

   Al elegir "Stars" en el editor, el campo se rellena con
   `e80b271d-0a93-38eb-ad25-97eeb33e386a` (el nombre del archivo **sin la extensión**).

## Formato del manifest

Array de objetos. Cada objeto admite:

| campo  | obligatorio | descripción                                                        |
|--------|-------------|--------------------------------------------------------------------|
| `file` | sí*         | nombre del archivo de imagen en esta carpeta, con extensión.       |
| `name` | recomendado | nombre coloquial mostrado en el selector (si falta, se usa el UUID).|
| `uuid` | opcional    | valor a escribir en el campo. Por defecto = `file` sin extensión.  |

\* Puedes dar solo `uuid` en vez de `file`; en ese caso se asume `<uuid>.png`.

## Atajo (opcional)

En lugar de editar el manifest a mano, puedes ejecutar:

```powershell
./update-manifest.ps1
```

Escanea las imágenes de esta carpeta y añade al manifest las que falten (con
`name` vacío para que lo rellenes), **conservando** los nombres que ya pusiste.
No borra nada por su cuenta.
