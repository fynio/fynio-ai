#!/usr/bin/env node
// Línea: permite ejecutar el archivo directamente desde terminal en Windows, macOS y Linux.
import { install, uninstall, detectModel, defaultScriptsDir } from "../src/installer.js";
// Línea: importa el escáner de secretos que protege el repo público.
import { scanSecrets } from "../src/secrets.js";

// Línea: lee una opción con forma --nombre valor desde los argumentos.
function option(name, fallback = "") {
  // Línea: busca la posición de la bandera en argv.
  const index = process.argv.indexOf(`--${name}`);
  // Línea: si no está, devuelve el valor por defecto.
  if (index === -1) return fallback;
  // Línea: si está al final sin valor, devuelve "true".
  return process.argv[index + 1] ?? "true";
}

// Línea: imprime la ayuda completa del comando.
function help() {
  // Línea: mensaje de uso con los tres comandos disponibles.
  console.log(`fynio-ai — configura estilo, scripts y modelo para agentes de IA

Uso:
  fynio-ai install [--scope global|project|both] [--model proveedor/modelo] [--cwd ruta] [--dry-run]
  fynio-ai uninstall [--scope global|project|both] [--cwd ruta] [--dry-run]
  fynio-ai check-secrets [ruta]
  fynio-ai inspect
  fynio-ai help

Opciones:
  --scope      Dónde se escriben los bloques: global (default), project o both.
  --model      Modelo de respaldo. Si no se da, detecta el del usuario o usa big-pickle.
  --cwd        Ruta del proyecto cuando --scope es project o both.
  --dry-run    Muestra qué cambiaría sin escribir nada.`);
}

// Línea: comando principal seleccionado desde argv.
const command = process.argv[2] || "install";
// Línea: indica si el usuario pidió simulacro.
const dryRun = process.argv.includes("--dry-run");
// Línea: alcance de la instalación o desinstalación.
const scope = option("scope", "global");
// Línea: directorio de trabajo del proyecto.
const cwd = option("cwd", process.cwd());
// Línea: modelo explícito, si el usuario lo pasó.
const model = option("model");

// Línea: enruta el comando install.
if (command === "install") {
  // Línea: ejecuta la instalación con las opciones resueltas.
  const result = await install({ cwd, scope, model, dryRun });
  // Línea: prefijo del mensaje según simulacro o escritura real.
  const verb = dryRun ? "Cambiaría" : "Actualizado";
  // Línea: muestra el resumen para la persona que ejecuta el comando.
  console.log(`${verb}: ${result.changed.length} archivo(s)`);
  // Línea: muestra cada archivo afectado.
  for (const file of result.changed) console.log(`  - ${file}`);
  // Línea: informa la carpeta de scripts configurada.
  console.log(`Scripts: ${result.scriptsDir}`);
  // Línea: informa el modelo de respaldo elegido.
  console.log(`Modelo de respaldo: ${result.model}`);
  // Línea: enruta el comando uninstall.
} else if (command === "uninstall") {
  // Línea: ejecuta la limpieza de bloques.
  const result = await uninstall({ cwd, scope, dryRun });
  // Línea: muestra cuántos archivos se limpiaron o limpiarían.
  console.log(`${dryRun ? "Limpiaría" : "Limpiado"}: ${result.changed.length} archivo(s)`);
  // Línea: lista los archivos afectados.
  for (const file of result.changed) console.log(`  - ${file}`);
  // Línea: enruta el escaneo de secretos.
} else if (command === "check-secrets") {
  // Línea: ruta a revisar; por defecto el directorio actual.
  const root = process.argv[3] || process.cwd();
  // Línea: ejecuta el escáner.
  const findings = await scanSecrets(root);
  // Línea: si no hay hallazgos, reporta limpieza.
  if (findings.length === 0) console.log("Sin secretos detectados.");
  // Línea: si los hay, los imprime uno por uno.
  for (const finding of findings) console.log(finding);
  // Línea: marca el código de salida para que CI pueda fallar.
  if (findings.length > 0) process.exitCode = 1;
  // Línea: enruta la inspección sin escribir nada.
} else if (command === "inspect") {
  // Línea: muestra la carpeta resuelta.
  console.log(`Scripts: ${defaultScriptsDir()}`);
  // Línea: muestra el modelo detectado.
  console.log(`Modelo detectado: ${await detectModel()}`);
  // Línea: enruta la ayuda.
} else if (command === "help" || command === "--help" || command === "-h") {
  // Línea: muestra la ayuda.
  help();
  // Línea: cualquier otro comando es un error de uso.
} else {
  // Línea: explica el error.
  console.error(`Comando desconocido: ${command}`);
  // Línea: muestra la ayuda para orientar al usuario.
  help();
  // Línea: marca fallo en el proceso.
  process.exitCode = 1;
}
