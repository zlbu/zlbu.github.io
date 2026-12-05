/* Space names and mood — no three.js here, so the home screen stays light. */

export const HEALING_ORDER = [
  "meditation", "desert", "cathedral", "temple", "chapel",
  "ancient", "church", "forest", "playground", "meadow",
  "school", "library", "lake", "bamboo", "snow",
  "observatory", "cliff", "rooftop", "cherry", "cafe"
];

/* The twenty places of the K-Pop Demon Hunters night: Seoul after dark, the
   stage, the shrine, the crimson hall. Each one borrows the sound of the
   healing room that matches its mood, so the app keeps its sixty loops. */
export const KPOP_ORDER = [
  "penthouse", "nseoultower", "jamsil", "myeongdong", "cheongdam",
  "ttukseom", "naksan", "bukchon", "coex", "bathhouse",
  "herbal", "awards", "backstage", "jet", "honmoon",
  "gwima", "ramyeon", "metro", "museum", "namsan"
];

export const SPACE_ORDER = HEALING_ORDER.concat(KPOP_ORDER);

export const FAMILY = { healing: HEALING_ORDER, kpop: KPOP_ORDER };

export const SPACE_META = {
  meditation: { name: "Meditation Room", short: "Meditation", eyebrow: "Stillness", hz: "432 Hz", sub: "432 Hz · Breathing amber light", line: "A low, warm hum and a slow pulse of amber light. Stay a while, until your shoulders drop." },
  desert: { name: "Desert Oasis", short: "Desert", eyebrow: "Openness", hz: "528 Hz", sub: "528 Hz · Starlit dunes", line: "Cool air over the sand, a sky full of stars, and nothing that needs you tonight." },
  cathedral: { name: "Sagrada Cathedral", short: "Cathedral", eyebrow: "Reverence", hz: "396 Hz", sub: "396 Hz · Stained-glass moonlight", line: "Coloured light through tall windows, one piano note drifting up into the vault." },
  temple: { name: "Mountain Temple", short: "Temple", eyebrow: "Shelter", hz: "174 Hz", sub: "174 Hz · Lantern glow & soft rain", line: "Rain on old wood, a singing bowl struck once, a lantern keeping the dark gentle." },
  chapel: { name: "Quiet Chapel", short: "Chapel", eyebrow: "Rest", hz: "2 Hz delta", sub: "2 Hz delta pulse · Gentle piano", line: "Almost nothing: a candle, a slow pulse, and a few piano notes to follow all the way down." },
  ancient: { name: "Ancient Temple", short: "Ancient", eyebrow: "Elder", hz: "285 Hz", sub: "285 Hz · Stone hall & singing bowl", line: "A stone hall older than the trees, one bowl struck into the quiet, a path of raked gravel." },
  church: { name: "Peaceful Church", short: "Church", eyebrow: "Grace", hz: "417 Hz", sub: "417 Hz · Organ air & candles", line: "Pale light on the pews, candles at the altar, and a room built to hold a long breath." },
  forest: { name: "Forest Lecture Hall", short: "Forest", eyebrow: "Learning", hz: "639 Hz", sub: "639 Hz · Leaves & soft birdsong", line: "An open hall in the trees: a low stage, long benches, and the forest listening with you." },
  playground: { name: "Twilight Playground", short: "Playground", eyebrow: "Play", hz: "741 Hz", sub: "741 Hz · Swings in the dusk", line: "Chains creaking, sand still warm, the last light behind the slide. Nothing to do but sit." },
  meadow: { name: "Open Meadow", short: "Meadow", eyebrow: "Space", hz: "852 Hz", sub: "852 Hz · Grass, wind, crickets", line: "An empty lot with a few lights and a single tree. Room enough to think of nothing." },
  school: { name: "Quiet School", short: "School", eyebrow: "Memory", hz: "963 Hz", sub: "963 Hz · Empty desks & a clock", line: "The last class is long over. Chalk dust, a clock, and thirty empty chairs." },
  library: { name: "Night Library", short: "Library", eyebrow: "Pages", hz: "196 Hz", sub: "196 Hz · Turned pages & lamplight", line: "Shelves to the ceiling, green lamps, and the sound of one page turning." },
  lake: { name: "Lakeside Pier", short: "Lake", eyebrow: "Drift", hz: "262 Hz", sub: "262 Hz · Water against the dock", line: "A wooden pier, a little boat, and water that keeps time better than you do." },
  bamboo: { name: "Bamboo Grove", short: "Bamboo", eyebrow: "Rustle", hz: "294 Hz", sub: "294 Hz · Knocking bamboo & wind", line: "Green light, hollow knocking, a stone path that goes nowhere slowly." },
  snow: { name: "Snowy Cabin", short: "Snow", eyebrow: "Hush", hz: "147 Hz", sub: "147 Hz · Snowfall & a fireplace", line: "Snow swallowing every sound, and a cabin with a fire already going." },
  observatory: { name: "Starry Observatory", short: "Observatory", eyebrow: "Wonder", hz: "220 Hz", sub: "220 Hz · Crickets under the dome", line: "A hilltop dome opened to the sky, a telescope, and more stars than the city allows." },
  cliff: { name: "Seaside Cliff", short: "Cliff", eyebrow: "Horizon", hz: "330 Hz", sub: "330 Hz · Waves far below", line: "Grass bending at the edge, the sea a long way down, and a light that keeps turning." },
  rooftop: { name: "Rooftop Garden", short: "Rooftop", eyebrow: "Above", hz: "247 Hz", sub: "247 Hz · City hum & planters", line: "Six floors up: planters, a pergola, string lights, and the city humming below." },
  cherry: { name: "Cherry Blossom Park", short: "Cherry", eyebrow: "Bloom", hz: "392 Hz", sub: "392 Hz · Petals & wind chimes", line: "Petals letting go one at a time, a bench under the oldest tree, chimes somewhere." },
  cafe: { name: "Rainy Cafe", short: "Cafe", eyebrow: "Warmth", hz: "233 Hz", sub: "233 Hz · Rain on the window", line: "Rain on the glass, a low murmur, cups meeting saucers. Nobody is in a hurry." },

  /* ---- K-Pop Demon Hunters ---- */
  penthouse: { name: "HUNTR/X Sky Penthouse", short: "Penthouse", eyebrow: "Skyline", hz: "432 Hz", sub: "432 Hz · The city far below", audio: "observatory", family: "kpop", line: "Glass on three sides, low sofas, and Seoul breathing a long way under the floor." },
  nseoultower: { name: "N Seoul Tower Beacon", short: "N Tower", eyebrow: "Beacon", hz: "396 Hz", sub: "396 Hz · A light over the ridge", audio: "cliff", family: "kpop", line: "The old tower turning its beam over Namsan, and a wooden pavilion out of the wind." },
  jamsil: { name: "Jamsil Concert Stadium", short: "Stadium", eyebrow: "Stage", hz: "528 Hz", sub: "528 Hz · Empty seats, one light", audio: "playground", family: "kpop", line: "The stands are empty now. One follow-spot still sweeps the stage, patient as a lighthouse." },
  myeongdong: { name: "Myeongdong Soda Pop Plaza", short: "Myeongdong", eyebrow: "Neon", hz: "528 Hz", sub: "528 Hz · Neon on wet tile", audio: "cherry", family: "kpop", line: "A round tiled plaza, soda signs still fizzing, a theatre marquee ticking over." },
  cheongdam: { name: "Cheongdam Bridge Train", short: "Bridge", eyebrow: "Crossing", hz: "262 Hz", sub: "262 Hz · Rails over the river", audio: "lake", family: "kpop", line: "A last train sliding over the Han, carriage lights on, the river going its own way beneath." },
  ttukseom: { name: "Ttukseom Riverside Park", short: "Riverside", eyebrow: "Drift", hz: "294 Hz", sub: "294 Hz · Water against the bank", audio: "lake", family: "kpop", line: "A pavilion at the water's edge, reeds knocking together, the far bank lit in small dots." },
  naksan: { name: "Naksan Fortress Wall", short: "Naksan", eyebrow: "Old wall", hz: "285 Hz", sub: "285 Hz · Stone, pine, wind", audio: "ancient", family: "kpop", line: "The city wall runs down the hill under pines, one lamp at the lookout, no one else walking." },
  bukchon: { name: "Bukchon Hanok Moonlight", short: "Bukchon", eyebrow: "Hanok", hz: "294 Hz", sub: "294 Hz · Paper lanterns & eaves", audio: "bamboo", family: "kpop", line: "A hanok courtyard under the moon: paper doors, a low table, the roof tiles keeping the night." },
  coex: { name: "COEX K-Pop Square", short: "COEX", eyebrow: "Wave", hz: "417 Hz", sub: "417 Hz · A wave of light", audio: "rooftop", family: "kpop", line: "The long curved screen breathes a slow blue wave over an empty square." },
  bathhouse: { name: "Seoul Midnight Bathhouse", short: "Bathhouse", eyebrow: "Steam", hz: "174 Hz", sub: "174 Hz · Hot water & steam", audio: "snow", family: "kpop", line: "Tiled pools, a wooden bench, steam standing in the air like something asleep." },
  herbal: { name: "Healer Han's Herbal Clinic", short: "Herbal", eyebrow: "Herbs", hz: "196 Hz", sub: "196 Hz · Dried herbs & paper", audio: "library", family: "kpop", line: "A hundred little drawers, a scale, a kettle kept just under a boil." },
  awards: { name: "Idol Awards Grand Hall", short: "Awards", eyebrow: "Applause", hz: "396 Hz", sub: "396 Hz · One held note", audio: "cathedral", family: "kpop", line: "The great hall after the show: red carpet, empty seats, the last light on the podium." },
  backstage: { name: "Backstage Star Lounge", short: "Backstage", eyebrow: "Mirrors", hz: "233 Hz", sub: "233 Hz · Bulbs around a mirror", audio: "cafe", family: "kpop", line: "A dressing room with the bulbs still warm, a rail of costumes, and total quiet." },
  jet: { name: "Sky Jet Cabin", short: "Jet", eyebrow: "Above clouds", hz: "220 Hz", sub: "220 Hz · Engines far away", audio: "observatory", family: "kpop", line: "A private cabin above a floor of cloud, one reading lamp, nothing due for hours." },
  honmoon: { name: "Golden Honmoon Shrine", short: "Honmoon", eyebrow: "Light gate", hz: "432 Hz", sub: "432 Hz · A gate of gold light", audio: "chapel", family: "kpop", line: "A shrine of gold lines and standing light, where the veil is thin and quiet." },
  gwima: { name: "Gwi-Ma Crimson Hall", short: "Gwi-Ma", eyebrow: "Deep crimson", hz: "147 Hz", sub: "147 Hz · Crimson crystal", audio: "desert", family: "kpop", line: "A hall of red crystal and slow purple smoke, beautiful and a little dangerous." },
  ramyeon: { name: "Midnight Ramyeon Shop", short: "Ramyeon", eyebrow: "Late snack", hz: "233 Hz", sub: "233 Hz · A pot coming to the boil", audio: "cafe", family: "kpop", line: "A street tent with six stools, one pot on, and steam that smells like the end of a night." },
  metro: { name: "Seoul Metro Station", short: "Metro", eyebrow: "Neon platform", hz: "963 Hz", sub: "963 Hz · A train long gone", audio: "school", family: "kpop", line: "Tiled pillars, a neon strip, the announcement you can almost hear." },
  museum: { name: "Museum Stone Stairs", short: "Museum", eyebrow: "Stone", hz: "285 Hz", sub: "285 Hz · Stone & city light", audio: "ancient", family: "kpop", line: "The long stone stairs under the museum, the city laid out at the top." },
  namsan: { name: "Namsan Finale Arena", short: "Namsan", eyebrow: "Finale", hz: "392 Hz", sub: "392 Hz · An open-air last song", audio: "forest", family: "kpop", line: "A round open-air stage on the hill, seats in a ring, the whole city as the backdrop." }
};
