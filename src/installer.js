// Línea: importa el módulo del sistema operativo para localizar la carpeta personal del usuario.
import os from "node:os";
// Línea: importa utilidades de rutas que funcionan igual en Windows, macOS y Linux.
import path from "node:path";
// Línea: importa el sistema de archivos para leer y escribir los archivos de configuración.
import fs from "node:fs/promises";

// Línea: calcula la carpeta donde el agente debe guardar todo archivo generado.
// Línea: si el usuario define FYNIO_SCRIPTS_DIR, esa variable manda; si no, se usa Escritorio/fynio-scripts.
export function defaultScriptsDir(home = os.homedir()) {
  // Línea: devuelve la ruta explícita cuando la variable de entorno existe.
  return process.env.FYNIO_SCRIPTS_DIR || path.join(home, "Desktop", "fynio-scripts");
}

// Línea: comprueba si un archivo existe sin lanzar una excepción.
async function exists(file) {
  // Línea: intenta acceder al archivo.
  try {
    // Línea: fs.access no lanza error cuando el archivo está disponible.
    await fs.access(file);
    // Línea: en ese caso la respuesta es afirmativa.
    return true;
    // Línea: si acceder falla, se considera que el archivo no existe.
  } catch {
    // Línea: devuelve false para que el llamador cree el archivo si hace falta.
    return false;
  }
}

// Línea: quita comentarios simples y comas finales de un JSONC para leerlo con JSON.parse.
function cleanJsonc(raw) {
  // Línea: elimina líneas completas que empiezan con dos barras.
  return raw
    // Línea: expresión regular para comentarios de línea en JSONC.
    .replace(/^\s*\/\/.*$/gm, "")
    // Línea: elimina la coma que queda antes de una llave o corchete de cierre.
    .replace(/,(\s*[}\]])/g, "$1");
}

// Línea: detecta el modelo configurado por el usuario; si no hay ninguno, devuelve Big Pickle.
export async function detectModel(home = os.homedir()) {
  // Línea: una variable de entorno explícita tiene la prioridad más alta.
  const fromEnv = process.env.FYNIO_MODEL || process.env.OPENCODE_MODEL;
  // Línea: solo se acepta cuando tiene un valor no vacío.
  if (fromEnv) return fromEnv;
  // Línea: revisa los dos nombres de configuración que acepta OpenCode.
  for (const name of ["opencode.json", "opencode.jsonc"]) {
    // Línea: arma la ruta global de OpenCode dentro del home del usuario.
    const file = path.join(home, ".config", "opencode", name);
    // Línea: lee el archivo y lo parsea; si falla, se prueba el siguiente nombre.
    try {
      // Línea: lee todo el contenido como texto UTF-8.
      const raw = await fs.readFile(file, "utf8");
      // Línea: normaliza el JSONC antes de interpretarlo.
      const parsed = JSON.parse(cleanJsonc(raw));
      // Línea: toma el campo "model" solo si es un texto.
      if (typeof parsed.model === "string" && parsed.model.trim()) {
        // Línea: devuelve el modelo que el usuario ya tiene configurado.
        return parsed.model.trim();
      }
      // Línea: el archivo existe pero no define modelo; se continúa buscando.
    } catch {
      // Línea: archivo ausente o inválido; no es un error fatal.
    }
  }
  // Línea: no hay modelo configurado, así que aplica el respaldo pedido por el usuario.
  return "big-pickle";
}

// Línea: inserta o reemplaza un bloque administrado por fynio-ai sin tocar el resto del archivo.
export function upsertBlock(content, name, body) {
  // Línea: marca de inicio del bloque.
  const start = `<!-- fynio-ai:${name} -->`;
  // Línea: marca de fin del bloque.
  const end = `<!-- /fynio-ai:${name} -->`;
  // Línea: texto completo que se va a escribir, con cuerpo recortado.
  const block = `${start}\n${body.trim()}\n${end}`;
  // Línea: busca la marca de inicio en el contenido actual.
  const from = content.indexOf(start);
  // Línea: busca la marca de fin, empezando después de la de inicio.
  const to = content.indexOf(end, from);
  // Línea: solo reemplaza si ambas marcas existen y están en orden.
  if (from !== -1 && to !== -1 && to > from) {
    // Línea: conserva todo antes y después, y mete el bloque actualizado en medio.
    return `${content.slice(0, from)}${block}${content.slice(to + end.length)}`;
  }
  // Línea: si no había bloque, quita espacios sobrantes al final del archivo original.
  const base = content.trimEnd();
  // Línea: si el archivo estaba vacío, devuelve solo el bloque nuevo.
  return base ? `${base}\n\n${block}\n` : `${block}\n`;
}

// Línea: elimina un bloque administrado por fynio-ai, usado por el comando uninstall.
export function removeBlock(content, name) {
  // Línea: marca de inicio del bloque a quitar.
  const start = `<!-- fynio-ai:${name} -->`;
  // Línea: marca de fin del bloque a quitar.
  const end = `<!-- /fynio-ai:${name} -->`;
  // Línea: localiza el inicio.
  const from = content.indexOf(start);
  // Línea: localiza el fin después del inicio.
  const to = content.indexOf(end, from);
  // Línea: si no está completo, devuelve el archivo sin cambios.
  if (from === -1 || to === -1 || to <= from) return content;
  // Línea: quita el bloque y normaliza los saltos de línea sobrantes.
  return `${content.slice(0, from)}${content.slice(to + end.length)}`.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

// Línea: construye los tres bloques de instrucciones que fynio-ai escribe en AGENTS.md y CLAUDE.md.
export function buildBlocks({ scriptsDir, model }) {
  // Línea: devuelve un arreglo con nombre y cuerpo de cada bloque.
  return [
    // Línea: bloque 1, estilo de conversación.
    {
      // Línea: nombre estable del bloque.
      name: "style",
      // Línea: cuerpo en español con el registro pedido por el usuario.
      body: `## Estilo de respuesta (fynio-ai)

- Responde en español mexicano coloquial y ñero: directo, informal y cálido.
- Sin voseo, sin modismos argentinos, sin groserías ni lenguaje ofensivo.
- Empieza con la respuesta mínima útil; expande solo cuando el trabajo lo requiera.
- Los artefactos técnicos (código, docs, commits, UI) van en inglés neutral por defecto, salvo petición explícita.
- Los comentarios públicos siguen el idioma del contexto; el usuario siempre gana sobre este bloque.`,
    },
    // Línea: bloque 2, política de archivos generados.
    {
      // Línea: nombre estable del bloque.
      name: "scripts",
      // Línea: cuerpo con la ruta resuelta para esta máquina.
      body: `## Archivos generados (fynio-ai)

- Guarda TODO archivo que generes también en \`${scriptsDir}\`, aunque trabajes en otro repo o en /tmp.
- Antes de crear algo, consulta \`${scriptsDir}/indice.md\` y el contenido de la carpeta.
- Si ya existe una solución equivalente, reutilízala: cópiala, adáptala y guarda una versión nueva con otro nombre.
- Cada script lleva comentarios EN ESPAÑOL línea por línea: qué hace cada línea, para qué sirve y cómo se ejecuta.
- Mantén \`README.md\` e \`indice.md\` actualizados con nombre, propósito y forma de ejecución de cada archivo.
- Nada se borra de esa carpeta; las versiones nuevas conviven con las anteriores.
- Nunca guardes secretos: tokens, contraseñas y claves se leen de variables de entorno.`,
    },
    // Línea: bloque 3, política de modelo.
    {
      // Línea: nombre estable del bloque.
      name: "model",
      // Línea: cuerpo con el modelo detectado o Big Pickle como respaldo.
      body: `## Modelo (fynio-ai)

- Usa el modelo que el usuario ya tenga configurado en el runtime (OpenCode o Claude Code).
- No reemplaces ni fuerces ese modelo; este bloque solo define el respaldo.
- Si no hay modelo configurado, usa Big Pickle (\`big-pickle\`) como modelo por defecto del agente principal.
- Modelo de respaldo declarado en esta instalación: \`${model}\`.
- Puedes cambiarlo con \`fynio-ai install --model <proveedor/modelo>\`.`,
    },
  ];
}

// Línea: devuelve la lista de archivos de configuración que se deben actualizar.
export function configTargets(home = os.homedir(), cwd = process.cwd(), scope = "global") {
  // Línea: siempre se configuran los archivos globales de OpenCode y Claude Code.
  const targets = [
    // Línea: OpenCode lee este archivo en todas las sesiones del usuario.
    { file: path.join(home, ".config", "opencode", "AGENTS.md"), kind: "opencode-global" },
    // Línea: Claude Code y OpenCode como fallback leen el CLAUDE.md del usuario.
    { file: path.join(home, ".claude", "CLAUDE.md"), kind: "claude-global" },
  ];
  // Línea: el alcance "project" o "both" agrega los archivos del proyecto actual.
  if (scope === "project" || scope === "both") {
    // Línea: AGENTS.md es el nombre preferido por OpenCode dentro del proyecto.
    targets.push({ file: path.join(cwd, "AGENTS.md"), kind: "opencode-project" });
    // Línea: CLAUDE.md cubre Claude Code y el fallback de OpenCode.
    targets.push({ file: path.join(cwd, "CLAUDE.md"), kind: "claude-project" });
  }
  // Línea: evita repetir una ruta si el proyecto coincide con el home.
  const seen = new Set();
  // Línea: filtra los destinos duplicados conservando el primero.
  return targets.filter((target) => {
    // Línea: si ya se vio esa ruta, se descarta.
    if (seen.has(target.file)) return false;
    // Línea: si es nueva, se registra y se conserva.
    seen.add(target.file);
    // Línea: el filtro devuelve true para quedarse con el destino.
    return true;
  });
}

// Línea: crea la carpeta fynio-scripts y sus dos archivos de índice cuando no existen.
async function ensureScriptsFolder(dir, dryRun) {
  // Línea: en modo seco no se escribe nada en disco.
  if (dryRun) return;
  // Línea: crea la carpeta y todas las intermedias que hagan falta.
  await fs.mkdir(dir, { recursive: true });
  // Línea: ruta del README dentro de la carpeta de scripts.
  const readme = path.join(dir, "README.md");
  // Línea: ruta del índice dentro de la carpeta de scripts.
  const index = path.join(dir, "indice.md");
  // Línea: escribe el README solo si no existe, para no borrar contenido del usuario.
  if (!(await exists(readme))) {
    // Línea: contenido inicial en español del archivo explicativo.
    await fs.writeFile(readme, "# fynio-scripts\n\nAquí guarda el agente todo archivo generado. Antes de crear algo, revisa `indice.md`. Cada script lleva comentarios en español línea por línea y nunca contiene secretos.\n");
  }
  // Línea: escribe el índice solo si no existe.
  if (!(await exists(index))) {
    // Línea: tabla inicial vacía que el agente va completando.
    await fs.writeFile(index, "# Índice de fynio-scripts\n\n| Archivo | Qué hace | Cómo se ejecuta |\n| --- | --- | --- |\n");
  }
}

// Línea: instala o actualiza los bloques de fynio-ai en los archivos de configuración.
export async function install({ home = os.homedir(), cwd = process.cwd(), scope = "global", model, dryRun = false } = {}) {
  // Línea: resuelve la carpeta de scripts para esta máquina.
  const scriptsDir = defaultScriptsDir(home);
  // Línea: usa el modelo explícito o detecta el del usuario.
  const chosenModel = model || await detectModel(home);
  // Línea: genera los tres bloques de instrucciones con esos valores.
  const blocks = buildBlocks({ scriptsDir, model: chosenModel });
  // Línea: guarda la lista de archivos que cambiaron o cambiarían.
  const changed = [];
  // Línea: recorre cada destino de configuración.
  for (const target of configTargets(home, cwd, scope)) {
    // Línea: empieza con contenido vacío por si el archivo aún no existe.
    let original = "";
    // Línea: intenta leer el contenido actual.
    try {
      // Línea: lee el archivo como texto.
      original = await fs.readFile(target.file, "utf8");
      // Línea: si no se puede leer, se trata como archivo nuevo.
    } catch {
      // Línea: se mantiene el contenido vacío.
    }
    // Línea: sobre este contenido se aplican los bloques en orden.
    let next = original;
    // Línea: inserta o reemplaza cada bloque administrado.
    for (const block of blocks) next = upsertBlock(next, block.name, block.body);
    // Línea: solo registra un cambio cuando el contenido realmente difiere.
    if (next !== original) {
      // Línea: agrega la ruta al informe.
      changed.push(target.file);
      // Línea: escribe el archivo salvo que el usuario pidió un simulacro.
      if (!dryRun) {
        // Línea: crea la carpeta contenedora si todavía no existe.
        await fs.mkdir(path.dirname(target.file), { recursive: true });
        // Línea: guarda el contenido actualizado.
        await fs.writeFile(target.file, next);
      }
    }
  }
  // Línea: crea la carpeta de scripts y su índice en modo real.
  await ensureScriptsFolder(scriptsDir, dryRun);
  // Línea: devuelve un resumen para la CLI y para las pruebas.
  return { scriptsDir, model: chosenModel, changed, dryRun };
}

// Línea: quita los bloques de fynio-ai de los archivos de configuración.
export async function uninstall({ home = os.homedir(), cwd = process.cwd(), scope = "global", dryRun = false } = {}) {
  // Línea: lista de archivos afectados.
  const changed = [];
  // Línea: recorre los mismos destinos que install.
  for (const target of configTargets(home, cwd, scope)) {
    // Línea: lee el archivo actual; si no existe, no hay nada que quitar.
    let original = "";
    // Línea: intenta leer el contenido.
    try {
      // Línea: obtiene el texto del archivo.
      original = await fs.readFile(target.file, "utf8");
      // Línea: si falla, se omite este destino.
    } catch {
      // Línea: continúa con el siguiente archivo.
      continue;
    }
    // Línea: empieza con el contenido original.
    let next = original;
    // Línea: elimina cada uno de los tres bloques conocidos.
    for (const name of ["style", "scripts", "model"]) next = removeBlock(next, name);
    // Línea: si hubo cambio, lo registra y lo escribe cuando no es simulacro.
    if (next !== original) {
      // Línea: agrega la ruta al informe.
      changed.push(target.file);
      // Línea: escribe el archivo limpio si no es modo seco.
      if (!dryRun) await fs.writeFile(target.file, next);
    }
  }
  // Línea: devuelve el resumen de la desinstalación.
  return { changed, dryRun };
}
