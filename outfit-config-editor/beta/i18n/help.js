// Help modal content (see openHelp in modals.js). Keys other than "general" match the
// main tab keys in MAIN_TABS, which is how the open section is found. Keep both
// languages in step, and update the text when a feature it describes changes.
const HELP = {
  en: {
    general: { icon: 'fa-compass', title: 'OCE basics', html: `
      <h4>What is this?</h4>
      <p>The Outfit Config Editor writes the settings file that your Subbi Clothes HUD reads. Here you choose the title, particles, animations and permissions of each outfit, without editing the file by hand.</p>
      <p><b>It is not required.</b> Subbi Clothes works without the OCE, using the HUD's default settings. We do highly recommend it, because it is the easiest way to give each outfit its own style.</p>
      <h4>From here to Second Life</h4>
      <ol>
        <li>Already have a config? Press <b>Load</b> and paste your <code>![SC] - OutfitsSettings (OCE)</code> notecard. If not, just add your first outfit.</li>
        <li>Pick an outfit on the left and change what you want in its tabs.</li>
        <li>Press <b>Export</b>, copy the text, and replace the whole notecard inside your HUD with it.</li>
      </ol>
      <p>Your work is saved automatically, but only in this browser. <b>Nothing changes in Second Life until you export and paste it.</b></p>
      <h4>Groups and outfits</h4>
      <ul>
        <li>A <b>group</b> is an avatar or body, and each <b>outfit</b> belongs to one. The names must match your folders in Second Life.</li>
        <li><i class="fa-solid fa-plus"></i> adds an outfit. You can create its group in the same window.</li>
        <li><i class="fa-solid fa-users"></i> adds an empty group.</li>
        <li><b>Add multiple</b> creates several at once, separated by commas.</li>
        <li><b>Click a group name</b> in the list to edit the group's general settings. They apply to every outfit inside it, except where an outfit has its own setting, which takes priority.</li>
        <li>The arrow next to a group name folds it.</li>
        <li><i class="fa-solid fa-pen"></i> next to the title renames it. For an outfit, it also moves it to another group.</li>
      </ul>
      <h4>Favorites</h4>
      <p>Open an outfit and click the <i class="fa-solid fa-star"></i> next to its name. Your favorites get their own list in the HUD. To see only your favorites here, click the star in the search box.</p>
      <h4>What does "Auto" mean?</h4>
      <p><b>Auto</b> means "don't decide it here". For each option the HUD looks in this order and uses the first value it finds:</p>
      <ol>
        <li>The outfit.</li>
        <li>Its group.</li>
        <li>The HUD's own default.</li>
      </ol>
      <p>So if you want the same thing in a whole group, set it once in the group and leave the outfits on Auto. The grey text inside an empty field is the default value.</p>
      <h4>Finding and reusing</h4>
      <ul>
        <li>The search box looks for names. Its <i class="fa-solid fa-tag"></i> button switches to searching by tags.</li>
        <li><b>Duplicate</b> makes a full copy of the outfit.</li>
        <li><b>Preview config</b> and <b>Paste config</b> carry settings from one outfit to another, and you choose which parts to apply.</li>
        <li>The <i class="fa-solid fa-circle-question"></i> icons explain each field when you hover or tap them.</li>
      </ul>` },
    outfit: { icon: 'fa-shirt', title: 'Outfit', html: `
      <h4>General</h4>
      <ul>
        <li><b>Gender</b> changes the pronouns used in the HUD's messages.</li>
        <li><b>Tags</b> are words for finding outfits from the HUD, like <code>summer</code> or <code>formal</code>. Type one and press Enter. Click a tag to rename it or give it a color.</li>
        <li>Group tags are separate. Outfits don't inherit them.</li>
      </ul>
      <h4>Biography</h4>
      <p>A text people can read from your Subbi Clothes menu. The limit is 1023 bytes, and an emoji takes more than one.</p>
      <h4>Clothes names</h4>
      <p>What the HUD calls the clothes on each body part in its messages. For example, write "sun hat" in <b>head</b> and messages will say that instead of "hat".</p>
      <ul>
        <li><b>Dressed</b> is the outer layer, <b>Underwear</b> the one below it.</li>
        <li>The arrow in each field shows names you already used for that part.</li>
        <li>The light turns on by itself when the row has a name.</li>
      </ul>` },
    title: { icon: 'fa-tag', title: 'Title', html: `
      <p>The text that floats above your avatar.</p>
      <h4>Tokens</h4>
      <p>Write these in the text and the HUD replaces them with the real value:</p>
      <ul>
        <li><code>{avatar}</code> the avatar (group) you are wearing</li>
        <li><code>{outfit}</code> the outfit you are wearing</li>
        <li><code>{range}</code> how close someone has to be to interact with you</li>
        <li><code>{me}</code> your name</li>
      </ul>
      <p>Example: <code>♥ {outfit} ♥</code></p>
      <h4>Sequential mode</h4>
      <p>Shows several messages in turn. Separate them with <code>|</code>, like <code>Hello|World</code>, or turn on <b>Auto separation</b> to get one field per message. <b>Seconds per message</b> is how long each one stays.</p>
      <h4>Scroll mode</h4>
      <p>Moves the text like a ticker. <b>Change speed</b> is the seconds between steps, so a smaller number is faster. <b>Length</b> is how many characters are visible at a time.</p>
      <h4>Color</h4>
      <p>Turn on <b>Override title color</b> to choose one. Besides normal colors, there are three special ones: <b>RGB</b> (a continuous gradient), <b>Rainbow</b> (a random color from a list on every interaction) and <b>Random</b> (any color on every interaction).</p>` },
    animations: { icon: 'fa-film', title: 'Animations', html: `
      <p>What your avatar does when a piece of clothing is put on or taken off.</p>
      <h4>Animations enabled</h4>
      <p><b>Yes</b> or <b>No</b> decides it for this outfit. <b>Auto</b> leaves it to the group or the HUD.</p>
      <h4>The table</h4>
      <ul>
        <li><b>Wear anim</b> and <b>Remove anim</b> are the names of the animations, written exactly as they appear inside the HUD.</li>
        <li><b>Wear time</b> and <b>Remove time</b> are the seconds the HUD waits before the clothes change, so it matches the movement. They are hidden until you turn on <b>Show wear/remove times</b>.</li>
        <li>Leave a field empty to use the default, shown in grey.</li>
      </ul>
      <h4>Preset animations</h4>
      <p>At the top of the list, <b>Custom</b> empties the field so you can type your own, and <b>No anim</b> locks it so that piece plays no animation, until you pick something else.</p>
      <p>The arrow next to each animation lists the ones that come with the HUD for that body part. Picking one also fills in its time. Garments worn on one side (armband, bracers, bracelet, garter) show an <b>L / R / Both</b> selector.</p>
      <p>With <b>Auto-pick the matching animation</b> on, picking <b>wear_hat</b> also sets <b>remove_hat</b>, and the other way round.</p>
      <p><b>Animation priority</b> (Low, Medium, High) decides whether the preset animations play over your AO and poses. Your own animations are used exactly as you wrote them.</p>
      <h4>Using your own animations</h4>
      <p>Put the animation inside the HUD first, then write its name here.</p>
      <h4>Good to know</h4>
      <p>Names and animations of a body part are exported together. If you fill in only one of the two, the other one goes out with its default values.</p>` },
    particles: { icon: 'fa-wand-magic-sparkles', title: 'Particles', html: `
      <p>The effect shown when you change outfit.</p>
      <h4>Layers</h4>
      <p><b>Principal</b> is the main effect. <b>Sub 1</b> and <b>Sub 2</b> are optional extra effects that play along with it. Each layer has its own settings.</p>
      <h4>Basic view</h4>
      <ul>
        <li><b>Texture</b> is the image of each particle. Use the name of a texture inside the Clicker, its UUID, or browse the gallery.</li>
        <li><b>Color start</b> and <b>Color end</b> make each particle change from one color to the other.</li>
        <li><b>Minimum duration</b> is how long the effect lasts, at least.</li>
        <li><b>Mode</b> is how they move: rain, fountain, floating around you...</li>
      </ul>
      <h4>Advanced view</h4>
      <p>Adds size, opacity, glow, speed and amount, with a live preview. The preview is only a guide, the real effect can look different. <b>Import from script</b> reads the values from a particle script you already have.</p>` },
    settings: { icon: 'fa-toggle-on', title: 'Settings', html: `
      <h4>Toggles</h4>
      <ul>
        <li><b>Hover height</b> raises or lowers your avatar with this outfit. Useful when shoes or a body leave you floating or sunk in the ground.</li>
        <li><b>Skeleton fix</b> corrects a deformed body after changing avatar or reloading the outfit.</li>
        <li><b>Nudity permission</b> decides if other people can undress you down to the last layer.</li>
        <li><b>Clothes, Accessories and Hairstyle permission</b> decide if other people can change each of those.</li>
        <li><b>Lock ankles</b> keeps your ankles still.</li>
        <li><b>PG-Safe mode</b> is what the HUD does if PG-Safe triggers, for example in a region where nudity is not allowed. <b>Dress me</b> puts your clothes back on, <b>Replace Avatar</b> changes you into your safe avatar (you need to have one set in the HUD), and <b>Block Nudity</b> removes the permission to undress you.</li>
      </ul>
      <p>Permissions here are the <b>Public</b> ones, for everyone. What you gave to friends, your group or your whitelist stays the same.</p>
      <p>On <b>Auto</b>, the group or the HUD decides.</p>
      <h4>Commands</h4>
      <p>Chat commands sent when you put on the outfit, for example to turn on an accessory. Each one has a channel and a text: channel <code>85</code> with <code>on</code> is the same as typing <code>/85 on</code>.</p>
      <p>If both the outfit and its group have commands, only the outfit's are used.</p>` },
  },

  es: {
    general: { icon: 'fa-compass', title: 'Lo básico del OCE', html: `
      <h4>¿Qué es esto?</h4>
      <p>El Outfit Config Editor escribe el archivo de ajustes que lee tu HUD de Subbi Clothes. Aquí eliges el título, las partículas, las animaciones y los permisos de cada outfit, sin editar el archivo a mano.</p>
      <p><b>No es obligatorio.</b> Subbi Clothes funciona sin el OCE, con los ajustes por defecto del HUD. Aun así es muy recomendable, porque es la forma más fácil de darle a cada outfit su propio estilo.</p>
      <h4>De aquí a Second Life</h4>
      <ol>
        <li>¿Ya tienes una config? Pulsa <b>Cargar</b> y pega tu notecard <code>![SC] - OutfitsSettings (OCE)</code>. Si no, añade tu primer outfit y listo.</li>
        <li>Elige un outfit a la izquierda y cambia lo que quieras en sus pestañas.</li>
        <li>Pulsa <b>Exportar</b>, copia el texto y sustituye con él toda la notecard que hay dentro de tu HUD.</li>
      </ol>
      <p>Tu trabajo se guarda solo, pero únicamente en este navegador. <b>Nada cambia en Second Life hasta que lo exportas y lo pegas.</b></p>
      <h4>Grupos y outfits</h4>
      <ul>
        <li>Un <b>grupo</b> es un avatar o cuerpo, y cada <b>outfit</b> pertenece a uno. Los nombres deben coincidir con tus carpetas en Second Life.</li>
        <li><i class="fa-solid fa-plus"></i> añade un outfit. Puedes crear su grupo en la misma ventana.</li>
        <li><i class="fa-solid fa-users"></i> añade un grupo vacío.</li>
        <li><b>Añadir varios</b> crea unos cuantos de golpe, separados por comas.</li>
        <li><b>Haz clic en el nombre de un grupo</b> de la lista para editar sus ajustes generales. Se aplican a todos los outfits que contiene, salvo donde un outfit tenga su propio ajuste, que tiene prioridad.</li>
        <li>La flecha junto al nombre de un grupo lo pliega.</li>
        <li><i class="fa-solid fa-pen"></i> junto al título cambia el nombre. En un outfit, también sirve para moverlo a otro grupo.</li>
      </ul>
      <h4>Favoritos</h4>
      <p>Abre un outfit y haz clic en la <i class="fa-solid fa-star"></i> junto a su nombre. Los favoritos tienen su propia lista en el HUD. Para ver aquí solo los favoritos, pulsa la estrella del buscador.</p>
      <h4>¿Qué significa "Auto"?</h4>
      <p><b>Auto</b> quiere decir "no lo decido aquí". Para cada opción, el HUD busca en este orden y usa el primer valor que encuentra:</p>
      <ol>
        <li>El outfit.</li>
        <li>Su grupo.</li>
        <li>El valor por defecto del HUD.</li>
      </ol>
      <p>Así que si quieres lo mismo en todo un grupo, ponlo una vez en el grupo y deja los outfits en Auto. El texto gris de un campo vacío es el valor por defecto.</p>
      <h4>Buscar y reutilizar</h4>
      <ul>
        <li>El buscador busca por nombre. Su botón <i class="fa-solid fa-tag"></i> cambia a buscar por etiquetas.</li>
        <li><b>Duplicar</b> hace una copia completa del outfit.</li>
        <li><b>Vista previa</b> y <b>Pegar config</b> llevan ajustes de un outfit a otro, y eliges qué partes aplicar.</li>
        <li>Los iconos <i class="fa-solid fa-circle-question"></i> explican cada campo al pasar el ratón o tocarlos.</li>
      </ul>` },
    outfit: { icon: 'fa-shirt', title: 'Outfit', html: `
      <h4>General</h4>
      <ul>
        <li><b>Género</b> cambia los pronombres que usa el HUD en sus mensajes.</li>
        <li><b>Etiquetas</b> son palabras para encontrar outfits desde el HUD, como <code>verano</code> o <code>formal</code>. Escribe una y pulsa Enter. Haz clic en ella para renombrarla o darle color.</li>
        <li>Las etiquetas de grupo van aparte. Los outfits no las heredan.</li>
      </ul>
      <h4>Biografía</h4>
      <p>Un texto que la gente puede leer desde tu menú de Subbi Clothes. El límite son 1023 bytes, y un emoji ocupa más de uno.</p>
      <h4>Nombres de la ropa</h4>
      <p>Cómo llama el HUD a la ropa de cada parte del cuerpo en sus mensajes. Por ejemplo, escribe "pamela" en <b>head</b> y los mensajes dirán eso en vez de "hat".</p>
      <ul>
        <li><b>Dressed</b> es la capa exterior, <b>Underwear</b> la que va debajo.</li>
        <li>La flecha de cada campo muestra los nombres que ya has usado en esa parte.</li>
        <li>La luz se enciende sola cuando la fila tiene algún nombre.</li>
      </ul>` },
    title: { icon: 'fa-tag', title: 'Título', html: `
      <p>El texto que flota sobre tu avatar.</p>
      <h4>Variables</h4>
      <p>Escríbelas en el texto y el HUD las cambia por el valor real:</p>
      <ul>
        <li><code>{avatar}</code> el avatar (grupo) que llevas</li>
        <li><code>{outfit}</code> el outfit que llevas</li>
        <li><code>{range}</code> lo cerca que hay que estar para interactuar contigo</li>
        <li><code>{me}</code> tu nombre</li>
      </ul>
      <p>Ejemplo: <code>♥ {outfit} ♥</code></p>
      <h4>Modo Secuencial</h4>
      <p>Muestra varios mensajes por turnos. Sepáralos con <code>|</code>, como <code>Hola|Mundo</code>, o activa <b>Auto separación</b> para tener un campo por mensaje. <b>Segundos por mensaje</b> es el tiempo que se queda cada uno.</p>
      <h4>Modo Scroll</h4>
      <p>Mueve el texto como un cartel luminoso. <b>Velocidad de cambio</b> son los segundos entre pasos, así que un número menor va más rápido. <b>Longitud</b> es cuántos caracteres se ven a la vez.</p>
      <h4>Color</h4>
      <p>Activa <b>Sobrescribir color de título</b> para elegirlo. Además de los normales hay tres especiales: <b>RGB</b> (un degradado continuo), <b>Rainbow</b> (un color al azar de una lista en cada interacción) y <b>Random</b> (cualquier color en cada interacción).</p>` },
    animations: { icon: 'fa-film', title: 'Animaciones', html: `
      <p>Lo que hace tu avatar cuando se pone o se quita una prenda.</p>
      <h4>Animaciones activadas</h4>
      <p><b>Sí</b> o <b>No</b> lo decide para este outfit. <b>Auto</b> lo deja en manos del grupo o del HUD.</p>
      <h4>La tabla</h4>
      <ul>
        <li><b>Anim. vestir</b> y <b>Anim. quitar</b> son los nombres de las animaciones, escritos tal cual aparecen dentro del HUD.</li>
        <li><b>Tiempo vestir</b> y <b>Tiempo quitar</b> son los segundos que espera el HUD antes de cambiar la ropa, para que encaje con el movimiento. Están ocultos hasta que activas <b>Mostrar tiempos de vestir/quitar</b>.</li>
        <li>Deja un campo vacío para usar el valor por defecto, que se ve en gris.</li>
      </ul>
      <h4>Animaciones predefinidas</h4>
      <p>Arriba de la lista, <b>Personalizada</b> vacía el campo para que escribas la tuya, y <b>Sin animación</b> lo bloquea para que esa prenda no tenga animación, hasta que escojas otra cosa.</p>
      <p>La flecha junto a cada animación muestra las que vienen con el HUD para esa parte del cuerpo. Al escoger una se rellena también su tiempo. Las prendas que van en un solo lado (armband, bracers, bracelet, garter) muestran un selector <b>L / R / Ambos</b>.</p>
      <p>Con <b>Auto escoger animación complementaria</b> activado, escoger <b>wear_hat</b> pone también <b>remove_hat</b>, y al revés.</p>
      <p>La <b>Prioridad de animaciones</b> (Bajo, Medio, Alto) decide si las animaciones predefinidas se imponen a tu AO y a las poses. Tus propias animaciones se usan tal cual las escribiste.</p>
      <h4>Usar tus propias animaciones</h4>
      <p>Primero mete la animación dentro del HUD y luego escribe aquí su nombre.</p>
      <h4>Conviene saber</h4>
      <p>Los nombres y las animaciones de una parte del cuerpo se exportan juntos. Si rellenas solo una de las dos cosas, la otra sale con sus valores por defecto.</p>` },
    particles: { icon: 'fa-wand-magic-sparkles', title: 'Partículas', html: `
      <p>El efecto que aparece al cambiar de outfit.</p>
      <h4>Capas</h4>
      <p><b>Principal</b> es el efecto base. <b>Sub 1</b> y <b>Sub 2</b> son efectos extra opcionales que lo acompañan. Cada capa tiene sus propios ajustes.</p>
      <h4>Vista básica</h4>
      <ul>
        <li><b>Textura</b> es la imagen de cada partícula. Usa el nombre de una textura que esté dentro del Clicker, su UUID, o explora la galería.</li>
        <li><b>Color inicio</b> y <b>Color final</b> hacen que cada partícula pase de un color al otro.</li>
        <li><b>Duración mínima</b> es lo que dura el efecto, como poco.</li>
        <li><b>Modo</b> es cómo se mueven: lluvia, fuente, flotando a tu alrededor...</li>
      </ul>
      <h4>Vista avanzada</h4>
      <p>Añade tamaño, opacidad, brillo, velocidad y cantidad, con vista previa en vivo. La vista previa es orientativa, el efecto real puede variar. <b>Importar desde script</b> lee los valores de un script de partículas que ya tengas.</p>` },
    settings: { icon: 'fa-toggle-on', title: 'Ajustes', html: `
      <h4>Interruptores</h4>
      <ul>
        <li><b>Altura (hover)</b> sube o baja tu avatar con este outfit. Útil cuando unos zapatos o un cuerpo te dejan flotando o hundido en el suelo.</li>
        <li><b>Fix esqueleto</b> corrige un cuerpo deformado al cambiar de avatar o recargar el outfit.</li>
        <li><b>Permiso de desnudez</b> decide si otras personas pueden desvestirte hasta la última capa.</li>
        <li><b>Permiso de ropa, accesorios y peinado</b> deciden si otras personas pueden cambiarte cada cosa.</li>
        <li><b>Bloquear tobillos</b> los mantiene quietos.</li>
        <li><b>Modo PG-Safe</b> es lo que hace el HUD si PG-Safe se activa, por ejemplo en una región donde no se permite la desnudez. <b>Vestirme</b> te vuelve a poner la ropa, <b>Reemplazar Avatar</b> te cambia a tu avatar seguro (tienes que tener uno establecido en el HUD), y <b>Bloquear desnudez</b> quita el permiso para desvestirte.</li>
      </ul>
      <p>Estos permisos son los <b>públicos</b>, para todo el mundo. Lo que hayas dado a amigos, a tu grupo o a tu whitelist no cambia.</p>
      <p>En <b>Auto</b> decide el grupo o el HUD.</p>
      <h4>Comandos</h4>
      <p>Comandos de chat que se envían al ponerte el outfit, por ejemplo para encender un accesorio. Cada uno tiene un canal y un texto: canal <code>85</code> con <code>on</code> es lo mismo que escribir <code>/85 on</code>.</p>
      <p>Si tanto el outfit como su grupo tienen comandos, solo se usan los del outfit.</p>` },
  },
};
