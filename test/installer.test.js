// Línea: importa el corredor de pruebas estándar de Node.js.
import test from "node:test";
// Línea: importa aserciones estrictas.
import assert from "node:assert/strict";
// Línea: importa el módulo del sistema operativo para crear temporales.
import os from "node:os";
// Línea: importa utilidades de rutas.
import path from "node:path";
// Línea: importa el sistema de archivos para preparar escenarios.
import fs from "node:fs/promises";
// Línea: importa las funciones bajo prueba del instalador.
import { upsertBlock, removeBlock, buildBlocks, install, detectModel, defaultScriptsDir } from "../src/installer.js";
// Línea: importa el escáner de secretos.
import { scanSecrets } from "../src/secrets.js";

// Línea: crea un directorio temporal aislado para cada prueba.
async function tempDir() {
  // Línea: pide a Node una carpeta única fuera del repo.
  return fs.mkdtemp(path.join(os.tmpdir(), "fynio-ai-test-"));
}

// Línea: prueba que upsertBlock no duplica un bloque ya existente.
test("upsertBlock reemplaza el bloque sin duplicarlo", () => {
  // Línea: contenido inicial con texto del usuario y un bloque viejo.
  const original = "# Proyecto\n\nTexto del usuario\n\n<!-- fynio-ai:style -->\nviejo\n<!-- /fynio-ai:style -->\n";
  // Línea: aplica el reemplazo.
  const result = upsertBlock(original, "style", "nuevo");
  // Línea: el texto del usuario se conserva.
  assert.match(result, /Texto del usuario/);
  // Línea: el contenido nuevo está presente.
  assert.match(result, /nuevo/);
  // Línea: el contenido viejo desapareció.
  assert.doesNotMatch(result, /viejo/);
  // Línea: solo existe una marca de inicio.
  assert.equal(result.match(/<!-- fynio-ai:style -->/g).length, 1);
  // Línea: volver a aplicar no cambia nada.
  assert.equal(upsertBlock(result, "style", "nuevo"), result);
});

// Línea: prueba que removeBlock limpia solo el bloque administrado.
test("removeBlock conserva el resto del archivo", () => {
  // Línea: archivo de ejemplo.
  const original = "# Proyecto\n\n<!-- fynio-ai:model -->\nviejo\n<!-- /fynio-ai:model -->\n\nFin\n";
  // Línea: quita el bloque.
  const result = removeBlock(original, "model");
  // Línea: el bloque ya no está.
  assert.doesNotMatch(result, /fynio-ai:model/);
  // Línea: el resto del archivo sí está.
  assert.match(result, /# Proyecto/);
  assert.match(result, /Fin/);
});

// Línea: prueba que los bloques incluyen la carpeta y el modelo.
test("buildBlocks lleva la ruta de scripts y el modelo", () => {
  // Línea: genera bloques con valores conocidos.
  const blocks = buildBlocks({ scriptsDir: "C:/Users/Rodrigo/Desktop/fynio-scripts", model: "big-pickle" });
  // Línea: convierte el arreglo a texto buscable.
  const all = blocks.map((block) => block.body).join("\n");
  // Línea: aparece el registro ñero.
  assert.match(all, /ñero/);
  // Línea: aparece la carpeta de scripts.
  assert.match(all, /fynio-scripts/);
  // Línea: aparece Big Pickle.
  assert.match(all, /big-pickle/);
  // Línea: hay tres bloques.
  assert.equal(blocks.length, 3);
});

// Línea: prueba que install en modo seco no escribe archivos.
test("install --dry-run no muta el disco", async () => {
  // Línea: crea un home temporal.
  const home = await tempDir();
  // Línea: crea una carpeta de proyecto temporal.
  const cwd = await tempDir();
  // Línea: ejecuta instalación simulada.
  const result = await install({ home, cwd, scope: "both", model: "big-pickle", dryRun: true });
  // Línea: reporta los archivos que cambiaría.
  assert.equal(result.changed.length, 4);
  // Línea: no crea AGENTS.md global.
  await assert.rejects(fs.access(path.join(home, ".config", "opencode", "AGENTS.md")));
  // Línea: no crea CLAUDE.md del proyecto.
  await assert.rejects(fs.access(path.join(cwd, "CLAUDE.md")));
  // Línea: limpia los temporales.
  await fs.rm(home, { recursive: true, force: true });
  await fs.rm(cwd, { recursive: true, force: true });
});

// Línea: prueba que install real es idempotente.
test("install real es idempotente", async () => {
  // Línea: crea un home temporal.
  const home = await tempDir();
  // Línea: ejecuta la instalación real.
  const first = await install({ home, scope: "global", model: "big-pickle" });
  // Línea: lee el archivo generado.
  const file = path.join(home, ".config", "opencode", "AGENTS.md");
  // Línea: guarda una copia del contenido.
  const before = await fs.readFile(file, "utf8");
  // Línea: vuelve a instalar.
  const second = await install({ home, scope: "global", model: "big-pickle" });
  // Línea: la segunda pasada no reporta cambios.
  assert.equal(second.changed.length, 0);
  // Línea: el contenido queda idéntico.
  assert.equal(await fs.readFile(file, "utf8"), before);
  // Línea: la primera pasada sí reportó dos archivos.
  assert.equal(first.changed.length, 2);
  // Línea: limpia el temporal.
  await fs.rm(home, { recursive: true, force: true });
});

// Línea: prueba que detectModel cae a Big Pickle sin configuración.
test("detectModel usa big-pickle por defecto", async () => {
  // Línea: crea un home temporal vacío.
  const home = await tempDir();
  // Línea: guarda los valores anteriores para restaurarlos al terminar.
  const oldFynio = process.env.FYNIO_MODEL;
  const oldOpenCode = process.env.OPENCODE_MODEL;
  // Línea: quita las variables para que no interfieran.
  delete process.env.FYNIO_MODEL;
  delete process.env.OPENCODE_MODEL;
  // Línea: detecta el modelo.
  assert.equal(await detectModel(home), "big-pickle");
  // Línea: restaura los valores originales.
  if (oldFynio) process.env.FYNIO_MODEL = oldFynio;
  if (oldOpenCode) process.env.OPENCODE_MODEL = oldOpenCode;
  // Línea: limpia el temporal.
  await fs.rm(home, { recursive: true, force: true });
});

// Línea: prueba la ruta por defecto de scripts.
test("defaultScriptsDir termina en fynio-scripts", () => {
  // Línea: calcula la ruta con un home falso.
  const dir = defaultScriptsDir("/home/fynio");
  // Línea: comprueba el último segmento.
  assert.equal(path.basename(dir), "fynio-scripts");
  // Línea: comprueba que está dentro de Desktop.
  assert.match(dir, /Desktop/);
});

// Línea: prueba que el escáner detecta un token escrito en un archivo.
test("scanSecrets detecta credenciales", async () => {
  // Línea: crea una carpeta temporal.
  const root = await tempDir();
  // Línea: arma una credencial falsa en partes para que el repo no se detecte a sí mismo.
  const fake = ["const API", "_KEY = ", "'abcdefghijklmnopqrstuvwxyz';"].join("");
  // Línea: escribe el archivo con esa credencial falsa.
  await fs.writeFile(path.join(root, "config.js"), `${fake}\n`);
  // Línea: escanea la carpeta.
  const findings = await scanSecrets(root);
  // Línea: comprueba que encontró algo.
  assert.ok(findings.length > 0);
  // Línea: comprueba que menciona el archivo.
  assert.match(findings.join("\n"), /config\.js/);
  // Línea: limpia el temporal.
  await fs.rm(root, { recursive: true, force: true });
});
