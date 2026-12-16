import { cellSize } from '../buildings/footprints.js'

// Scale by the hull alone so attachments do not change the chassis size.
// The heavy model retains a visible length advantage on the same grid.
export function tankScale(hullLength, heavy = false) {
  return (cellSize * (heavy ? 1.15 : 1)) / hullLength
}
