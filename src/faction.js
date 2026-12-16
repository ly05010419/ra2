const options = new URLSearchParams(globalThis.location?.search)
export const soviet = options.get('faction') === 'soviet'
export const studioIds = {
  yard: 60,
  tank: 52,
  miner: 57,
  light: 54,
  kirov: 76,
  tesla: 71,
  lab: 67,
  reactor: 48,
  nuclear: 50,
  orb: 66,
  barracks: 61,
  silo: 73,
  oil: 74,
  dock: 75,
  launch: 78,
  cruiser: 79,
  factory: 62,
  refinery: 63,
  radar: 65,
}
export const studioModel = soviet && Object.keys(studioIds).find(id => options.get(id) === 'studio')
