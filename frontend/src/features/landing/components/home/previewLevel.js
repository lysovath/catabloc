/**
 * Static level used by the homepage game preview.
 *
 * The route (pink cells), the cat's walk and the mouse's position are all
 * derived from `program`, so the board and the command blocks can never
 * disagree with each other. Change the program and everything follows.
 *
 * Coordinates are { row, col }, origin at the top-left.
 */
export const PREVIEW_LEVEL = {
  title: 'Purrfect Pathing',
  levelNumber: 3,
  totalLevels: 12,
  rows: 5,
  cols: 6,
  start: { row: 0, col: 0 },
  program: [
    { dir: 'right', count: 3 },
    { dir: 'down', count: 3 },
    { dir: 'right', count: 1 },
  ],
}

const DELTAS = {
  right: { row: 0, col: 1 },
  left: { row: 0, col: -1 },
  down: { row: 1, col: 0 },
  up: { row: -1, col: 0 },
}

/**
 * Expand a program into the list of cells the cat visits.
 * `stepCommand[i]` is the index of the command that moved the cat onto `path[i]`
 * (-1 for the start cell), which lets the UI highlight the active block.
 */
export function buildRoute({ rows, cols, start, program }) {
  const path = [{ ...start }]
  const stepCommand = [-1]

  program.forEach((command, commandIndex) => {
    const delta = DELTAS[command.dir]
    for (let i = 0; i < command.count; i += 1) {
      const prev = path[path.length - 1]
      const next = { row: prev.row + delta.row, col: prev.col + delta.col }
      if (next.row < 0 || next.row >= rows || next.col < 0 || next.col >= cols) {
        throw new Error(`Preview level leaves the board at command ${commandIndex + 1}`)
      }
      path.push(next)
      stepCommand.push(commandIndex)
    }
  })

  return { path, stepCommand, goal: path[path.length - 1] }
}

export const PREVIEW_ROUTE = buildRoute(PREVIEW_LEVEL)
