# Texturas del editor (selector de imágenes)

Esta carpeta alimenta el botón **"Explorar texturas"** que aparece junto a los
campos *Texture* de **Particles** y **Subparticles** en el editor.

## Cómo añadir imágenes

1. Copia aquí la imagen. Nómbrala **exactamente** como se llama esa textura dentro
   del Clicker (mayúsculas y espacios incluidos): ese nombre, sin la extensión, es
   el valor que el editor escribe en el campo. Por ejemplo:

   ```
   dog paw.png
   ```

   (También vale nombrarla con el UUID de la textura, como las antiguas: entonces
   el campo se rellena con el UUID.)

2. Añade una entrada en [`manifest.json`](manifest.json) con el **nombre** que verás
   en el selector. GitHub Pages no puede listar la carpeta sola, por eso el manifest
   es la lista que lee el editor.

   ```json
   [
     { "file": "dog paw.png", "name": "Dog paw" },
     { "file": "galaxy.png", "name": "Galaxy" }
   ]
   ```

   Al elegir "Dog paw" en el editor, el campo se rellena con `dog paw` (el nombre
   del archivo **sin la extensión**).

## Formato del manifest

Array de objetos. Cada objeto admite:

| campo  | obligatorio | descripción                                                        |
|--------|-------------|--------------------------------------------------------------------|
| `file` | sí*         | nombre del archivo de imagen en esta carpeta, con extensión.       |
| `name` | recomendado | nombre mostrado en el selector (si falta, se usa el archivo sin extensión).|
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
