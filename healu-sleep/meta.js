/* Space names and mood — no three.js here, so the home screen stays light.

   Twenty spaces, one record each: the healing room you walk into and the
   K-Pop Demon Hunters place that lives inside it as its landmark. There is no
   second family any more — the twenty Seoul nights were folded into the twenty
   rooms they belong to, and each room keeps exactly one of the twenty loops. */

export const HEALING_ORDER = [
  "meditation", "desert", "cathedral", "temple", "chapel",
  "ancient", "church", "forest", "playground", "meadow",
  "school", "library", "lake", "bamboo", "snow",
  "observatory", "cliff", "rooftop", "cherry", "cafe"
];

export const SPACE_ORDER = HEALING_ORDER;

/* kept for the few modules that ask for the families */
export const FAMILY = { healing: HEALING_ORDER, all: HEALING_ORDER };

export const SPACE_META = {
  meditation: {
    name: "Meditation Room", short: "Meditation", eyebrow: "Stillness", hz: "432 Hz",
    sub: "432 Hz · Breathing amber light", place: "Golden Honmoon Shrine",
    placeLine: "A gate of gold lines stands at the far end of the hall, and the veil behind it is thin.",
    line: "A low, warm hum and a slow pulse of amber light. At the back, the Golden Honmoon Shrine holds a gate of standing gold light."
  },
  desert: {
    name: "Desert Oasis", short: "Desert", eyebrow: "Openness", hz: "528 Hz",
    sub: "528 Hz · Starlit dunes", place: "Gwi-Ma Crimson Hall",
    placeLine: "Red crystal rises out of the sand, and purple smoke drifts between the dunes.",
    line: "Cool air over the sand, a sky full of stars, and the Gwi-Ma Crimson Hall glowing red beyond the oasis."
  },
  cathedral: {
    name: "Sagrada Cathedral", short: "Cathedral", eyebrow: "Reverence", hz: "396 Hz",
    sub: "396 Hz · Stained-glass moonlight", place: "Idol Awards Grand Hall",
    placeLine: "A red carpet runs up the nave to a podium where one spotlight still burns.",
    line: "Coloured light through tall windows and one piano note drifting up into the vault. The Idol Awards Grand Hall waits at the transept, carpet still out."
  },
  temple: {
    name: "Mountain Temple", short: "Temple", eyebrow: "Shelter", hz: "174 Hz",
    sub: "174 Hz · Lantern glow & soft rain", place: "Bukchon Hanok Moonlight",
    placeLine: "A hanok courtyard with paper doors and roof tiles keeps the rain off the stone.",
    line: "Rain on old wood, a singing bowl struck once. Beside the hall, Bukchon Hanok Moonlight: paper doors, a low table, tiles holding the night."
  },
  chapel: {
    name: "Quiet Chapel", short: "Chapel", eyebrow: "Rest", hz: "2 Hz delta",
    sub: "2 Hz delta pulse · Gentle piano", place: "Museum Stone Stairs",
    placeLine: "Long stone steps climb past columns to a small lit door.",
    line: "Almost nothing: a candle, a slow pulse, a few piano notes. Outside, the Museum Stone Stairs climb the hill with the city laid out at the top."
  },
  ancient: {
    name: "Ancient Temple", short: "Ancient", eyebrow: "Elder", hz: "285 Hz",
    sub: "285 Hz · Stone hall & singing bowl", place: "Naksan Fortress Wall",
    placeLine: "An old city wall runs down the slope under the pines, one lamp at the lookout.",
    line: "A stone hall older than the trees, one bowl struck into the quiet, and the Naksan Fortress Wall running down the hill behind it."
  },
  church: {
    name: "Peaceful Church", short: "Church", eyebrow: "Grace", hz: "417 Hz",
    sub: "417 Hz · Organ air & candles", place: "Healer Han's Herbal Clinic",
    placeLine: "A side hall of a hundred little drawers, a scale, and a kettle just under a boil.",
    line: "Pale light on the pews, candles at the altar, and in the side hall Healer Han's Herbal Clinic: a hundred drawers and a kettle kept warm."
  },
  forest: {
    name: "Forest Lecture Hall", short: "Forest", eyebrow: "Learning", hz: "639 Hz",
    sub: "639 Hz · Leaves & soft birdsong", place: "Namsan Finale Arena",
    placeLine: "A round open-air stage in a ring of seats, the trees as the backdrop.",
    line: "An open hall in the trees: a low stage, long benches, and the Namsan Finale Arena holding one last song under the canopy."
  },
  playground: {
    name: "Twilight Playground", short: "Playground", eyebrow: "Play", hz: "741 Hz",
    sub: "741 Hz · Swings in the dusk", place: "Jamsil Concert Stadium",
    placeLine: "Empty stands, one follow-spot still sweeping the stage.",
    line: "Chains creaking, sand still warm, the last light behind the slide — and beyond the fence, the Jamsil Concert Stadium with its stands empty."
  },
  meadow: {
    name: "Open Meadow", short: "Meadow", eyebrow: "Space", hz: "852 Hz",
    sub: "852 Hz · Grass, wind, crickets", place: "COEX K-Pop Square",
    placeLine: "A long curved screen breathes a slow blue wave over the open lot.",
    line: "Grass, wind, one tree. Across the field the COEX K-Pop Square sends a slow blue wave along its long curved screen."
  },
  school: {
    name: "Quiet School", short: "School", eyebrow: "Memory", hz: "963 Hz",
    sub: "963 Hz · Empty desks & a clock", place: "Seoul Metro Station",
    placeLine: "A neon strip over tiled pillars, and a train that is long gone.",
    line: "The last class is over: chalk dust, a clock, thirty empty chairs. Through the window, the Seoul Metro Station glows with a train long gone."
  },
  library: {
    name: "Night Library", short: "Library", eyebrow: "Pages", hz: "196 Hz",
    sub: "196 Hz · Turned pages & lamplight", place: "Backstage Star Lounge",
    placeLine: "Bulbs still warm around a mirror, a rail of costumes, total quiet.",
    line: "Shelves to the ceiling, green lamps, one page turning. At the back, the Backstage Star Lounge: warm bulbs, a mirror, a rail of costumes."
  },
  lake: {
    name: "Lakeside Pier", short: "Lake", eyebrow: "Drift", hz: "262 Hz",
    sub: "262 Hz · Water against the dock", place: "Cheongdam Bridge Train",
    placeLine: "A last train slides over the water, carriage lights on.",
    line: "A wooden pier, a little boat, water that keeps time. Overhead the Cheongdam Bridge Train crosses the lake, carriage lights on."
  },
  bamboo: {
    name: "Bamboo Grove", short: "Bamboo", eyebrow: "Rustle", hz: "294 Hz",
    sub: "294 Hz · Knocking bamboo & wind", place: "Ttukseom Riverside Pavilion",
    placeLine: "A pavilion at the water's edge, reeds knocking, the far bank in small lights.",
    line: "Green light, hollow knocking, a stone path going nowhere slowly — and the Ttukseom Riverside Pavilion open at the edge of the grove."
  },
  snow: {
    name: "Snowy Cabin", short: "Snow", eyebrow: "Hush", hz: "147 Hz",
    sub: "147 Hz · Snowfall & a fireplace", place: "Seoul Midnight Bathhouse",
    placeLine: "Steam standing in the air by the cabin, tiled pools still warm.",
    line: "Snow swallowing every sound, a fire already going, and the Seoul Midnight Bathhouse steaming just behind the pines."
  },
  observatory: {
    name: "Starry Observatory", short: "Observatory", eyebrow: "Wonder", hz: "220 Hz",
    sub: "220 Hz · Crickets under the dome", place: "N Seoul Tower Beacon",
    placeLine: "The old tower turns its beam over the ridge, a wooden pavilion out of the wind.",
    line: "A hilltop dome opened to the sky, a telescope, more stars than the city allows — and the N Seoul Tower Beacon turning its light over the ridge."
  },
  cliff: {
    name: "Seaside Cliff", short: "Cliff", eyebrow: "Horizon", hz: "330 Hz",
    sub: "330 Hz · Waves far below", place: "Sky Jet Cabin",
    placeLine: "A private cabin above a floor of cloud, one reading lamp, nothing due for hours.",
    line: "Grass bending at the edge, the sea a long way down, a light that keeps turning. Above it the Sky Jet Cabin drifts over a floor of cloud."
  },
  rooftop: {
    name: "Rooftop Garden", short: "Rooftop", eyebrow: "Above", hz: "247 Hz",
    sub: "247 Hz · City hum & planters", place: "HUNTR/X Sky Penthouse",
    placeLine: "Glass on three sides, low sofas, and Seoul breathing under the floor.",
    line: "Six floors up: planters, a pergola, string lights, the city humming — and the HUNTR/X Sky Penthouse standing in glass at the corner."
  },
  cherry: {
    name: "Cherry Blossom Park", short: "Cherry", eyebrow: "Bloom", hz: "392 Hz",
    sub: "392 Hz · Petals & wind chimes", place: "Myeongdong Soda Pop Plaza",
    placeLine: "A round tiled plaza, soda signs still fizzing under the petals.",
    line: "Petals letting go one at a time, a bench under the oldest tree, chimes somewhere. Past the trees, the Myeongdong Soda Pop Plaza glows."
  },
  cafe: {
    name: "Rainy Cafe", short: "Cafe", eyebrow: "Warmth", hz: "233 Hz",
    sub: "233 Hz · Rain on the window", place: "Midnight Ramyeon Shop",
    placeLine: "A street tent with six stools, one pot on, steam that smells like the end of a night.",
    line: "Rain on the glass, a low murmur, cups meeting saucers — and the Midnight Ramyeon Shop steaming right outside the window."
  }
};

/* the twenty K-Pop Demon Hunters places, and the room each one lives in */
export const PLACES = {
  honmoon: "meditation",
  gwima: "desert",
  awards: "cathedral",
  bukchon: "temple",
  museum: "chapel",
  naksan: "ancient",
  herbal: "church",
  namsan: "forest",
  jamsil: "playground",
  coex: "meadow",
  metro: "school",
  backstage: "library",
  cheongdam: "lake",
  ttukseom: "bamboo",
  bathhouse: "snow",
  nseoultower: "observatory",
  jet: "cliff",
  penthouse: "rooftop",
  myeongdong: "cherry",
  ramyeon: "cafe"
};
