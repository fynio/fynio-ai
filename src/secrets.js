// Línea: importa el sistema de archivos para recorrer el repositorio.
import fs from "node:fs/promises";
// Línea: importa utilidades de rutas multiplataforma.
import path from "node:path";

// Línea: nombres de archivo que nunca deberían subirse a un repo público.
const BAD_NAMES = /(^|\/)(?:\.env(?:\..*)?|.*(?:credential|secret|token|apikey|api-key).*\.(?:json|txt|pem|key|env))$/i;
// Línea: patrones de texto que parecen credenciales escritas dentro del código.
const BAD_VALUES = /(?:API_KEY|SECRET|TOKEN|PASSWORD|ACCESS_KEY|PRIVATE_KEY)\s*[=:]\s*['"]?[A-Za-z0-9_\-]{20,}/i;
// Línea: carpetas que se ignoran porque no son parte del código publicado.
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "coverage"]);

// Línea: explora un directorio y devuelve los posibles secretos encontrados.
export async function scanSecrets(root = process.cwd()) {
  // Línea: lista donde se acumulan los hallazgos.
  const findings = [];
  // Línea: función recursiva que revisa un directorio.
  async function walk(dir) {
    // Línea: obtiene entries del directorio actual.
    const entries = await fs.readdir(dir, { withFileTypes: true });
    // Línea: procesa cada entrada una por una.
    for (const entry of entries) {
      // Línea: arma la ruta completa de la entrada.
      const full = path.join(dir, entry.name);
      // Línea: omite directorios que no deben revisarse.
      if (entry.isDirectory()) {
        // Línea: Solo baja un nivel si no está en la lista de excluidos.
        if (!SKIP_DIRS.has(entry.name)) await walk(full);
        // Línea: termina esta iteración.
        continue;
      }
      // Línea: descarta cualquier entrada que no sea archivo regular.
      if (!entry.isFile()) continue;
      // Línea: ruta relativa para mostrar hallazgos claros.
      const relative = path.relative(root, full).split(path.sep).join("/");
      // Línea: si el nombre es sospechoso, lo reporta de inmediato.
      if (BAD_NAMES.test(relative)) findings.push(`nombre sospechoso: ${relative}`);
      // Línea: lee el contenido del archivo como texto.
      let content;
      // Línea: algunos archivos binarios no se pueden leer como UTF-8.
      try {
        // Línea: lectura normal del archivo.
        content = await fs.readFile(full, "utf8");
        // Línea: si falla, no se puede inspeccionar el contenido.
      } catch {
        // Línea: continúa sin reportar contenido.
        continue;
      }
      // Línea: si el contenido coincide con un patrón de credencial, lo reporta.
      if (BAD_VALUES.test(content)) findings.push(`posible secreto en: ${relative}`);
    }
  }
  // Línea: arranca el recorrido desde la raíz indicada.
  await walk(root);
  // Línea: devuelve todos los hallazgos.
  return findings;
}
