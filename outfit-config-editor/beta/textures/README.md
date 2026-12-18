# Texturas del editor (selector de imágenes)

Esta carpeta alimenta el botón **"Explorar texturas"** que aparece junto a los
campos *Texture* de las capas de partículas en el editor.

## Contrato con el HUD

El HUD busca las texturas **por nombre** en el inventario del prim **link 3** del
Clicker (`sc_subparticle_emitter_one`, donde vive `subparticles.lsl`). Por eso:

- El `name` de cada entrada del manifest debe ser **idéntico** (mayúsculas,
  espacios y símbolos incluidos) al nombre de la textura dentro de ese prim.
- Toda textura del manifest tiene que estar en el link 3; si no está, el HUD usa
  la textura por defecto de la capa.
- Los nombres no pueden contener `;`, `|` ni `"` (son separadores del formato).
- Un UUID escrito a mano sigue funcionando.

Texturas por defecto de cada capa (también deben estar en el link 3):

| Capa      | Nombre              |
|-----------|---------------------|
| Principal | `Cloud (default)`   |
| Sub 1     | `Sparkle (default)` |
| Sub 2     | `Hearts (default)`  |

## Cómo añadir imágenes

1. Copia aquí la imagen (el nombre del archivo da igual; si es el UUID de la
   textura en SL, el editor también reconocerá ese UUID).
2. Añade una entrada en [`manifest.json`](manifest.json) con el nombre exacto que
   tiene la textura en el Clicker. GitHub Pages no puede listar la carpeta sola,
   por eso el manifest es la lista que lee el editor.

   ```json
   [
     { "file": "e80b271d-0a93-38eb-ad25-97eeb33e386a.png", "name": "Stars" }
   ]
   ```

   Al elegir "Stars" en el editor, el campo se rellena con `Stars`.

3. Mete la textura con ese mismo nombre en el link 3 del Clicker.

## Formato del manifest

Array de objetos. Cada objeto admite:

| campo  | obligatorio | descripción                                                        |
|--------|-------------|--------------------------------------------------------------------|
| `file` | sí*         | nombre del archivo de imagen en esta carpeta, con extensión.       |
| `name` | sí          | nombre exacto de la textura en el link 3 del Clicker; es el valor que se escribe. |
| `uuid` | opcional    | UUID de la textura en SL. Por defecto = `file` sin extensión.      |

\* Puedes dar solo `uuid` en vez de `file`; en ese caso se asume `<uuid>.png`.

## Atajo (opcional)

En lugar de editar el manifest a mano, puedes ejecutar:

```powershell
./update-manifest.ps1
```

Escanea las imágenes de esta carpeta y añade al manifest las que falten (con
`name` vacío para que lo rellenes), **conservando** los nombres que ya pusiste.
No borra nada por su cuenta.
