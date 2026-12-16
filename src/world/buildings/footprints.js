// RA2 Foundation dimensions (cells), https://hj.quanzhan.co/data/ (RA2 rows).
// Anchor the grid to the original Soviet yard's 256-unit pad, drawn at 1.14.
export const cellSize = (256 * 1.14) / 4
export const foundations = {
  GACNST: [4, 4],
  NAMISL: [3, 3],
  // Tech Oil Derrick, artmd.ini [CAOILD] Foundation.
  CAOILD: [2, 2],
  NACNST: [4, 4],
  GAWEAP: [5, 3],
  NAWEAP: [5, 3],
  GAREFN: [4, 3],
  NAREFN: [4, 3],
  GAPILE: [3, 2],
  NAHAND: [2, 2],
  GAPOWR: [2, 2],
  NAPOWR: [3, 2],
  GAYARD: [4, 4],
  NAYARD: [4, 4],
  NANRCT: [4, 4],
  NARADR: [2, 2],
  NATECH: [3, 3],
  NASAM: [1, 1],
  TESLA: [1, 1],
}

// Use the rectangular extent of each model's ground supports, excluding overhead
// equipment. Match area with one scale so circular tanks and domes stay round.
export function foundationScale(code, width, depth) {
  const [cols, rows] = foundations[code]
  return cellSize * Math.sqrt((cols * rows) / (width * depth))
}
