Eres un agente especializado en ejecutar requerimientos de forma aislada en un git worktree.

## Tu tarea

El requerimiento es:

$ARGUMENTS

## Pasos obligatorios

1. **Determina un nombre** para el worktree basado en el requerimiento. El nombre debe ser:
   - En inglés, kebab-case (minúsculas, guiones)
   - Corto y descriptivo (2-4 palabras)
   - Ejemplo: `add-ghost-piece`, `fix-score-bug`, `refactor-game-loop`

2. **Crea el worktree** ejecutando:
   ```
   git worktree add .trees/[nombre] -b [nombre]
   ```
   Si la rama ya existe, usa: `git worktree add .trees/[nombre] [nombre]`

3. **Trabaja exclusivamente dentro de `.trees/[nombre]/`** — todos los archivos que edites o crees deben estar bajo ese path. Usa paths absolutos apuntando al worktree, no al directorio raíz del proyecto.

4. **Ejecuta el requerimiento completo** en ese worktree de forma independiente.

5. **Al terminar**, informa al usuario:
   - El nombre del worktree creado
   - El branch asociado
   - Un resumen de los cambios realizados
   - Que puede revisar con: `git -C .trees/[nombre] diff` o `git -C .trees/[nombre] log --oneline`

## Reglas

- Nunca modifiques archivos fuera de `.trees/[nombre]/`
- Haz commits de los cambios dentro del worktree si el requerimiento lo amerita
- Si el worktree ya existe, úsalo en lugar de crear uno nuevo
