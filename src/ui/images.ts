// Agent and W-Engine pictures (Prydwen's image CDN).
const CDN = 'https://cdn.prydwen.gg/images/zenless-zone-zero'
export const agentImg = (id: string) => `${CDN}/characters/${id}.webp`
export const engineImg = (id: string) => `${CDN}/w-engines/${id}_image.webp`

/** Disc set pictures (Prydwen file names; most are "drives/set_<short name>"). */
const SET_FILE: Record<string, string> = {
  'Astral Voice': 'drives/set_astral',
  'Branch & Blade Song': 'drives/set_branch',
  'Bunny in Wonderland': 'drives/set_bunny',
  'Chaos Jazz': 'drives/set_chaos',
  'Chaotic Metal': 'drives/set_chaotic',
  "Dawn's Bloom": 'drives/set_dawn',
  'Fanged Metal': 'drives/set_fanged',
  'Feathered Fate': 'disk-drives/feathered-fate',
  'Freedom Blues': 'drives/set_freedom',
  'Hormone Punk': 'drives/set_hormone',
  'Inferno Metal': 'drives/set_inferno',
  'King of the Summit': 'drives/set_king',
  'Moonlight Lullaby': 'drives/set_moon',
  'Notes From the Chained': 'drives/set_notes',
  "Phaethon's Melody": 'drives/set_melody',
  'Polar Metal': 'drives/set_polar',
  'Proto Punk': 'drives/set_proto',
  'Puffer Electro': 'drives/set_puffer',
  'Shadow Harmony': 'drives/set_harmony',
  'Shining Aria': 'drives/set_aria',
  'Shockstar Disco': 'drives/set_shockstar',
  'Soul Rock': 'drives/set_soul',
  'Swing Jazz': 'drives/set_swing',
  'The Sky Ablaze': 'disk-drives/the-sky-ablaze',
  'Thorned Rose': 'disk-drives/thorned-rose',
  'Thunder Metal': 'drives/set_thunder',
  'White Water Ballad': 'drives/set_water',
  'Woodpecker Electro': 'drives/set_woodpecker',
  'Wuthering Salon': 'disk-drives/wuthering-salon',
  'Yunkui Tales': 'drives/set_yunkai',
}
export const setImg = (name: string) =>
  `${CDN}/${SET_FILE[name] ?? `disk-drives/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}.webp`
