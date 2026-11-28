# fynio-ai

Tu agente habla como tú y guarda lo que crea. `fynio-ai` es un instalador pequeño, público y sin dependencias que escribe tres bloques de instrucciones en `AGENTS.md` y `CLAUDE.md`: estilo mexicano ñero, política de archivos generados en `fynio-scripts` y modelo de respaldo `Big Pickle`. Funciona igual en Windows, macOS y Linux porque usa solo Node.js estándar.

## Camino rápido

```bash
git clone https://github.com/fynio/fynio-ai.git
cd fynio-ai
node bin/fynio-ai.js install
```

Verificas en 10 segundos:

```bash
node bin/fynio-ai.js inspect
node bin/fynio-ai.js check-secrets .
npm test
```

`install` termina con `Actualizado: 2 archivo(s)`, `Scripts: .../Desktop/fynio-scripts` y `Modelo de respaldo: big-pickle` (o el modelo que detectó).

## Instalación por sistema

| Sistema | Rama | Comando | Carpeta resultante |
| --- | --- | --- | --- |
| Windows (PowerShell) | `main` | `node bin/fynio-ai.js install` | `%USERPROFILE%\Desktop\fynio-scripts` |
| macOS | `main` | `node bin/fynio-ai.js install` | `~/Desktop/fynio-scripts` |
| Linux | `main` | `node bin/fynio-ai.js install` | `~/Desktop/fynio-scripts` |

Requiere Node.js 18 o superior. No hay `npm install`: el proyecto no tiene dependencias. Si quieres usarlo como comando global desde cualquier carpeta:

```bash
npm install -g .
fynio-ai install
```

## Qué cambia exactamente

| Destino | Qué se escribe | Quién lo lee |
| --- | --- | --- |
| `~/.config/opencode/AGENTS.md` | Los tres bloques `<!-- fynio-ai:... -->` | OpenCode, global |
| `~/.claude/CLAUDE.md` | Los mismos tres bloques | Claude Code y OpenCode como fallback |
| `<proyecto>/AGENTS.md` | Los mismos bloques si pasas `--scope project` o `--scope both` | OpenCode en ese proyecto |
| `<proyecto>/CLAUDE.md` | Ídem | Claude Code en ese proyecto |
| `~/Desktop/fynio-scripts/` | `README.md` e `indice.md` iniciales | El agente, cada vez que va a generar algo |

`AGENTS.md` es el nombre que OpenCode prefiere; `CLAUDE.md` es el que lee Claude Code y también el fallback de OpenCode cuando no hay `AGENTS.md` global. Por eso el instalador escribe ambos. Fuente: [configuración](https://opencode.ai/docs/config/) e [instrucciones](https://opencode.ai/docs/instructions/) de OpenCode.

**No sobrescribe nada tuyo.** Si el bloque ya existe, lo reemplaza; si no existe, lo agrega al final. Todo lo que esté fuera de las marcas `<!-- fynio-ai:style -->`, `<!-- fynio-ai:scripts -->` y `<!-- fynio-ai:model -->` (y sus cierres) queda intacto.

## Los tres bloques

**1. Estilo.** Español mexicano coloquial y ñero: directo, informal y cálido. Sin voseo, sin modismos argentinos, sin groserías. Respuesta corta por defecto. Los artefactos técnicos siguen en inglés neutral salvo petición explícita.

**2. Scripts.** Todo archivo generado se guarda también en `~/Desktop/fynio-scripts`. Antes de crear algo se consulta `indice.md`; si ya existe una solución equivalente se reutiliza y se guarda una versión nueva con otro nombre. Cada script lleva comentarios en español línea por línea. Nada se borra. Ningún archivo contiene secretos.

**3. Modelo.** El agente usa el modelo que el usuario ya tenga configurado en OpenCode o Claude Code; el instalador no lo cambia. Si no hay modelo configurado, el respaldo declarado es `big-pickle`.

## Modelo detectado

`fynio-ai` lee, en este orden:

1. `FYNIO_MODEL` o `OPENCODE_MODEL` del entorno.
2. El campo `model` de `~/.config/opencode/opencode.json` o `opencode.jsonc`.
3. Si no hay nada, `big-pickle`.

Puedes fijar otro respaldo:

```bash
node bin/fynio-ai.js install --model big-pickle
```

Si quieres que OpenCode use literalmente ese modelo desde el CLI, configúralo tú en `opencode.json` con `"model": "proveedor/modelo"`. `fynio-ai` no toca ese archivo: respeta la configuración del usuario y solo documenta el respaldo en las instrucciones.

## Opciones

```bash
# Ver qué haría sin escribir nada
node bin/fynio-ai.js install --dry-run

# Instalar solo en el proyecto actual
node bin/fynio-ai.js install --scope project

# Instalar global y en el proyecto
node bin/fynio-ai.js install --scope both --cwd /ruta/al/proyecto

# Cambiar la carpeta de scripts (por ejemplo, OneDrive)
FYNIO_SCRIPTS_DIR="C:/Users/Rodrigo/OneDrive/Escritorio/fynio-scripts" node bin/fynio-ai.js install

# Quitar solo los bloques de fynio-ai
node bin/fynio-ai.js uninstall
```

## Seguridad

Este repo es público y no debe contener ni una sola credencial.

- No hay `.env`, `*.key`, `*.pem`, tokens ni archivos de credenciales.
- El código no hace llamadas de red ni guarda secretos.
- Antes de publicar corre `node bin/fynio-ai.js check-secrets .`; si imprime algo, corrígelo antes de subir.
- Los tokens se leen siempre de variables de entorno, nunca se pegan en código.

## Verificación

```bash
node bin/fynio-ai.js install --dry-run
npm test
node bin/fynio-ai.js check-secrets .
```

`npm test` corre 8 pruebas con `node:test`: reemplazo idempotente de bloques, limpieza, contenido de los bloques, simulacro sin escritura, idempotencia real, detección de modelo, ruta de scripts y escaneo de secretos.

## Desinstalar

```bash
node bin/fynio-ai.js uninstall
```

Quita únicamente los bloques marcados. No borra `fynio-scripts` ni los scripts que el agente ya guardó ahí.

## Preguntas frecuentes

**¿Por qué dos archivos?** Porque OpenCode y Claude Code no leen exactamente lo mismo. Escribir los dos evita que el estilo cambie según la herramienta.

**¿Se pierde mi configuración actual?** No. El instalador solo toca sus propios bloques.

**¿Necesito permisos especiales?** Solo permisos de escritura en tu carpeta personal. No usa `sudo` ni modifica el registro de Windows.

## Siguiente paso

Corre `node bin/fynio-ai.js install`, abre una sesión nueva de OpenCode o Claude Code y pídele que te explique qué guarda en `fynio-scripts`. Si la respuesta no suena ñero, vuelve a correr `install` y verifica que los bloques estén presentes.

## Licencia

MIT — Rodrigo García Trejo, 2026.
