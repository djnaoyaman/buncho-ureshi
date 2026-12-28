// data/garden-motion-terrain.js
var GARDEN_MOTION_TERRAIN = Object.freeze({ "yuyake": { "surfaces": { "log": [[0.13, 0.674], [0.32, 0.671], [0.54, 0.661], [0.87, 0.652], [0.87, 0.697], [0.65, 0.708], [0.38, 0.728], [0.13, 0.727]] }, "light": [-0.016, 6e-3, 0.27], "primary": "log", "flight": true }, "bird-eurasian-bullfinch": { "surfaces": { "slab": [[0.14, 0.548], [0.89, 0.548], [0.86, 0.609], [0.69, 0.642], [0.51, 0.659], [0.27, 0.642], [0.14, 0.622]] }, "light": [0.012, 5e-3, 0.21], "primary": "slab", "flight": false }, "bird-white-winged-crossbill": { "surfaces": { "woods": [[0.16, 0.646], [0.39, 0.644], [0.61, 0.638], [0.87, 0.649], [0.86, 0.693], [0.64, 0.711], [0.42, 0.731], [0.16, 0.722]], "trail": [[0.16, 0.857], [0.36, 0.839], [0.6, 0.824], [0.78, 0.842], [0.8, 0.906], [0.55, 0.935], [0.16, 0.933]] }, "light": [9e-3, 5e-3, 0.25], "mask": [[0, 0.566], [0.047, 0.552], [0.032, 0.574], [0.105, 0.582], [0.071, 0.596], [0.154, 0.602], [0.112, 0.617], [0.193, 0.623], [0.177, 0.636], [0.13, 0.645], [0.112, 0.667], [0.064, 0.673], [0.089, 0.685], [0.058, 0.696], [0.029, 0.697], [0, 0.708]], "maskLayer": 0.69, "primary": "woods", "flight": true }, "bali-terrace": { "surfaces": { "terrace": [[0.14, 0.657], [0.87, 0.654], [0.86, 0.723], [0.68, 0.729], [0.28, 0.745], [0.14, 0.727]], "lawn": [[0.25, 0.899], [0.51, 0.866], [0.64, 0.855], [0.81, 0.89], [0.81, 0.96], [0.29, 0.96]] }, "light": [-0.012, 5e-3, 0.26], "mask": [[0, 0.524], [0.075, 0.523], [0.115, 0.528], [0.137, 0.539], [0.151, 0.55], [0.164, 0.572], [0.168, 0.583], [0.153, 0.57], [0.133, 0.559], [0.113, 0.556], [0.085, 0.556], [0.06, 0.554], [0.018, 0.565], [6e-3, 0.575], [0.049, 0.58], [0.07, 0.577], [0.109, 0.582], [0.131, 0.594], [0.143, 0.611], [0.144, 0.628], [0.122, 0.614], [0.11, 0.603], [0.072, 0.6], [0.056, 0.598], [0.032, 0.602], [0.017, 0.613], [0, 0.629]], "maskLayer": 0.706, "primary": "terrace", "flight": true }, "java-rice": { "surfaces": { "paving": [[0.28, 0.68], [0.72, 0.68], [0.72, 0.83], [0.28, 0.83]] }, "light": [-0.012, 6e-3, 0.22], "primary": "paving", "flight": false }, "bird-diamond-firetail": { "surfaces": { "grass": [[0.36, 0.67], [0.64, 0.67], [0.64, 0.77], [0.36, 0.77]] }, "light": [0.012, 5e-3, 0.18], "primary": "grass", "flight": false }, "bird-zebra-finch": { "surfaces": { "soil": [[0.36, 0.68], [0.64, 0.68], [0.64, 0.83], [0.36, 0.83]] }, "light": [-0.012, 6e-3, 0.22], "primary": "soil", "flight": false }, "kazaguruma": { "surfaces": { "lawn": [[0.32, 0.69], [0.68, 0.69], [0.68, 0.81], [0.32, 0.81]] }, "light": [0.01, 5e-3, 0.2], "primary": "lawn", "flight": false } });

// garden-terrain-plan.js
import { presentationSeed } from "../../src/bird-poses.js?v=7690c4d4db2e";
var TERRAIN_PERIOD = 26e3;
var terrainFor = (id) => GARDEN_MOTION_TERRAIN[id] || null;
function inside(point, polygon) {
  let found = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [x, y] = polygon[i], [a, b] = polygon[j];
    if (y > point[1] !== b > point[1] && point[0] < (a - x) * (point[1] - y) / (b - y) + x) found = !found;
  }
  return found;
}
var overlaps = (a, b, gap = 5) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
var fits = (r, c) => r.left >= c.left + 3 && r.right <= c.right - 3 && r.top >= c.top + 3 && r.bottom <= c.bottom - 3;
function actorBox(actor, point, plane, lift = 0, flight = false) {
  const x = plane.left + point[0] * plane.width, y = plane.top + point[1] * plane.height - lift;
  const width = flight ? actor.width * 1.54 : Math.max(actor.width, actor.labelWidth);
  return { left: x - width * 0.54, right: x + width * 0.46, top: y - actor.height * (flight ? 1.08 : 0.975), bottom: y + actor.height * 0.025 + actor.labelHeight };
}
function terrainLayout(id, actors, plane, clip, obstacles = []) {
  const terrain = terrainFor(id);
  if (!terrain || !actors.length || actors.length > 6 || !plane?.width || !plane?.height || !clip) return null;
  const polygon = terrain.surfaces[terrain.primary];
  const lo = Math.max(Math.min(...polygon.map((p) => p[0])) * plane.width + plane.left, clip.left + 4);
  const hi = Math.min(Math.max(...polygon.map((p) => p[0])) * plane.width + plane.left, clip.right - 4);
  const room = (hi - lo) / actors.length - 10;
  if (room < 44) return null;
  const sorted = [...actors].sort((a, b) => a.point[0] - b.point[0] || a.point[1] - b.point[1] || a.id.localeCompare(b.id));
  const result3 = sorted.map((a, i) => {
    const width = Math.min(a.width, room), height = a.height * width / a.width;
    const x = (lo + (hi - lo) * (i + 0.5) / sorted.length - plane.left) / plane.width;
    const ys = [];
    for (let y2 = Math.min(...polygon.map((p) => p[1])) + 6e-3; y2 <= Math.max(...polygon.map((p) => p[1])) - 6e-3; y2 += 2e-3) {
      if (inside([x - 8e-3, y2], polygon) && inside([x + 8e-3, y2], polygon)) ys.push(y2);
    }
    if (!ys.length) return null;
    const y = ys[Math.floor(ys.length / 2)];
    return { ...a, width, height, point: [x, y] };
  });
  if (result3.some((a) => !a)) return null;
  const boxes = result3.map((a) => actorBox(a, a.point, plane));
  if (boxes.some((r, i) => !fits(r, clip) || obstacles.some((o) => overlaps(r, o)) || boxes.some((b, j) => i !== j && overlaps(r, b)))) return null;
  return result3;
}
function terrainPlan(id, actors, plane, clip, obstacles = [], cycle = 0) {
  const terrain = terrainFor(id);
  if (!terrain || !actors?.length) return null;
  const order = [...actors].filter((a) => a.movable).sort((a, b) => presentationSeed(a.id + ":" + cycle) - presentationSeed(b.id + ":" + cycle));
  for (const a of order) {
    const from = a.point, surface = Object.values(terrain.surfaces).find((p) => inside(from, p));
    if (!surface) continue;
    const options = [];
    if (terrain.flight && a.flight) for (const dx of [-0.12, 0.12, 0]) for (const dy of [0, -0.16, 0.16]) {
      if (!dx && !dy) continue;
      options.push({ to: [from[0] + dx, from[1] + dy], flight: true, lift: Math.min(plane.width * 0.087, 65) });
    }
    for (const dx of [-18, 18, -8, 8]) options.push({ to: [from[0] + dx / plane.width, from[1] - 4 / plane.height], flight: false, lift: 3 });
    for (const option of options) {
      if (!Object.values(terrain.surfaces).some((p) => inside(option.to, p))) continue;
      const others = actors.filter((b) => b.id !== a.id).map((b) => actorBox(b, b.point, plane));
      let safe = true;
      for (let n = 0; n <= 80 && safe; n++) {
        const t = n / 80, point = from.map((v, i) => v + (option.to[i] - v) * t);
        const lift = option.lift * Math.sin(Math.PI * t), r = actorBox(a, point, plane, lift, option.flight);
        safe = (option.flight || inside(point, surface)) && fits(r, clip) && ![...obstacles, ...others].some((o) => overlaps(r, o, 6));
      }
      if (safe) return { id: a.id, from: [...from], ...option };
    }
  }
  return null;
}
function terrainFrame(plan, elapsed) {
  if (!plan) return null;
  const t = Math.max(0, elapsed % TERRAIN_PERIOD), duration = plan.flight ? 900 : 1800;
  const leg = t >= 14e3 ? -1 : 1, begin = leg === 1 ? 4e3 : 14e3;
  const u = Math.max(0, Math.min(1, (t - begin) / duration));
  const progress = leg === 1 ? u : 1 - u, air = u > 0 && u < 1;
  return {
    point: plan.from.map((v, i) => v + (plan.to[i] - v) * progress),
    lift: air ? plan.lift * Math.sin(Math.PI * u) : 0,
    wing: plan.flight && air,
    phase: u,
    moving: air,
    pose: (plan.to[0] - plan.from[0]) * leg < 0 ? "left" : "right"
  };
}

// data/garden-actor-terrain.js
var GARDEN_ACTOR_TERRAIN = Object.freeze({
  "bird-zebra-finch": {
    surface: [[0.31, 0.553], [0.63, 0.54], [0.82, 0.565], [0.89, 0.64], [0.84, 0.78], [0.74, 0.88], [0.28, 0.89], [0.17, 0.77], [0.14, 0.66], [0.2, 0.59]],
    rows: [0.62, 0.72, 0.82],
    columns: [0.24, 0.36, 0.5, 0.64, 0.76],
    denseRows: [0.59, 0.65, 0.71, 0.77, 0.83, 0.87],
    entries: [[0.19, 0.67], [0.83, 0.67]],
    height: 0.06,
    preferred: "peck",
    note: "しましま風の庭。土の広場。草とユーカリの根を避ける。"
  },
  "bird-red-avadavat": {
    surface: [[0.14, 0.56], [0.85, 0.56], [0.89, 0.64], [0.8, 0.75], [0.67, 0.86], [0.31, 0.87], [0.21, 0.77], [0.11, 0.66]],
    rows: [0.62, 0.71, 0.8],
    columns: [0.24, 0.36, 0.5, 0.64, 0.76],
    denseRows: [0.59, 0.64, 0.69, 0.74, 0.79, 0.84],
    entries: [[0.16, 0.66], [0.84, 0.66]],
    height: 0.06,
    note: "葦の手紙。葦と水際を避け、手前の乾いた広場に着地。"
  },
  "bird-tricolored-munia": {
    surface: [[0.17, 0.56], [0.83, 0.54], [0.89, 0.62], [0.85, 0.77], [0.73, 0.85], [0.24, 0.86], [0.14, 0.78], [0.11, 0.64]],
    rows: [0.61, 0.71, 0.81],
    columns: [0.24, 0.36, 0.5, 0.64, 0.76],
    denseRows: [0.58, 0.63, 0.68, 0.73, 0.78, 0.83],
    entries: [[0.16, 0.66], [0.85, 0.66]],
    height: 0.06,
    note: "三色の穂波。穂と石の手前にある明るい広場。"
  },
  "bird-black-rumped-waxbill": {
    surface: [[0.26, 0.52], [0.76, 0.52], [0.87, 0.58], [0.89, 0.65], [0.78, 0.79], [0.68, 0.86], [0.34, 0.86], [0.22, 0.78], [0.12, 0.65], [0.14, 0.58]],
    rows: [0.59, 0.69, 0.79],
    columns: [0.24, 0.36, 0.5, 0.64, 0.76],
    denseRows: [0.56, 0.61, 0.66, 0.71, 0.76, 0.82],
    entries: [[0.18, 0.64], [0.84, 0.64]],
    height: 0.06,
    note: "赤い線の草みち。中央の赤土のみ。左右の高い草を避ける。"
  },
  "bird-long-tailed-paradise-whydah": {
    surface: [[0.22, 0.51], [0.74, 0.49], [0.91, 0.52], [0.91, 0.6], [0.84, 0.71], [0.73, 0.84], [0.35, 0.87], [0.2, 0.76], [0.13, 0.69], [0.13, 0.57]],
    rows: [0.55, 0.65, 0.76],
    columns: [0.22, 0.35, 0.5, 0.65, 0.78],
    denseRows: [0.54, 0.59, 0.64, 0.7, 0.75, 0.81],
    entries: [[0.18, 0.64], [0.85, 0.61]],
    height: 0.06,
    note: "尾羽の夕風庭。斜光の当たる平地。草の帯を避ける。"
  },
  "bird-long-tailed-rosefinch": {
    surface: [[0.27, 0.51], [0.74, 0.49], [0.87, 0.53], [0.85, 0.64], [0.76, 0.74], [0.65, 0.83], [0.53, 0.87], [0.43, 0.82], [0.31, 0.75], [0.18, 0.67], [0.14, 0.58]],
    rows: [0.55, 0.65, 0.75],
    columns: [0.22, 0.36, 0.5, 0.64, 0.77],
    denseRows: [0.54, 0.59, 0.64, 0.7, 0.75, 0.81],
    entries: [[0.2, 0.6], [0.8, 0.6]],
    height: 0.06,
    note: "紅の穂先の小道。手前の路面。斜面と赤い穂の茂みを避ける。"
  },
  "bird-masked-finch": {
    surface: [[0.24, 0.59], [0.6, 0.56], [0.84, 0.58], [0.93, 0.62], [0.92, 0.71], [0.85, 0.79], [0.69, 0.82], [0.34, 0.82], [0.17, 0.76], [0.13, 0.68], [0.17, 0.61]],
    rows: [0.61, 0.68, 0.76],
    columns: [0.22, 0.36, 0.5, 0.64, 0.79],
    denseRows: [0.6, 0.64, 0.68, 0.73, 0.77, 0.81],
    entries: [[0.18, 0.67], [0.86, 0.65]],
    height: 0.06,
    note: "仮面の木陰。水辺と前景の草に挟まれた明るい土。"
  },
  "java-rice": {
    surface: [[0.16, 0.62], [0.84, 0.62], [0.84, 0.87], [0.16, 0.87]],
    rows: [0.68, 0.76, 0.84],
    columns: [0.23, 0.36, 0.5, 0.64, 0.77],
    denseRows: [0.66, 0.72, 0.78, 0.84],
    entries: [[0.16, 0.72], [0.84, 0.72]],
    height: 0.065,
    preferred: "look",
    note: "門柱より手前の石畳。植え込みと両端の芝を避ける。"
  },
  "bird-diamond-firetail": {
    surface: [[0.28, 0.46], [0.76, 0.46], [0.73, 0.77], [0.31, 0.77]],
    rows: [0.55, 0.65, 0.75],
    columns: [0.34, 0.42, 0.5, 0.58, 0.66],
    denseRows: [0.53, 0.59, 0.65, 0.71, 0.77],
    entries: [[0.28, 0.61], [0.74, 0.61]],
    height: 0.06,
    preferred: "peck",
    note: "石垣の手前の低い芝。左右と下端の白花には着地しない。"
  },
  hanadokei: {
    surface: [[0.4, 0.565], [0.82, 0.57], [0.83, 0.72], [0.65, 0.82], [0.32, 0.82], [0.19, 0.72], [0.25, 0.62]],
    rows: [0.63, 0.7, 0.77],
    columns: [0.28, 0.39, 0.5, 0.61, 0.72],
    denseRows: [0.63, 0.68, 0.73, 0.78],
    entries: [[0.23, 0.69], [0.8, 0.69]],
    height: 0.065,
    preferred: "preen",
    note: "温室前の平らな石畳。奥の段差・鉢・花壇と前景の花を避ける。"
  },
  komorebi: {
    surface: [[0.3, 0.48], [0.7, 0.48], [0.8, 0.68], [0.7, 0.82], [0.3, 0.82], [0.2, 0.68]],
    rows: [0.57, 0.67, 0.77],
    columns: [0.28, 0.39, 0.5, 0.61, 0.72],
    denseRows: [0.54, 0.6, 0.66, 0.72, 0.78],
    entries: [[0.25, 0.68], [0.75, 0.68]],
    height: 0.06,
    note: "二本の幹の間の芝。奥の根と石列、手前の葉の茂みを除く。"
  },
  "bird-white-headed-munia": {
    surface: [[0.38, 0.58], [0.62, 0.58], [0.82, 0.69], [0.76, 0.85], [0.24, 0.85], [0.18, 0.69]],
    rows: [0.65, 0.74, 0.83],
    columns: [0.28, 0.39, 0.5, 0.61, 0.72],
    denseRows: [0.63, 0.69, 0.75, 0.81, 0.85],
    entries: [[0.24, 0.72], [0.76, 0.72]],
    height: 0.065,
    note: "穂の列の手前の土。奥の細道と左右の草、手前の花を避ける。"
  },
  "bird-scaly-breasted-munia": {
    surface: [[0.2, 0.51], [0.8, 0.51], [0.83, 0.75], [0.74, 0.84], [0.26, 0.84], [0.17, 0.75]],
    rows: [0.6, 0.7, 0.8],
    columns: [0.24, 0.37, 0.5, 0.63, 0.76],
    denseRows: [0.56, 0.62, 0.68, 0.74, 0.8],
    entries: [[0.22, 0.66], [0.78, 0.66]],
    height: 0.055,
    note: "横長の原画の平たい石畳。遠景の穂と手前の草を除外。"
  },
  "bird-red-crossbill": {
    surface: [[0.29, 0.48], [0.72, 0.48], [0.8, 0.69], [0.69, 0.85], [0.3, 0.85], [0.23, 0.67]],
    rows: [0.59, 0.7, 0.8],
    columns: [0.29, 0.4, 0.51, 0.62, 0.73],
    denseRows: [0.56, 0.62, 0.68, 0.74, 0.8],
    entries: [[0.27, 0.66], [0.76, 0.66]],
    height: 0.06,
    note: "松の幹の間の土道。左の根、右の松ぼっくりとシダを避ける。"
  },
  "bird-japanese-grosbeak": {
    surface: [[0.3, 0.54], [0.7, 0.54], [0.77, 0.68], [0.68, 0.8], [0.3, 0.8], [0.23, 0.68]],
    rows: [0.6, 0.68, 0.76],
    columns: [0.28, 0.39, 0.5, 0.61, 0.72],
    denseRows: [0.56, 0.62, 0.68, 0.74, 0.79],
    entries: [[0.26, 0.65], [0.74, 0.65]],
    height: 0.06,
    note: "木立の手前の低い芝。両端の根と手前のシダ、白い花を除く。"
  },
  "shrine-grove": {
    surface: [[0.27, 0.52], [0.75, 0.52], [0.83, 0.69], [0.71, 0.84], [0.31, 0.84], [0.2, 0.68]],
    rows: [0.6, 0.7, 0.8],
    columns: [0.28, 0.39, 0.5, 0.61, 0.72],
    denseRows: [0.56, 0.62, 0.68, 0.74, 0.8],
    entries: [[0.24, 0.67], [0.77, 0.67]],
    height: 0.065,
    note: "落ち葉の山に囲まれた土の中央。幹と手前両側の葉だまりに入らない。"
  },
  "bird-common-redpoll": {
    surface: [[0.26, 0.59], [0.66, 0.59], [0.78, 0.7], [0.69, 0.85], [0.3, 0.85], [0.21, 0.7]],
    rows: [0.65, 0.73, 0.81],
    columns: [0.27, 0.38, 0.49, 0.6, 0.71],
    denseRows: [0.62, 0.68, 0.74, 0.8, 0.84],
    entries: [[0.25, 0.7], [0.74, 0.72]],
    height: 0.06,
    note: "白樺より手前の明るい土道。右の赤い実と幹、下端の草を避ける。"
  },
  tsukiakari: {
    surface: [[0.22, 0.59], [0.78, 0.59], [0.81, 0.76], [0.74, 0.86], [0.26, 0.86], [0.19, 0.76]],
    rows: [0.65, 0.74, 0.83],
    columns: [0.26, 0.38, 0.5, 0.62, 0.74],
    denseRows: [0.62, 0.68, 0.74, 0.8, 0.85],
    entries: [[0.23, 0.71], [0.77, 0.71]],
    height: 0.06,
    note: "山並みより手前の平らなひろば。奥の枯れ草と岩、手前の花穂を避ける。"
  },
  "bird-gouldian-finch": {
    surface: [[0.25, 0.48], [0.76, 0.48], [0.88, 0.54], [0.89, 0.75], [0.8, 0.85], [0.21, 0.85], [0.13, 0.72], [0.15, 0.57]],
    rows: [0.56, 0.68, 0.8],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.53, 0.59, 0.65, 0.71, 0.77, 0.83],
    entries: [[0.19, 0.64], [0.84, 0.64]],
    height: 0.06,
    note: "虹の草原。木の根と池より手前の芝。"
  },
  "mizukagami": {
    surface: [[0.24, 0.56], [0.82, 0.56], [0.89, 0.67], [0.81, 0.8], [0.7, 0.88], [0.34, 0.88], [0.23, 0.8], [0.12, 0.69]],
    rows: [0.63, 0.72, 0.81],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.59, 0.65, 0.71, 0.77, 0.83, 0.86],
    entries: [[0.17, 0.69], [0.84, 0.69]],
    height: 0.055,
    note: "水辺の星くず。水面と水際の草を除く手前の乾いた土。"
  },
  "komugi": {
    surface: [[0.25, 0.51], [0.77, 0.5], [0.89, 0.57], [0.88, 0.72], [0.76, 0.82], [0.31, 0.86], [0.15, 0.77], [0.13, 0.61]],
    rows: [0.59, 0.69, 0.79],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.55, 0.61, 0.67, 0.73, 0.79, 0.83],
    entries: [[0.18, 0.65], [0.84, 0.63]],
    height: 0.06,
    note: "栗いろの実り庭。稲穂より手前の赤土のひろば。"
  },
  "bird-pin-tailed-whydah": {
    surface: [[0.25, 0.6], [0.76, 0.59], [0.91, 0.63], [0.85, 0.7], [0.69, 0.76], [0.51, 0.81], [0.31, 0.78], [0.2, 0.73], [0.12, 0.67]],
    rows: [0.64, 0.7, 0.75],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.62, 0.65, 0.68, 0.71, 0.74, 0.77],
    entries: [[0.18, 0.67], [0.85, 0.65]],
    height: 0.047,
    note: "長い尾の風舞台。草の縁と右手前の岩を避けた明るい草地。"
  },
  "bird-eurasian-siskin": {
    surface: [[0.24, 0.6], [0.78, 0.58], [0.88, 0.64], [0.89, 0.72], [0.74, 0.81], [0.34, 0.83], [0.2, 0.76], [0.15, 0.68]],
    rows: [0.64, 0.72, 0.78],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.61, 0.65, 0.69, 0.73, 0.77, 0.81],
    entries: [[0.19, 0.69], [0.83, 0.68]],
    height: 0.052,
    note: "ハンノキの黄緑園。小川・幹と手前の草花や石から離れた芝。"
  },
  "bird-hawfinch": {
    surface: [[0.22, 0.49], [0.78, 0.49], [0.88, 0.54], [0.87, 0.65], [0.73, 0.73], [0.29, 0.75], [0.16, 0.69], [0.12, 0.59]],
    rows: [0.54, 0.62, 0.7],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.52, 0.56, 0.6, 0.64, 0.68, 0.72],
    entries: [[0.17, 0.59], [0.82, 0.59]],
    height: 0.052,
    note: "木の実の石庭。奥の石灯籠と手前の岩や葉を避けた土。"
  },
  "bird-chinese-grosbeak": {
    surface: [[0.25, 0.53], [0.77, 0.53], [0.87, 0.58], [0.89, 0.66], [0.77, 0.73], [0.62, 0.78], [0.32, 0.77], [0.19, 0.72], [0.12, 0.63]],
    rows: [0.58, 0.65, 0.72],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.55, 0.59, 0.63, 0.67, 0.71, 0.75],
    entries: [[0.17, 0.63], [0.85, 0.63]],
    height: 0.05,
    note: "木の実の小さな広場。花と葉で囲まれた乾いた中央。"
  },
  "bird-oriental-greenfinch": {
    surface: [[0.25, 0.48], [0.75, 0.48], [0.87, 0.53], [0.91, 0.63], [0.79, 0.75], [0.67, 0.84], [0.39, 0.86], [0.24, 0.8], [0.15, 0.69], [0.13, 0.57]],
    rows: [0.55, 0.67, 0.79],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.52, 0.58, 0.64, 0.7, 0.76, 0.82],
    entries: [[0.18, 0.61], [0.86, 0.61]],
    height: 0.056,
    note: "黄色い翼の河原。川・水際・左右の岩を避けた手前の乾いた砂地。"
  },
  "kazaguruma": {
    surface: [[0.26, 0.64], [0.74, 0.63], [0.9, 0.67], [0.88, 0.8], [0.76, 0.9], [0.25, 0.9], [0.15, 0.83], [0.12, 0.73]],
    rows: [0.69, 0.77, 0.85],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.66, 0.7, 0.74, 0.78, 0.82, 0.87],
    entries: [[0.17, 0.75], [0.86, 0.75]],
    height: 0.057,
    note: "紅の丘の庭。奥の斜面と岩ではなく、手前の開けた芝。"
  },
  "bird-pine-grosbeak": {
    surface: [[0.27, 0.58], [0.76, 0.57], [0.88, 0.62], [0.85, 0.76], [0.72, 0.85], [0.3, 0.88], [0.19, 0.82], [0.13, 0.72], [0.15, 0.63]],
    rows: [0.64, 0.73, 0.82],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.61, 0.65, 0.7, 0.74, 0.79, 0.84],
    entries: [[0.18, 0.7], [0.85, 0.66]],
    height: 0.056,
    note: "雪どけの実り庭。水路と両側の残雪を避けた土の中央。"
  },
  "paris-unrest": {
    surface: [[0.24, 0.57], [0.76, 0.57], [0.89, 0.61], [0.91, 0.68], [0.79, 0.74], [0.64, 0.78], [0.29, 0.77], [0.18, 0.73], [0.12, 0.66]],
    rows: [0.61, 0.67, 0.73],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.59, 0.62, 0.65, 0.68, 0.71, 0.75],
    entries: [[0.17, 0.67], [0.85, 0.66]],
    height: 0.048,
    note: "潮風の歌う丘。海や草花と離れた手前の石畳。"
  },
  "bird-hooded-siskin": {
    surface: [[0.27, 0.63], [0.73, 0.62], [0.87, 0.65], [0.91, 0.7], [0.8, 0.75], [0.66, 0.79], [0.34, 0.78], [0.21, 0.75], [0.12, 0.71], [0.15, 0.67]],
    rows: [0.66, 0.7, 0.75],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.64, 0.67, 0.7, 0.73, 0.76],
    entries: [[0.18, 0.7], [0.85, 0.7]],
    height: 0.046,
    note: "金いろの高原窓。崖の縁や手前の草地ではなく、中央の明るい石面。"
  },
  "bird-eurasian-bullfinch": {
    surface: [[0.14, 0.548], [0.89, 0.548], [0.86, 0.609], [0.69, 0.642], [0.51, 0.659], [0.27, 0.642], [0.14, 0.622]],
    rows: [0.56, 0.593, 0.625],
    columns: [0.265, 0.3825, 0.5, 0.6175, 0.735],
    denseRows: [0.551, 0.612, 0.639],
    entries: [[0.24, 0.598], [0.78, 0.59]],
    height: 0.04,
    note: "芽吹きの口笛庭。石棚の上だけ。手前の段差をまたがず、同じ石棚での短い飛行と小跳び。"
  },
  "yuyake": {
    surface: [
      [0.115, 0.677],
      [0.22, 0.673],
      [0.3, 0.67],
      [0.51, 0.67],
      [0.68, 0.668],
      [0.84, 0.667],
      [0.926, 0.669],
      [0.91, 0.699],
      [0.78, 0.716],
      [0.66, 0.737],
      [0.56, 0.74],
      [0.3, 0.739],
      [0.22, 0.73],
      [0.12, 0.72]
    ],
    rows: [0.675, 0.681, 0.735],
    columns: [0.237, 0.346, 0.455, 0.564, 0.673],
    denseRows: [0.675, 0.735],
    contacts: [[0.455, 0.675], [0.346, 0.679], [0.564, 0.681], [0.673, 0.682], [0.782, 0.685], [0.237, 0.684]],
    denseContacts: [
      [0.455, 0.675],
      [0.128, 0.681],
      [0.891, 0.675],
      [0.237, 0.678],
      [0.673, 0.675],
      [0.346, 0.675],
      [0.564, 0.675],
      [0.782, 0.675],
      [0.334, 0.736],
      [0.444, 0.736],
      [0.554, 0.736],
      [0.66, 0.735],
      [0.275, 0.735],
      [0.385, 0.735],
      [0.494, 0.736],
      [0.603, 0.736]
    ],
    entries: [[0.215, 0.686], [0.851, 0.686]],
    height: 0.05,
    note: "金いろの森の食卓。もとの倒木の苔の上面だけを実測。木の側面・根・下の草には着地させない。"
  },
  "bird-white-winged-crossbill": {
    surface: [[0.16, 0.646], [0.39, 0.644], [0.61, 0.638], [0.87, 0.649], [0.86, 0.693], [0.64, 0.711], [0.42, 0.731], [0.16, 0.722]],
    rows: [0.662, 0.689, 0.715],
    columns: [0.268, 0.374, 0.48, 0.586, 0.692],
    denseRows: [0.6465, 0.706],
    entries: [[0.36, 0.67], [0.81, 0.68]],
    height: 0.055,
    additionalSurfaces: [{
      surface: [[0.16, 0.857], [0.36, 0.839], [0.6, 0.824], [0.78, 0.842], [0.8, 0.906], [0.55, 0.935], [0.16, 0.933]],
      rows: [0.859, 0.878, 0.909],
      columns: [0.27, 0.38, 0.5, 0.62, 0.73],
      denseRows: [0.847, 0.868, 0.89, 0.919]
    }],
    foregroundClearance: [{ left: 0, right: 0.193, top: 0.552, bottom: 0.71 }],
    note: "白い翼のトウヒ園。高い森床と下の道。段差と左の前景枝を避け、動くのは同じ高さの面内だけ。"
  },
  "bali-terrace": {
    surface: [[0.14, 0.657], [0.87, 0.654], [0.86, 0.723], [0.68, 0.729], [0.28, 0.745], [0.14, 0.727]],
    rows: [0.673, 0.696, 0.722],
    columns: [0.24, 0.37, 0.5, 0.63, 0.76],
    denseRows: [0.661, 0.721],
    entries: [[0.29, 0.68], [0.82, 0.68]],
    height: 0.055,
    additionalSurfaces: [{
      surface: [[0.25, 0.899], [0.51, 0.866], [0.64, 0.855], [0.81, 0.89], [0.81, 0.96], [0.29, 0.96]],
      rows: [0.879, 0.908, 0.935],
      columns: [0.34, 0.42, 0.52, 0.63, 0.74],
      denseRows: [0.873, 0.895, 0.916, 0.941]
    }],
    foregroundClearance: [{ left: 0, right: 0.168, top: 0.523, bottom: 0.63 }],
    note: "赤と緑の島庭。石棚と下の芝。崖面と左の前景の葉を避け、動くのは同じ高さの面内だけ。"
  },
  onsen: {
    surface: [[0.26, 0.766], [0.75, 0.766], [0.84, 0.785], [0.81, 0.838], [0.74, 0.858], [0.28, 0.858], [0.19, 0.836], [0.16, 0.79]],
    rows: [0.835, 0.8375, 0.84],
    columns: [0.22, 0.36, 0.5, 0.64, 0.78],
    denseRows: [0.778, 0.839],
    entries: [[0.2, 0.824], [0.81, 0.824]],
    height: 0.012,
    note: "寄りそいの中庭。石畳の低い飛行。手前にある枝は元の絵を重ねて、翼が向こうへ隠れるようにする。",
    foreground: [[0, 0.62305], [0.02637, 0.63021], [0.05078, 0.61914], [0.08105, 0.61003], [0.11621, 0.60417], [0.15332, 0.60482], [0.18945, 0.60872], [0.23145, 0.61523], [0.26855, 0.61719], [0.3125, 0.62109], [0.35645, 0.62044], [0.39355, 0.61849], [0.45508, 0.61849], [0.50684, 0.62044], [0.5498, 0.61719], [0.60645, 0.61654], [0.64844, 0.61719], [0.69043, 0.61198], [0.73242, 0.60482], [0.76172, 0.60221], [0.78516, 0.60872], [0.8252, 0.60677], [0.8623, 0.60156], [0.9082, 0.59831], [0.94922, 0.5918], [0.98145, 0.58594], [0.96484, 0.59896], [0.94531, 0.60872], [0.90918, 0.61719], [0.89062, 0.63216], [0.8623, 0.64453], [0.83008, 0.64844], [0.80469, 0.65299], [0.76562, 0.65625], [0.73926, 0.66081], [0.70117, 0.66797], [0.66602, 0.67057], [0.62402, 0.66992], [0.5791, 0.66862], [0.53613, 0.66992], [0.49121, 0.67122], [0.45801, 0.67253], [0.41504, 0.67253], [0.35645, 0.67188], [0.31836, 0.66992], [0.28516, 0.66536], [0.25, 0.66146], [0.21777, 0.6582], [0.17578, 0.65625], [0.1416, 0.6569], [0.11328, 0.66211], [0.08105, 0.67122], [0.05273, 0.68229], [0.02734, 0.69661], [0, 0.71745]]
  }
});
var actorTerrainFor = (id) => GARDEN_ACTOR_TERRAIN[id] || null;

// data/garden-trail-terrain.js
var GARDEN_TRAIL_TERRAIN = Object.freeze({ "bird-zebra-finch": { "number": 7, "sourceSha256": "822bd65c30f909bedc31fedb3aff27dfe9ad40d96872e424ee40c2dcacbaa0bd", "sourceDimensions": [941, 1672], "surface": [[0.27, 0.58], [0.38, 0.543], [0.63, 0.543], [0.729, 0.588], [0.743, 0.714], [0.69, 0.846], [0.325, 0.846], [0.278, 0.76]], "lane": [[0.46, 0.576], [0.46, 0.69], [0.455, 0.812]], "pullouts": [[0.665, 0.687]], "entryCandidates": [[0.333, 0.636], [0.628, 0.791]], "pattern": "near-bay" }, "bird-red-avadavat": { "number": 8, "sourceSha256": "9014ff4ac77799319082f0ab828da5755705644c1f43ffa49a7e143bf1a20396", "sourceDimensions": [941, 1672], "surface": [[0.258, 0.567], [0.712, 0.568], [0.774, 0.642], [0.67, 0.736], [0.592, 0.812], [0.411, 0.797], [0.306, 0.718], [0.236, 0.644]], "lane": [[0.48, 0.586], [0.49, 0.682], [0.49, 0.766]], "pullouts": [], "entryCandidates": [[0.3, 0.621], [0.711, 0.621]], "pattern": "wait-outside" }, "bird-tricolored-munia": { "number": 10, "sourceSha256": "3a88b59b0823c2c5237d45167cfb52001fee93b8fdd03fc9a48607bf26c0a57b", "sourceDimensions": [941, 1672], "surface": [[0.185, 0.565], [0.803, 0.565], [0.84, 0.678], [0.787, 0.766], [0.243, 0.773], [0.169, 0.688]], "lane": [[0.683, 0.632], [0.5, 0.65], [0.316, 0.685]], "pullouts": [[0.52, 0.736]], "entryCandidates": [[0.225, 0.646], [0.777, 0.634]], "pattern": "short-side-bay" }, "bird-black-rumped-waxbill": { "number": 12, "sourceSha256": "4478fdf20b3a39a94af329d942a9afdcceaa67a63e3b192903c12524a7d6bc20", "sourceDimensions": [941, 1672], "surface": [[0.45, 0.413], [0.58, 0.415], [0.56, 0.487], [0.668, 0.543], [0.77, 0.58], [0.733, 0.739], [0.623, 0.811], [0.337, 0.823], [0.271, 0.736], [0.27, 0.584], [0.46, 0.495]], "lane": [[0.469, 0.503], [0.432, 0.534], [0.415, 0.577], [0.408, 0.644], [0.409, 0.704], [0.4, 0.745]], "pullouts": [[0.652, 0.65]], "entryCandidates": [[0.505, 0.472], [0.393, 0.767]], "pattern": "s-bend-mouth-bay" }, "bird-long-tailed-paradise-whydah": { "number": 14, "sourceSha256": "11bf0a8e112f946cd08df8f6e5b6881ba44fb6c328ce32a18a45f0fcd7471ed2", "sourceDimensions": [941, 1672], "surface": [[0.801, 0.423], [0.913, 0.425], [0.89, 0.483], [0.75, 0.509], [0.779, 0.581], [0.765, 0.685], [0.661, 0.787], [0.374, 0.832], [0.28, 0.772], [0.199, 0.654], [0.215, 0.536], [0.415, 0.499], [0.709, 0.489]], "lane": [[0.821, 0.466], [0.713, 0.516], [0.618, 0.565], [0.511, 0.656], [0.459, 0.754]], "pullouts": [[0.367, 0.611]], "entryCandidates": [[0.823, 0.462], [0.438, 0.775]], "pattern": "right-elbow-bay" }, "bird-long-tailed-rosefinch": { "number": 28, "sourceSha256": "c69f872bbac436991a56faea65f0942d174928bcf25fae9bbf1a07062782d390", "sourceDimensions": [1049, 1499], "surface": [[0.621, 0.414], [0.739, 0.413], [0.727, 0.494], [0.79, 0.549], [0.787, 0.646], [0.692, 0.69], [0.658, 0.808], [0.603, 0.872], [0.441, 0.861], [0.379, 0.778], [0.295, 0.715], [0.21, 0.654], [0.219, 0.536], [0.574, 0.514]], "lane": [[0.675, 0.449], [0.648, 0.515], [0.515, 0.582], [0.508, 0.681], [0.52, 0.779]], "pullouts": [[0.346, 0.6]], "entryCandidates": [[0.677, 0.449], [0.51, 0.809]], "pattern": "curved-mouth-bay" }, "bird-masked-finch": { "number": 34, "sourceSha256": "f4e847b6bd987adcc48724cdfc3633f069379af7e811d3d4a8b1a90dde7980ad", "sourceDimensions": [940, 1672], "surface": [[0.37, 0.56], [0.634, 0.544], [0.75, 0.58], [0.797, 0.66], [0.772, 0.743], [0.704, 0.79], [0.35, 0.811], [0.26, 0.749], [0.241, 0.675], [0.276, 0.622]], "lane": [[0.601, 0.577], [0.545, 0.637], [0.481, 0.726]], "pullouts": [], "entryCandidates": [[0.6, 0.569], [0.459, 0.762]], "pattern": "wait-outside" } });
var trailTerrainFor = (id) => GARDEN_TRAIL_TERRAIN[id] || null;
var northId = "bird-tricolored-munia";
var north = Object.freeze({
  ...GARDEN_TRAIL_TERRAIN[northId],
  variant: "paired-north",
  entryCandidates: Object.freeze([Object.freeze([0.3, 0.607]), Object.freeze([0.7, 0.603])]),
  lane: Object.freeze([Object.freeze([0.5, 0.596])])
});
var upwardId = "bird-zebra-finch";
var upward = Object.freeze({
  ...GARDEN_TRAIL_TERRAIN[upwardId],
  variant: "paired-upward",
  pullouts: Object.freeze([Object.freeze([0.685, 0.615])])
});
var innerId = "bird-long-tailed-paradise-whydah";
var inner = Object.freeze({
  ...GARDEN_TRAIL_TERRAIN[innerId],
  variant: "paired-inner",
  entryCandidates: Object.freeze([Object.freeze([0.735, 0.535]), Object.freeze([0.438, 0.787])]),
  pullouts: Object.freeze([Object.freeze([0.317, 0.611])]),
  lane: Object.freeze([Object.freeze([0.675, 0.577]), Object.freeze([0.603, 0.637]), Object.freeze([0.552, 0.716]), Object.freeze([0.514, 0.783])])
});
var pairedHouseholdTrailTerrainFor = (id, householdCount, totalCount) => householdCount === 2 && totalCount === 2 ? id === northId ? north : id === upwardId ? upward : id === innerId ? inner : null : null;

// garden-social-plan.js
import { presentationSeed as presentationSeed2 } from "../../src/bird-poses.js?v=7690c4d4db2e";
var SOCIAL_PERIOD = 28e3;
var finiteRect = (r) => r && ["left", "right", "top", "bottom"].every((k) => Number.isFinite(r[k])) && r.right > r.left && r.bottom > r.top;
var intersects = (a, b, gap = 6) => a.left < b.right + gap && a.right + gap > b.left && a.top < b.bottom + gap && a.bottom + gap > b.top;
var inside2 = (r, clip) => r.left >= clip.left && r.right <= clip.right && r.top >= clip.top && r.bottom <= clip.bottom;
var shifted = (r, x) => ({ ...r, left: r.left + x, right: r.right + x });
var swept = (r, x) => ({ ...r, left: r.left + Math.min(x, 0), right: r.right + Math.max(x, 0) });
var smooth = (t) => {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
};
function chooseGardenPair(birds, clip, { obstacles = [], cycle = 0, maxTravel = 20 } = {}) {
  if (!finiteRect(clip)) return null;
  const present = birds.filter((b) => finiteRect(b.rect));
  const available = present.filter((b) => !b.locked && (b.kind === "friend" || b.kind === "household"));
  const options = [];
  for (let i = 0; i < available.length; i++) for (let j = i + 1; j < available.length; j++) {
    let a = available[i], b = available[j];
    if (a.rect.left > b.rect.left) [a, b] = [b, a];
    const height = Math.min(a.rect.bottom - a.rect.top, b.rect.bottom - b.rect.top);
    if (Math.abs(a.rect.bottom - b.rect.bottom) > Math.min(28, height * 0.3)) continue;
    const gap = b.rect.left - a.rect.right;
    if (gap < 10 || gap > 96) continue;
    const blockers = [...present.filter((x) => x !== a && x !== b).map((x) => x.rect), ...obstacles].filter(finiteRect);
    let travel = Math.min(Number.isFinite(maxTravel) ? Math.max(0, Math.min(maxTravel, 40)) : 20, (gap - 8) / 2);
    while (travel >= 4) {
      const sa = swept(a.rect, travel), sb = swept(b.rect, -travel);
      if (inside2(sa, clip) && inside2(sb, clip) && !intersects(sa, sb) && blockers.every((r) => !intersects(sa, r) && !intersects(sb, r))) break;
      travel -= 1;
    }
    if (travel < 4) continue;
    const pad = Math.ceil(Math.max(a.rect.bottom - a.rect.top, b.rect.bottom - b.rect.top, a.rect.right - a.rect.left, b.rect.right - b.rect.left) * 0.015);
    const envelope = (r, x) => {
      const q = swept(r, x);
      return { left: q.left - pad, right: q.right + pad, top: q.top - pad - 7, bottom: q.bottom + pad + 4 };
    };
    let depth = 0, hop = 0;
    for (let candidate = travel; candidate >= 4; candidate -= 1) {
      const sa = envelope(a.rect, candidate), sb = envelope(b.rect, -candidate);
      if (inside2(sa, clip) && inside2(sb, clip) && !intersects(sa, sb, 8) && blockers.every((r) => !intersects(sa, r) && !intersects(sb, r))) {
        travel = candidate;
        depth = 4;
        hop = 3;
        break;
      }
    }
    options.push({ a: a.id, b: b.id, travel, gap, depth, hop, seed: presentationSeed2(`${a.id}:${b.id}`) });
  }
  options.sort((a, b) => a.gap - b.gap || a.seed - b.seed);
  if (!options.length) return null;
  const index = Math.max(0, Math.floor(Number.isFinite(cycle) ? cycle : 0)) % options.length;
  return options[index];
}
function gardenPairFrame(pair, elapsed = 0, cycle = 0) {
  if (!pair || !Number.isFinite(pair.travel) || pair.travel < 0 || pair.travel > 40) return null;
  const t = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0) % SOCIAL_PERIOD;
  const turn = Math.max(0, Math.floor(Number.isFinite(cycle) ? cycle : 0));
  const kind = ["greeting", "preen", "nudge", "quarrel"][(pair.seed + turn) % 4];
  const reverse = ((pair.seed >>> 3) + turn) % 2 === 1;
  let amount = 0, phase = "observe", aPose = "right", bPose = "left";
  if (t >= 4e3 && t < 8e3) {
    amount = smooth((t - 4e3) / 4e3);
    phase = "approach";
  } else if (t >= 8e3 && t < 1e4) {
    amount = 1;
    phase = "notice";
    bPose = "tilt";
  } else if (t >= 1e4 && t < 13e3) {
    amount = 1;
    phase = kind;
    if (kind === "preen") {
      aPose = "preen";
      bPose = "rest";
    } else if (kind === "greeting") {
      aPose = "tilt";
      bPose = "tilt";
    } else {
      aPose = "peck";
      bPose = kind === "quarrel" ? "back" : "tilt";
    }
  } else if (t >= 13e3 && t < 16e3) {
    phase = "response";
    amount = kind === "quarrel" ? 0.55 : 0.85;
    aPose = kind === "quarrel" ? "back" : "tilt";
    bPose = kind === "preen" ? "preen" : "left";
  } else if (t >= 16e3 && t < 2e4) {
    phase = "retreat";
    amount = 0.85 * (1 - smooth((t - 16e3) / 4e3));
    if (kind === "quarrel") amount = 0.55 * (1 - smooth((t - 16e3) / 4e3));
    aPose = "left";
    bPose = "right";
  } else if (t >= 2e4) {
    phase = "settle";
    aPose = "preen";
    bPose = "rest";
  }
  if (t >= 13e3 && t < 13500) amount = 1 - (1 - amount) * smooth((t - 13e3) / 500);
  if (reverse && ["notice", "preen", "nudge", "quarrel", "response", "settle"].includes(phase)) {
    const flip = (p) => p === "left" ? "right" : p === "right" ? "left" : p;
    [aPose, bPose] = [flip(bPose), flip(aPose)];
  }
  const depth = Math.min(4, Math.max(0, pair.depth || 0)) * amount * (reverse ? -1 : 1);
  const hopAt = (offset) => {
    const base = phase === "approach" ? 4e3 : phase === "retreat" ? 16e3 : -1e4;
    const local = t - base - offset;
    for (const start of [550, 2050]) if (local >= start && local <= start + 420) return -Math.min(3, Math.max(0, pair.hop || 0)) * Math.sin(Math.PI * (local - start) / 420) ** 2;
    return 0;
  };
  const action = (id, x, y, pose, offset) => ({ id, x, y, pose, hop: hopAt(offset), scale: 1 + y * 3e-3 });
  return { kind, phase, a: action(pair.a, pair.travel * amount, depth, aPose, reverse ? 220 : 0), b: action(pair.b, -pair.travel * amount, -depth, bPose, reverse ? 0 : 220) };
}
function movedGardenRect(rect2, x) {
  return shifted(rect2, x);
}

// garden-terrain-motion.js
var reset = "display:block;position:absolute;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;pointer-events:none;max-width:none;transform:none;";
var selector = ":scope > .finch-garden-friend,:scope > .finch-garden-household,:scope > .finch-garden-visitor";
function createGardenTerrainMotion(root) {
  let stage2 = null, planeNode = null, roster = [], layout = null, plan = null, cycle = -1, signature = "", key = "", geometry = null;
  const owned = /* @__PURE__ */ new Map(), decorations = /* @__PURE__ */ new Set();
  const decoded = /* @__PURE__ */ new Map();
  const set = (node, property, value) => {
    if (!owned.has(node)) owned.set(node, /* @__PURE__ */ new Map());
    if (!owned.get(node).has(property)) owned.get(node).set(property, node.style.getPropertyValue(property));
    node.style.setProperty(property, value);
  };
  const restore = () => {
    for (const [node, props] of owned) for (const [property, value] of props) value ? node.style.setProperty(property, value) : node.style.removeProperty(property);
    for (const node of owned.keys()) node.removeAttribute("data-terrain-flight-active");
    owned.clear();
    for (const node of decorations) node.remove();
    decorations.clear();
  };
  const rect2 = (node) => {
    const r = node.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  };
  const wing = (actor, frame) => {
    const sprite = actor.node.querySelector(".garden-bird-sprite"), pose = sprite?.querySelector(".garden-bird-pose-window");
    if (!sprite || !pose) return;
    let parts = sprite.querySelector(".garden-terrain-flight");
    if (frame?.wing && !parts) {
      parts = root.ownerDocument.createElement("span");
      parts.className = "garden-terrain-flight";
      parts.setAttribute("aria-hidden", "true");
      parts.style.cssText = reset + "left:-26.470588%;top:-8%;width:152.941176%;height:120%;transform-origin:52.615385% 87.916667%;";
      const atlas = pose.querySelector("img");
      const base = new URL("garden-flight/", atlas.src);
      for (const [name, x, y] of [["far", 177.6, 124], ["body", 136.8, 211], ["near", 130, 126], ["feet", 136.8, 185]]) {
        const url = new URL("white-" + name + ".webp", base).href;
        if (!decoded.has(url)) {
          const image2 = new root.ownerDocument.defaultView.Image();
          decoded.set(url, { image: image2, ready: false });
          image2.onload = () => {
            image2.decode().then(() => {
              decoded.get(url).ready = true;
            }, () => {
            });
          };
          image2.src = url;
        }
        const part = root.ownerDocument.createElement("span");
        part.dataset.flightPart = name;
        part.dataset.flightSource = url;
        part.style.cssText = reset + `left:0;top:0;width:100%;height:100%;background-image:url("${url}");background-size:100% 100%;transform-origin:${x / 2.6}% ${y / 2.4}%;`;
        parts.append(part);
      }
      sprite.append(parts);
      decorations.add(parts);
    }
    const ready = parts && [...parts.children].every((i) => decoded.get(i.dataset.flightSource)?.ready);
    set(pose, "visibility", frame?.wing && ready ? "hidden" : "visible");
    pose.toggleAttribute("data-terrain-flight-active", !!(frame?.wing && ready));
    if (!parts) return;
    parts.style.visibility = frame?.wing && ready ? "visible" : "hidden";
    if (!frame?.wing) return;
    const flap = Math.cos((frame.phase * 4.25 + 0.18) * Math.PI * 2);
    parts.style.transform = frame.pose === "left" ? "scaleX(-1)" : "none";
    parts.querySelector("[data-flight-part=near]").style.transform = `rotate(${5 + 49 * flap}deg) scaleY(${0.74 + 0.2 * Math.abs(flap)})`;
    parts.querySelector("[data-flight-part=far]").style.transform = `rotate(${-7 - 44 * flap}deg) scaleY(${0.74 + 0.2 * Math.abs(flap)})`;
  };
  const initialize = (nextStage, nodes, nextGeometry, nextKey) => {
    const previous = key === nextKey ? layout : null;
    restore();
    stage2 = nextStage;
    planeNode = stage2.querySelector(".finch-garden-image-plane");
    geometry = nextGeometry;
    key = nextKey;
    const { plane, clip, obstacles } = geometry;
    roster = nodes.map((node, i) => {
      const r = rect2(node), sprite = node.querySelector(".garden-bird-sprite"), label = node.querySelector(".finch-friend-name") || node.lastElementChild, l = label ? rect2(label) : null;
      return {
        node,
        id: sprite?.dataset.gardenBirdId || "visitor:" + i,
        width: r.width,
        height: r.height,
        labelWidth: l?.width || 0,
        labelHeight: l?.height || 0,
        point: [(r.left + r.width * 0.54 - plane.left) / plane.width, (r.top + r.height * 0.975 - plane.top) / plane.height],
        movable: !!sprite,
        flight: node.dataset.gardenFlight === "white-adult"
      };
    });
    layout = terrainLayout(stage2.dataset.gardenId, roster, plane, clip, obstacles);
    if (previous && layout && previous.every((a) => layout.some((b) => b.id === a.id))) {
      layout = layout.map((a) => ({ ...a, point: previous.find((b) => b.id === a.id).point }));
    } else {
      plan = null;
      cycle = -1;
    }
    if (!layout) {
      stage2.dataset.terrainMotion = "static";
      return;
    }
    stage2.dataset.terrainMotion = "grounded";
    const terrain = terrainFor(stage2.dataset.gardenId);
    if (terrain.mask) {
      const source = planeNode.querySelector(".finch-garden-background"), mask = root.ownerDocument.createElement("span");
      mask.className = "garden-terrain-mask";
      mask.setAttribute("aria-hidden", "true");
      mask.style.cssText = reset + `inset:0;width:100%;height:100%;background-image:url("${source.src}");background-size:100% 100%;z-index:${Math.round(terrain.maskLayer * 1e3)};clip-path:polygon(${terrain.mask.map((p) => p.map((n) => n * 100 + "%").join(" ")).join(",")});`;
      planeNode.append(mask);
      decorations.add(mask);
    }
    for (const a of layout) {
      set(a.node, "width", a.width + "px");
      set(a.node, "height", a.height + "px");
      const shadow = root.ownerDocument.createElement("span");
      shadow.className = "garden-terrain-shadow";
      shadow.setAttribute("aria-hidden", "true");
      shadow.style.cssText = reset + `left:28%;top:94%;width:54%;height:8%;border-radius:50%;background:rgba(40,36,27,${terrain.light[2]});z-index:-1;`;
      a.node.append(shadow);
      decorations.add(shadow);
    }
  };
  return {
    step(elapsed, active, overrides) {
      const nextStage = root.querySelector(".finch-garden-stage"), terrain = terrainFor(nextStage?.dataset.gardenId);
      if (!terrain) {
        restore();
        stage2 = null;
        layout = null;
        key = "";
        return false;
      }
      const plane = nextStage.querySelector(".finch-garden-image-plane"), slide = nextStage.querySelector(".finch-garden-slide");
      if (!plane || !slide) return false;
      const nodes = [...plane.querySelectorAll(selector)], p = rect2(plane), s = rect2(slide), r = rect2(nextStage);
      const clip = { left: Math.max(s.left, r.left), top: Math.max(s.top, r.top), right: Math.min(s.right, r.right), bottom: Math.min(s.bottom, r.bottom) };
      const obstacles = [...root.querySelectorAll(".finch-garden > header,.finch-garden-selector-wrap,.finch-garden-dock,.finch-garden-family")].map(rect2);
      const garden = root.matches(".finch-garden") ? root : root.querySelector(".finch-garden");
      const nextKey = JSON.stringify([garden?.dataset.gardenWorld, nextStage.dataset.gardenId, nodes.map((n) => {
        const sprite = n.querySelector(".garden-bird-sprite");
        return [sprite?.dataset.gardenBirdId || n.dataset.encounterOpen || n.dataset.encounterPage, sprite?.dataset.color, n.dataset.gardenFlight];
      })]);
      const nextSignature = JSON.stringify([p, clip, nodes.length]);
      if (nextStage !== stage2 || nextSignature !== signature || nextKey !== key) {
        if (nextSignature !== signature) key = "";
        signature = nextSignature;
        initialize(nextStage, nodes, { plane: p, clip, obstacles }, nextKey);
      }
      if (!layout) return false;
      const blocked = nextStage.dataset.sceneState !== "ready" || !!root.querySelector("[data-crow-phase],.finch-raptor-scale-scene,.finch-crow-scale-scene");
      const nextCycle = Math.floor(elapsed / TERRAIN_PERIOD);
      if (active && !blocked && cycle !== nextCycle) {
        plan = elapsed % TERRAIN_PERIOD < 3e3 ? terrainPlan(stage2.dataset.gardenId, layout, p, clip, obstacles, nextCycle) : null;
        cycle = nextCycle;
        if (plan?.flight) {
          const actor = layout.find((a) => a.id === plan.id);
          wing(actor, { wing: true, phase: 0, pose: "right" });
          const images = actor.node.querySelectorAll("[data-flight-source]");
          if (images.length !== 4 || ![...images].every((i) => decoded.get(i.dataset.flightSource)?.ready)) {
            plan = terrainPlan(stage2.dataset.gardenId, layout.map((a) => ({ ...a, flight: false })), p, clip, obstacles, nextCycle);
          }
        }
      }
      const frame = terrainFrame(plan, elapsed);
      for (const a of layout) {
        const f = plan?.id === a.id ? frame : null, point = f?.point || a.point;
        set(a.node, "left", point[0] * 100 + "%");
        set(a.node, "top", point[1] * 100 + "%");
        set(a.node, "transform", `translate(-54%,-97.5%) translateY(${-(f?.lift || 0)}px)`);
        set(a.node, "z-index", String(Math.round(point[1] * 1e3)));
        const shadow = a.node.querySelector(".garden-terrain-shadow");
        if (shadow) {
          shadow.style.transform = `translateY(${f?.lift || 0}px)`;
          shadow.style.opacity = String(Math.max(0.2, 1 - (f?.lift || 0) / Math.max(1, a.width)));
          shadow.style.visibility = Object.values(terrain.surfaces).some((polygon) => inside(point, polygon)) ? "visible" : "hidden";
        }
        if (f && active && !blocked) {
          const sprite = a.node.querySelector(".garden-bird-sprite");
          if (sprite) overrides.set(sprite, { pose: f.pose });
        }
        wing(a, f);
      }
      const local = elapsed % TERRAIN_PERIOD;
      return active && !blocked && !!plan && (local >= 3e3 && local < 6e3 || local >= 13e3 && local < 16e3);
    },
    dispose() {
      restore();
      if (stage2) delete stage2.dataset.terrainMotion;
      stage2 = null;
      layout = null;
      plan = null;
      key = "";
      signature = "";
      cycle = -1;
    }
  };
}

// garden-actor-path.js
var valid = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && v >= 0 && v <= 1);
var same = (a, b) => a[0] === b[0] && a[1] === b[1];
function createActorHopPath(from, to, path, width, height) {
  if (!valid(from) || !valid(to) || !Array.isArray(path) || path.length < 2 || path.length > 32 || !path.every(valid) || !same(from, path[0]) || !same(to, path.at(-1)) || width <= 0 || height <= 0 || !Number.isFinite(width) || !Number.isFinite(height)) return null;
  const hops = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    if (same(a, b)) return null;
    const count = Math.max(1, Math.ceil(Math.hypot((a[0] - b[0]) * width, (a[1] - b[1]) * height) / 24));
    if (hops.length + count + 1 > 1024) return null;
    for (let n = 0; n < count; n++) hops.push(a.map((v, k) => v + (b[k] - v) * (n / count)));
  }
  hops.push([...to]);
  return hops;
}
function sweptHopSpans(hops, bodyAt2, lift) {
  return hops.slice(1).map((to, i) => {
    const a = bodyAt2(hops[i], 0), b = bodyAt2(to, 0);
    return {
      left: Math.min(a.left, b.left),
      right: Math.max(a.right, b.right),
      top: Math.min(a.top, b.top) - lift,
      bottom: Math.max(a.bottom, b.bottom)
    };
  });
}
function conflictSweeps(candidateSpans, protectedSpans) {
  return candidateSpans.some((a) => protectedSpans.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top));
}
function createActorFlightPath(from, to, path, width, height) {
  if (!createActorHopPath(from, to, path, width, height)) return null;
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const points = [[...from]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = lerp(path[i], path[i - 1], 0.22), b = lerp(path[i], path[i + 1], 0.22);
    points.push(a);
    for (let j = 1; j <= 12; j++) {
      const t = j / 12;
      points.push(lerp(lerp(a, path[i], t), lerp(path[i], b, t), t));
    }
  }
  points.push([...to]);
  let distance2 = 0;
  const indexed = points.map((p, i) => {
    if (i) distance2 += Math.hypot((p[0] - points[i - 1][0]) * width, (p[1] - points[i - 1][1]) * height);
    return { p, distance: distance2 };
  });
  return { indexed, distance: distance2 };
}
function sampleActorFlightPath(path, t) {
  const d = t * path.distance, { indexed } = path;
  if (t <= 0) return { p: [...indexed[0].p], dx: indexed[1].p[0] - indexed[0].p[0] };
  const index = indexed.findIndex((v) => v.distance >= d), i = index < 1 ? indexed.length - 1 : index;
  const a = indexed[i - 1], b = indexed[i];
  const u = Math.min(1, Math.max(0, (d - a.distance) / (b.distance - a.distance)));
  return { p: a.p.map((v, k) => v + (b.p[k] - v) * u), dx: b.p[0] - a.p[0] };
}

// garden-actor-state.js
import { presentationSeed as presentationSeed3 } from "../../src/bird-poses.js?v=7690c4d4db2e";
var clamp = (t) => Math.max(0, Math.min(1, t));
var smooth2 = (t) => t * t * (3 - 2 * t);
var distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
var hermite = (p, q, v, t, duration) => (2 * t * t * t - 3 * t * t + 1) * p + (t * t * t - 2 * t * t + t) * v * duration + (-2 * t * t * t + 3 * t * t) * q;
var ACTOR_WEIGHTS = Object.freeze({ rest: 3, look: 2, peck: 3, preen: 3, hop: 2, fly: 4 });
function weightedActorAction(value, canFly, available = null) {
  const list = Object.entries(ACTOR_WEIGHTS).filter(([k]) => (k !== "fly" || canFly) && (!available || available.has(k)));
  let n = clamp(value) * list.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of list) {
    n -= w;
    if (n < 0) return k;
  }
  return list.at(-1)[0];
}
function createGardenActors(seed = "", initialTime = 0) {
  const actors = /* @__PURE__ */ new Map(), reservations = /* @__PURE__ */ new Map(), reactions = [];
  let time2 = initialTime, randomState = presentationSeed3(seed) || 1;
  const random = () => {
    randomState ^= randomState << 13;
    randomState ^= randomState >>> 17;
    randomState ^= randomState << 5;
    return (randomState >>> 0) / 4294967296;
  };
  const release = (id) => {
    for (const [n, owner] of reservations) if (owner === id) reservations.delete(n);
  };
  const rest = (a, state, duration) => {
    a.state = state;
    a.since = time2;
    a.end = time2 + duration;
    a.route = null;
    a.height = 0;
    a.phase = "ground";
  };
  const free = (node, id) => !reservations.has(node.id) && ![...actors.values()].some((a) => a.id !== id && a.node === node.id);
  function reconcile(definitions, nodes, canPlace = () => true) {
    const ids = new Set(definitions.map((d) => d.id));
    for (const [id] of actors) if (!ids.has(id)) {
      release(id);
      actors.delete(id);
    }
    for (let i = reactions.length - 1; i >= 0; i--) if (!ids.has(reactions[i].id) || !ids.has(reactions[i].source)) reactions.splice(i, 1);
    const ordered = [...definitions].sort((a, b) => Number(!!b.initialFlight) - Number(!!a.initialFlight));
    for (const d of ordered) {
      const old = actors.get(d.id);
      if (old) {
        old.canFly = d.canFly;
        old.movable = d.movable;
        continue;
      }
      const node = nodes.find((n) => free(n, d.id) && canPlace(d, n, actors));
      if (!node) continue;
      actors.set(d.id, { ...d, node: node.id, p: [...node.p], height: 0, state: "rest", phase: "ground", initialFlightDeadline: time2 + 3e3, since: time2, end: time2 + (d.initialFlight ? 1e3 : 1e3 + actors.size % 5 * 700), cooldown: 0, route: null });
    }
  }
  function begin(a, node, kind, { safe, height, width }) {
    if (!a || a.route || !free(node, a.id) || !safe(a, node, kind, actors)) return false;
    reservations.set(node.id, a.id);
    const duration = kind === "fly" ? 2800 : Math.max(1150, Math.ceil(distance(a.p, node.p) * width / 24) * 300);
    a.state = kind;
    a.since = time2;
    a.end = time2 + duration;
    if (kind === "fly") a.initialFlight = false;
    a.route = { from: [...a.p], to: [...node.p], target: node.id, duration, height: kind === "fly" ? height : 0.012, steps: Math.max(1, Math.ceil(distance(a.p, node.p) * width / 24)) };
    return true;
  }
  function previewPath(id, node, path, kind, { width, planeHeight, height }, origin = null) {
    const live = actors.get(id);
    const a = origin && live ? { ...live, p: origin.p, node: origin.id } : live;
    if (!a?.movable || a.route || !node || node.id === a.node) return null;
    let route;
    if (kind === "hop") {
      const hops = createActorHopPath(a.p, node.p, path, width, planeHeight);
      if (!hops) return null;
      const steps = hops.length - 1;
      route = { duration: Math.max(1150, steps * 300), height: 0.012, steps, hops };
    } else if (kind === "fly") {
      if (!a.canFly || time2 < a.cooldown || !Number.isFinite(height) || height <= 0) return null;
      const flightPath = createActorFlightPath(a.p, node.p, path, width, planeHeight);
      if (!flightPath) return null;
      route = { duration: Math.max(2300, Math.min(4300, 1300 + flightPath.distance * 6)), height, flightPath };
    } else return null;
    Object.assign(route, { from: [...a.p], to: [...node.p], target: node.id });
    return { ...a, state: kind, since: time2, end: time2 + route.duration, initialFlight: kind === "fly" ? false : a.initialFlight, route };
  }
  function beginPath(id, node, path, kind, geometry) {
    if (!node || !free(node, id) || typeof geometry.safe !== "function") return false;
    const candidate = previewPath(id, node, path, kind, geometry);
    if (!candidate || !geometry.safe(candidate, node, kind, actors)) return false;
    reservations.set(node.id, id);
    Object.assign(actors.get(id), candidate);
    return true;
  }
  const beginHopPath = (id, node, path, geometry) => beginPath(id, node, path, "hop", geometry);
  const beginFlightPath = (id, node, path, geometry) => beginPath(id, node, path, "fly", geometry);
  function frame(a, at = time2) {
    const r = a.route, t = clamp((at - a.since) / r.duration);
    if (r.reroute) return { p: r.from.map((v, i) => hermite(v, r.to[i], r.velocity[i], t, r.duration)), height: Math.max(0, hermite(r.height0, 0, r.heightVelocity, t, r.duration)), phase: t < 0.65 ? "brake" : t < 0.9 ? "feet" : "contact" };
    if (a.state === "hop") {
      const steps = r.steps || 3, u = t * steps, part = u - Math.floor(u), progress2 = (Math.floor(u) + smooth2(part)) / steps;
      if (r.hops) {
        if (t >= 1) return { p: [...r.to], height: 0, phase: "contact", dx: r.to[0] - r.hops.at(-2)[0] };
        const i = Math.floor(u), from = r.hops[i], to = r.hops[i + 1];
        return {
          p: from.map((v, k) => v + (to[k] - v) * smooth2(part)),
          height: Math.sin(Math.PI * part) * r.height,
          dx: to[0] - from[0],
          phase: part === 0 && i > 0 ? "contact" : part < 0.2 ? "push" : part < 0.72 ? "hop" : "contact"
        };
      }
      return { p: r.from.map((v, i) => v + (r.to[i] - v) * progress2), height: Math.sin(Math.PI * part) * r.height, phase: part < 0.2 ? "push" : part < 0.72 ? "hop" : "contact" };
    }
    const progress = smooth2(clamp((t - 0.12) / 0.72));
    const trajectory = r.flightPath ? sampleActorFlightPath(r.flightPath, progress) : null;
    return { p: trajectory?.p ?? r.from.map((v, i) => v + (r.to[i] - v) * progress), ...trajectory ? { dx: trajectory.dx } : {}, height: t < 0.1 || t > 0.88 ? 0 : r.height * Math.sin(Math.PI * clamp((t - 0.1) / 0.78)), phase: t < 0.1 ? "crouch" : t < 0.2 ? "push" : t < 0.36 ? "rise" : t < 0.65 ? "flap" : t < 0.8 ? "brake" : t < 0.88 ? "feet" : t < 0.96 ? "contact" : "fold" };
  }
  function reroute(a, node, environment) {
    if (!a?.route || !free(node, a.id)) return false;
    const current = frame(a), next = frame(a, time2 + 1), route = {
      from: [...current.p],
      to: [...node.p],
      target: node.id,
      duration: 1350,
      reroute: true,
      velocity: current.p.map((p, i) => next.p[i] - p),
      height0: current.height,
      heightVelocity: next.height - current.height
    };
    const candidate = { ...a, p: current.p, height: current.height, since: time2, route };
    if (!environment.safe(candidate, node, "fly", actors)) return false;
    reservations.set(node.id, a.id);
    for (const [id, owner] of reservations) if (owner === a.id && id !== node.id) reservations.delete(id);
    Object.assign(a, candidate, { end: time2 + route.duration, state: "fly" });
    return true;
  }
  function previewAxisRecovery(a, node) {
    if (!a?.route || a.route.trailRecovery || !node) return null;
    const current = frame(a), next = frame(a, time2 + 1), route = {
      from: [...current.p],
      to: [...node.p],
      target: node.id,
      duration: 950,
      reroute: true,
      trailRecovery: true,
      velocity: current.p.map((v, i) => next.p[i] - v),
      height0: current.height,
      heightVelocity: next.height - current.height
    };
    const candidate = { ...a, p: current.p, height: current.height, since: time2, route, state: "fly", end: time2 + route.duration };
    return candidate;
  }
  function recoverTrailPath(id, node, { safe, reduced = false }) {
    const a = actors.get(id);
    if (!a?.route || !node || typeof safe !== "function") return false;
    const owner = reservations.get(node.id);
    if (owner !== id && !free(node, id)) return false;
    if (reduced) {
      if (node.id !== a.route.target || !safe({ ...a, p: [...node.p], height: 0, route: null }, node, "ground", actors)) return false;
      a.p = [...node.p];
      a.node = node.id;
      release(id);
      a.cooldown = time2 + 8e3;
      rest(a, "rest", 2e3);
      return true;
    }
    if (a.route.trailRecovery) return false;
    const current = frame(a), next = frame(a, time2 + 1), route = {
      from: [...current.p],
      to: [...node.p],
      target: node.id,
      duration: 950,
      reroute: true,
      trailRecovery: true,
      velocity: current.p.map((v, i) => next.p[i] - v),
      height0: current.height,
      heightVelocity: next.height - current.height
    };
    const candidate = { ...a, p: current.p, height: current.height, since: time2, route, state: "fly", end: time2 + route.duration };
    if (!safe(candidate, node, "fly", actors)) return false;
    reservations.set(node.id, a.id);
    for (const [key, lock] of reservations) if (lock === id && key !== node.id) reservations.delete(key);
    Object.assign(a, candidate);
    return true;
  }
  function advance(elapsed, nodes, environment) {
    time2 = Math.max(time2, elapsed);
    for (const a of actors.values()) {
      if (a.route) {
        Object.assign(a, frame(a));
        if (time2 >= a.end) {
          a.p = [...a.route.to];
          a.node = a.route.target;
          release(a.id);
          a.cooldown = time2 + 8e3;
          rest(a, "rest", 2e3 + random() * 3e3);
          for (const b of actors.values()) if (b.id !== a.id && distance(b.p, a.p) < 0.3) reactions.push({ id: b.id, source: a.id, due: time2 + 400 + random() * 800 });
        }
      } else if (a.movable && time2 >= a.end) {
        if (a.initialFlight && !a.canFly && time2 < a.initialFlightDeadline) {
          a.state = "look";
          a.end = time2 + 100;
          continue;
        }
        if (a.initialFlight && !a.canFly) a.initialFlight = false;
        const freeNodes = nodes.filter((n) => n.id !== a.node && free(n, a.id));
        const options = { hop: freeNodes.filter((n) => environment.safe(a, n, "hop", actors)), fly: a.canFly && time2 >= a.cooldown ? freeNodes.filter((n) => environment.safe(a, n, "fly", actors)) : [] };
        const available = /* @__PURE__ */ new Set(["rest", "look", "peck", "preen", ...Object.keys(options).filter((k) => options[k].length)]);
        let kind = a.initialFlight && options.fly.length ? "fly" : weightedActorAction(random(), a.canFly && time2 >= a.cooldown, available);
        if (kind === "fly" || kind === "hop") {
          const choices = options[kind];
          if (kind === "hop") choices.sort((x, y) => distance(a.p, x.p) - distance(a.p, y.p));
          else {
            const start = Math.floor(random() * choices.length);
            choices.push(...choices.splice(0, start));
          }
          if (choices.some((n) => begin(a, n, kind, environment))) continue;
          kind = "look";
        }
        rest(a, kind, 2e3 + random() * 4e3);
      }
    }
    for (let i = reactions.length - 1; i >= 0; i--) {
      const r = reactions[i];
      if (time2 < r.due) continue;
      reactions.splice(i, 1);
      const a = actors.get(r.id), b = actors.get(r.source);
      if (a && b && a.movable && !a.route && distance(a.p, b.p) < 0.3) rest(a, "look", 1100);
    }
  }
  function reflow(nodes, legal, preserve = () => true) {
    const used = /* @__PURE__ */ new Set(), changes = [];
    for (const a of actors.values()) {
      const current = nodes.find((n) => n.id === a.node);
      const available = (n) => !reservations.has(n.id) || reservations.get(n.id) === a.id;
      if (current && available(current) && !used.has(current.id) && legal(a, current) && preserve(a)) {
        used.add(current.id);
        continue;
      }
      changes.push(a);
    }
    const plans = [];
    for (const a of changes) {
      const n = nodes.filter((n2) => !used.has(n2.id) && (!reservations.has(n2.id) || reservations.get(n2.id) === a.id) && legal(a, n2)).sort((x, y) => distance(a.p, x.p) - distance(a.p, y.p))[0];
      if (!n) return false;
      used.add(n.id);
      plans.push([a, n]);
    }
    for (const [a, n] of plans) {
      release(a.id);
      a.p = [...n.p];
      a.node = n.id;
      a.route = null;
      a.height = 0;
      a.state = "rest";
      a.phase = "ground";
    }
    return true;
  }
  function placeStanding(placements) {
    const plan = [...actors.values()].map((a) => [a, placements.get(a.id)]);
    if (plan.some(([, n]) => !n) || new Set(plan.map(([, n]) => n.id)).size !== plan.length) return false;
    for (const [a, n] of plan) {
      release(a.id);
      if (a.route) rest(a, "rest", 2e3);
      a.p = [...n.p];
      a.node = n.id;
    }
    return true;
  }
  function commitAxisRecovery(id, landing, placements, validate) {
    const mover = actors.get(id), candidate = previewAxisRecovery(mover, landing);
    if (!candidate || !placements.size || typeof validate !== "function") return false;
    const prior = candidate.route;
    if (!prior.to.every(Number.isFinite) || !landing.id || reservations.has(landing.id) && reservations.get(landing.id) !== id || [...actors.values()].some((a) => a.node === landing.id)) return false;
    const projected = new Map(actors);
    projected.set(id, candidate);
    const writes = [], occupied = /* @__PURE__ */ new Set([landing.id]);
    for (const [key, n] of placements) {
      const a = actors.get(key);
      if (!a || a.route || a.phase !== "ground" || a.height !== 0 || !n?.id || !Array.isArray(n.p) || n.p.length !== 2 || !n.p.every(Number.isFinite) || reservations.has(n.id) || occupied.has(n.id)) return false;
      const q = [...n.p];
      occupied.add(n.id);
      writes.push([a, n.id, q]);
      projected.set(key, { ...a, node: n.id, p: q });
    }
    if (new Set([...projected.values()].map((a) => a.node)).size !== actors.size || !validate(projected)) return false;
    reservations.set(landing.id, id);
    for (const [key, owner] of reservations) if (owner === id && key !== landing.id) reservations.delete(key);
    for (const [a, n, p] of writes) {
      a.node = n;
      a.p = p;
    }
    Object.assign(mover, candidate);
    return true;
  }
  return {
    previewAxisRecovery,
    commitAxisRecovery,
    actors,
    reservations,
    reconcile,
    advance,
    begin,
    previewPath,
    beginHopPath,
    beginFlightPath,
    recoverTrailPath,
    frame,
    reflow,
    reroute,
    placeStanding,
    sampleRoute(a, count = 49) {
      if (a.route.flightPath) count = Math.max(count, Math.ceil(a.route.flightPath.distance / 2), 97);
      if (a.route.hops) {
        const samplesPerHop = Math.max(12, Math.ceil((count - 1) / a.route.steps));
        count = a.route.steps * samplesPerHop + 1;
      }
      return Array.from({ length: count }, (_, i) => frame(a, a.since + i / (count - 1) * a.route.duration));
    },
    settle() {
      for (const a of actors.values()) if (a.route) {
        a.p = [...a.route.to];
        a.node = a.route.target;
        release(a.id);
        a.cooldown = time2 + 8e3;
        rest(a, "rest", 2e3);
      }
      reactions.length = 0;
    },
    clearReactions() {
      reactions.length = 0;
    },
    clear() {
      actors.clear();
      reservations.clear();
      reactions.length = 0;
    },
    get time() {
      return time2;
    }
  };
}

// garden-trail-lane.js
function createLane({ hasBay = false, fits: fits2 = () => true } = {}) {
  const queue = /* @__PURE__ */ new Map();
  let epoch = null, ticket = 0, lock = null, paused = false, roster = /* @__PURE__ */ new Map();
  const terminal = (s) => s === "A" || s === "B", other = (s) => s === "A" ? "B" : "A";
  const at = (slot) => [...roster.values()].filter((a) => a.slot === slot);
  const owner = (id, slot) => roster.get(id)?.slot === slot;
  const sorted = () => [...queue.values()].sort((a, b) => a.ticket - b.ticket);
  const drop = () => {
    lock = null;
  };
  function sync({ key, actors, blocked = false }) {
    if (new Set(actors.map((a) => a.id)).size !== actors.length) throw new Error("duplicate roster ID");
    if (key !== epoch) {
      epoch = key;
      queue.clear();
      ticket = 0;
      drop();
    }
    roster = new Map(actors.map((a) => [a.id, { ...a }]));
    paused = blocked;
    for (const [id, r] of queue)
      if (!roster.has(id) || roster.get(id).movable === false || !owner(id, r.from)) queue.delete(id);
    if (!lock) return;
    if (!roster.has(lock.id)) {
      drop();
      return;
    }
    if (lock.phase === "yield") {
      const blocker = roster.get(lock.partner);
      if (blocked || !owner(lock.id, lock.from) || !blocker && !at(lock.to).length) {
        drop();
        return;
      }
      if (blocker?.slot === "bay" && !at(lock.to).length && at("bay").length === 1) {
        if (at("lane").length || !fits2(lock.id, lock.from, lock.to, "cross", roster)) {
          drop();
          return;
        }
        lock = { ...lock, phase: "ready", exit: lock.to };
      } else if (!blocker || ![lock.to, "yielding"].includes(blocker.slot) || at("bay").length || at(lock.to).some((a) => a.id !== lock.partner)) {
        drop();
      }
      return;
    }
    if (owner(lock.id, lock.to) && !at("lane").length) {
      drop();
      return;
    }
    if (blocked || at(lock.to).some((a) => a.id !== lock.id) || !fits2(lock.id, lock.from, lock.to, "cross", roster)) {
      if (lock.phase === "ready" && !owner(lock.id, "lane")) {
        drop();
        return;
      }
      lock = { ...lock, phase: "recover", exit: null };
    }
    if (lock?.phase === "recover" && !owner(lock.id, "lane") && !at("lane").length) drop();
  }
  function request(id) {
    const a = roster.get(id);
    if (!a || a.movable === false || !terminal(a.slot) || paused || lock?.id === id) return false;
    if (!queue.has(id)) queue.set(id, { id, from: a.slot, to: other(a.slot), ticket: ++ticket });
    return true;
  }
  function admit() {
    if (paused) return null;
    if (lock) {
      if (lock.phase === "ready") {
        lock = { ...lock, phase: "cross" };
        queue.delete(lock.id);
        return { kind: "cross", ...lock };
      }
      return null;
    }
    if (at("lane").length) return null;
    for (const r of sorted()) {
      if (!owner(r.id, r.from) || at(r.from).length !== 1 || !fits2(r.id, r.from, r.to, "cross", roster)) continue;
      const exits = at(r.to);
      if (exits.length === 0) {
        lock = { ...r, phase: "cross", exit: r.to };
        queue.delete(r.id);
        return { kind: "cross", ...lock };
      }
      if (!hasBay || exits.length !== 1 || at("bay").length) continue;
      const [partner] = exits;
      if (partner.movable === false || !fits2(partner.id, r.to, "bay", "yield", roster)) continue;
      lock = { ...r, phase: "yield", partner: partner.id, exit: null };
      return { kind: "yield", actor: partner.id, laneOwner: r.id, bay: "bay" };
    }
    return null;
  }
  function snapshot() {
    return { epoch, paused, lock: lock && { ...lock }, queue: sorted().map((a) => ({ ...a })) };
  }
  function refuse({ key, ticket: expected, phase }) {
    if (key !== epoch || lock?.ticket !== expected || lock.phase !== phase) return false;
    queue.delete(lock.id);
    drop();
    return true;
  }
  function recover({ key, ticket: expected, phase }) {
    if (key !== epoch || lock?.ticket !== expected || lock.phase !== phase) return false;
    queue.delete(lock.id);
    lock = { ...lock, phase: "recover", exit: null };
    return true;
  }
  return { sync, request, admit, refuse, recover, snapshot };
}

// garden-trail-adapter.js
var same2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= 1e-6;
var copyPath = (path) => path.map((p) => [...p]);
function createGardenTrailAdapter(id, { intersectsLane, validate, protects, terrain = trailTerrainFor(id) }) {
  if (!terrain) throw new TypeError("not a surveyed trail");
  const [A, B] = terrain.entryCandidates, [bay] = terrain.pullouts;
  const pairedFlight = [12, 28].includes(terrain.number) || ["paired-north", "paired-upward", "paired-inner"].includes(terrain.variant);
  const ab = [A, ...terrain.lane, B], slots = bay ? { A, B, bay } : { A, B };
  const paths = (from, to) => to === "bay" && bay ? terrain.number === 28 && from === "A" ? [A, ...terrain.lane.slice(0, 2), bay] : [slots[from], bay] : from === "A" ? ab : [...ab].reverse();
  for (const fn of [intersectsLane, validate, protects]) if (typeof fn !== "function") throw new TypeError("geometry callbacks required");
  let raw = /* @__PURE__ */ new Map(), mode = "normal", key, requested = /* @__PURE__ */ new Map(), recovering = /* @__PURE__ */ new Set(), pending = null;
  const planner = createLane({ hasBay: !!bay, fits(id2, from, to, kind) {
    const actor = raw.get(id2), path = paths(from, to), action = kind === "yield" ? "hop" : requested.get(id2);
    const lock = planner.snapshot().lock, phase = lock?.phase;
    const route = actor?.route;
    const continuingFly = !pending && phase === "cross" && lock.id === id2 && lock.to === to && actor?.state === "fly" && route?.target === to && Array.isArray(route.from) && Array.isArray(route.to) && same2(route.from, slots[lock.from]) && same2(route.to, slots[to]);
    const exitOccupant = kind === "cross" && !phase ? [...raw.values()].filter((a) => a.slot === to && a.id !== id2) : [];
    return !!actor && !actor.leaving && !!action && (action !== "fly" || actor.canFly || continuingFly) && validate({
      id: id2,
      action,
      kind,
      path: copyPath(path),
      from,
      to,
      actors: raw,
      prospectiveYieldId: exitOccupant.length === 1 ? exitOccupant[0].id : null,
      parkedBay: pairedFlight && action === "fly" && bay && raw.size === 2 && exitOccupant.length === 1 ? { actor: exitOccupant[0], p: [...bay] } : null
    });
  } });
  function sync({ epoch, actors, predator = false }) {
    if (epoch !== key) {
      key = epoch;
      requested.clear();
      recovering.clear();
      pending = null;
    }
    mode = predator ? "predator" : "normal";
    const lock = planner.snapshot().epoch === epoch ? planner.snapshot().lock : null;
    const next = /* @__PURE__ */ new Map();
    for (const a of actors) {
      if (next.has(a.id)) throw new Error("duplicate actor");
      const settled = a.phase === "ground" && a.height === 0 && !a.route;
      let slot = null;
      if (settled) slot = Object.keys(slots).find((s) => same2(a.p, slots[s])) ?? null;
      if (!slot && lock?.phase === "yield" && a.id === lock.partner && a.route) slot = "yielding";
      if (!slot && intersectsLane(a, copyPath(ab))) slot = "lane";
      next.set(a.id, { ...a, slot, movable: a.movable && !a.leaving && settled });
    }
    raw = next;
    for (const id2 of recovering) if (!raw.get(id2)?.route) recovering.delete(id2);
    planner.sync({ key: epoch, actors: [...raw.values()], blocked: predator });
    const state = planner.snapshot();
    if (pending && (state.lock?.ticket !== pending.ticket || state.lock.phase !== pending.phase)) {
      if (raw.get(pending.actor)?.route) recovering.add(pending.actor);
      pending = null;
    }
    for (const id2 of requested.keys()) {
      if (state.lock?.id !== id2 && !state.queue.some((q) => q.id === id2)) requested.delete(id2);
    }
    const impacted = lock ? [lock.id, lock.partner].filter((id2) => id2 && raw.has(id2)) : [];
    if (predator || lock && !state.lock || state.lock?.phase === "recover") {
      for (const id2 of impacted) if (raw.get(id2).route) recovering.add(id2);
    }
    return { active: state.lock, impacted, disposition: [...recovering].map((id2) => ({ id: id2, kind: "native-safe-recovery" })) };
  }
  function enqueue(id2, action) {
    const a = raw.get(id2);
    if (!["walk", "fly"].includes(action) || action === "fly" && !a?.canFly || !planner.request(id2)) return false;
    const pairedUncommitted = pairedFlight && bay && raw.size === 2 && !planner.snapshot().lock && [...raw.values()].some((b) => b.id !== id2 && b.slot === (a.slot === "A" ? "B" : "A"));
    if (!requested.has(id2) || (raw.size === 1 || pairedUncommitted) && action === "fly" && requested.get(id2) === "walk") requested.set(id2, action);
    return true;
  }
  function admit() {
    if (recovering.size || pending) return null;
    const d = planner.admit();
    if (!d) return null;
    const { to, ticket, phase } = planner.snapshot().lock;
    const actor = d.kind === "yield" ? d.actor : d.id;
    const token = Object.freeze({});
    const from = d.kind === "yield" ? to : d.from, target = d.kind === "yield" ? "bay" : d.to;
    const path = Object.freeze(copyPath(paths(from, target)).map(Object.freeze));
    const command = Object.freeze(d.kind === "yield" ? { token, id: actor, kind: "yield", action: "hop", path, target, laneOwner: d.laneOwner } : { token, id: actor, kind: "cross", action: requested.get(actor), path, target });
    pending = { command, token, actor, ticket, phase, from, target };
    return command;
  }
  function finish(token, accepted, nativeActor) {
    if (!pending || pending.token !== token || typeof accepted !== "boolean") return false;
    const { actor, ticket, phase, from, target } = pending, lock = planner.snapshot().lock;
    if (nativeActor && nativeActor.id !== actor) return false;
    if (!lock || lock.ticket !== ticket || lock.phase !== phase) return false;
    const route = nativeActor?.route;
    if (accepted && (!route || route.target !== target || !route.from || !route.to || !same2(route.from, slots[from]) || !same2(route.to, slots[target]))) return false;
    pending = null;
    if (accepted) return true;
    if (route || raw.get(actor)?.route) {
      recovering.add(actor);
      planner.recover({ key, ticket, phase });
      return false;
    }
    const refused = planner.refuse({ key, ticket, phase });
    if (refused) requested.delete(lock.id);
    return refused;
  }
  function commit(command, start, actorFor) {
    if (!pending || pending.command !== command) return false;
    try {
      if (start(command) === true && finish(command.token, true, actorFor(command.id))) return true;
    } catch (error) {
      finish(command.token, false, actorFor(command.id));
      throw error;
    }
    finish(command.token, false, actorFor(command.id));
    return false;
  }
  function canPlace(proposal) {
    return mode === "normal" && !recovering.size && !protects(proposal, { path: copyPath(ab), slots: Object.fromEntries(Object.entries(slots).map(([s, p]) => [s, [...p]])), lock: planner.snapshot().lock });
  }
  return { sync, enqueue, admit, finish, commit, canPlace };
}

// garden-trail-clearance.js
var projector = (plane, [x, y]) => [plane.left + x * plane.width, plane.top + y * plane.height];
var overlaps2 = (a, b) => conflictSweeps([a], [b]);
function bodyAt(plane, shape, p, lift = 0) {
  const [x, y] = projector(plane, p);
  return { left: x + shape.left, right: x + shape.right, top: y + shape.top - lift, bottom: y + shape.bottom - lift };
}
var usable = ({ left, top, right, bottom }) => Number.isFinite(left + top + right + bottom) && left < right && top < bottom;
function trailSegmentInside(a, b, polygon) {
  if (!inside(a, polygon) || !inside(b, polygon)) return false;
  const orientation = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  const near = (a2, b2, c, d) => Math.max(Math.min(a2, b2), Math.min(c, d)) <= Math.min(Math.max(a2, b2), Math.max(c, d)) + 1e-12;
  for (let i = 0; i < polygon.length; i++) {
    const c = polygon[i], d = polygon[(i + 1) % polygon.length];
    if (!near(a[0], b[0], c[0], d[0]) || !near(a[1], b[1], c[1], d[1])) continue;
    if (orientation(a, b, c) * orientation(a, b, d) <= 0 && orientation(c, d, a) * orientation(c, d, b) <= 0) return false;
  }
  return true;
}
var within = (a, b) => a.left >= b.left + 2 && a.right <= b.right - 2 && a.top >= b.top + 2 && a.bottom <= b.bottom - 2;
function createTrailClearance(id, { plane, clip, controls, footprints, flightFootprints = footprints }, terrain = trailTerrainFor(id)) {
  if (!terrain || !(plane?.width > 0 && plane?.height > 0) || !clip || !usable(clip) || !Array.isArray(controls) || !(footprints instanceof Map) || !(flightFootprints instanceof Map)) return null;
  const [A, B] = terrain.entryCandidates, path = [A, ...terrain.lane, B];
  const at = (a, p, shape = footprints.get(a.id)) => bodyAt(plane, shape, p);
  const spans = (shape, points, lift) => sweptHopSpans(points, (p, h) => bodyAt(plane, shape, p, h), lift);
  const canStand = (a, p) => footprints.has(a.id) && usable(footprints.get(a.id)) && inside(p, terrain.surface) && within(at(a, p), clip) && !controls.some((b) => overlaps2(at(a, p), b));
  function sweptRoute(actor) {
    if (!footprints.has(actor.id) || !usable(footprints.get(actor.id))) return null;
    const r = actor.route;
    if (!r) return [at(actor, actor.p)];
    const shape = actor.state === "fly" ? flightFootprints.get(actor.id) : footprints.get(actor.id);
    if (!shape || !usable(shape)) return null;
    if (r.trailRecovery) {
      const control = r.from.map((v, i) => v + r.velocity[i] * r.duration / 3);
      const h = Math.max(0, r.height0, r.height0 + r.heightVelocity * r.duration / 3);
      if ([[r.from, control], [control, r.to], [r.to, r.from]].some(([a, b]) => !trailSegmentInside(a, b, terrain.surface))) return null;
      const boxes = [r.from, control, r.to].map((p) => at(actor, p, shape));
      return [{
        left: Math.min(...boxes.map((b) => b.left)),
        right: Math.max(...boxes.map((b) => b.right)),
        top: Math.min(...boxes.map((b) => b.top)) - h * plane.height,
        bottom: Math.max(...boxes.map((b) => b.bottom))
      }];
    }
    if (r.reroute) return null;
    const points = r.flightPath?.indexed.map((n) => n.p) ?? r.hops ?? [r.from, r.to];
    if (points.slice(1).some((p, i) => !trailSegmentInside(points[i], p, terrain.surface))) return null;
    return spans(shape, points, r.height * plane.height);
  }
  function safe(candidate, node, kind, actors, { prospectiveYieldId = null } = {}) {
    if (!canStand(candidate, node.p)) return false;
    const s = sweptRoute(candidate);
    if (!s || s.some((b) => !within(b, clip) || controls.some((c) => overlaps2(b, c)))) return false;
    for (const a of actors.values()) {
      if (a.id === candidate.id || a.id === prospectiveYieldId) continue;
      const other = sweptRoute(a);
      if (!other || conflictSweeps(s, other)) return false;
    }
    return true;
  }
  function standingSpans(actor) {
    const shape = footprints.get(actor.id);
    if (actor.route || !shape || !usable(shape)) return sweptRoute(actor);
    const parts = shape.parts;
    if (!Array.isArray(parts) || !parts.length || !parts.every((p) => usable(p) && p.left >= shape.left && p.right <= shape.right && p.top >= shape.top && p.bottom <= shape.bottom))
      return sweptRoute(actor);
    return parts.map((part) => at(actor, actor.p, part));
  }
  function placementConflicts(a, b) {
    const spans2 = a.route || b.route ? sweptRoute : standingSpans;
    const first = spans2(a), second = spans2(b);
    return !first || !second || conflictSweeps(first, second);
  }
  function intersectsLane(actor, ownerShape) {
    if (!footprints.has(actor.id) || !usable(ownerShape)) return true;
    const corridor = sweptHopSpans(path, (p, h) => bodyAt(plane, ownerShape, p, h), 0.012 * plane.height);
    const actorSweep = sweptRoute(actor);
    return !actorSweep || conflictSweeps(corridor, actorSweep);
  }
  return { canStand, safe, sweptRoute, intersectsLane, placementConflicts };
}
function measuredNativeFoot(plane, hit, admits) {
  if (!(plane?.width > 0 && plane?.height > 0 && hit?.width >= 43.99 && hit?.height >= 43.99)) return null;
  const p = [(hit.left + 0.54 * hit.width - plane.left) / plane.width, (hit.top + 0.975 * hit.height - plane.top) / plane.height];
  if (!p.every(Number.isFinite) || !admits(p)) return null;
  return p;
}
function assignTrailSeats({ actors, seats, retained, canPlace, accept = () => true, maxTries = 5e3, maxProbes = 4 }) {
  const plan = new Map(retained), used = new Set([...retained.values()].map((n) => n.id));
  if (used.size !== retained.size) return null;
  let tries = 0, probes = 0;
  const waiting = actors.filter((a) => !plan.has(a.id));
  function assign(i) {
    if (probes >= maxProbes) return false;
    if (i === waiting.length) {
      probes++;
      return accept(plan);
    }
    const a = waiting[i];
    for (const n of seats) {
      if (++tries > maxTries) return false;
      if (used.has(n.id) || !canPlace(a, n, plan)) continue;
      plan.set(a.id, n);
      used.add(n.id);
      if (assign(i + 1)) return true;
      plan.delete(a.id);
      used.delete(n.id);
    }
    return false;
  }
  return assign(0) ? plan : null;
}
function packTrailStandingSeats({ actors, seats, preferred, canPlace, standingPairFits, standingClass, accept = () => true, maxChecks = 58e3, maxProbes = 4, maxBranches = 12e3 }) {
  const plan = /* @__PURE__ */ new Map(), used = /* @__PURE__ */ new Set(), safe = /* @__PURE__ */ new Map(), choices = /* @__PURE__ */ new Map();
  let checks = 0, probes = 0, branches = 0;
  const check = (a, n, others) => ++checks <= maxChecks && canPlace(a, n, others);
  for (const a of actors) {
    const wanted = preferred.get(a.id);
    const ordered = wanted ? [wanted, ...seats.filter((n) => n.id !== wanted.id).sort((x, y) => Math.hypot(x.p[0] - wanted.p[0], x.p[1] - wanted.p[1]) - Math.hypot(y.p[0] - wanted.p[0], y.p[1] - wanted.p[1]))] : seats;
    choices.set(a.id, ordered.filter((n) => check(a, n, safe)));
  }
  if (standingPairFits) {
    let advance = function(open) {
      if (!open.size) {
        if (probes >= maxProbes || actors.some((a) => !check(a, plan.get(a.id), plan))) return false;
        const signature = JSON.stringify(actors.map((a) => plan.get(a.id).id));
        if (rejected.has(signature)) return false;
        if (++probes <= maxProbes && accept(plan)) return true;
        rejected.add(signature);
        return false;
      }
      if (symmetry && probes > 0 || checks >= maxChecks || probes >= maxProbes || ++branches > maxBranches) return false;
      let actor = null, values = null;
      const seenClasses = /* @__PURE__ */ new Set();
      for (const [a, seats2] of open) {
        if (!seats2.length) return false;
        const group2 = classes.get(a);
        if (symmetry && group2 && seenClasses.has(group2)) continue;
        if (group2) seenClasses.add(group2);
        if (!values || seats2.length < values.length) {
          actor = a;
          values = seats2;
        }
      }
      const options = [];
      const group = classes.get(actor);
      for (const seat of values) {
        if (checks >= maxChecks || probes >= maxProbes || branches > maxBranches) return false;
        const next = /* @__PURE__ */ new Map();
        let scarce = Infinity, total = 0;
        for (const [a, alternatives] of open) {
          if (a === actor) continue;
          const equivalent = symmetry && group && classes.get(a) === group;
          const viable = alternatives.filter((other) => (!equivalent || rank.get(other.n.id) > rank.get(seat.n.id)) && compatible(seat, other));
          if (!viable.length) break;
          next.set(a, viable);
          scarce = Math.min(scarce, viable.length);
          total += viable.length;
        }
        if (next.size !== open.size - 1) continue;
        if (!standingClass) {
          plan.set(actor.id, seat.n);
          if (advance(next)) return true;
          plan.delete(actor.id);
        } else options.push({ seat, next, scarce, total });
      }
      options.sort((a, b) => b.scarce - a.scarce || b.total - a.total);
      for (const { seat, next } of options) {
        if (symmetry && probes > 0 || checks >= maxChecks || probes >= maxProbes || branches > maxBranches) return false;
        plan.set(actor.id, seat.n);
        if (advance(next)) return true;
        plan.delete(actor.id);
      }
      return false;
    };
    const cache = /* @__PURE__ */ new Map(), classes = /* @__PURE__ */ new Map(), firstInClass = /* @__PURE__ */ new Map(), rank = new Map(seats.map((n, i) => [n.id, i]));
    let serial = 0, symmetry = true;
    const rejected = /* @__PURE__ */ new Set();
    for (const a of actors) {
      const shape = standingClass?.(a);
      const seats2 = choices.get(a.id);
      if (!shape || seats2.some((n) => !rank.has(n.id))) continue;
      const key = JSON.stringify([shape, seats2.map((n) => JSON.stringify([n.id, n.p])).sort()]);
      classes.set(a, key);
      if (!firstInClass.has(key)) firstInClass.set(key, a);
    }
    const keyed = /* @__PURE__ */ new Map();
    const domains = new Map(actors.map((a) => [a, choices.get(a.id).map((n) => {
      const key = JSON.stringify([classes.get(a) ?? null, classes.has(a) ? null : a.id, n.id, n.p]);
      if (!keyed.has(key)) keyed.set(key, serial++);
      return { a, n, i: keyed.get(key) };
    })]));
    const compatible = (a, b) => {
      if (a.n.id === b.n.id) return false;
      const key = Math.min(a.i, b.i) * serial + Math.max(a.i, b.i);
      if (cache.has(key)) return cache.get(key);
      if (checks >= maxChecks) return false;
      checks++;
      const fits2 = standingPairFits(a.a, a.n, b.a, b.n);
      cache.set(key, fits2);
      return fits2;
    };
    const hasSymmetry = firstInClass.size < classes.size;
    symmetry = hasSymmetry;
    if (advance(domains)) return plan;
    if (hasSymmetry && probes > 0) {
      symmetry = false;
      if (advance(domains)) return plan;
    }
    return null;
  }
  function fill(waiting) {
    if (!waiting.length) return ++probes <= maxProbes && accept(plan);
    if (checks >= maxChecks || probes >= maxProbes) return false;
    let picked = null, options = null;
    for (const a of waiting) {
      const valid2 = choices.get(a.id).filter((n) => !used.has(n.id) && check(a, n, plan));
      if (!valid2.length) return false;
      if (!options || valid2.length < options.length) {
        picked = a;
        options = valid2;
      }
    }
    const rest = waiting.filter((a) => a !== picked);
    for (const n of options) {
      plan.set(picked.id, n);
      used.add(n.id);
      if (fill(rest)) return true;
      plan.delete(picked.id);
      used.delete(n.id);
    }
    return false;
  }
  return fill(actors) ? plan : null;
}
function pitchTrailStandingSeats({ actors, plane, clip, surface, footprints, baseWidth, baseHeight, canPlace, standingPairFits, accept, safePoint, knownSeats = [], maxChecks = 18e3, maxProbes = 3 }) {
  if (actors.length < 7 || !Number.isFinite(baseWidth + baseHeight) || !(baseWidth >= 44 && baseHeight >= 44) || !(plane.width > 0 && plane.height > 0)) return null;
  if (actors.some((a) => !footprints.has(a.id))) return null;
  const minX = Math.max(clip.left, Math.min(...surface.map((p) => plane.left + p[0] * plane.width)));
  const minY = Math.max(clip.top, Math.min(...surface.map((p) => plane.top + p[1] * plane.height)));
  const maxX = Math.min(clip.right, Math.max(...surface.map((p) => plane.left + p[0] * plane.width)));
  const maxY = Math.min(clip.bottom, Math.max(...surface.map((p) => plane.top + p[1] * plane.height)));
  const typical = (list, fallback) => {
    const values = list.filter(Number.isFinite).sort((a, b) => a - b);
    return values[Math.floor(values.length / 2)] ?? fallback;
  };
  const shapes = actors.map((a) => footprints.get(a.id)), width = typical(shapes.map((s) => s.right - s.left), baseWidth);
  const paintedHeight = typical(shapes.map((s) => s.parts?.length ? Math.max(...s.parts.map((q) => q.bottom)) - Math.min(...s.parts.map((q) => q.top)) : s.bottom - s.top), baseHeight);
  const pointKey = (p) => p.map((x) => x.toFixed(8)).join(":");
  const seeds = [], seen = /* @__PURE__ */ new Set(), known = new Map(knownSeats.map((n) => [pointKey(n.p), n]));
  for (const [dx, dy, stagger] of [
    [baseWidth + 1, baseHeight + 1, 0],
    [baseWidth + 1, baseHeight + 1, 0.5],
    [baseWidth + 1, paintedHeight + 1, 0],
    [baseWidth + 1, paintedHeight + 1, 0.5],
    [width + 1, baseHeight + 1, 0.5],
    [width + 1, paintedHeight + 1, 0],
    [baseWidth + 1, Math.max(37, baseHeight * 0.86), 0.5],
    [width + 1, Math.max(37, baseHeight * 0.86), 0.5]
  ]) {
    for (const fy of [0, 0.25, 0.5, 0.75]) for (const fx of [0, 0.25, 0.5, 0.75]) {
      const seats = [];
      for (let row = 0, y = minY + dy * fy; y <= maxY; row++, y += dy) {
        const phase = (fx + row % 2 * stagger) % 1;
        for (let x = minX + dx * phase; x <= maxX; x += dx) {
          const p = [+((x - plane.left) / plane.width).toFixed(8), +((y - plane.top) / plane.height).toFixed(8)];
          if (!inside(p, surface) || !safePoint(p)) continue;
          const key = pointKey(p);
          if (!known.has(key)) known.set(key, { id: "pitch:" + key, p });
          seats.push(known.get(key));
        }
      }
      if (seats.length < actors.length) continue;
      const signature = seats.map((n) => n.id).join("|");
      if (!seen.has(signature)) {
        seen.add(signature);
        seeds.push(seats);
      }
    }
  }
  seeds.sort((a, b) => a.length - b.length);
  const empty = /* @__PURE__ */ new Map(), unary = /* @__PURE__ */ new Map(), pair = /* @__PURE__ */ new Map(), plan = /* @__PURE__ */ new Map(), rejected = /* @__PURE__ */ new Set();
  let checks = 0, probes = 0, branches = 0;
  const admitted = (a, n) => {
    const key = JSON.stringify([a.id, n.id]);
    if (unary.has(key)) return unary.get(key);
    if (++checks > maxChecks) return false;
    const value = canPlace(a, n, empty);
    unary.set(key, value);
    return value;
  };
  const compatible = (a, n, b, m) => {
    if (n === m) return false;
    const key = JSON.stringify([a.id, n.id, b.id, m.id]);
    if (pair.has(key)) return pair.get(key);
    if (++checks > maxChecks) return false;
    const value = standingPairFits(a, n, b, m);
    pair.set(key, value);
    return value;
  };
  function fill(open) {
    if (checks >= maxChecks || probes >= maxProbes || ++branches > 7e3) return false;
    if (!open.size) {
      const signature = JSON.stringify(actors.map((a) => plan.get(a.id).id));
      if (rejected.has(signature) || actors.some((a) => ++checks > maxChecks || !canPlace(a, plan.get(a.id), plan))) return false;
      if (++probes <= maxProbes && accept(plan)) return true;
      rejected.add(signature);
      return false;
    }
    let actor = null, choices = null;
    for (const [a, ns] of open) {
      if (!ns.length) return false;
      if (!choices || ns.length < choices.length) {
        actor = a;
        choices = ns;
      }
    }
    for (const n of choices) {
      if (checks >= maxChecks || probes >= maxProbes || branches > 7e3) return false;
      const next = /* @__PURE__ */ new Map();
      for (const [a, ns] of open) if (a !== actor) {
        const remaining = ns.filter((m) => compatible(actor, n, a, m));
        if (!remaining.length) break;
        next.set(a, remaining);
      }
      if (next.size !== open.size - 1) continue;
      plan.set(actor.id, n);
      if (fill(next)) return true;
      plan.delete(actor.id);
    }
    return false;
  }
  for (const seedsOfPhase of seeds) {
    if (checks >= maxChecks || probes >= maxProbes || branches > 7e3) break;
    if (fill(new Map(actors.map((a) => [a, seedsOfPhase.filter((n) => admitted(a, n))])))) return plan;
  }
  return null;
}
function contourTrailStandingSeats({ actors, plane, clip, surface, footprints, canPlace, standingPairFits, accept, safePoint, knownSeats = [], maxChecks = 64e3, maxWork = 11e5, maxStates = 3500, maxProbes = 3 }) {
  if (actors.length !== 10 || !plane?.width || !plane?.height || actors.some((a) => !footprints.has(a.id))) return null;
  const xs = surface.map((q) => plane.left + q[0] * plane.width), ys = surface.map((q) => plane.top + q[1] * plane.height);
  const bounds = [
    Math.max(clip.left, Math.min(...xs)),
    Math.min(clip.right, Math.max(...xs)),
    Math.max(clip.top, Math.min(...ys)),
    Math.min(clip.bottom, Math.max(...ys))
  ];
  let checks = 0, work = 0, states = 0, probes = 0;
  const budget = () => checks < maxChecks && work < maxWork && states < maxStates && probes < maxProbes;
  const empty = /* @__PURE__ */ new Map(), failed = /* @__PURE__ */ new Set(), known = new Map(knownSeats.map((n) => [n.p.join(":"), n]));
  for (const [shiftX, shiftY] of [[3, 4], [1, 0], [5, 2], [7, 6]]) {
    let fit = function(i, j) {
      work++;
      if (work >= maxWork || verts[i].n === verts[j].n) return false;
      const key = Math.min(i, j) * width + Math.max(i, j);
      if (memo.has(key)) return memo.get(key);
      if (checks++ >= maxChecks) return false;
      const a = verts[i], b = verts[j];
      const ok = standingPairFits(a.g.members[0], a.n, b.g.members[0], b.n);
      memo.set(key, ok);
      return ok;
    }, order = function(list) {
      const classes = [], sorted = [], bounds2 = [];
      for (const i of list) {
        let k = 0;
        while (k < classes.length && classes[k].some((j) => fit(i, j))) k++;
        if (!budget()) break;
        (classes[k] ??= []).push(i);
      }
      for (const [i, c] of classes.entries()) for (const v of c) {
        sorted.push(v);
        bounds2.push(i + 1);
      }
      return [sorted, bounds2];
    }, seek = function(path, list) {
      if (!budget()) return null;
      if (path.length === actors.length) {
        const used = /* @__PURE__ */ new Map(), plan = /* @__PURE__ */ new Map();
        for (const i of path) {
          const { g, n } = verts[i], idx = used.get(g) ?? 0;
          plan.set(g.members[idx].id, n);
          used.set(g, idx + 1);
        }
        const signature = JSON.stringify(actors.map((a) => plan.get(a.id).id));
        if (failed.has(signature) || actors.some((a) => checks++ >= maxChecks || !canPlace(a, plan.get(a.id), plan))) return null;
        probes++;
        if (accept(plan)) return plan;
        failed.add(signature);
        return null;
      }
      states++;
      const [sorted, caps] = order(list);
      for (let k = sorted.length - 1; k >= 0 && budget(); k--) {
        if (path.length + caps[k] < actors.length) return null;
        const v = sorted[k], g = verts[v].g, count = demand.get(g) ?? 0;
        if (count >= g.members.length) continue;
        demand.set(g, count + 1);
        const next = sorted.slice(0, k).filter((i) => (verts[i].g !== g || count + 1 < g.members.length) && fit(v, i));
        const plan = seek([...path, v], next);
        if (plan) return plan;
        count ? demand.set(g, count) : demand.delete(g);
      }
      return null;
    };
    if (!budget()) break;
    const seats = [];
    for (let y = Math.floor(bounds[2] / 8) * 8 + shiftY; y <= bounds[3] && seats.length < 440; y += 8)
      for (let x = Math.floor(bounds[0] / 8) * 8 + shiftX; x <= bounds[1] && seats.length < 440; x += 8) {
        const p = [(x - plane.left) / plane.width, (y - plane.top) / plane.height];
        if (inside(p, surface) && safePoint(p)) {
          const key = p.join(":");
          seats.push(known.get(key) ?? { id: "contour:" + key, p });
        }
      }
    if (seats.length < actors.length) continue;
    const groups = /* @__PURE__ */ new Map();
    for (const a of actors) {
      const ns = seats.filter((n) => checks++ < maxChecks && canPlace(a, n, empty));
      const key = JSON.stringify([footprints.get(a.id), ns.map((n) => n.id)]);
      if (!groups.has(key)) groups.set(key, { members: [], ns });
      groups.get(key).members.push(a);
    }
    if ([...groups.values()].some((g) => g.ns.length < g.members.length)) continue;
    const verts = [...groups.values()].flatMap((g) => g.ns.map((n) => ({ g, n })));
    const width = verts.length, memo = /* @__PURE__ */ new Map(), demand = /* @__PURE__ */ new Map();
    const result3 = seek([], verts.map((_, i) => i));
    if (result3) return result3;
  }
  return null;
}
var TRAIL_TEN_BANDS = {
  8: [
    [[171, 388], [219, 388], [267, 380]],
    [[91, 428], [179, 460], [227, 460], [275, 452]],
    [[131, 500], [179, 532], [227, 532]]
  ],
  10: [
    [[115, 436], [163, 436], [211, 436], [259, 436], [307, 436]],
    [[99, 508], [147, 508], [195, 508], [243, 508], [291, 508]]
  ]
};
function surveyedBandTrailSeats(number, { actors, plane, footprints, knownSeats = [], canPlace, standingPairFits, accept, safePoint, maxProbes = 3 }) {
  const bands = TRAIL_TEN_BANDS[number];
  if (!bands || actors.length !== 10 || !plane?.width || !plane?.height || actors.some((a) => !footprints.has(a.id))) return null;
  const known = new Map(knownSeats.map((n) => [n.p.join(":"), n])), empty = /* @__PURE__ */ new Map(), tested = /* @__PURE__ */ new Set();
  let probed = 0;
  for (const [x, y, spread, stagger] of [
    [0, 0, 0, 0],
    [0, -6, 0, 0],
    [0, 6, 0, 0],
    [-6, 0, 0, 0],
    [6, 0, 0, 0],
    [0, -12, 0, 0],
    [0, 12, 0, 0],
    [-10, 0, 0, 0],
    [10, 0, 0, 0],
    [0, 0, 4, 0],
    [0, -6, 4, 0],
    [0, 6, 4, 0],
    [0, 0, -3, 0],
    [0, 0, 0, 6],
    [0, 0, 0, -6],
    [-6, -6, 0, 6],
    [6, -6, 0, -6]
  ]) {
    if (probed >= maxProbes) break;
    const seats = bands.flatMap((row, i) => row.map(([u, v], j) => {
      const p = [u / 375 + (x + (j - (row.length - 1) / 2) * spread) / plane.width, v / 667 + (y + (i % 2 ? stagger : -stagger)) / plane.height];
      const key = p.join(":");
      return known.get(key) ?? { id: "band:" + key, p };
    }));
    if (seats.some((n) => !safePoint(n.p))) continue;
    const preferred = new Map(actors.map((a, i) => [a.id, seats[i]]));
    const plan = packTrailStandingSeats({
      actors,
      seats,
      preferred,
      canPlace,
      standingPairFits,
      standingClass: (a) => footprints.get(a.id),
      maxChecks: 3e3,
      maxBranches: 150,
      maxProbes: maxProbes - probed,
      accept(plan2) {
        const key = JSON.stringify(actors.map((a) => plan2.get(a.id).id));
        if (tested.has(key) || probed >= maxProbes) return false;
        tested.add(key);
        probed++;
        return accept(plan2);
      }
    });
    if (plan) return plan;
  }
  return null;
}
function landscapeTrailStandingSeats(number, { actors, plane, clip, surface, footprints, knownSeats = [], canPlace, standingPairFits, accept, safePoint, maxProbes = 3 }) {
  if (![8, 10].includes(number) || actors.length !== 10 || clip.right - clip.left <= clip.bottom - clip.top || !(plane.width > 0 && plane.height > 0) || actors.some((a) => !footprints.has(a.id))) return null;
  const xs = surface.map((v) => plane.left + v[0] * plane.width), ys = surface.map((v) => plane.top + v[1] * plane.height);
  const minX = Math.max(clip.left, Math.min(...xs)), maxX = Math.min(clip.right, Math.max(...xs));
  const minY = Math.max(clip.top, Math.min(...ys)), maxY = Math.min(clip.bottom, Math.max(...ys));
  const known = new Map(knownSeats.map((n) => [n.p.join(":"), n])), tested = /* @__PURE__ */ new Set(), banks = /* @__PURE__ */ new Map();
  const middle = (minX + maxX) / 2;
  const contact = (x, y) => {
    const p = [(x - plane.left) / plane.width, (y - plane.top) / plane.height];
    if (!inside(p, surface) || !safePoint(p)) return null;
    const key = p.join(":");
    return known.get(key) ?? { id: "landscape-band:" + key, p };
  };
  for (let y = Math.ceil(minY / 8) * 8; y <= maxY && banks.size < 48; y += 8) {
    for (const dx of [46, 52, 58]) for (const offset of [0, -12, 12, -24, 24]) for (const size of [5, 4, 6]) {
      const row = Array.from({ length: size }, (_, j) => contact(middle + offset + (j - (size - 1) / 2) * dx, y));
      const rows = banks.get(y) ?? [];
      if (row.every(Boolean) && rows.filter((r) => r.length === size).length < 6) {
        rows.push(row);
        banks.set(y, rows);
      }
    }
  }
  let probes = 0, attempts = 0;
  for (const dy of [72, 80, 88, 64, 56]) for (const [y, rows] of banks) for (const row of rows) for (const lower of banks.get(y + dy) ?? []) {
    if (lower.length + row.length !== actors.length) continue;
    if (++attempts > 70 || probes >= maxProbes) return null;
    const seats = row.concat(lower);
    const preferred = new Map(actors.map((a, i) => [a.id, seats[i]]));
    const plan = packTrailStandingSeats({
      actors,
      seats,
      preferred,
      canPlace,
      standingPairFits,
      standingClass: (a) => footprints.get(a.id),
      maxChecks: 1300,
      maxBranches: 100,
      maxProbes: maxProbes - probes,
      accept(plan2) {
        const key = JSON.stringify(actors.map((a) => plan2.get(a.id).id));
        if (tested.has(key) || probes >= maxProbes) return false;
        tested.add(key);
        probes++;
        return accept(plan2);
      }
    });
    if (plan) return plan;
  }
  return null;
}

// garden-trail-runtime.js
function createGardenTrailRuntime(id, model, terrain = trailTerrainFor(id)) {
  if (!terrain) throw Error("Unsuitable garden");
  const [A, B] = terrain.entryCandidates, [bay] = terrain.pullouts;
  const points = bay ? { A, B, bay } : { A, B };
  const nodes = Object.fromEntries(Object.entries(points).map(([id2, p]) => [id2, { id: id2, p }]));
  let current = null, proven = null, epoch = null, lastLocal = null, localFlightId = null, visitorReadyFlight = null, interior = null, interiorMiss = null, paintCurrent = () => true;
  const pairedFlight = [12, 28].includes(terrain.number) || ["paired-north", "paired-upward", "paired-inner"].includes(terrain.variant);
  const allowInterior = terrain.number === 10 || terrain.number === 14;
  const kind = (action) => action === "fly" ? "fly" : "hop";
  const makeEnvironment = (safe) => ({ safe, width: current.plane.width, planeHeight: current.plane.height, height: 0.043 });
  const adapter = createGardenTrailAdapter(id, {
    terrain,
    intersectsLane(a) {
      return !proven || proven.intersectsLane(a, current.envelope);
    },
    validate({ id: id2, action, kind: phase, path, to, actors, prospectiveYieldId, parkedBay }) {
      if (!proven) return false;
      const a = actors.get(id2), node = nodes[to], mode = kind(action);
      if (!a || !node) return false;
      if (a.route) return a.route.target === to && proven.safe(a, node, mode, actors);
      const tentative = model.previewPath(id2, node, path, mode, makeEnvironment(() => false));
      if (!tentative) return false;
      if (pairedFlight && parkedBay) {
        const peer = { ...parkedBay.actor, p: parkedBay.p, node: "bay", state: "rest", phase: "ground", height: 0, route: null };
        const projected = new Map(actors);
        projected.set(peer.id, peer);
        return proven.canStand(peer, peer.p) && proven.safe(tentative, node, mode, projected) && paintCurrent(tentative);
      }
      return proven.safe(tentative, node, mode, actors, { prospectiveYieldId: phase === "cross" ? prospectiveYieldId : null });
    },
    protects(proposal, { path, lock }) {
      if (!lock) return false;
      if (!proposal?.spans) return true;
      const e = current.envelope, plane = current.plane;
      const box = ([x, y], lift) => ({
        left: plane.left + x * plane.width + e.left,
        right: plane.left + x * plane.width + e.right,
        top: plane.top + y * plane.height + e.top - lift,
        bottom: plane.top + y * plane.height + e.bottom - lift
      });
      const lane = sweptHopSpans(path, box, 0.043 * plane.height);
      for (const s of [lock.from, lock.to, lock.partner ? "bay" : null]) if (points[s]) lane.push(box(points[s], 0));
      return conflictSweeps(lane, proposal.spans);
    }
  });
  return {
    nodes: Object.values(nodes),
    sync({ generation, measurement, actors = [...model.actors.values()], predator = false, paintable = () => true }) {
      if (current !== measurement || actors.length !== 1 || predator) interiorMiss = null;
      const [solo] = actors;
      if (interior && (actors.length !== 1 || predator || !measurement?.envelope || solo.id !== interior.id || (solo.route ? solo.route.target !== interior.source : solo.node !== interior.source))) interior = null;
      epoch = generation;
      current = measurement;
      paintCurrent = paintable;
      proven = current?.envelope ? createTrailClearance(id, current, terrain) : null;
      const state = adapter.sync({ epoch, actors, predator: predator || !proven });
      const local = actors.find((a) => a.id === localFlightId);
      if (!local?.route) localFlightId = null;
      if (local?.route !== visitorReadyFlight) visitorReadyFlight = null;
      const lawfulVisitor = !predator && terrain.number === 8 && !!visitorReadyFlight && actors.length === 2 && !!proven && actors.some((a) => a.id !== local.id && a.id.startsWith("guest:") && !a.route) && proven.safe(local, { id: local.route.target, p: local.route.to }, "fly", new Map(actors.map((a) => [a.id, a])));
      if (localFlightId && (predator || !proven || actors.length !== 1 && !lawfulVisitor) && !state.disposition.some((x) => x.id === localFlightId)) {
        state.disposition.push({ id: localFlightId, kind: "native-safe-recovery" });
      }
      return state;
    },
    request(id2, action) {
      return !!proven && adapter.enqueue(id2, action);
    },
    run({ paintable = () => true } = {}) {
      if (!proven) return null;
      const d = adapter.admit();
      if (!d) return null;
      const isEdgeSoloFlight = terrain.number === 10 && model.actors.size === 1 && d.action === "fly";
      const pairedBayFlight = pairedFlight && !!bay && model.actors.size === 2 && d.kind === "cross" && d.action === "fly" && [...model.actors.values()].some((a) => a.id !== d.id && a.node === "bay" && !a.route);
      const env = makeEnvironment((a, n, k, others) => proven.safe(a, n, k, others) && (!isEdgeSoloFlight || paintable(a)) && (!pairedBayFlight || paintCurrent(a)));
      const start = (c) => kind(c.action) === "fly" ? model.beginFlightPath(c.id, nodes[c.target], c.path, env) : model.beginHopPath(c.id, nodes[c.target], c.path, env);
      return adapter.commit(d, start, (id2) => model.actors.get(id2)) ? d : null;
    },
    // Only in an otherwise empty garden: when the main gated route is
    // unavailable, allow a shorter curved native flight between two measured
    // dry contacts. It still owns a reservation and passes the same entire
    // wing/body sweep, clipping, and native UI checks as a lane crossing.
    sharedPaneFlight(gates, { paintable }) {
      const controlledCapacity = terrain.number === 7 ? [8, 10] : terrain.number === 34 ? [10] : [];
      if (!controlledCapacity.includes(model.actors.size) || !proven || !Array.isArray(gates) || gates.length !== 2 || typeof paintable !== "function" || [...model.actors.values()].some((a) => a.route)) return null;
      const [west, east] = gates;
      for (const [from, to] of [[west, east], [east, west]]) {
        const a = [...model.actors.values()].find((a2) => a2.node === from.id && a2.movable && a2.canFly && a2.phase === "ground" && a2.height === 0);
        if (!a || a.p[0] !== from.p[0] || a.p[1] !== from.p[1] || model.reservations.has(to.id)) continue;
        const env = makeEnvironment((candidate, node, kind2, peers) => {
          const sweep = proven.sweptRoute(candidate);
          return !!sweep && proven.safe(candidate, node, kind2, peers) && paintable(candidate) && adapter.canPlace({ spans: sweep });
        });
        if (model.beginFlightPath(a.id, to, [from.p, to.p], env)) return { id: a.id, target: to.id, action: "fly" };
      }
      return null;
    },
    singletonFlight(seats, { paintable = () => true, keepVisitorSeat = false } = {}) {
      const roster = [...model.actors.values()], a = roster[0];
      if (!proven || roster.length !== 1 || !a.movable || !a.canFly || a.route || a.phase !== "ground") return null;
      const plane = current.plane;
      const distance2 = (n) => Math.hypot((a.p[0] - n.p[0]) * plane.width, (a.p[1] - n.p[1]) * plane.height);
      const targets = seats.filter((n) => n.id !== a.node && n.id !== "bay" && distance2(n) >= 64 && distance2(n) <= 148);
      targets.sort((x, y) => Math.abs(distance2(x) - 96) - Math.abs(distance2(y) - 96));
      const forecastId = "__trail08-forecast-only";
      const forecast = keepVisitorSeat && terrain.number === 8 && createTrailClearance(id, {
        ...current,
        footprints: new Map([...current.footprints, [forecastId, current.envelope]])
      });
      if (keepVisitorSeat && !forecast) return null;
      const env = makeEnvironment((candidate, node, k, others) => {
        if (!proven.safe(candidate, node, k, others) || !paintable(candidate)) return false;
        const spans = proven.sweptRoute(candidate);
        if (!spans || !adapter.canPlace({ spans })) return false;
        return !forecast || seats.some((seat) => {
          if ([a.node, node.id, "bay"].includes(seat.id)) return false;
          const spare = { id: forecastId, p: seat.p, route: null };
          const sweep = forecast.sweptRoute(spare);
          return !!sweep && forecast.canStand(spare, seat.p) && !conflictSweeps(spans, sweep);
        });
      });
      for (const n of targets) if (model.beginFlightPath(a.id, n, [a.p, n.p], env)) {
        localFlightId = a.id;
        visitorReadyFlight = forecast ? model.actors.get(a.id).route : null;
        return { id: a.id, target: n.id, action: "fly" };
      }
      return null;
    },
    // Two edge-gated surveys can have a legal standing contact where their
    // full flight envelope cannot launch. Find a dry interior pair, optionally
    // moving the same bird there via a separately reserved native ingress hop.
    singletonInterior({ paintable = () => true, resumeOnly = false } = {}) {
      const [a] = model.actors.values();
      if (!allowInterior || !proven || model.actors.size !== 1 || !a?.movable) return null;
      const pending = interior?.id === a.id && (a.route?.target ?? a.node) === interior.source;
      if (pending && (a.route || !a.canFly || a.phase !== "ground" || model.time < a.cooldown)) return { id: a.id, action: "wait" };
      if (resumeOnly && !pending || !a.canFly || a.route || a.phase !== "ground") return null;
      const plane = current.plane, here = { id: a.node, p: a.p };
      const delta = (u, v) => Math.hypot((u.p[0] - v.p[0]) * plane.width, (u.p[1] - v.p[1]) * plane.height);
      const permitted = (c, n, k, peers) => {
        if (!proven.safe(c, n, k, peers) || !paintable(c)) return false;
        const spans = proven.sweptRoute(c);
        return !!spans && adapter.canPlace({ spans });
      };
      const env = makeEnvironment(permitted);
      const fly = (n) => {
        if (!model.beginFlightPath(a.id, n, [a.p, n.p], env)) return null;
        localFlightId = a.id;
        return { id: a.id, target: n.id, action: "fly" };
      };
      if (pending) {
        const { target } = interior;
        interior = null;
        const launched = fly(target);
        if (launched || resumeOnly) return launched;
      }
      if (model.time < a.cooldown || interiorMiss === a.node) return null;
      const xs = terrain.surface.map((p) => p[0] * plane.width), ys = terrain.surface.map((p) => p[1] * plane.height);
      const sites = [];
      for (const offset of [0, 12])
        for (let y = Math.min(...ys) + offset; y < Math.max(...ys); y += 24)
          for (let x = Math.min(...xs) + offset; x < Math.max(...xs); x += 24) {
            const p = [x / plane.width, y / plane.height];
            if (inside(p, terrain.surface) && proven.canStand(a, p)) sites.push({ id: "interior:" + p.join(":"), p });
          }
      const sources2 = sites.filter((n) => delta(here, n) >= 16 && delta(here, n) <= 68).sort((u, v) => delta(here, u) - delta(here, v));
      const targets = (from) => sites.filter((n) => delta(from, n) >= 64 && delta(from, n) <= 148).sort((u, v) => Math.abs(delta(from, u) - 96) - Math.abs(delta(from, v) - 96));
      for (const n of targets(here)) {
        const direct = fly(n);
        if (direct) return direct;
      }
      for (const ingress of sources2) {
        const hop = model.previewPath(a.id, ingress, [a.p, ingress.p], "hop", env);
        if (!hop || !permitted(hop, ingress, "hop", model.actors)) continue;
        for (const target of targets(ingress)) {
          const flight = model.previewPath(a.id, target, [ingress.p, target.p], "fly", env, ingress);
          if (!flight || !permitted(flight, target, "fly", model.actors)) continue;
          if (!model.beginHopPath(a.id, ingress, [a.p, ingress.p], env)) continue;
          localFlightId = a.id;
          interior = { id: a.id, source: ingress.id, target };
          return { id: a.id, target: ingress.id, action: "hop", ingress: true };
        }
      }
      interiorMiss = a.node;
      return null;
    },
    // When the whole narrow crossing is unavailable, try a smaller native
    // ground route without stealing any protected corridor or landing point.
    // There is no hop if no actual idle actor, alternate seat, or UI clearance.
    localHop(seats, { minDistance = 16, maxDistance = 68, singletonIngress = false, pocket = false, paintable = () => true } = {}) {
      if (!proven) return null;
      const roster = [...model.actors.values()];
      if (!roster.length || pocket && (terrain.number !== 34 || roster.length !== 10)) return null;
      const terminal = (id2) => id2 === "A" || id2 === "B";
      if (singletonIngress && (roster.length !== 1 || terminal(roster[0].node))) return null;
      const first = (roster.findIndex((a) => a.id === lastLocal) + 1) % roster.length;
      const rotated = roster.slice(first).concat(roster.slice(0, first));
      const delta = (a, b) => Math.hypot((a[0] - b[0]) * current.plane.width, (a[1] - b[1]) * current.plane.height);
      const env = makeEnvironment((candidate, node, k, others) => {
        if (!proven.safe(candidate, node, k, others) || pocket && !paintable(candidate)) return false;
        const spans = proven.sweptRoute(candidate);
        return !!spans && adapter.canPlace({ spans });
      });
      for (const a of rotated) {
        if (!a.movable || a.route || a.phase !== "ground") continue;
        const contacts = pocket ? [] : seats;
        if (pocket) {
          const { width, height } = current.plane;
          for (const d of [8, 12, 16, 20, 24, 28, 32, 36]) for (let i = 0; i < 16; i++) {
            const angle = i * Math.PI / 8, p = [a.p[0] + Math.cos(angle) * d / width, a.p[1] + Math.sin(angle) * d / height];
            if (!proven.canStand(a, p)) continue;
            contacts.push({ id: "pocket:" + p.join(":"), p });
          }
        }
        const alternatives = contacts.filter((n) => n.id !== a.node && n.id !== "bay" && !(nodes[n.id] && nodes[a.node] && !(singletonIngress && terminal(n.id))) && delta(a.p, n.p) >= minDistance && delta(a.p, n.p) <= maxDistance).sort((a1, b1) => (singletonIngress ? Number(terminal(b1.id)) - Number(terminal(a1.id)) : 0) || delta(a.p, a1.p) - delta(a.p, b1.p));
        for (const n of alternatives) if (model.beginHopPath(a.id, n, [a.p, n.p], env)) {
          lastLocal = a.id;
          return { id: a.id, target: n.id, action: "hop" };
        }
      }
      return null;
    },
    standingFits() {
      if (!proven) return false;
      const existing = [...model.actors.values()];
      const placed = [];
      for (const a of existing) {
        if (a.route || !proven.canStand(a, a.p) || placed.some((p) => proven.placementConflicts(a, p))) return false;
        placed.push(a);
      }
      return true;
    },
    recover(actorIds, { reduced = false } = {}) {
      if (!proven) return actorIds.slice();
      const blocked = [];
      for (const id2 of actorIds) {
        const a = model.actors.get(id2);
        if (!a?.route || a.route.trailRecovery && !reduced) continue;
        const target = nodes[a.route.target] ?? { id: a.route.target, p: a.route.to };
        const contact = nodes[a.node] ?? { id: a.node, p: a.route.from };
        const choices = reduced ? [target] : [target, contact];
        if (!choices.filter(Boolean).some((n) => model.recoverTrailPath(id2, n, { reduced, safe: (b, node, k, peers) => proven.safe(b, node, k, peers) }))) blocked.push(id2);
      }
      return blocked;
    },
    standingPairFits(a, aNode, b, bNode) {
      return !!proven && !proven.placementConflicts({ ...a, p: aNode.p, route: null }, { ...b, p: bNode.p, route: null });
    },
    recoveryFits(a, n, peers) {
      return !!proven && proven.safe(a, n, a.state, peers);
    },
    canPlace(actor, node, peers) {
      if (!proven || !proven.canStand(actor, node.p)) return false;
      const candidate = { ...actor, p: node.p, route: null }, s = proven.sweptRoute(candidate);
      if (!s) return false;
      for (const p of peers.values()) if (p.id !== actor.id && proven.placementConflicts(candidate, p)) return false;
      return adapter.canPlace({ spans: s });
    }
  };
}

// garden-actor-motion.js
import { createActorFlight } from "../../src/garden-actor-flight.js?v=7690c4d4db2e";
var sharedStageLeases = /* @__PURE__ */ new WeakSet();
var hasSharedStageLease = (stage2) => !!stage2 && sharedStageLeases.has(stage2);
function planMaskedPaneSeats({ actors, lead, gate, parking, preferred, canPlace, standingPairFits, standingClass, admit }) {
  if (actors.length !== 10 || !lead || !actors.includes(lead) || !gate || parking.length < 9) return null;
  const prefers = new Map(preferred);
  prefers.set(lead.id, gate);
  return packTrailStandingSeats({
    actors,
    seats: [gate, ...parking],
    preferred: prefers,
    standingPairFits,
    standingClass,
    canPlace(a, n, partial) {
      return (a === lead ? n === gate : n !== gate) && canPlace(a, n, partial);
    },
    accept: admit,
    maxChecks: 26e3,
    maxBranches: 2200,
    maxProbes: 5
  });
}
function preferColdPocketPlan(plan, actors, seats, { canPlace, nativeHits, hasPocket, maxTrials = 24 }) {
  if (!plan || actors.length !== 10 || hasPocket(plan)) return plan;
  const selected = new Set([...plan.values()].map((n) => n.id));
  const entries = new Map(plan);
  const spacing = (n) => Math.min(...[...plan.values()].map((q) => Math.hypot(q.p[0] - n.p[0], q.p[1] - n.p[1])));
  const open = seats.filter((n) => !selected.has(n.id)).map((n) => ({ n, gap: spacing(n) })).sort((a, b) => b.gap - a.gap);
  let trials = 0, nativeTrials = 0;
  for (const { n } of open) for (const a of actors) {
    if (!a.movable) continue;
    entries.delete(a.id);
    const fits2 = canPlace(a, n, entries);
    entries.set(a.id, n);
    if (fits2) {
      if (++trials > maxTrials) return plan;
      if (hasPocket(entries, a.id)) {
        if (++nativeTrials > 3) return plan;
        if (nativeHits(entries)) return new Map(entries);
      }
    }
    entries.set(a.id, plan.get(a.id));
  }
  return plan;
}
function actorTerrainForStage(stage2) {
  const existing = actorTerrainFor(stage2?.dataset.gardenId);
  if (existing) return existing;
  if (stage2?.dataset.gardenTrail !== "true") return null;
  const trail = trailTerrainFor(stage2.dataset.gardenId);
  if (!trail) return null;
  const seating = {
    7: [[0.61, 0.7, 0.79], [0.59, 0.66, 0.73, 0.8, 0.83], [0.3, 0.39, 0.48, 0.57, 0.66]],
    8: [[0.62, 0.69, 0.77], [0.59, 0.64, 0.7, 0.75, 0.79], [0.28, 0.39, 0.5, 0.61, 0.72]],
    10: [[0.6, 0.67, 0.74], [0.59, 0.63, 0.67, 0.71, 0.75], [0.22, 0.36, 0.5, 0.64, 0.78]],
    12: [[0.49, 0.62, 0.77], [0.48, 0.574, 0.64, 0.7, 0.78], [0.31, 0.405, 0.5, 0.595, 0.69]],
    14: [[0.54, 0.67, 0.78], [0.51, 0.58, 0.64, 0.7, 0.77], [0.3, 0.42, 0.54, 0.66, 0.77]],
    28: [[0.54, 0.65, 0.8], [0.49, 0.55, 0.62, 0.71, 0.81], [0.3, 0.41, 0.52, 0.63, 0.72]],
    34: [[0.61, 0.69, 0.76], [0.59, 0.63, 0.68, 0.73, 0.77], [0.3, 0.405, 0.51, 0.615, 0.72]]
  }[trail.number];
  const [rows, denseRows, columns] = seating;
  return { ...trail, trail: true, height: 0.043, rows, denseRows, columns };
}
var actorSupports = (terrain) => [terrain, ...terrain.additionalSurfaces || []];
var actorSupportAt = (terrain, point) => inside(point, terrain.surface) ? terrain : terrain.additionalSurfaces?.find((s) => inside(point, s.surface)) || null;
var selector2 = ":scope > .finch-garden-friend,:scope > .finch-garden-household,:scope > .finch-garden-visitor";
var rect = (n) => n.getBoundingClientRect();
var overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
var facedLeft = (a) => a.route?.flightPath || a.route?.hops ? Math.abs(a.dx ?? 0) > 4e-5 ? a.dx < 0 : a.route.to[0] < a.route.from[0] : a.route?.to[0] < a.route?.from[0];
var poseFor = (a) => ({ rest: "rest", look: "tilt", peck: "peck", preen: "preen" })[a.state] || (facedLeft(a) ? "left" : "right");
var reset2 = "display:block;position:absolute;margin:0;padding:0;border:0;box-shadow:none;pointer-events:none;";
function selectFootholds(candidates, capacity, compatible) {
  const greedy = [];
  for (const n of candidates) if (greedy.every((q) => compatible(n, q))) greedy.push(n);
  if (greedy.length >= capacity || candidates.length > 15 || candidates.length < capacity) return greedy;
  const chosen = [];
  function solve(from) {
    if (chosen.length === capacity) return true;
    for (let i = from; i <= candidates.length - (capacity - chosen.length); i++) {
      if (!chosen.every((q) => compatible(candidates[i], q))) continue;
      chosen.push(candidates[i]);
      if (solve(i + 1)) return true;
      chosen.pop();
    }
    return false;
  }
  return solve(0) ? chosen : greedy;
}
function clippedDenseCoverRecovery({ changedAxis, actors, routeFits, currentFits, replace }) {
  if (!changedAxis || actors.length !== 10) return false;
  const moving = actors.filter((a) => !!a.route);
  if (!moving.length || moving.some(routeFits) || !actors.some((a) => !currentFits(a))) return false;
  return replace();
}
function clippedTrail7CoverRecovery({ gardenNumber, changedAxis, actors, routeFits, currentCenterVisible, replace }) {
  if (gardenNumber !== 7 || !changedAxis || actors.length !== 8) return false;
  const moving = actors.filter((a) => !!a.route);
  if (!moving.length || moving.some((a) => routeFits(a) || currentCenterVisible(a))) return false;
  return replace();
}
function trail7IdleDisposition({ ground, nominal, centerOutside, controlContained, nativeHit }) {
  if (!ground) return "deny";
  if (nominal) return "retain";
  if (centerOutside) return "rehome";
  return controlContained && nativeHit ? "hold" : "deny";
}
function createGardenActorMotion(root) {
  let axisIdleHold = null, sharedAdmission = null, maskedLegacy = null;
  const samePoint = (a, b) => a?.length === 2 && b?.length === 2 && a.every((x, i) => Math.abs(x - b[i]) < 1e-8);
  let trailRuntime = null, nextTrail = 0, trailRetry = false, trailMeasurement = null, trailPads = [];
  const bindings = /* @__PURE__ */ new Map(), routeCache = /* @__PURE__ */ new WeakMap();
  let model = null, key = "", canonicalRetryKey = null, pinnedTrail = null, geometryKey = "", rosterKey = "", footholds = [], layoutWidth = 64, standingOnly = false, geometry = null, terrain = null, overlayStyle = null, rejected = null, paintedWideCrop = null;
  let gatheringPocketLayout = null, gatheringPockets = [];
  const routeSamples = (a) => {
    let samples = routeCache.get(a.route);
    if (!samples) {
      samples = model.sampleRoute(a);
      routeCache.set(a.route, samples);
    }
    return samples;
  };
  const restore = (b) => {
    b.flight?.node.remove();
    b.shadow?.remove();
    for (const [node, style] of b.styles) style === null ? node.removeAttribute("style") : node.setAttribute("style", style);
    if (b.pose) {
      b.pose.style.visibility = b.poseVisibility;
      b.pose.removeAttribute("data-terrain-flight-active");
    }
    for (const attr of ["data-actor-state", "data-actor-phase", "data-actor-node", "data-actor-landing"]) b.node.removeAttribute(attr);
  };
  const dispose = () => {
    axisIdleHold = null;
    if (sharedAdmission?.stage) sharedStageLeases.delete(sharedAdmission.stage);
    sharedAdmission = null;
    if (overlayStyle) {
      const [node, value] = overlayStyle;
      value ? node.style.setProperty("--game-viewport-height", value) : node.style.removeProperty("--game-viewport-height");
      overlayStyle = null;
    }
    for (const b of bindings.values()) restore(b);
    bindings.clear();
    model?.clear();
    model = null;
    trailRuntime = null;
    nextTrail = 0;
    trailRetry = false;
    trailMeasurement = null;
    trailPads = [];
    key = "";
    canonicalRetryKey = null;
    pinnedTrail = null;
    geometryKey = "";
    rosterKey = "";
    rejected = null;
    paintedWideCrop = null;
  };
  const body = (p, width, height, lift = 0) => ({
    left: geometry.plane.left + p[0] * geometry.plane.width - width * 0.54,
    top: geometry.plane.top + p[1] * geometry.plane.height - height * 0.975 - lift,
    right: geometry.plane.left + p[0] * geometry.plane.width + width * 0.46,
    bottom: geometry.plane.top + p[1] * geometry.plane.height + height * 0.025 - lift
  });
  function safePoint(p, width, height, lift = 0, flight = false) {
    if (!actorSupportAt(terrain, p)) return false;
    const r = body(p, width, height, lift), pad = flight ? width * 0.65 : 0, c = geometry.clip;
    const artTop = r.top - (flight ? height * 0.12 : 0);
    if (terrain.foregroundClearance) {
      const q = geometry.plane, artBox = { left: (r.left - pad - q.left) / q.width, right: (r.right + pad - q.left) / q.width, top: (artTop - q.top) / q.height, bottom: (r.bottom - q.top) / q.height };
      if (terrain.foregroundClearance.some((area) => overlap(artBox, area))) return false;
    }
    return r.left - pad >= c.left + 2 && r.right + pad <= c.right - 2 && artTop >= c.top + 2 && r.bottom + 20 <= c.bottom - 2 && !geometry.obstacles.some((o) => overlap({ ...r, left: r.left - pad, right: r.right + pad, bottom: r.bottom + 20 }, o));
  }
  function fullTouchClearance() {
    const width = geometry.clip.right - geometry.clip.left;
    return geometry.actorCount <= 6 && (width <= 340 || width <= 430 && geometry.portrait && ["komorebi", "mizukagami"].includes(geometry.gardenId));
  }
  function separated(p, q, width, height) {
    const sparseSmall = fullTouchClearance();
    return Math.abs((p[0] - q[0]) * geometry.plane.width) >= (sparseSmall ? width + 1 : width * 0.76) || Math.abs((p[1] - q[1]) * geometry.plane.height) >= (sparseSmall ? height + 1 : height * 0.64);
  }
  function safeRoute(actor, node, kind, actors) {
    const b = bindings.get(actor.id);
    if (!b) return false;
    const candidate = actor.route?.reroute ? actor : { ...actor, state: kind, since: 0, route: { from: actor.p, to: node.p, duration: 2800, height: kind === "fly" ? terrain.height : 0.012, steps: Math.max(1, Math.ceil(Math.hypot(actor.p[0] - node.p[0], actor.p[1] - node.p[1]) * geometry.plane.width / 24)) } };
    const obstacles = [...actors.values()].filter((other) => other.id !== actor.id).flatMap((other) => [
      other.p,
      ...other.route ? routeSamples(other).flatMap((f) => [f.p, [f.p[0], f.p[1] - f.height]]) : []
    ]);
    const support = terrain.additionalSurfaces ? actorSupportAt(terrain, candidate.route.from) : null;
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, q = model.frame(candidate, candidate.since + t * candidate.route.duration), p = q.p, h = q.height * geometry.plane.height;
      if (support && actorSupportAt(terrain, p) !== support || !safePoint(p, b.width, b.height, h, kind === "fly")) return false;
      for (const q2 of obstacles) {
        const lifted = [p[0], p[1] - h / geometry.plane.height];
        if ((kind !== "fly" || t < 0.15 || t > 0.85) && !separated(p, q2, b.width, b.height)) return false;
        if (!separated(lifted, q2, b.width, b.height)) return false;
      }
    }
    return true;
  }
  function binding(node, id) {
    const sprite = node.querySelector(".garden-bird-sprite"), pose = sprite?.querySelector(".garden-bird-pose-window"), label = node.querySelector(".finch-friend-name") || node.lastElementChild;
    const styles2 = /* @__PURE__ */ new Map([[node, node.getAttribute("style")]]);
    if (sprite) styles2.set(sprite, sprite.getAttribute("style"));
    if (label) styles2.set(label, label.getAttribute("style"));
    const r = rect(node), b = { node, sprite, pose, poseVisibility: pose?.style.visibility, label, styles: styles2, width: r.width, height: r.height, flight: null, shadow: null };
    if (sprite && node.dataset.gardenActorFlight === "adult") b.flight = createActorFlight(sprite, sprite.dataset.color);
    const shadow = root.ownerDocument.createElement("i");
    shadow.className = "garden-actor-shadow";
    shadow.setAttribute("aria-hidden", "true");
    shadow.style.cssText = reset2 + "border-radius:50%;background:rgba(40,36,27,.18);z-index:1;";
    node.parentElement.append(shadow);
    b.shadow = shadow;
    bindings.set(id, b);
    return b;
  }
  return { dispose, step(elapsed, active, overrides, { settle = false, geometryOnly = false, predator = false } = {}) {
    const stage2 = root.querySelector(".finch-garden-stage");
    terrain = actorTerrainForStage(stage2);
    if (!terrain) {
      dispose();
      return false;
    }
    if (stage2.dataset.sceneState !== "ready") return false;
    const view = root.ownerDocument.defaultView;
    const plane = stage2.querySelector(".finch-garden-image-plane"), slide = stage2.querySelector(".finch-garden-slide");
    if (!plane || !slide) return false;
    const world = root.querySelector(".finch-garden")?.dataset.gardenWorld || root.dataset.gardenWorld || "", nextKey = world + ":" + stage2.dataset.gardenId;
    if (key !== nextKey) {
      const canonical = canonicalRetryKey === nextKey;
      dispose();
      key = nextKey;
      if (canonical) canonicalRetryKey = nextKey;
      model = createGardenActors(key, elapsed);
      if (terrain.trail) {
        const sceneBirds = [...plane.querySelectorAll(selector2)];
        const households = sceneBirds.filter((n) => n.matches(".finch-garden-household") && n.querySelector(".garden-bird-sprite")).length;
        pinnedTrail = canonical ? null : pairedHouseholdTrailTerrainFor(stage2.dataset.gardenId, households, sceneBirds.length);
        trailRuntime = createGardenTrailRuntime(stage2.dataset.gardenId, model, pinnedTrail ?? void 0);
      }
    }
    if (maskedLegacy && maskedLegacy.key !== nextKey) maskedLegacy = null;
    if (terrain.number === 34 && maskedLegacy?.key === nextKey) {
      const incoming = stage2.closest('[data-garden-masked-play="candidate"]');
      if (incoming) {
        incoming.dataset.gardenMaskedPlay = "fallback";
        incoming.dataset.gardenSharedStatus = maskedLegacy.reason;
      }
    }
    const pairedVariant = !!pinnedTrail;
    const retryCanonical = () => {
      dispose();
      canonicalRetryKey = nextKey;
      return this.step(elapsed, active, overrides, { settle, geometryOnly, predator });
    };
    if (!view.CSS?.supports?.("height", "100dvh")) {
      const overlay = stage2.closest(".game-panel-overlay[data-scene=true]");
      if (overlay) {
        if (overlayStyle && overlayStyle[0] !== overlay) {
          const [old, value2] = overlayStyle;
          value2 ? old.style.setProperty("--game-viewport-height", value2) : old.style.removeProperty("--game-viewport-height");
          overlayStyle = null;
        }
        if (!overlayStyle) overlayStyle = [overlay, overlay.style.getPropertyValue("--game-viewport-height")];
        const height = (view.visualViewport?.scale === 1 ? view.visualViewport.height : view.innerHeight) || view.innerHeight;
        const value = height + "px";
        if (overlay.style.getPropertyValue("--game-viewport-height") !== value) overlay.style.setProperty("--game-viewport-height", value);
      }
    }
    if (!view.CSS?.supports?.("width", "1cqw") || !view.CSS?.supports?.("height", "1cqh")) {
      const bounds = rect(stage2), css = view.getComputedStyle(stage2), n = (k) => parseFloat(css[k]) || 0;
      const width = bounds.width - n("borderLeftWidth") - n("borderRightWidth") - n("paddingLeft") - n("paddingRight");
      const height = bounds.height - n("borderTopWidth") - n("borderBottomWidth") - n("paddingTop") - n("paddingBottom");
      for (const [name, value] of [["--game-cqw", width], ["--game-cqh", height]]) if (value > 0 && stage2.style.getPropertyValue(name) !== value / 100 + "px") stage2.style.setProperty(name, value / 100 + "px");
    }
    const nodes = [...plane.querySelectorAll(selector2)], definitions = nodes.map((node) => ({ node, id: node.dataset.gardenActorId || "guest:" + (node.dataset.gardenVisitingFriend || node.dataset.encounterOpen || node.dataset.encounterPage) }));
    const ids = new Set(definitions.map((d) => d.id));
    const nextRosterKey = [...ids].sort().join("|"), populationChanged = nextRosterKey !== rosterKey;
    const p = rect(plane), s = rect(slide), r = rect(stage2), win = root.ownerDocument.defaultView;
    geometry = {
      gardenId: stage2.dataset.gardenId,
      portrait: win.innerHeight >= win.innerWidth,
      actorCount: definitions.length,
      plane: p,
      clip: { left: Math.max(0, s.left, r.left), right: Math.min(win.innerWidth, s.right, r.right), top: Math.max(0, s.top, r.top), bottom: Math.min(win.innerHeight, s.bottom, r.bottom) },
      obstacles: [...root.querySelectorAll(".finch-garden > header,.finch-garden-selector-wrap,.garden-jog-cylinder > button[data-jog-center],.finch-garden-dock,.finch-garden-family,.finch-garden > details > summary,.leaf-gift > summary")].map(rect)
    };
    if (trailRuntime) {
      const extra = [
        ...root.querySelectorAll(".finch-garden-dock details[open],.finch-garden [data-garden-encounter-notice] button"),
        ...root.ownerDocument.querySelectorAll(".game-scene-controls-toggle")
      ];
      for (const n of extra) {
        const q = rect(n), style = win.getComputedStyle(n);
        if (q.width > 0 && q.height > 0 && style.visibility !== "hidden" && style.pointerEvents !== "none") geometry.obstacles.push(q);
      }
    }
    const masked = terrain.number === 34;
    const roomOwner = masked ? stage2.closest('[data-garden-masked-play="candidate"]') : terrain.number === 7 ? stage2.closest('[data-garden-shared-play="proof"]') : null;
    const revalidateSharedOcclusion = !masked && !!roomOwner && hasSharedStageLease(stage2) && roomOwner.dataset.gardenSharedStatus === "retained-invalid";
    const profile = masked ? {
      width: 375,
      height: 157,
      artWidth: 750,
      artLeft: -180,
      artTop: 157 * 0.78 - 0.64 * (750 * 1672 / 940),
      counts: [10],
      minHeight: 375,
      gates: [[42, 125], [106, 125]],
      parking: [[170, 53.5], [215.2, 53.5], [260.4, 53.5], [305.6, 53.5], [350.8, 53.5], [170, 125], [215.2, 125], [260.4, 125], [305.6, 125]]
    } : {
      width: 390,
      height: 235,
      artWidth: 700,
      counts: [8, 10],
      minHeight: 390,
      gates: [[90, 140], [172, 140]],
      parking: [[257, 54], [305, 54], [353, 54], [257, 129], [305, 129], [353, 129], [257, 204], [305, 204], [353, 204]]
    };
    const expectedCount = profile.counts.includes(definitions.length);
    const near = (a, b) => Math.abs(a - b) < 0.1;
    const shared = roomOwner && near(s.width, profile.width) && near(s.height, profile.height) && near(p.width, profile.artWidth) && (!masked || near(p.left - s.left, profile.artLeft) && near(p.top - s.top, profile.artTop) && near(geometry.clip.left, s.left) && near(geometry.clip.top, s.top) && near(geometry.clip.right, s.right) && near(geometry.clip.bottom, s.bottom));
    const sharedRoom = shared && expectedCount;
    const abandonShared = (reason) => {
      roomOwner.dataset.gardenSharedStatus = reason;
      if (masked) {
        maskedLegacy = { key: nextKey, reason };
        roomOwner.dataset.gardenMaskedPlay = "fallback";
      } else roomOwner.dataset.gardenSharedPlay = "fallback";
      dispose();
      return this.step(elapsed, active, overrides, { settle, geometryOnly, predator });
    };
    if (roomOwner && !roomOwner.dataset.gardenSharedStatus) {
      roomOwner.dataset.gardenSharedStatus = !expectedCount ? "roster" : shared ? "measuring" : "projection";
    }
    const supportedRoom = roomOwner && expectedCount && win.innerWidth >= profile.width && win.innerHeight >= profile.minHeight && (!masked || !stage2.querySelector(".finch-crow-scale-scene,.finch-raptor-scale-scene"));
    if (supportedRoom && !shared && !model.actors.size) return abandonShared("projection");
    if (masked && supportedRoom && model.actors.size && !sharedAdmission) {
      maskedLegacy = { key: nextKey, reason: "retained-unproven" };
      roomOwner.dataset.gardenMaskedPlay = "fallback";
      roomOwner.dataset.gardenSharedStatus = maskedLegacy.reason;
      return this.step(elapsed, active, overrides, { settle, geometryOnly, predator });
    }
    if (supportedRoom && model.actors.size && !sharedAdmission) {
      roomOwner.dataset.gardenSharedStatus = "retained-unproven";
      return false;
    }
    const sharedAt = ([x, y]) => masked ? [(x - profile.artLeft) / profile.artWidth, (y - profile.artTop) / (profile.artWidth * 1672 / 940)] : [(geometry.clip.left + x - p.left) / p.width, (geometry.clip.top + y - p.top) / p.height];
    const sharedGates = sharedRoom ? profile.gates.map((q, i) => ({ id: "shared-gate-" + i, p: sharedAt(q) })) : [];
    const sharedParking = sharedRoom ? profile.parking.map((q, i) => ({ id: "shared-park-" + i, p: sharedAt(q) })) : [];
    if (shared) geometry.obstacles = geometry.obstacles.filter((o) => overlap(o, geometry.clip));
    const local = (v) => Math.round(v * 100) / 100;
    const localRect = (o) => [local(o.left - p.left), local(o.top - p.top), local(o.right - p.left), local(o.bottom - p.top)];
    const signature = shared ? JSON.stringify([
      masked ? "shared34" : "shared07",
      definitions.length,
      p.width,
      p.height,
      localRect(geometry.clip),
      geometry.obstacles.map(localRect),
      trailRuntime ? root.ownerDocument.fonts?.status : null
    ]) : JSON.stringify([definitions.length, p.width, p.height, p.left, p.top, geometry.clip, geometry.obstacles.map((o) => [o.left, o.top, o.right, o.bottom]), trailRuntime ? root.ownerDocument.fonts?.status : null]);
    const resized = signature !== geometryKey;
    const reject = (reason) => {
      sharedStageLeases.delete(stage2);
      for (const b of bindings.values()) restore(b);
      bindings.clear();
      geometryKey = "";
      rosterKey = "";
      rejected = { stage: stage2, signature, roster: nextRosterKey };
      stage2.dataset.actorMotion = reason;
      return false;
    };
    if (rejected?.stage === stage2 && rejected.signature === signature && rejected.roster === nextRosterKey) return false;
    rejected = null;
    if (resized) {
      standingOnly = false;
      for (const width of definitions.length > 6 ? [44] : [64, 44]) {
        const height = width * 1e3 / 850;
        footholds = [];
        const contacts = (support) => {
          const rows = definitions.length > 6 ? support.denseRows.flatMap((y, i, all) => i + 1 < all.length ? [y, (y + all[i + 1]) / 2] : [y]) : support.rows;
          const order = definitions.length > 6 ? rows.flatMap((_, r2) => [2, 0, 4, 1, 3].map((c) => [c, r2])) : [[2, 0], [1, 1], [3, 1], [1, 2], [3, 2], [0, 0], [4, 0], [0, 2], [4, 2], [2, 1], [2, 2], [1, 0], [3, 0], [0, 1], [4, 1]];
          const calibrated = definitions.length > 6 ? support.denseContacts : support.contacts;
          return (calibrated ?? order.map(([column, row]) => [support.columns[column], rows[row]])).filter((point) => safePoint(point, width, height)).map((p2) => ({ id: p2.join(":"), p: p2 }));
        };
        const [primary, ...secondaries] = actorSupports(terrain).map(contacts);
        footholds = [
          ...primary.slice(0, 1),
          ...secondaries.flatMap((s2) => s2.slice(0, 2)),
          ...primary.slice(1),
          ...secondaries.flatMap((s2) => s2.slice(2))
        ];
        if (trailRuntime) footholds = [...trailRuntime.nodes.filter((n) => n.id !== "bay" && safePoint(n.p, width, height)), ...footholds];
        footholds = selectFootholds(footholds, definitions.length, (a, b) => separated(a.p, b.p, width, height));
        layoutWidth = width;
        if ((terrain.additionalSurfaces || terrain.denseContacts) && definitions.length > 6 && footholds.length > definitions.length) {
          const [lead, ...others] = footholds;
          const nearby = others.filter((n) => Math.abs(n.p[1] - lead.p[1]) < 5e-3).sort((a, b) => Math.abs(a.p[0] - lead.p[0]) - Math.abs(b.p[0] - lead.p[0]))[0];
          if (nearby) footholds.push(footholds.splice(footholds.indexOf(nearby), 1)[0]);
        }
        if (footholds.length >= definitions.length) break;
      }
      if (footholds.length < definitions.length) {
        const width = 44, height = width * 1e3 / 850, capacity = definitions.length;
        const sparseSmall = fullTouchClearance();
        const dx = Math.ceil(width * (sparseSmall ? 1 : 0.76)) + 2, dy = Math.ceil(height * (sparseSmall ? 1 : 0.64)) + 2, c = geometry.clip;
        const vertices = actorSupports(terrain).flatMap((s2) => s2.surface);
        const minX = Math.max(c.left, p.left + Math.min(...vertices.map((n) => n[0])) * p.width);
        const maxX = Math.min(c.right, p.left + Math.max(...vertices.map((n) => n[0])) * p.width);
        const minY = Math.max(c.top, p.top + Math.min(...vertices.map((n) => n[1])) * p.height);
        const maxY = Math.min(c.bottom, p.top + Math.max(...vertices.map((n) => n[1])) * p.height);
        for (const iy of [0, 1, 2]) for (const ix of [0, 1, 2]) {
          if (footholds.length >= capacity) break;
          const slots = [];
          for (let y = minY + iy * dy / 3; y <= maxY; y += dy) for (let x = minX + ix * dx / 3; x <= maxX; x += dx) {
            const point = [(x - p.left) / p.width, (y - p.top) / p.height];
            if (safePoint(point, width, height)) slots.push({ id: point.join(":"), p: point });
          }
          if (slots.length >= capacity) {
            const prior = [...model.actors.values()].map((a) => a.p), used = /* @__PURE__ */ new Set();
            for (const a of prior) {
              const n = slots.filter((n2) => !used.has(n2)).sort((u, v) => Math.hypot((u.p[0] - a[0]) * p.width, (u.p[1] - a[1]) * p.height) - Math.hypot((v.p[0] - a[0]) * p.width, (v.p[1] - a[1]) * p.height))[0];
              if (n) used.add(n);
            }
            for (const n of slots) if (used.size < capacity) used.add(n);
            footholds = [...used];
            layoutWidth = width;
            standingOnly = true;
          }
        }
      }
    }
    if (trailRuntime && resized) {
      trailPads = [];
      const width = layoutWidth, height = width * 1e3 / 850;
      const used = new Set(footholds.map((n) => n.p.join(":")));
      const add = (q) => {
        const id = q.join(":");
        if (!used.has(id) && safePoint(q, width, height)) {
          used.add(id);
          trailPads.push({ id: "pad:" + id, p: q });
        }
      };
      for (const [row, y] of terrain.denseRows.entries()) for (const x of terrain.columns) {
        add([x, y]);
        add([x + (row % 2 ? 1 : -1) * 22 / p.width, y + 16 / p.height]);
      }
      if (definitions.length > 6) {
        const dx = 24 / p.width, dy = 26 / p.height, polygon = terrain.surface;
        const bounds = [
          Math.min(...polygon.map((q) => q[0])),
          Math.max(...polygon.map((q) => q[0])),
          Math.min(...polygon.map((q) => q[1])),
          Math.max(...polygon.map((q) => q[1]))
        ];
        for (let row = 0, y = bounds[2]; y <= bounds[3]; y += dy, row++)
          for (let x = bounds[0] + (row % 2 ? dx / 2 : 0); x <= bounds[1]; x += dx) add([x, y]);
      }
    }
    const nativePreferred = /* @__PURE__ */ new Map();
    if (trailRuntime && definitions.length > 6) {
      const width = layoutWidth, height = width * 1e3 / 850;
      const known = new Map([...footholds, ...trailPads].map((n) => [n.p.join(":"), n]));
      for (const { id, node } of definitions) {
        if (model.actors.has(id) || node.dataset.actorState) continue;
        const q = measuredNativeFoot(p, rect(node), (f) => safePoint(f, width, height));
        if (!q) continue;
        const point = q.join(":");
        let seat = known.get(point);
        if (!seat) {
          seat = { id: "native:" + point, p: q };
          known.set(point, seat);
          trailPads.push(seat);
        }
        nativePreferred.set(id, seat);
      }
    }
    const denseResponsive = !!trailRuntime && definitions.length === 10 && (terrain.number === 8 || terrain.number === 10);
    const wideCrop = geometry.clip.right - geometry.clip.left > geometry.clip.bottom - geometry.clip.top;
    if (footholds.length + (trailRuntime ? trailPads.length : 0) + sharedParking.length + sharedGates.length < definitions.length && !(denseResponsive && wideCrop)) {
      if (sharedRoom && !model.actors.size) return abandonShared("seat");
      if (pairedVariant && !model.actors.size) return retryCanonical();
      return reject("insufficient-space");
    }
    let changedBindings = false;
    for (const [id, b] of bindings) if (!ids.has(id) || definitions.find((d) => d.id === id)?.node !== b.node) {
      restore(b);
      bindings.delete(id);
      changedBindings = true;
    }
    for (const d of definitions) if (!bindings.has(d.id)) {
      binding(d.node, d.id);
      changedBindings = true;
    }
    const actorWidth = layoutWidth;
    for (const b of bindings.values()) {
      b.width = actorWidth;
      b.height = actorWidth * 1e3 / 850;
    }
    const bay = trailRuntime?.nodes.find((n) => n.id === "bay");
    const layoutNodes = trailRuntime ? [...footholds, ...trailPads, ...bay && safePoint(bay.p, actorWidth, actorWidth * 1e3 / 850) ? [bay] : []] : footholds;
    const fixedFlight = new Set(model.actors.keys()), roster = definitions.map((d) => ({ id: d.id, initialFlight: d.node.dataset.gardenActorLead === "true" && d.node.dataset.gardenActorFlight === "adult", movable: !!bindings.get(d.id).sprite, canFly: !!bindings.get(d.id).flight?.ready }));
    const footprint = (b, inflate = null) => {
      const r2 = rect(b.node), label = b.label ? rect(b.label) : null;
      const art3 = b.sprite || b.node.querySelector(".finch-body-art img.finch-art,.finch-media img.finch-art");
      const sprite = art3 ? rect(art3) : null;
      const x = r2.left + r2.width * 0.54, y = r2.top + r2.height * 0.975, normal = 0.54 * b.width, vertical = 0.975 * b.height;
      const box = inflate ? rect(inflate) : null;
      const envelope = {
        left: Math.min(-normal, (label?.left ?? x) - x, (sprite?.left ?? x) - x, (box?.left ?? x) - x),
        right: Math.max(b.width - normal, (label?.right ?? x) - x, (sprite?.right ?? x) - x, (box?.right ?? x) - x),
        top: Math.min(-vertical, (label?.top ?? y) - y, (sprite?.top ?? y) - y, (box?.top ?? y) - y),
        bottom: Math.max(b.height - vertical, (label?.bottom ?? y) - y, (sprite?.bottom ?? y) - y, (box?.bottom ?? y) - y, 20)
      };
      if (!inflate && definitions.length > 6 && r2.width >= 43.99 && r2.height >= 43.99)
        envelope.parts = [r2, label, sprite].filter((q) => q && q.width > 0 && q.height > 0).map((q) => ({ left: q.left - x, right: q.right - x, top: q.top - y, bottom: q.bottom - y }));
      return envelope;
    };
    const measureTrail = () => {
      const saved = /* @__PURE__ */ new Map(), probe = (n, styles2) => {
        if (!n) return;
        if (!saved.has(n)) saved.set(n, n.getAttribute("style"));
        Object.assign(n.style, styles2);
      };
      try {
        for (const b of bindings.values()) {
          probe(b.node, { width: b.width + "px", height: b.height + "px", marginBlockStart: "0px", transform: "translate(-54%,-97.5%)", transition: "none" });
          probe(b.sprite, { transform: "none" });
          probe(b.label, { visibility: definitions.length > 6 ? "" : "visible", maxWidth: b.width + "px" });
          probe(b.flight?.node, { transform: "none" });
        }
        const footprints = new Map([...bindings].map(([id, b]) => [id, footprint(b)]));
        const flightFootprints = new Map([...bindings].map(([id, b]) => {
          const f = footprint(b, b.flight?.node);
          const x = (f.right - f.left) * 0.06, y = (f.bottom - f.top) * 0.06, side = Math.max(-f.left, f.right) + x;
          return [id, { left: -side, right: side, top: f.top - y, bottom: f.bottom + y }];
        }));
        const all = [...flightFootprints.values()];
        return { ...geometry, footprints, flightFootprints, controls: geometry.obstacles, envelope: {
          left: Math.min(-22, ...all.map((q) => q.left)),
          top: Math.min(-51, ...all.map((q) => q.top)),
          right: Math.max(22, ...all.map((q) => q.right)),
          bottom: Math.max(20, ...all.map((q) => q.bottom))
        } };
      } finally {
        for (const [n, value] of saved) value === null ? n.removeAttribute("style") : n.setAttribute("style", value);
      }
    };
    const hadTrail = !!trailRuntime && [...model.actors.values()].some((a) => a.route);
    if (trailRuntime && (resized || populationChanged || changedBindings || !trailMeasurement || revalidateSharedOcclusion || shared && (p.left !== trailMeasurement.plane.left || p.top !== trailMeasurement.plane.top))) trailMeasurement = measureTrail();
    const measurement = trailRuntime ? trailMeasurement : null;
    if (trailRuntime) {
      model.reconcile(roster.filter((d) => fixedFlight.has(d.id)), []);
      trailRuntime.sync({ generation: key, measurement, predator });
    }
    const nativeTrailHits = (plan, { requireNative = false, lifts = null, heldIds = null } = {}) => {
      const doc = root.ownerDocument, hitApi = typeof doc.elementFromPoint === "function";
      if (requireNative) {
        if (!hitApi || doc.hidden || doc.body.hasAttribute("data-game-view-blocked") || doc.querySelector("dialog:modal") || stage2.closest("[inert]")) return false;
      } else if (!active || !hitApi) return true;
      const saved = /* @__PURE__ */ new Map();
      try {
        for (const [id, n] of plan) {
          const b = bindings.get(id);
          if (!b) return false;
          saved.set(b.node, b.node.getAttribute("style"));
          Object.assign(b.node.style, {
            width: b.width + "px",
            height: b.height + "px",
            left: n.p[0] * 100 + "%",
            top: n.p[1] * 100 + "%",
            marginBlockStart: "0px",
            transform: "translate(-54%,-97.5%)" + (lifts ? " translateY(" + -(lifts.get(id) || 0) * p.height + "px)" : ""),
            zIndex: String(Math.round(n.p[1] * 1e3)),
            transition: "none"
          });
        }
        for (const [id] of plan) {
          const { node } = bindings.get(id), r2 = rect(node);
          const hit = root.ownerDocument.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2);
          if (r2.width < 43.99 || r2.height < 43.99 || !hit || !node.contains(hit)) return false;
          if (heldIds?.has(id)) {
            const c = geometry.clip;
            if (r2.left < c.left || r2.right > c.right || r2.top < c.top || r2.bottom > c.bottom) return false;
            const sprite = bindings.get(id)?.sprite;
            if (sprite) {
              const q = rect(sprite);
              if (q.left < c.left || q.right > c.right || q.top < c.top || q.bottom > c.bottom) return false;
            }
          }
        }
        return true;
      } finally {
        for (const [node, style] of saved) style === null ? node.removeAttribute("style") : node.setAttribute("style", style);
      }
    };
    const addTrailContacts = (plan) => {
      const existing = new Set(layoutNodes.map((n) => n.id));
      for (const n of plan.values()) if (!existing.has(n.id)) {
        trailPads.push(n);
        layoutNodes.push(n);
        existing.add(n.id);
      }
    };
    const findResponsiveBands = (measured) => denseResponsive && measurement ? wideCrop ? landscapeTrailStandingSeats(terrain.number, {
      ...measured,
      ...measurement,
      knownSeats: layoutNodes,
      surface: terrain.surface,
      safePoint: (q) => safePoint(q, actorWidth, actorWidth * 1e3 / 850)
    }) : surveyedBandTrailSeats(terrain.number, {
      ...measured,
      ...measurement,
      knownSeats: layoutNodes,
      safePoint: (q) => safePoint(q, actorWidth, actorWidth * 1e3 / 850)
    }) : null;
    if (masked && sharedRoom) standingOnly = false;
    const pointFits = (a, q, h) => {
      const b = bindings.get(a.id);
      if (!b) return false;
      if (!masked || !sharedRoom || a.state !== "fly") return safePoint(q, b.width, b.height, h * p.height, a.state === "fly");
      const f = measurement?.flightFootprints.get(a.id);
      if (!f || !inside(q, terrain.surface)) return false;
      const x = p.left + q[0] * p.width, y = p.top + (q[1] - h) * p.height, c = geometry.clip;
      const box = { left: x + f.left, top: y + f.top, right: x + f.right, bottom: y + f.bottom };
      return box.left >= c.left + 2 && box.right <= c.right - 2 && box.top >= c.top + 2 && box.bottom <= c.bottom - 2 && !geometry.obstacles.some((o) => overlap(box, o));
    };
    const routeFits = (a) => !a.route || routeSamples(a).every((f) => pointFits(a, f.p, f.height));
    if (sharedRoom) {
      if (!fixedFlight.size && geometry.obstacles.length) return abandonShared("chrome");
      if (!fixedFlight.size && (!masked && [...sharedGates, ...sharedParking].some((n) => !safePoint(n.p, actorWidth, actorWidth * 1e3 / 850)) || masked && sharedGates.some((n) => !safePoint(n.p, actorWidth, actorWidth * 1e3 / 850))))
        return abandonShared("seat");
      for (const n of [...sharedGates, ...sharedParking]) {
        if (!trailPads.some((x) => x.id === n.id)) trailPads.push(n);
        if (!layoutNodes.some((x) => x.id === n.id)) layoutNodes.push(n);
      }
    }
    let planned = null, coldSharedAdmission = null, reboundShared = false;
    if (sharedAdmission && roomOwner && (revalidateSharedOcclusion || roomOwner !== sharedAdmission.owner || resized || changedBindings || populationChanged)) {
      const current = [...model.actors.values()], plan = /* @__PURE__ */ new Map(), lifts = /* @__PURE__ */ new Map();
      const allowed = new Map([...sharedGates, ...sharedParking, ...masked ? sharedAdmission.maskedPoints?.values() ?? [] : []].map((n) => [n.id, n.p]));
      const prior = sharedAdmission;
      const valid2 = sharedRoom && prior.signature === JSON.stringify([p.width, p.height, localRect(geometry.clip)]) && current.length === prior.seats.size && current.length === definitions.length && current.every((a) => {
        if (!ids.has(a.id) || !prior.seats.has(a.id)) return false;
        const lead = a.id === prior.lead;
        if (!lead && (a.route || a.node !== prior.seats.get(a.id))) return false;
        if (lead && !sharedGates.some((n) => n.id === a.node)) return false;
        if (a.route) {
          const destination = sharedGates.find((n) => n.id === a.route.target);
          if (!destination || a.state !== "fly" || a.route.target === a.node || model.reservations.get(destination.id) !== a.id || !samePoint(a.route.from, allowed.get(a.node)) || !samePoint(a.route.to, destination.p) || !routeFits(a) || !trailRuntime.recoveryFits(a, destination, model.actors)) return false;
        } else if (!samePoint(a.p, allowed.get(a.node))) return false;
        const b = bindings.get(a.id);
        if (!b || !pointFits(a, a.p, a.height)) return false;
        plan.set(a.id, { id: a.node, p: a.p });
        lifts.set(a.id, a.height);
        return true;
      });
      if (!valid2 || !nativeTrailHits(plan, { requireNative: true, lifts })) {
        roomOwner.dataset.gardenSharedStatus = "retained-invalid";
        return false;
      }
      reboundShared = true;
    }
    if (trailRuntime && roster.some((d) => !fixedFlight.has(d.id))) {
      const peers = new Map([...model.actors].filter(([id]) => ids.has(id))), byId = new Map(roster.map((d) => [d.id, d]));
      const retained = new Map([...peers].map(([id, a]) => [id, { id: a.node, p: a.p }]));
      const input = { actors: roster, seats: [...footholds, ...trailPads], retained, preferred: nativePreferred, accept: nativeTrailHits, maxTries: 3500, canPlace(d, n, partial) {
        const placed = new Map(peers);
        for (const [id, s2] of partial) if (!placed.has(id)) placed.set(id, { ...byId.get(id), p: s2.p, route: null });
        return trailRuntime.canPlace(d, n, placed);
      } };
      if (peers.size) {
        planned = assignTrailSeats(input);
      } else if (masked && sharedRoom) {
        const lead = roster.find((d) => d.initialFlight && d.movable);
        const preferred = /* @__PURE__ */ new Map(), parking = [], known = /* @__PURE__ */ new Set();
        const add = (point) => {
          const k = point.join(":");
          if (known.has(k) || !safePoint(point, actorWidth, actorWidth * 1e3 / 850)) return;
          known.add(k);
          parking.push({ id: "masked-park:" + k, p: point });
        };
        for (const x of [170, 215.2, 260.4, 305.6, 350.8]) {
          for (const y of [58, 65, 72, 79]) add(sharedAt([x, y]));
        }
        for (const x of [145, 194, 243, 292, 341]) {
          for (const y of [124, 132]) add(sharedAt([x, y]));
        }
        if (!lead) return abandonShared("seat");
        const gateProbe = createGardenActors(key, elapsed);
        gateProbe.reconcile([{ ...lead, canFly: true }], [sharedGates[0]]);
        const gateRuntime = createGardenTrailRuntime(stage2.dataset.gardenId, gateProbe, terrain);
        gateRuntime.sync({ generation: key, measurement });
        const [source, target] = sharedGates;
        const predicted = gateProbe.previewPath(lead.id, target, [source.p, target.p], "fly", { width: p.width, planeHeight: p.height, height: terrain.height });
        if (!predicted || !routeFits(predicted) || !gateRuntime.recoveryFits(predicted, target, /* @__PURE__ */ new Map())) return abandonShared("route");
        const clearance = /* @__PURE__ */ new Map();
        const canKeepRunway = (a, n) => {
          if (a === lead) return true;
          const k = JSON.stringify([a.id, n.id]);
          if (!clearance.has(k)) {
            const peer = { ...a, p: n.p, route: null };
            clearance.set(k, gateRuntime.recoveryFits(predicted, target, /* @__PURE__ */ new Map([[a.id, peer]])));
          }
          return clearance.get(k);
        };
        const trialFor = (plan) => {
          const probe = createGardenActors(key, elapsed);
          const probeRoster = roster.map((d) => d === lead ? { ...d, canFly: true } : d);
          probe.reconcile(probeRoster, [...plan.values()], (a, n) => plan.get(a.id) === n);
          if (probe.actors.size !== roster.length) return false;
          const trial = createGardenTrailRuntime(stage2.dataset.gardenId, probe, terrain);
          trial.sync({ generation: key, measurement });
          return !!trial.sharedPaneFlight(sharedGates, { paintable: routeFits });
        };
        let swarmCanFly = false, completeMaskedTrials = 0;
        const acceptMaskedPlan = (plan) => {
          if (completeMaskedTrials >= 5) return false;
          completeMaskedTrials++;
          if (!trialFor(plan)) return false;
          swarmCanFly = true;
          return nativeTrailHits(plan, { requireNative: true });
        };
        const widthOf = (d) => {
          const q = measurement?.footprints.get(d.id);
          return q ? q.right - q.left : Infinity;
        };
        const peersInOrder = roster.filter((d) => d !== lead).sort((a, b) => widthOf(a) - widthOf(b) || a.id.localeCompare(b.id));
        for (const [upper, lower] of [[53.5, 125], [55.5, 128], [53.5, 129], [53, 130]]) {
          const contacts = [
            ...[170, 215.2, 260.4, 305.6, 350.8].map((x) => [x, upper]),
            ...[170, 224, 278, 332].map((x) => [x, lower])
          ].map((point) => {
            const q = sharedAt(point);
            return { id: "masked-park:" + q.join(":"), p: q };
          });
          for (const peers2 of [peersInOrder, [...peersInOrder.slice(0, 7), peersInOrder[8], peersInOrder[7]]]) {
            const plan = new Map([[lead.id, source], ...peers2.map((actor, index) => [actor.id, contacts[index]])]);
            if (roster.every((d) => canKeepRunway(d, plan.get(d.id)) && input.canPlace(d, plan.get(d.id), plan)) && acceptMaskedPlan(plan)) {
              planned = plan;
              break;
            }
          }
          if (planned) break;
        }
        if (!planned) planned = planMaskedPaneSeats({
          actors: roster,
          lead,
          gate: sharedGates[0],
          parking,
          preferred,
          canPlace: (a, n, peers2) => canKeepRunway(a, n) && input.canPlace(a, n, peers2),
          standingPairFits: trailRuntime.standingPairFits,
          standingClass: (a) => measurement?.footprints.get(a.id),
          admit: acceptMaskedPlan
        });
        if (!planned) return abandonShared(swarmCanFly ? "hit" : "seat");
        addTrailContacts(planned);
        coldSharedAdmission = {
          owner: roomOwner,
          lead: lead.id,
          seats: new Map([...planned].map(([id, n]) => [id, n.id])),
          maskedPoints: new Map(planned),
          signature: JSON.stringify([p.width, p.height, localRect(geometry.clip)])
        };
      } else if (sharedRoom) {
        const lead = roster.find((d) => d.initialFlight && d.movable) ?? roster.find((d) => d.movable);
        const plan = /* @__PURE__ */ new Map([[lead?.id, sharedGates[0]]]);
        let parking = 0;
        for (const d of roster) if (d !== lead) plan.set(d.id, sharedParking[parking++]);
        if (!lead || !roster.every((d) => input.canPlace(d, plan.get(d.id), plan))) return abandonShared("seat");
        if (!nativeTrailHits(plan, { requireNative: true })) return abandonShared("hit");
        const probe = createGardenActors(key, elapsed);
        const probeRoster = roster.map((d) => d === lead ? { ...d, canFly: true } : d);
        probe.reconcile(probeRoster, [...plan.values()], (a, n) => plan.get(a.id) === n);
        const trial = createGardenTrailRuntime(stage2.dataset.gardenId, probe, terrain);
        trial.sync({ generation: key, measurement });
        if (probe.actors.size !== roster.length || !trial.sharedPaneFlight(sharedGates, { paintable: routeFits }))
          return abandonShared("route");
        coldSharedAdmission = {
          owner: roomOwner,
          lead: lead.id,
          seats: new Map([...plan].map(([id, n]) => [id, n.id])),
          signature: JSON.stringify([p.width, p.height, localRect(geometry.clip)])
        };
        planned = plan;
      } else {
        const measured = { ...input, standingPairFits: trailRuntime.standingPairFits, standingClass: (a) => measurement?.footprints.get(a.id) };
        if (roster.length >= 7 && measurement) {
          planned = findResponsiveBands(measured);
          if (!planned) planned = pitchTrailStandingSeats({
            ...measured,
            ...measurement,
            knownSeats: input.seats,
            surface: terrain.surface,
            baseWidth: actorWidth,
            baseHeight: actorWidth * 1e3 / 850,
            safePoint: (q) => safePoint(q, actorWidth, actorWidth * 1e3 / 850)
          });
          if (!planned && roster.length === 10 && (terrain.number === 8 || terrain.number === 10))
            planned = contourTrailStandingSeats({
              ...measured,
              ...measurement,
              knownSeats: input.seats,
              surface: terrain.surface,
              safePoint: (q) => safePoint(q, actorWidth, actorWidth * 1e3 / 850)
            });
          if (planned) addTrailContacts(planned);
        }
        if (!planned && pairedVariant && !model.actors.size) {
          const gates = input.seats.filter((n) => n.id === "A" || n.id === "B");
          if (roster.length === 2 && roster.every((d) => d.movable) && gates.length === 2 && new Set(gates.map((n) => n.id)).size === 2)
            planned = assignTrailSeats({ ...input, seats: gates, accept(plan) {
              return roster.every((d) => plan.has(d.id) && input.canPlace(d, plan.get(d.id), plan)) && nativeTrailHits(plan, { requireNative: true });
            } });
          if (!planned) return retryCanonical();
        }
        if (!planned) planned = packTrailStandingSeats(measured);
        if (planned && terrain.number === 34 && roster.length === 10 && !wideCrop && !predator && !settle) {
          const findPocket = (seats, onlyId) => {
            const probe = createGardenActors(key, elapsed);
            probe.reconcile(
              onlyId ? roster.map((d) => d.id === onlyId ? d : { ...d, movable: false }) : roster,
              [...seats.values()],
              (a, n) => seats.get(a.id) === n
            );
            if (probe.actors.size !== 10) return false;
            const run = createGardenTrailRuntime(stage2.dataset.gardenId, probe, terrain);
            run.sync({ generation: key, measurement });
            return !!run.localHop([], { minDistance: 7.99, maxDistance: 36.01, pocket: true, paintable: routeFits });
          };
          planned = preferColdPocketPlan(planned, roster, [...footholds, ...trailPads], {
            canPlace: input.canPlace,
            hasPocket: findPocket,
            nativeHits: (s2) => nativeTrailHits(s2, { requireNative: true })
          });
        }
      }
      if (!planned) return reject("trail-blocked-placement");
    }
    model.reconcile(roster, trailRuntime ? [...footholds, ...trailPads] : footholds, (d, n, actors) => {
      const b = bindings.get(d.id);
      if (trailRuntime && !fixedFlight.has(d.id) && planned?.get(d.id) !== n) return false;
      return [...actors.values()].every((other) => !other.route || routeSamples(other).every((f) => separated(n.p, [f.p[0], f.p[1] - f.height], b.width, b.height)));
    });
    if (trailRuntime && model.actors.size !== roster.length) return reject("trail-blocked-placement");
    const trailStandingReflow = ({ requireNative = false } = {}) => {
      if (!requireNative && planned && fixedFlight.size === 0) return true;
      const actors = [...model.actors.values()], preferred = new Map(actors.map((a) => [a.id, { id: a.node, p: a.p }]));
      const candidate = new Map(roster.map((d) => [d.id, d]));
      const input = { actors, seats: layoutNodes, preferred, accept: (plan2) => nativeTrailHits(plan2, { requireNative }), canPlace(a, n, partial) {
        if (requireNative && !safePoint(n.p, actorWidth, actorWidth * 1e3 / 850)) return false;
        const occupied = new Map([...partial].map(([id, s2]) => [id, { ...candidate.get(id), p: s2.p, route: null }]));
        return trailRuntime.canPlace(a, n, occupied);
      } };
      if (!requireNative && denseResponsive && new Set([...preferred.values()].map((n) => n.id)).size === actors.length && actors.every((a) => {
        const n = preferred.get(a.id);
        return safePoint(n.p, actorWidth, actorWidth * 1e3 / 850) && input.canPlace(a, n, preferred);
      }) && nativeTrailHits(preferred)) return true;
      const responsive = denseResponsive ? findResponsiveBands({ ...input, standingPairFits: trailRuntime.standingPairFits }) : null;
      const plan = responsive || packTrailStandingSeats(input);
      if (!plan || !model.placeStanding(plan)) return false;
      if (responsive) addTrailContacts(plan);
      return true;
    };
    const reflowed = reboundShared || !resized || (trailRuntime ? hadTrail ? [...model.actors.values()].every(routeFits) : trailStandingReflow() : model.reflow(layoutNodes, (a, n) => {
      const b = bindings.get(a.id);
      if (!safePoint(n.p, b.width, b.height)) return false;
      return [...model.actors.values()].every((other) => other.id === a.id || !other.route || !routeFits(other) || routeSamples(other).every((f) => separated(n.p, [f.p[0], f.p[1] - f.height], b.width, b.height)));
    }, routeFits));
    const environment = { safe: safeRoute, height: terrain.height, width: p.width };
    const heldIdleFits = (a) => {
      const held = axisIdleHold;
      if (!held || held.signature !== signature || held.stage !== stage2 || held.world !== key || a.route || a.phase !== "ground" || a.height !== 0 || !wideCrop || predator || settle) return false;
      const seat = held.seats.get(a.id);
      return !!seat && seat.node === bindings.get(a.id)?.node && seat.site === a.node && seat.p === a.p;
    };
    const gatheringStrict = !trailRuntime && fullTouchClearance() && ["komorebi", "mizukagami"].includes(geometry.gardenId);
    const gatheringSeparated = () => {
      if (!gatheringStrict) return true;
      const actors = [...model.actors.values()];
      return actors.every((a, i) => actors.slice(i + 1).every((b) => separated(
        [a.p[0], a.p[1] - a.height],
        [b.p[0], b.p[1] - b.height],
        layoutWidth,
        layoutWidth * 1e3 / 850
      )));
    };
    const fitsNow = () => model.actors.size === roster.length && [...model.actors.values()].every((a) => heldIdleFits(a) || pointFits(a, a.p, a.height)) && gatheringSeparated();
    const stand = () => {
      const used = /* @__PURE__ */ new Set(), plan = /* @__PURE__ */ new Map();
      for (const a of model.actors.values()) {
        const remaining = footholds.filter((n2) => !used.has(n2.id));
        const n = remaining.find((n2) => n2.id === a.node) || remaining.sort((x, y) => Math.hypot(x.p[0] - a.p[0], x.p[1] - a.p[1]) - Math.hypot(y.p[0] - a.p[0], y.p[1] - a.p[1]))[0];
        if (!n) return false;
        used.add(n.id);
        plan.set(a.id, n);
      }
      if (!model.placeStanding(plan)) return false;
      model.reconcile(roster, footholds);
      return fitsNow();
    };
    let routesFit = reflowed;
    if (!trailRuntime && reflowed) {
      for (const a of model.actors.values()) if (a.route && (resized || populationChanged)) {
        const destination = footholds.find((n) => n.id === a.route.target);
        if (!destination || !safeRoute(a, destination, a.state, model.actors)) {
          const alternatives = [...footholds].sort((x, y) => x.id === a.node ? -1 : y.id === a.node ? 1 : Math.hypot(x.p[0] - a.p[0], x.p[1] - a.p[1]) - Math.hypot(y.p[0] - a.p[0], y.p[1] - a.p[1]));
          if (!alternatives.some((n) => model.reroute(a, n, environment))) routesFit = false;
        }
      }
    }
    if (trailRuntime) {
      const pairedFlight = roster.length === 2 && !!bay && (pairedVariant || [12, 28].includes(terrain.number));
      const state = trailRuntime.sync({ generation: key, measurement, predator: predator || settle, ...pairedFlight ? { paintable: routeFits } : {} });
      const recoveryIds = new Set(state.disposition.map((x) => x.id));
      if (settle || hadTrail && resized && !routesFit) {
        for (const a of model.actors.values()) if (a.route && (settle || !routeFits(a))) recoveryIds.add(a.id);
      }
      const tryTrail7AxisContinuation = () => {
        if (terrain.number !== 7 || roster.length !== 8 || populationChanged || !resized || paintedWideCrop !== false || !wideCrop || predator || settle || state.active || recoveryIds.size !== 1) return false;
        const actors = [...model.actors.values()], moving = actors.filter((a) => a.route), mover = moving[0];
        if (moving.length !== 1 || !recoveryIds.has(mover.id) || routeFits(mover)) return false;
        const actorSafe = (a) => {
          const b = bindings.get(a.id);
          return !!b && safePoint(a.p, b.width, b.height, a.height * p.height, a.state === "fly");
        };
        const centerOutside = (a) => {
          const b = bindings.get(a.id);
          if (!b) return false;
          const r2 = body(a.p, b.width, b.height, a.height * p.height), c = geometry.clip, x = (r2.left + r2.right) / 2, y = (r2.top + r2.bottom) / 2;
          return Number.isFinite(x + y) && (x < c.left || x >= c.right || y < c.top || y >= c.bottom);
        };
        if (centerOutside(mover)) return false;
        const members = actors.filter((a) => a !== mover && !actorSafe(a)), bad = [], heldIds = /* @__PURE__ */ new Set();
        for (const a of members) {
          const b = bindings.get(a.id);
          if (!b || !inside(a.p, terrain.surface)) return false;
          const r2 = body(a.p, b.width, b.height), c = geometry.clip;
          const policy = trail7IdleDisposition({
            ground: !a.route && a.phase === "ground" && a.height === 0,
            nominal: false,
            centerOutside: centerOutside(a),
            controlContained: b.width >= 43.99 && b.height >= 43.99 && r2.left >= c.left && r2.right <= c.right && r2.top >= c.top && r2.bottom <= c.bottom,
            nativeHit: true
            // provisional; accept() requires an actual current native hit
          });
          if (policy === "deny") return false;
          if (policy === "rehome") bad.push(a);
          else heldIds.add(a.id);
        }
        if (!bad.length) return false;
        const affected = new Set(bad.map((a) => a.id)), seats = layoutNodes.filter((n) => n.id !== "bay" && !model.reservations.has(n.id));
        const landings = seats.filter((n) => !actors.some((a) => a.node === n.id)).sort((a, b) => Math.hypot(a.p[0] - mover.p[0], a.p[1] - mover.p[1]) - Math.hypot(b.p[0] - mover.p[0], b.p[1] - mover.p[1]));
        for (const n of landings.slice(0, 12)) {
          const pending = model.previewAxisRecovery(mover, n);
          if (!pending || !routeFits(pending) || !trailRuntime.recoveryFits(pending, n, /* @__PURE__ */ new Map())) continue;
          const retained = new Map(actors.filter((a) => !affected.has(a.id)).map((a) => [a.id, { id: a.node, p: a.p }]));
          const peers = (partial) => new Map([...partial].map(([id, s2]) => {
            const a = model.actors.get(id);
            return [id, id === mover.id ? pending : affected.has(id) ? { ...a, p: s2.p, node: s2.id } : a];
          }));
          const plan = assignTrailSeats({
            actors,
            seats: seats.filter((s2) => s2.id !== n.id),
            retained,
            maxTries: 320,
            maxProbes: 3,
            canPlace(a, s2, partial) {
              const b = bindings.get(a.id);
              return !!b && safePoint(s2.p, b.width, b.height) && trailRuntime.canPlace(a, s2, peers(partial));
            },
            accept(candidate) {
              return trailRuntime.recoveryFits(pending, n, peers(candidate)) && nativeTrailHits(candidate, { requireNative: true, lifts: /* @__PURE__ */ new Map([[mover.id, mover.height]]), heldIds });
            }
          });
          if (!plan) continue;
          const changed = new Map([...plan].filter(([id]) => affected.has(id)));
          if (model.commitAxisRecovery(mover.id, n, changed, (projected) => {
            const replacement = projected.get(mover.id);
            return [...projected.values()].every((a) => heldIds.has(a.id) || actorSafe(a)) && routeFits(replacement) && trailRuntime.recoveryFits(replacement, n, projected);
          })) {
            axisIdleHold = { signature, stage: stage2, world: key, seats: new Map([...heldIds].map((id) => {
              const a = model.actors.get(id);
              return [id, { node: bindings.get(id).node, site: a.node, p: a.p }];
            })) };
            return true;
          }
        }
        return false;
      };
      if (recoveryIds.size && tryTrail7AxisContinuation()) {
        routesFit = true;
        standingOnly = false;
        nextTrail = Math.max(nextTrail, elapsed + 1600);
      } else if (recoveryIds.size) {
        const blocked = trailRuntime.recover([...recoveryIds], { reduced: settle });
        routesFit = [...model.actors.values()].every(routeFits);
        if (blocked.length || !routesFit || !fitsNow()) {
          const fallback = clippedDenseCoverRecovery({
            changedAxis: denseResponsive && resized && paintedWideCrop !== null && paintedWideCrop !== wideCrop && !predator,
            actors: [...model.actors.values()],
            routeFits,
            currentFits(a) {
              const b = bindings.get(a.id);
              return !!b && safePoint(a.p, b.width, b.height, a.height * p.height, a.state === "fly");
            },
            replace: () => trailStandingReflow({ requireNative: true })
          });
          const trail7Fallback = !fallback && clippedTrail7CoverRecovery({
            gardenNumber: terrain.number,
            changedAxis: resized && paintedWideCrop === false && wideCrop && !predator && !settle && !populationChanged,
            actors: [...model.actors.values()],
            routeFits,
            currentCenterVisible(a) {
              const b = bindings.get(a.id), c = geometry.clip;
              if (!b) return true;
              const r2 = body(a.p, b.width, b.height, a.height * p.height);
              const x = (r2.left + r2.right) / 2, y = (r2.top + r2.bottom) / 2;
              if (!Number.isFinite(x + y)) return true;
              return x >= c.left && x < c.right && y >= c.top && y < c.bottom;
            },
            replace: () => trailStandingReflow({ requireNative: true })
          });
          if (!fallback && !trail7Fallback) {
            stage2.dataset.actorMotion = "trail-needs-recovery";
            return false;
          }
          routesFit = true;
          if (wideCrop) standingOnly = true;
          nextTrail = Math.min(nextTrail, elapsed + 1600);
        }
      } else if (!reflowed || !fitsNow()) return reject("trail-blocked-geometry");
      if (standingOnly && geometry.clip.bottom - geometry.clip.top > geometry.clip.right - geometry.clip.left && trailRuntime.standingFits()) standingOnly = false;
    }
    const recovered = !trailRuntime && (standingOnly && resized || !routesFit || !fitsNow());
    if (recovered && !stand()) return reject("geometry-blocked");
    if (settle && !geometryOnly && !trailRuntime) model.settle();
    if (!geometryOnly) {
      if (active && !recovered && !standingOnly) {
        if (trailRuntime) {
          model.advance(elapsed, layoutNodes, { ...environment, safe: () => false });
          const pairedFlight = roster.length === 2 && !!bay && (pairedVariant || [12, 28].includes(terrain.number));
          const lane = trailRuntime.sync({ generation: key, measurement, predator, ...pairedFlight ? { paintable: routeFits } : {} }).active;
          const authoredShared = sharedRoom && [...model.actors.values()].some((a) => sharedGates.some((g) => g.id === a.node));
          if (authoredShared) {
            if (elapsed >= nextTrail) {
              const started = !lane && trailRuntime.sharedPaneFlight(sharedGates, { paintable: routeFits });
              trailRetry = false;
              nextTrail = elapsed + (started ? 9e3 : 240);
            }
          } else if (pairedFlight && lane?.phase === "ready" && elapsed < nextTrail) {
            const admitted = trailRuntime.run();
            if (admitted) {
              trailRetry = false;
              nextTrail = elapsed + 9e3;
            }
          } else if (elapsed >= nextTrail) {
            let started = roster.length === 1 ? trailRuntime.singletonInterior({ paintable: routeFits, resumeOnly: true }) : null;
            if (!started && terrain.number === 8 && roster.length === 1) started = trailRuntime.singletonFlight(layoutNodes, { paintable: routeFits, keepVisitorSeat: true });
            let requestOrder = model.actors.values();
            if (!started && !lane && pairedFlight) {
              const pair = [...model.actors.values()];
              if (pair.length === 2 && new Set(pair.map((a) => a.node)).size === 2 && pair.every((a) => (a.node === "A" || a.node === "B") && a.movable && !a.route && a.phase === "ground" && a.height === 0)) {
                const ready = pair.filter((a) => a.canFly && model.time >= a.cooldown);
                if (ready.length) requestOrder = ready;
                else if (pair.some((a) => !a.canFly && bindings.get(a.id)?.flight && model.time < a.initialFlightDeadline))
                  requestOrder = [];
              }
            }
            if (!started) {
              for (const a of requestOrder) if (!a.route && a.movable && (a.node === "A" || a.node === "B")) {
                if (a.initialFlight && !a.canFly && model.time < a.initialFlightDeadline) continue;
                const pairedBay = pairedFlight && [...model.actors.values()].some((b) => b.id !== a.id && b.node === (a.node === "A" ? "B" : "A") && !b.route);
                if (pairedBay && a.canFly && model.time >= a.cooldown) trailRuntime.request(a.id, "fly");
                else if (!pairedBay || !a.canFly) {
                  if (a.canFly && (!trailRetry || roster.length === 1)) trailRuntime.request(a.id, "fly");
                  else trailRuntime.request(a.id, "walk");
                }
                break;
              }
            }
            if (!started) started = trailRuntime.run(terrain.number === 10 && roster.length === 1 ? { paintable: routeFits } : void 0);
            if (!started && roster.length === 1) started = trailRuntime.singletonFlight(layoutNodes, { paintable: routeFits });
            if (!started && roster.length === 1) started = trailRuntime.singletonInterior({ paintable: routeFits });
            if (!started && roster.length === 1) started = trailRuntime.localHop(layoutNodes, { singletonIngress: true });
            if (!started && (roster.length >= 7 || !bay && roster.length > 1)) started = trailRuntime.localHop(layoutNodes);
            if (!started && terrain.number === 34 && roster.length === 10) started = trailRuntime.localHop(
              [],
              { minDistance: 7.99, maxDistance: 36.01, pocket: true, paintable: routeFits }
            );
            trailRetry = !started && !trailRetry;
            nextTrail = elapsed + (started && !started.ingress && started.action !== "wait" ? 9e3 : 1600);
          }
        } else if (gatheringStrict && footholds.length === roster.length) {
          if (gatheringPocketLayout !== footholds) {
            gatheringPocketLayout = footholds;
            gatheringPockets = [];
            const width = layoutWidth, height = width * 1e3 / 850;
            for (const seat of footholds) {
              let count = 0;
              for (const [dx, dy] of [[0, -12], [0, 12], [12, 0], [-12, 0], [0, -18], [0, 18], [18, 0], [-18, 0], [12, 12], [-12, 12], [12, -12], [-12, -12]]) {
                const q = [seat.p[0] + dx / p.width, seat.p[1] + dy / p.height];
                if (!safePoint(q, width, height) || !footholds.every((n) => n === seat || separated(q, n.p, width, height))) continue;
                gatheringPockets.push({ id: "gathering-pocket:" + q.join(":"), p: q });
                if (++count === 2) break;
              }
            }
          }
          model.advance(elapsed, [...footholds, ...gatheringPockets], { ...environment, safe: (a, n, kind, actors) => (!n.id.startsWith("gathering-pocket:") || kind === "hop" && Math.hypot((a.p[0] - n.p[0]) * p.width, (a.p[1] - n.p[1]) * p.height) <= 28) && safeRoute(a, n, kind, actors) });
        } else model.advance(elapsed, footholds, environment);
      } else model.clearReactions();
    }
    if (!fitsNow()) {
      if (trailRuntime || !stand()) return reject("geometry-blocked");
    }
    for (const [id, a] of model.actors) {
      const b = bindings.get(id), lift = a.height * p.height;
      b.node.style.marginBlockStart = "0px";
      b.node.style.width = b.width + "px";
      b.node.style.height = b.height + "px";
      b.node.style.left = a.p[0] * 100 + "%";
      b.node.style.top = a.p[1] * 100 + "%";
      b.node.style.transform = `translate(-54%,-97.5%) translateY(${-lift}px)`;
      b.node.style.zIndex = String(Math.round(a.p[1] * 1e3));
      b.node.dataset.actorState = a.state;
      b.node.dataset.actorPhase = a.phase;
      b.node.dataset.actorNode = a.node;
      if (trailRuntime) {
        if (a.route) b.node.dataset.actorLanding = a.route.target;
        else b.node.removeAttribute("data-actor-landing");
      }
      b.shadow.style.left = a.p[0] * 100 + "%";
      b.shadow.style.top = a.p[1] * 100 + "%";
      b.shadow.style.width = b.width * 0.54 + "px";
      b.shadow.style.height = b.height * 0.07 + "px";
      b.shadow.style.transform = `translate(-50%,-50%) scale(${Math.max(0.65, 1 - lift / 400)})`;
      b.shadow.style.opacity = String(Math.max(0.25, 1 - lift / 150));
      if (b.sprite) {
        overrides.set(b.sprite, { pose: poseFor(a) });
        const t = a.route ? Math.max(0, Math.min(1, (model.time - a.since) / a.route.duration)) : 0;
        const flying = a.state === "fly", tilt = flying ? t < 0.12 ? -10 * Math.sin(t / 0.12 * Math.PI) : t > 0.7 ? 10 * Math.sin((t - 0.7) / 0.3 * Math.PI) : -7 : 0;
        const crouch = flying && t < 0.12 ? 3 * Math.sin(t / 0.12 * Math.PI) : 0;
        b.sprite.style.transformOrigin = "54% 97.5%";
        b.sprite.style.transform = `translateY(${crouch}px) rotate(${tilt}deg)`;
      }
      b.flight?.paint(a, model.time);
      if (b.label) {
        b.label.style.visibility = a.state === "fly" ? "hidden" : "";
        b.label.style.maxWidth = b.width + "px";
      }
    }
    if (coldSharedAdmission) sharedAdmission = coldSharedAdmission;
    if ((coldSharedAdmission || reboundShared) && sharedAdmission) {
      sharedAdmission.owner = roomOwner;
      roomOwner.dataset.gardenSharedStatus = "admitted";
      if (sharedAdmission.stage && sharedAdmission.stage !== stage2) sharedStageLeases.delete(sharedAdmission.stage);
      sharedAdmission.stage = stage2;
      sharedStageLeases.add(stage2);
    }
    geometryKey = signature;
    rosterKey = nextRosterKey;
    paintedWideCrop = wideCrop;
    stage2.dataset.actorMotion = trailRuntime ? standingOnly ? "trail-standing" : active ? "trail-active" : "trail-held" : active ? "active" : "held";
    return active && !standingOnly;
  } };
}

// garden-bird-motion.js
import { createPoseClock, poseGeometry, presentationSeed as presentationSeed4 } from "../../src/bird-poses.js?v=7690c4d4db2e";
var escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
var sequence = Object.freeze(["left", "tilt", "preen", "right", "back", "peck", "rest"]);
var reset3 = "display:block;margin:0;padding:0;border:0;border-radius:0;background:none;transform:none;top:auto;left:auto;right:auto;bottom:auto;height:auto;max-width:none;box-shadow:none;font-size:0;line-height:0;";
function gardenBirdPose(id, elapsed = 0) {
  const seed = presentationSeed4(id), hold = 3e3 + seed % 3001;
  const time2 = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  return sequence[(Math.floor(time2 / hold) + (seed >>> 8)) % sequence.length];
}
function styles(geometry) {
  const { window: frame, atlasImage: image2, clip } = geometry;
  return {
    frame: `${reset3}position:absolute;overflow:hidden;left:${frame.left * 100}%;top:${frame.top * 100}%;width:${frame.width * 100}%;height:${frame.height * 100}%;${clip ? `clip-path:polygon(${clip.map((point) => `${point[0]}% ${point[1]}%`).join(",")});` : ""}`,
    image: `${reset3}position:absolute;max-width:none;height:auto;object-fit:fill;transform:none;animation:none;transition:none;left:${image2.left * 100}%;top:${image2.top * 100}%;width:${image2.width * 100}%;`
  };
}
function renderGardenBirdSprite(color, id, { base = "/buncho-ureshi/", pose = gardenBirdPose(id), stage: stage2 = "adult" } = {}) {
  const geometry = poseGeometry(color, stage2, pose), style = styles(geometry);
  return `<span class="garden-bird-sprite" data-garden-bird-id="${escape(id)}" data-color="${geometry.color}" data-pose="${geometry.pose}" data-foot-x="${geometry.footX}" data-foot-y="${geometry.footY}" aria-hidden="true" style="${reset3}position:relative;width:var(--garden-bird-width,100%);aspect-ratio:850 / 1000;overflow:visible;pointer-events:none;animation:none;transition:none"><span class="garden-bird-pose-window" style="${style.frame}"><img src="${escape(base + "game-art/" + geometry.asset + "." + geometry.extension)}" alt="" width="${geometry.width}" height="${geometry.height}" draggable="false" decoding="sync" style="${style.image}"></span></span>`;
}
function refresh(root, elapsed, overrides = /* @__PURE__ */ new Map()) {
  for (const sprite of root.querySelectorAll(".garden-bird-sprite[data-garden-bird-id]")) {
    if (sprite.closest(".finch-crow-scale-scene,.finch-raptor-scale-scene")) continue;
    const pose = overrides.get(sprite)?.pose ?? gardenBirdPose(sprite.dataset.gardenBirdId, elapsed);
    if (pose === sprite.dataset.pose) continue;
    const frame = sprite.querySelector(".garden-bird-pose-window"), image2 = frame?.querySelector("img");
    if (!frame || !image2) continue;
    const geometry = poseGeometry(sprite.dataset.color, "adult", pose), style = styles(geometry);
    frame.setAttribute("style", style.frame);
    if (frame.hasAttribute("data-terrain-flight-active")) frame.style.visibility = "hidden";
    image2.setAttribute("style", style.image);
    sprite.dataset.pose = geometry.pose;
    sprite.dataset.footX = geometry.footX;
    sprite.dataset.footY = geometry.footY;
  }
}
function mountGardenBirdMotion(root, { enabled = () => true, maxTravel = 20 } = {}) {
  const document = root.ownerDocument, window = document.defaultView;
  const motion = window?.matchMedia?.("(prefers-reduced-motion: reduce)");
  const clock = createPoseClock(() => window?.performance?.now?.() ?? Date.now());
  const terrain = createGardenTerrainMotion(root);
  const individual = createGardenActorMotion(root);
  const surveyedGarden = () => actorTerrainForStage(root.querySelector(".finch-garden-stage")) || terrainFor(root.querySelector(".finch-garden-stage")?.dataset.gardenId);
  const selector3 = ".finch-garden-image-plane > .finch-garden-friend, .finch-garden-image-plane > .finch-garden-household";
  const hover = /* @__PURE__ */ new Set(), pressed = /* @__PURE__ */ new Set(), owned = /* @__PURE__ */ new Map();
  let timer = null, raf = null, disposed = false, pair = null, actors = [], pairCycle = -1, invalid = true, semanticKey = null, observedStage = null, observedPlane = null, geometryRAF = null, geometryPending = false, keyboardFocus = true;
  const allowed = () => !document.hidden && !motion?.matches;
  const interacting = () => actors.some((b) => hover.has(b.node) || pressed.has(b.node) || keyboardFocus && b.node.contains(document.activeElement));
  const sheetOpen = () => !!document.querySelector(".game-bird-sheet[open]") || !!root.querySelector(".finch-garden details[open], details[open]");
  const clearSchedule = () => {
    if (timer !== null) window.clearInterval(timer);
    if (raf !== null) window.cancelAnimationFrame(raf);
    if (geometryRAF !== null) window.cancelAnimationFrame(geometryRAF);
    timer = raf = geometryRAF = null;
    geometryPending = false;
  };
  const restore = () => {
    for (const [node, values] of owned) for (const [name, value] of Object.entries(values)) {
      if (value) node.style.setProperty(name, value);
      else node.style.removeProperty(name);
    }
    owned.clear();
    pair = null;
    pairCycle = -1;
  };
  const box = (node) => {
    const r = node.getBoundingClientRect(), label = node.querySelector(":scope > .finch-friend-name, :scope > span:not(.garden-bird-sprite)");
    const l = label?.getBoundingClientRect();
    return { left: Math.min(r.left, l?.left ?? r.left), right: Math.max(r.right, l?.right ?? r.right), top: Math.min(r.top, l?.top ?? r.top), bottom: Math.max(r.bottom, l?.bottom ?? r.bottom) };
  };
  const rebuild = (nodes, cycle) => {
    restore();
    actors = nodes.map((node) => ({ node, id: node.querySelector(".garden-bird-sprite")?.dataset.gardenBirdId, kind: node.matches(".finch-garden-household") ? "household" : "friend", rect: box(node) }));
    const stage2 = root.querySelector(".finch-garden-stage"), slide = root.querySelector(".finch-garden-slide");
    if (stage2 !== observedStage) {
      observer?.disconnect();
      if (stage2) observer?.observe(stage2);
      observedStage = stage2;
    }
    const r = stage2?.getBoundingClientRect(), s = slide?.getBoundingClientRect();
    const clip = r && s && { left: Math.max(r.left, s.left), right: Math.min(r.right, s.right), top: Math.max(r.top, s.top), bottom: Math.min(r.bottom, s.bottom) };
    const obstacles = [...root.querySelectorAll(".finch-garden-visitor, .finch-garden-family, .finch-garden-selector, .finch-garden-dock")].map(box);
    pair = chooseGardenPair(actors, clip, { obstacles, cycle, maxTravel });
    pairCycle = cycle;
    invalid = false;
  };
  const schedule = (moving) => {
    if (disposed || document.hidden) {
      clearSchedule();
      return;
    }
    if (!allowed()) {
      if (timer !== null) window.clearInterval(timer);
      if (raf !== null) window.cancelAnimationFrame(raf);
      timer = raf = null;
      if (geometryPending) requestGeometry();
      return;
    }
    if (moving && window.requestAnimationFrame) {
      if (timer !== null) window.clearInterval(timer);
      timer = null;
      if (geometryRAF !== null) {
        window.cancelAnimationFrame(geometryRAF);
        geometryRAF = null;
      }
      if (raf === null) raf = window.requestAnimationFrame(() => {
        raf = null;
        geometryPending = false;
        tick();
      });
    } else {
      if (raf !== null) window.cancelAnimationFrame(raf);
      raf = null;
      if (timer === null) timer = window.setInterval(tick, 1e3);
      if (geometryPending) requestGeometry();
    }
  };
  const observeActorGeometry = (stage2) => {
    const plane = stage2?.querySelector(".finch-garden-image-plane") || null;
    if (stage2 === observedStage && plane === observedPlane) return;
    observer?.disconnect();
    observedStage = stage2;
    observedPlane = plane;
    if (stage2) observer?.observe(stage2);
    if (plane) observer?.observe(plane);
  };
  const requestGeometry = () => {
    invalid = true;
    if (disposed || document.hidden || !root.isConnected) return;
    if (!actorTerrainForStage(root.querySelector(".finch-garden-stage"))) return;
    geometryPending = true;
    if (raf !== null || geometryRAF !== null) return;
    const measure = () => {
      geometryRAF = null;
      geometryPending = false;
      if (!disposed && !document.hidden && root.isConnected && actorTerrainForStage(root.querySelector(".finch-garden-stage"))) tick(true);
    };
    if (window.requestAnimationFrame) geometryRAF = window.requestAnimationFrame(measure);
    else measure();
  };
  const tick = (geometryOnly = false) => {
    if (disposed) return;
    const nodes = [...root.querySelectorAll(selector3)];
    const garden = root.matches?.(".finch-garden") ? root : root.querySelector(".finch-garden");
    const nextKey = JSON.stringify([
      garden?.dataset.gardenWorld ?? "",
      root.querySelector(".finch-garden-stage")?.dataset.gardenId ?? "",
      nodes.map((node) => [node.matches(".finch-garden-household") ? "household" : "friend", node.querySelector(".garden-bird-sprite")?.dataset.gardenBirdId ?? ""]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
    ]);
    const sceneChanged = semanticKey !== null && semanticKey !== nextKey;
    semanticKey = nextKey;
    const changed = sceneChanged || nodes.length !== actors.length || nodes.some((n, i) => n !== actors[i]?.node);
    if (changed) {
      restore();
      for (const node of hover) if (!nodes.includes(node)) hover.delete(node);
      for (const node of pressed) if (!nodes.includes(node)) pressed.delete(node);
      actors = nodes.map((node) => ({ node }));
      invalid = true;
      if (sceneChanged && !actorTerrainForStage(root.querySelector(".finch-garden-stage"))) clock.reset();
    }
    const currentStage = root.querySelector(".finch-garden-stage");
    const individualGarden = actorTerrainForStage(currentStage);
    if (individualGarden) observeActorGeometry(currentStage);
    const surveyed = individualGarden || terrainFor(currentStage?.dataset.gardenId);
    const warning = surveyed && (currentStage.dataset.sceneState !== "ready" || document.body.hasAttribute("data-game-view-blocked") || root.querySelector("[data-crow-phase],.finch-crow-scale-scene,.finch-raptor-scale-scene"));
    const active = allowed() && root.isConnected && !!enabled() && !interacting() && !sheetOpen() && !warning;
    const elapsed = geometryOnly ? clock.elapsed : clock.advance(active);
    if (individualGarden) {
      terrain.dispose();
      const overrides2 = /* @__PURE__ */ new Map(), moving2 = individual.step(elapsed, active, overrides2, { settle: !!motion?.matches || !enabled(), geometryOnly, predator: !!root.querySelector("[data-crow-phase],.finch-crow-scale-scene,.finch-raptor-scale-scene") });
      refresh(root, elapsed, overrides2);
      if (!geometryOnly) schedule(moving2);
      return;
    }
    individual.dispose();
    if (surveyed) {
      const overrides2 = /* @__PURE__ */ new Map();
      const moving2 = terrain.step(elapsed, active, overrides2);
      if (active) refresh(root, elapsed, overrides2);
      schedule(moving2);
      return;
    }
    terrain.dispose();
    if (!active) {
      schedule(false);
      return;
    }
    const cycle = Math.floor(elapsed / SOCIAL_PERIOD), local = elapsed % SOCIAL_PERIOD;
    if (invalid || pairCycle !== cycle) rebuild(nodes, cycle);
    const frame = gardenPairFrame(pair, local, cycle), overrides = /* @__PURE__ */ new Map();
    if (frame) for (const action of [frame.a, frame.b]) {
      const actor = actors.find((b) => b.id === action.id), sprite = actor?.node.querySelector(".garden-bird-sprite");
      if (!actor || !sprite) continue;
      if (!owned.has(actor.node)) owned.set(actor.node, Object.fromEntries(["translate", "scale", "transform-origin", "z-index"].map((k) => [k, actor.node.style.getPropertyValue(k)])));
      if (!owned.has(sprite)) owned.set(sprite, { translate: sprite.style.getPropertyValue("translate") });
      actor.node.style.setProperty("translate", `${action.x.toFixed(3)}px ${action.y.toFixed(3)}px`);
      actor.node.style.setProperty("scale", Math.max(action.scale, root.querySelector("[data-garden-density=compact]") ? 1 : 0.988).toFixed(4));
      actor.node.style.setProperty("transform-origin", "54% 97.5%");
      actor.node.style.setProperty("z-index", action.y > 0 ? "3" : "2");
      sprite.style.setProperty("translate", `0px ${action.hop.toFixed(3)}px`);
      overrides.set(sprite, action);
    }
    refresh(root, elapsed, overrides);
    const moving = !!frame && (local >= 4e3 && local < 8e3 || local >= 13e3 && local < 13500 || local >= 16e3 && local < 2e4);
    schedule(moving);
  };
  const sync = () => {
    if (!disposed) {
      clock.hold();
      clearSchedule();
      if (actorTerrainForStage(root.querySelector(".finch-garden-stage"))) tick();
      else if (allowed()) {
        clock.advance(root.isConnected && !!enabled() && !interacting() && !sheetOpen());
        schedule(false);
      }
    }
  };
  const target = (event) => event.target?.closest?.(selector3);
  const lock = (event) => {
    const node = target(event);
    if (!node) return;
    if (event.type === "pointerover" && event.pointerType !== "touch") hover.add(node);
    if (event.type === "focusin" && !keyboardFocus) return;
    if (event.type === "pointerdown") pressed.add(node);
    clock.hold();
    schedule(false);
  };
  const unlock = (event) => {
    const node = target(event);
    if (event.type === "pointerout" && node && !node.contains(event.relatedTarget)) hover.delete(node);
    if (event.type === "pointerup" || event.type === "pointercancel") {
      pressed.clear();
      if (event.pointerType === "touch") hover.clear();
    }
    clock.hold();
  };
  const modality = (event) => {
    keyboardFocus = event.type === "keydown";
    if (keyboardFocus) {
      clock.hold();
      schedule(false);
    }
  };
  document.addEventListener("pointerdown", modality, true);
  document.addEventListener("keydown", modality, true);
  const resize = () => {
    invalid = true;
    if (actorTerrainForStage(root.querySelector(".finch-garden-stage")) && !document.hidden) requestGeometry();
    else clock.hold();
  };
  document.addEventListener("visibilitychange", sync);
  const viewChanged = () => {
    if (surveyedGarden()) {
      clock.hold();
      clearSchedule();
      tick();
    }
  };
  document.addEventListener("buncho-game-view-visibility", viewChanged);
  for (const type of ["pointerover", "pointerdown", "focusin"]) root.addEventListener(type, lock);
  for (const type of ["pointerout", "focusout"]) root.addEventListener(type, unlock);
  for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, unlock);
  window.addEventListener("resize", resize);
  const measuredResize = /* @__PURE__ */ new WeakMap();
  const observer = window.ResizeObserver ? new window.ResizeObserver((entries) => {
    const actorStage = actorTerrainForStage(root.querySelector(".finch-garden-stage"));
    if (!actorStage) {
      invalid = true;
      return;
    }
    let changed = false;
    for (const { target: target2, contentRect } of entries) {
      if (target2 !== observedStage && target2 !== observedPlane) continue;
      if (!contentRect) {
        changed = true;
        continue;
      }
      const size = contentRect.width + ":" + contentRect.height;
      if (measuredResize.get(target2) !== size) {
        measuredResize.set(target2, size);
        changed = true;
      }
    }
    if (changed) requestGeometry();
  }) : null;
  const initialStage = root.querySelector(".finch-garden-stage");
  if (actorTerrainForStage(initialStage)) observeActorGeometry(initialStage);
  else {
    observedStage = initialStage;
    if (observedStage) observer?.observe(observedStage);
  }
  const sceneObserver = window.MutationObserver && root.nodeType ? new window.MutationObserver((records) => {
    if (!surveyedGarden()) return;
    const isActor = actorTerrainForStage(root.querySelector(".finch-garden-stage"));
    if (isActor) {
      if (records.some((r) => r.type !== "childList" || [...r.addedNodes, ...r.removedNodes].some((n) => !n.matches?.(".garden-actor-shadow,.garden-actor-flight")))) tick();
    } else if (records.some((r) => r.type === "childList")) tick();
  }) : null;
  sceneObserver?.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-scene-state"] });
  if (motion?.addEventListener) motion.addEventListener("change", sync);
  else motion?.addListener?.(sync);
  sync();
  if (surveyedGarden()) tick();
  return () => {
    if (disposed) return;
    disposed = true;
    clearSchedule();
    clock.hold();
    restore();
    terrain.dispose();
    individual.dispose();
    observer?.disconnect();
    sceneObserver?.disconnect();
    document.removeEventListener("visibilitychange", sync);
    document.removeEventListener("buncho-game-view-visibility", viewChanged);
    document.removeEventListener("pointerdown", modality, true);
    document.removeEventListener("keydown", modality, true);
    for (const type of ["pointerover", "pointerdown", "focusin"]) root.removeEventListener(type, lock);
    for (const type of ["pointerout", "focusout"]) root.removeEventListener(type, unlock);
    for (const type of ["pointerup", "pointercancel"]) document.removeEventListener(type, unlock);
    window.removeEventListener("resize", resize);
    if (motion?.removeEventListener) motion.removeEventListener("change", sync);
    else motion?.removeListener?.(sync);
  };
}

// garden-story-art-ui.js
var esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function gardenStoryArt(kind, { base = "/buncho-ureshi/", actors = [], keepsake = "" } = {}) {
  const scene3 = ["leaf", "expedition", "showcase"].includes(kind) ? kind : "leaf";
  const birds = actors.filter(Boolean).slice(0, 2).map((bird3, i) => {
    const color = ["white", "sakura", "silver", "cinnamon"].includes(bird3.appearance?.color) ? bird3.appearance.color : "white";
    return `<figure class="leaf-gift-bird ${i ? "leaf-gift-right" : "leaf-gift-left"} story-scene-bird story-scene-bird-${i}" data-story-actor="${esc(bird3.id || "")}"><img src="${esc(base)}game-art/${color}.webp" width="1160" height="1359" alt="" draggable="false" decoding="async"><figcaption>${esc(bird3.name)}</figcaption></figure>`;
  }).join("");
  return `<div class="garden-story-scene" data-story-scene="${scene3}"><img class="story-scene-backdrop" src="${esc(base)}game-art/event-scenes/${scene3}-v1.webp" width="960" height="640" alt="" draggable="false" decoding="async">${birds}${keepsake ? `<div class="story-scene-keepsake">${keepsake}</div>` : ""}</div>`;
}
function storyRewardNote(content, key) {
  return `<details class="garden-story-note" data-garden-details="${esc(key)}"><summary>おれいについて</summary><p class="leaf-gift-note">${content}</p></details>`;
}
function storyFriendPicker(kind, index, friends, { base = "/buncho-ureshi/" } = {}) {
  const id = `${kind}-actor-${index}`, chosen = friends[index] || friends[0];
  const color = (b) => ["white", "sakura", "silver", "cinnamon"].includes(b?.appearance?.color) ? b.appearance.color : "white";
  const favorite = { chat: "おはなしが すき", watch: "よく みるのが すき", play: "あそぶのが すき" };
  return `<div class="story-friend-picker"><img data-story-friend-portrait src="${esc(base)}game-art/${color(chosen)}.webp" data-story-art-base="${esc(base)}" width="1160" height="1359" alt="" decoding="async"><label for="${id}">${index === 0 ? "ひとりめ" : "ふたりめ"}の ともだち</label><select id="${id}" name="${id}" data-${kind}-actor="${index}">${friends.map((b, j) => `<option value="${esc(b.id)}" data-story-color="${color(b)}" ${j === index ? "selected" : ""}>${esc(b.name)} · ${favorite[b.favorite] || ""}</option>`).join("")}</select></div>`;
}
function syncStoryFriendPortraits(root) {
  for (const select of root.querySelectorAll(".story-friend-picker select")) {
    const img = select.closest(".story-friend-picker")?.querySelector("[data-story-friend-portrait]");
    const color = select.options[select.selectedIndex]?.dataset.storyColor;
    if (img && ["white", "sakura", "silver", "cinnamon"].includes(color)) img.setAttribute("src", `${img.dataset.storyArtBase}game-art/${color}.webp`);
  }
}

// garden-event-status-ui.js
function pausedEventMessage() {
  return '<section data-event-status="paused"><h4>ゲームの<ruby>時間<rt>じかん</rt></ruby>を<ruby>一時停止<rt>いちじていし</rt></ruby>しています</h4><p>イベントは、じかんを とめている あいだは あそべません。まっているだけでは はじまらないよ。</p><button type="button" data-game-action="resume-events">じかんを うごかして つづける</button><p class="leaf-gift-note">とりの せいちょうや、にわのできごとも また すすみます。いままでの おもいでは そのままだよ。</p></section>';
}

// garden-expedition-ui.js
import { gardenById } from "../../src/data/gardens.js?v=7690c4d4db2e";
import { GARDEN_REGULARS } from "../../src/garden-friends.js?v=7690c4d4db2e";
import { expeditionStatus, expeditionObservation, expeditionObservations, familyDiscoveryMemory } from "../../src/garden-expedition.js?v=7690c4d4db2e";
import { lifeStatus } from "../../src/life-care.js?v=7690c4d4db2e";
var esc2 = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var title = "<ruby>鳥<rt>とり</rt></ruby>たちの<ruby>小<rt>ちい</rt></ruby>さな<ruby>探検<rt>たんけん</rt></ruby>";
var EXPEDITION_PATH_LABELS = Object.freeze({ brook: "みずべの ほとり", grove: "こかげの こみち", flower: "はなの まわり" });
var hints = { brook: "ひかりや おとの かけらを さがそう", grove: "かげと かたちを たどってみよう", flower: "いろと かおりの おたよりを みつけよう" };
var favorites = { chat: "おはなしが すき", watch: "よく みるのが すき", play: "あそぶのが すき" };
var bird = (id) => GARDEN_REGULARS.find((r) => r.id === id);
var art = () => '<svg class="leaf-gift-art expedition-art" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><path d="M14 20 37 13 61 21 82 14V74L60 82 36 74 14 82Z" fill="#f2e5bd" stroke="#807454" stroke-width="2"/><path d="M37 14v60M61 22v59" stroke="#c5b98b" fill="none"/><path d="M23 63Q67 66 69 31" stroke="#759078" stroke-width="3" stroke-dasharray="4 5" fill="none"/><circle cx="69" cy="30" r="6" fill="#b77f55"/></svg>';
var eventIcon = (base) => `<img class="leaf-gift-art garden-botanical-icon" data-event-icon="06-compass" src="${esc2(base)}game-art/event-icons/botanical-compass-v1.png" width="192" height="192" alt="" aria-hidden="true" draggable="false" decoding="async">`;
var portrait = (b, base, right = false) => b ? `<figure class="leaf-gift-bird ${right ? "leaf-gift-right" : "leaf-gift-left"}"><img src="${esc2(base)}game-art/${["white", "sakura", "silver", "cinnamon"].includes(b.appearance?.color) ? b.appearance.color : "white"}.webp" width="1160" height="1359" alt="" draggable="false"><figcaption>${esc2(b.name)}</figcaption></figure>` : "";
var scene = (e, base, keepsake = false) => gardenStoryArt("expedition", { base, actors: e.actorIds.map(bird), keepsake: keepsake ? expeditionKeepsakeArt(e, base) : "" });
function expeditionNarrative(entry) {
  if (!entry) return "";
  const a = bird(entry.actorIds[0]), b = bird(entry.actorIds[1]);
  const first = { chat: "「なにが あるかな？」と、はなしながら みちを えらんだ。", watch: "ちいさな ちがいに きづいて、そっと たちどまった。", play: "ぴょん、と はずんで、みんなの あしどりを かるくした。" };
  const second = { chat: "その はっけんに なまえを つけて、ふたりの おはなしにした。", watch: "そばで じっくり みると、ひとりでは みえなかった もようが あった。", play: "みつけた かたちを まねして あそぶと、ふたりとも にっこり。" };
  const place = { brook: "みずには はいらず、あんぜんな ほとりから ながめよう。", grove: "いつもの こかげも、ともだちとなら ちがって みえる。", flower: "はなを つまずに、そばから そっと ながめよう。" };
  const memory = entry.leafMemory === "deliver" ? "あの はっぱを いっしょに とどけたことを おもいだして、こんども ふたりで はっけんを わけあった。" : entry.leafMemory === "display" ? "あの はっぱを かざったときのように、あわてず まわりを みてみた。しずかな はっけんが あった。" : "";
  return `<p>${place[entry.path] || ""}</p><p>${esc2(a?.name || "ともだち")}は、${first[a?.favorite] || first.watch}</p><p>${esc2(b?.name || "ともだち")}は、${second[b?.favorite] || second.chat}</p>${approachNarrative(entry)}${memory ? `<p class="expedition-leaf-memory">${memory}</p>` : ""}`;
}
var discoveries = {
  brook: { "chat-chat": ["せせらぎの うたカード", "ふたりの おしゃべりが みずの おとと かさなって、みじかい うたが できた。"], "chat-play": ["しずくの リズムカード", "こえと あしぶみを あわせると、みずべの リズムに なった。"], "chat-watch": ["なみの おはなしカード", "まるい なみが ひろがるところを、ふたりの おはなしに した。"], "play-play": ["はねる ひかりの スケッチ", "ひかりを おいかける ふたりの ポーズを、おもいでの えに した。"], "play-watch": ["ゆれる もようの スケッチ", "ゆれる ひかりを よく みてから、その かたちを まねして あそんだ。"], "watch-watch": ["みずの かがみの スケッチ", "しずかに ならんで みると、みずに うつる ふたりを みつけた。"] },
  grove: { "chat-chat": ["こかげの おはなしカード", "こかげで かわした おはなしが、ふたりだけの ちいさな ものがたりに なった。"], "chat-play": ["こだまの リズムカード", "よびかけと あしおとが、ふたりだけの あいずに なった。"], "chat-watch": ["はっぱの ちずカード", "はっぱの すじを みながら、ふたりで たんけんの ちずを かいた。"], "play-play": ["かげあそびの スケッチ", "ふたりで ちがう ポーズを して、ならんだ かげを えに した。"], "play-watch": ["こもれびの パズルカード", "ひかりと かげの すきまを みつけて、かたちあてで あそんだ。"], "watch-watch": ["こけの もようの スケッチ", "ちいさな もようを ふたりで みつけて、そっと えに のこした。"] },
  flower: { "chat-chat": ["はなの おたよりカード", "はなの いろに ことばを そえて、ともだちへの おたよりを つくった。"], "chat-play": ["はなかぜの うたカード", "はなの ゆれに あわせた あそびに、みじかい うたを つけた。"], "chat-watch": ["いろの おはなしカード", "よく みると ちがう はなの いろに、ふたりで なまえを つけた。"], "play-play": ["はなまねの スケッチ", "はなの ゆれを まねした ふたりの ポーズを、えに した。"], "play-watch": ["はなびらの かたちカード", "おちている はなびらの かたちを みつけて、かたちあてで あそんだ。"], "watch-watch": ["ちいさな いろずかん", "ふたりで しずかに くらべた はなの いろを、ちいさな ずかんに した。"] }
};
function expeditionDiscovery(entry) {
  const combo = entry.discovery.slice(entry.path.length + 1);
  return discoveries[entry.path]?.[combo] || ["ふたりの おもいで", "ふたりで みつけた ちいさな はっけんを、えに のこした。"];
}
var approachStories = {
  brook: { listen: "みずの「ぽちゃん」と、こいしの「ころん」。ふたりで おとを まねしたら、みずべの ちいさな うたを みつけた。", look: "きらりと ひかった ところを、ふたりで よく みた。まるい なみの なかに、もうひとつの そらが あった。" },
  grove: { listen: "さらさら、かさこそ。ふたりで みみを すますと、かぜが はっぱを めくる おとが きこえた。", look: "こもれびを ふたりで たどると、はっぱの すきまに ちいさな ハートの かげが あった。" },
  flower: { listen: "そよそよと ゆれる はなに あわせて、ふたりで ちいさく はなうた。かぜの テンポを みつけた。", look: "はなを つまずに、ふたりで いろを くらべた。にている はなにも、すこしずつ ちがう もようが あった。" }
};
function approachNarrative(e) {
  return ["listen", "look"].includes(e.approach) ? `<p class="expedition-choice-memory"><strong>${e.approach === "listen" ? "みみを すませたら" : "よく みてみたら"}</strong><br>${approachStories[e.path][e.approach]}</p>` : "";
}
function trailConversation(e) {
  const a = bird(e.actorIds[0]), b = bird(e.actorIds[1]);
  const questions = { brook: "「あれ？ みずの そばで、なにか きらっと したよ」", grove: "「あれ？ はっぱの むこうに、ちいさな かげが あるよ」", flower: "「あれ？ はなが ゆれるたびに、いろが かわって みえるよ」" };
  const replies = { chat: "「いっしょに しらべよう。なにが みつかるかな？」", watch: "「あわてずに みてみよう。ちいさな ひみつが ありそう」", play: "「おもしろそう！ おとや かたちを まねしてみようよ」" };
  return `<div class="expedition-conversation"><p><strong>${esc2(a?.name || "ともだち")}</strong>${questions[e.path]}</p><p><strong>${esc2(b?.name || "ともだち")}</strong>${replies[b?.favorite] || replies.watch}</p></div><p class="expedition-question">ふたりと いっしょに、どうやって しらべる？</p><div class="leaf-gift-choices"><button type="button" data-expedition-choice="listen">みみを すます<small>おとと リズムを みつけよう</small></button><button type="button" data-expedition-choice="look">じっくり みる<small>いろと かたちを みつけよう</small></button><button type="button" data-expedition-later>つづきは あとで</button></div><p class="leaf-gift-note">どちらも せいかい。おれいは おなじだよ。</p>`;
}
var observationPictures = {
  brook: { listen: ["ぽちゃん・ころん・ぽちゃん", '<circle cx="25" cy="25" r="12"/><circle cx="65" cy="25" r="5"/><circle cx="105" cy="25" r="12"/>'], look: ["まるい なみと そら", '<ellipse cx="65" cy="25" rx="48" ry="18" fill="#bfdde3"/><ellipse cx="65" cy="25" rx="34" ry="12"/><ellipse cx="65" cy="25" rx="18" ry="6"/><path d="M29 25h72" stroke="#fffdf6" stroke-width="3"/>'] },
  grove: { listen: ["さらさら・かさこそ・さらさら", '<path d="M12 37Q12 9 38 9Q38 37 12 37ZM51 32Q52 15 69 15Q68 32 51 32ZM82 37Q82 9 108 9Q108 37 82 37Z" fill="#8aa77e"/><path d="m12 37 26-28m13 23 18-17m13 22 26-28"/>'], look: ["ハートの かげ", '<path d="M65 42 29 18Q23 2 42 4Q54 3 65 16Q76 3 88 4Q107 2 101 18Z" fill="#d5b78a"/><path d="M65 42 65 16" stroke="#fffdf6" stroke-width="2"/>'] },
  flower: { listen: ["そよ・そよ・ふわり", '<path d="M10 25q12-15 24 0m14 0q12-15 24 0m12 5q15-27 36 0" stroke="#a47984"/><circle cx="22" cy="25" r="4" fill="#edc6ca"/><circle cx="60" cy="25" r="4" fill="#edc6ca"/><circle cx="102" cy="30" r="7" fill="#edc6ca"/>'], look: ["ちがう はなびらの もよう", '<g fill="#edc6ca"><ellipse cx="31" cy="25" rx="17" ry="11" transform="rotate(-35 31 25)"/><ellipse cx="98" cy="25" rx="13" ry="17" transform="rotate(25 98 25)"/></g><path d="m20 31 23-12m46-5 17 21" stroke="#a47984"/><path d="m59 25 12 0" stroke="#aaa28c" stroke-dasharray="2 4"/>'] }
};
function observationStamp(e, wide = false, inline = false) {
  const picture = observationPictures[e.path]?.[e.approach], label = expeditionObservation(e);
  if (!picture || !label) return "";
  return `<span class="expedition-observation" data-expedition-observation="${e.approach}"${inline ? ' style="position:static;display:grid;grid-template-columns:62px minmax(0,1fr);align-items:center;gap:.4rem;transform:none"' : wide ? ' style="left:18%;right:18%"' : ""}><svg viewBox="0 0 130 50" aria-hidden="true" focusable="false" fill="none" stroke="#567d71" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${picture[1]}</svg><span>${picture[0]}</span></span>`;
}
function renderMemoryGarden(view, { base, portrait: portrait3 }) {
  const { path, choice, bird: bird3, known, friend, exchange } = view;
  const nearby = {
    brook: { listen: "きしべに みずが あたっている。", look: "きしべで みずが ゆれている。" },
    grove: { listen: "かぜが はっぱを ゆらしている。", look: "はっぱの あいだから ひかりが さす。" },
    flower: { listen: "はなの あいだを かぜが とおる。", look: "はなが ゆれるたびに いろが かわる。" }
  };
  const pick = (value, label) => `<button id="game-memory-${value}" type="button" data-game-memory-observe="${value}" aria-pressed="${choice === value}">${label}</button>`;
  const picture = known ? observationStamp({ path, approach: choice }, true) : "";
  const firstButton = (side, name) => `<button id="game-memory-first-${side}" type="button" data-game-memory-first="${side}" data-memory-friend="${esc2(friend.id)}" aria-pressed="${exchange?.[0].id === (side === "home" ? bird3.id : friend.id)}">${bird3.name === friend.name ? side === "home" ? "うちの " : "にわの " : ""}${esc2(name)}から</button>`;
  const options = friend ? `<div class="game-small"><strong id="game-memory-first-label">あいずは どちらから？</strong><div class="game-talk-choices" role="group" aria-labelledby="game-memory-first-label">${firstButton("home", bird3.name)}${firstButton("friend", friend.name)}</div></div>` : "";
  const observation = choice ? `<div role="status" class="game-small"><strong>${esc2(known || nearby[path][choice])}</strong>${exchange ? exchange.map((move, i) => `<p data-memory-move="${esc2(move.id)}"><strong>${i ? "おへんじ" : "さいしょ"}　${esc2(move.name)}</strong><br>${esc2(move.line)}</p>`).join("") : `<br>${esc2(bird3.name)}は、${esc2(view.line)}`}</div>` : "";
  const homePose = exchange?.find((move) => move.id === bird3.id)?.pose || view.pose;
  const guest = exchange ? `<span class="keepsake-bird keepsake-bird-1" data-memory-portrait="${esc2(friend.id)}" aria-hidden="true">${portrait3({ color: friend.appearance.color, stage: "adult" }, exchange.find((move) => move.id === friend.id).pose)}</span>` : "";
  return `<header class="game-sheet-heading"><div><h2 id="game-sheet-title" tabindex="-1">${esc2(EXPEDITION_PATH_LABELS[path])}</h2><p>${esc2(gardenById(view.gardenId)?.name)} · ${esc2(bird3.name)}と</p></div><button id="game-memory-back" type="button" data-game-memory-back>おへやに もどる</button></header><section aria-label="おもいでの にわ" data-home-memory-garden="${esc2(view.gardenId)}" data-memory-path="${path}"><div class="game-talk-choices">${pick("look", "じっくり みる")}${pick("listen", "耳を すます")}</div>${options}${observation}<div class="expedition-keepsake"><div class="expedition-keepsake-art" data-keepsake-place="${path}"><img class="keepsake-paper" src="${esc2(base)}game-art/keepsakes/${path}.webp" width="960" height="960" alt="" draggable="false"><span class="keepsake-bird" data-memory-portrait="${esc2(bird3.id)}" aria-hidden="true">${portrait3(bird3, homePose)}</span>${guest}${picture}<span class="keepsake-lettering"><span class="keepsake-title">${esc2(known || view.remembered)}</span></span></div></div></section>`;
}
function expeditionKeepsakeArt(e, base = "/buncho-ureshi/") {
  const path = ["brook", "grove", "flower"].includes(e.path) ? e.path : "grove";
  const name = expeditionDiscovery(e)[0], artTitle = name.replace(/(?:の)? スケッチ$|カード$/, "").trim();
  const actors = (e.actorIds || []).map(bird).filter(Boolean);
  const pair = e.discovery.slice(path.length + 1);
  const pose = { "chat-chat": "conversation", "chat-play": "rhythm", "chat-watch": "discovery", "play-play": "play", "play-watch": "wonder", "watch-watch": "quiet" }[pair] || "quiet";
  const portraits = actors.map((b, i) => {
    const color = ["white", "sakura", "silver", "cinnamon"].includes(b.appearance?.color) ? b.appearance.color : "white";
    const src = `${esc2(base)}game-art/${color}.webp`;
    return `<span class="keepsake-bird keepsake-bird-${i}" data-keepsake-actor="${esc2(b.id)}" data-keepsake-color="${color}"><img src="${src}" alt="" width="1160" height="1359" loading="lazy" draggable="false">${path === "brook" ? `<img class="keepsake-reflection" src="${src}" alt="" width="1160" height="1359" loading="lazy" draggable="false">` : ""}</span>`;
  }).join("");
  return `<div class="expedition-keepsake-art" data-expedition-art="${esc2(e.discovery)}" data-keepsake-place="${path}" data-keepsake-pose="${pose}"${expeditionObservation(e) ? ` data-keepsake-approach="${e.approach}"` : ""} role="img" aria-label="${esc2(name)}の え${expeditionObservation(e) ? "。" + esc2(expeditionObservation(e)) + "。" + esc2(observationPictures[e.path][e.approach][0]) : ""}${actors.length ? "。" + actors.map((b) => esc2(b.name)).join(" と ") : ""}"><img class="keepsake-paper" src="${esc2(base)}game-art/keepsakes/${path}.webp" width="960" height="960" alt="" loading="lazy" draggable="false"><span class="keepsake-scene">${portraits}</span>${observationStamp(e)}<span class="keepsake-lettering"><span class="keepsake-title">${esc2(artTitle)}</span><span class="keepsake-signature">${actors.map((b) => esc2(b.name)).join(" と ")}${actors.length ? " の おもいで" : "ふたりの おもいで"}</span></span></div>`;
}
var discoveryLabel = (e) => esc2(expeditionDiscovery(e)[0]);
var result = (e, base) => `<div class="expedition-discovery"><div class="expedition-keepsake">${expeditionKeepsakeArt(e, base)}</div><p><strong>ふたりの はっけん：${discoveryLabel(e)}</strong><br>${esc2(expeditionDiscovery(e)[1])}</p></div>`;
var diaryButton = () => '<button type="button" data-expedition-diary>にっきで おもいでを みる</button>';
var revisitChoices = (w, s) => {
  const choices = (w.expedition?.entries || []).filter((e) => e.completedTick !== null && e.gardenId === w.encounters.garden.id && !e.revisitApproach && ["listen", "look"].includes(e.approach));
  if (!s.safe || !choices.length) return "";
  return `<div class="expedition-revisit"><p>もういちど たんけん</p><div class="leaf-gift-choices">${choices.map((e) => `<button type="button" data-expedition-revisit="${esc2(e.id)}">${esc2(EXPEDITION_PATH_LABELS[e.path])}で ${e.approach === "listen" ? "こんどは よく みる" : "こんどは みみを すます"}</button>`).join("")}</div></div>`;
};
function returnConversation(e) {
  const a = bird(e.actorIds[0]), b = bird(e.actorIds[1]);
  return `<div class="expedition-conversation"><p><strong>${esc2(a?.name || "ともだち")}</strong>「${e.approach === "listen" ? "いっしょに きいた おと、わすれないよ" : e.approach === "look" ? "ふたりで みつけた もよう、すてきだったね" : "いっしょに みつけられて、うれしいな"}」</p><p><strong>${esc2(b?.name || "ともだち")}</strong>「にっきを ひらけば、また この おもいでに あえるね」</p></div>`;
}
function discoveryPlay(w, base) {
  const groups = [];
  for (const entry of w.expedition.entries) {
    if (entry.completedTick === null || entry.gardenId !== w.encounters.garden.id) continue;
    const observations = expeditionObservations(entry), actors = entry.actorIds.map(bird);
    if (!observations.length || actors.length !== 2 || actors.some((b) => !b)) continue;
    const options = observations.map(({ approach, label }) => {
      const listen = approach === "listen", favorite = listen ? "play" : "watch";
      const leader = actors.find((b) => b.favorite === favorite) || actors[listen ? 0 : 1];
      const partner = actors.find((b) => b !== leader);
      const pose = (b, frame) => renderGardenBirdSprite(b.appearance.color, b.id, { base, pose: frame }).replace("data-garden-bird-id=", "data-expedition-play-bird=").replace('decoding="sync"', 'loading="lazy" decoding="async"');
      const poses = listen ? ["tilt", "tilt"] : ["peck", "rest"];
      const response = listen ? "が こてん。" + partner.name + "も こてん。" : "が ぐっと のぞく。" + partner.name + "は じっと 見ている。";
      const key = entry.id + "-" + approach;
      return `<details name="${esc2(entry.id)}-play" data-garden-details="play-${esc2(key)}" data-expedition-play="${approach}"><summary style="min-height:44px;padding:8px 4px;cursor:pointer">${esc2(label)}${listen ? "を まねる" : "を ながめる"}</summary><div data-expedition-play-result="${approach}"><div style="display:flex;gap:12px;--garden-bird-width:58px" aria-hidden="true">${pose(leader, poses[0])}${pose(partner, poses[1])}</div><p>${esc2(leader.name + response)}</p></div></details>`;
    });
    const names = actors.map((b) => b.name).join(" と ");
    groups.push(`<section data-expedition-play-path="${esc2(entry.id)}"><p><strong>${EXPEDITION_PATH_LABELS[entry.path]}</strong><br>${esc2(names)}の おもいで</p>${options.join("")}</section>`);
  }
  return groups.length ? `<section aria-label="はっけんで あそぶ" data-expedition-play-area><h4>はっけんで あそぶ</h4>${groups.join("")}</section>` : "";
}
function revisitResult(entry, base) {
  const view = { ...entry, approach: entry.revisitApproach };
  return `<div class="expedition-celebration" data-expedition-revisit-result="${esc2(entry.id)}"><h4 tabindex="-1">${esc2(expeditionObservation(view))}を みつけた！</h4>${scene(view, base)}${approachNarrative(view)}<div class="expedition-keepsake">${expeditionKeepsakeArt(view, base)}</div>${returnConversation(view)}</div><div class="leaf-gift-choices">${diaryButton()}<button type="button" data-expedition-next>たんけんに もどる</button></div>`;
}
function gardenFamilyGuide(w, { blocked = false, selection = null } = {}) {
  const { garden, gardenFriends, active, raptor } = w.encounters;
  const attendees = gardenFriends?.attendees;
  if (blocked || !garden.open || !attendees || attendees.length < 2 || active || raptor?.active) return null;
  const entries = w.expedition?.entries || [];
  if (entries.some((entry) => entry.completedTick === null)) return null;
  const local = entries.filter((entry) => entry.gardenId === garden.id && expeditionObservations(entry).length);
  if (!local.length) return null;
  const resident = (id) => {
    if (!attendees.includes(id)) return null;
    const bird3 = w.birds.find((b) => b.id === id), health = lifeStatus(w, bird3);
    return bird3?.home === "resident" && ["adult", "juvenile"].includes(bird3.stage) && !health?.death && !health?.condition ? bird3 : null;
  };
  let guide = null;
  const memories = [];
  const guidesByMemory = /* @__PURE__ */ new Map();
  for (let i = w.journal.length - 1; i >= 0; i--) {
    const event = w.journal[i], memory = familyDiscoveryMemory(event);
    if (!memory) continue;
    if (guide && event.ids[0] !== guide.parent.id) continue;
    const parent = guide?.parent || resident(event.ids[0]);
    const child = guide?.child.id === event.ids[1] ? guide.child : resident(event.ids[1]);
    if (!parent || !child || !child.parents.includes(parent.id)) continue;
    if (!local.some((entry) => entry.path === memory.path && entry.completedTick <= event.tick && expeditionObservations(entry).some((o) => o.approach === memory.approach))) continue;
    const memoryKey2 = memory.path + ":" + memory.approach;
    guide ??= { parent, child, memoryKey: memoryKey2, memory, memories, key: JSON.stringify([w.worldId, garden.id, garden.visits[garden.id], parent.id, child.id]) };
    if (!guidesByMemory.has(memoryKey2)) guidesByMemory.set(memoryKey2, /* @__PURE__ */ new Map());
    const known2 = guidesByMemory.get(memoryKey2);
    if (known2.has(child.id)) continue;
    known2.set(child.id, { child, memory, eventId: event.id });
    if (child.id === guide.child.id) memories.push({ memoryKey: memoryKey2, memory });
  }
  if (!guide) return null;
  const remembered = selection?.key === guide.key ? memories.find((item) => item.memoryKey === selection.memoryKey) : null;
  const memoryKey = remembered?.memoryKey ?? guide.memoryKey, known = guidesByMemory.get(memoryKey);
  const selected = remembered && known.get(selection.childId) || known.get(guide.child.id);
  const sounds = guidesByMemory.get(selected.memory.path + ":listen");
  const sights = guidesByMemory.get(selected.memory.path + ":look");
  let exchange = null;
  if (sounds && sights) for (const sound of sounds.values()) {
    const sight = [...sights.values()].find((item) => item.child.id !== sound.child.id);
    if (!sight) continue;
    const key = JSON.stringify([guide.key, selected.memory.path, sound.child.id, sound.eventId, sight.child.id, sight.eventId]);
    const order = selection?.exchange?.key === key && ["listen", "look"].includes(selection.exchange.order) ? selection.exchange.order : null;
    exchange = { key, order, sound, sight };
    break;
  }
  return { ...guide, ...selected, memoryKey, candidates: [...known.values()], exchange };
}
var familyGuideGestures = {
  explore: { short: "さきへ ぴょん", cue: "さきへ ぴょん。おやを ふりむいた。", pose: "right", follow: "子が さきへ。おやも となりに ならんだ。", stay: "子が そのばで みつけた ほうを むいた。おやも そちらを むいた。" },
  talk: { short: "おやに ピッ", cue: "おやに ピッと よびかけた。", pose: "left", follow: "子が ピッ。よばれた おやが そばに きた。", stay: "子が ピッ。おやも そのばで ピッと こたえた。" },
  rest: { short: "そっと たちどまる", cue: "おやの そばで そっと たちどまった。", pose: "rest", follow: "子が そっと ひとあし。ふたりで たちどまった。", stay: "子が そのばで ゆったり。おやも となりで おちついた。" }
};
var exchangeClues = {
  brook: { listen: ["こいしの そばで「ぽちゃん」。", "おとが した ところに、そらを うつす 小さな わ。"], look: ["大きな わの なかに、小さな わ。", "小さな わが ひろがる とき、「ころん」と きこえた。"] },
  grove: { listen: ["風が はっぱを「かさこそ」。", "ゆれた はっぱの すきまに、ハートの ひかり。"], look: ["ハートの ひかりが ふっと ゆれた。", "ひかりが ゆれた ほうから、はっぱの「さらさら」。"] },
  flower: { listen: ["はなの あいだを 風が「そよそよ」。", "風で ゆれた はなびらに、ちがう もようが 見えた。"], look: ["ちがう もようの はなびらが、いっしょに ゆれた。", "ゆれに あわせて、風が「そよ、そよ、ふわり」。"] }
};
var exchangeMoves = { talk: "ピッと よびかけた。", explore: "ぽんと さきへ すすんだ。", rest: "そっと たちどまった。" };
function familyExchangeMarkup({ key, order, sound, sight }) {
  const sameName = sound.child.name.normalize("NFKC").replace(/\s+/g, "") === sight.child.name.normalize("NFKC").replace(/\s+/g, "");
  const label = ({ child }) => esc2(child.name) + (sameName ? "（番号 " + esc2(child.id.slice(1)) + "）" : "");
  const options = [sound, sight].map((item) => {
    const { approach, observation } = item.memory;
    return `<button type="button" data-family-exchange-order="${approach}" aria-pressed="${order === approach}" style="min-height:48px;text-align:left;overflow-wrap:anywhere">${label(item)}と ${approach === "listen" ? "きく" : "みる"}<small>${esc2(observation)}</small></button>`;
  }).join("");
  const path = sound.memory.path;
  const steps = order ? (order === "listen" ? [sound, sight] : [sight, sound]).map((item, i) => {
    const title4 = i ? "つぎ" : "さいしょ", clue = exchangeClues[path][order][i], move = exchangeMoves[item.memory.actions[1]];
    return `<p data-family-exchange-bird="${esc2(item.child.id)}"><strong>${title4}　${label(item)}</strong><br>${move} ${clue}</p>`;
  }).join("") : "";
  return `<details data-garden-details="family-exchange" data-family-exchange-key="${esc2(key)}"><summary style="min-height:44px;padding:.6rem 0;cursor:pointer">ふたりの はっけん</summary><div class="leaf-gift-choices" style="grid-template-columns:minmax(0,1fr)">${options}</div>${order ? `<div class="expedition-choice-memory" data-family-exchange-result="${order}" role="status">${observationStamp({ path, approach: order }, false, true)}${steps}</div><div class="leaf-gift-choices"><button type="button" data-family-exchange-diary>おうちで まねっこ</button></div>` : ""}</details>`;
}
var familyGuideDetails = {
  brook: { listen: ["すぐ そばで、みずが いしに ぽちゃん。", "ここからは、ころん、ぽちゃんと おとが かさなる。"], look: ["ちかくでは、いしの まわりに ちいさな わ。", "ここからは、なみの むこうに そらが うつる。"] },
  grove: { listen: ["すぐ そばで、いちまいの はっぱが さらさら。", "ここからは、あちこちで はっぱが かさこそ。"], look: ["ちかくでは、かげの ふちが すこし ゆれる。", "ここからは、かげが ハートの かたちに みえる。"] },
  flower: { listen: ["すぐ そばで、ひとつの はなが そよっ。", "ここからは、はなから はなへ おとが つづく。"], look: ["ちかくでは、はなびらに ほそい すじ。", "ここからは、ちがう もようが ならんで みえる。"] }
};
function familyGardenGuideMarkup(guide, choice, base) {
  const { parent, child, memory, key, memoryKey, memories, candidates } = guide, listen = memory.approach === "listen";
  const observations = memories.length > 1 ? `<div class="leaf-gift-choices" role="group" aria-label="どの おもいで？">${memories.map((item) => {
    const pressed = item.memoryKey === memoryKey;
    return `<button type="button" data-family-guide-memory="${esc2(item.memoryKey)}" aria-pressed="${pressed}">${pressed ? '<span aria-hidden="true">✓ </span>' : ""}${esc2(item.memory.observation)}</button>`;
  }).join("")}</div>` : "";
  const button = (id, label2) => `<button type="button" data-family-guide-choice="${id}" aria-pressed="${id === choice}">${label2}</button>`;
  const follow = choice === "follow";
  const portrait3 = (bird3, pose, attribute) => renderGardenBirdSprite(bird3.color, bird3.id, { base, pose, stage: bird3.stage }).replace("data-garden-bird-id=", attribute + "=");
  const sprite = (bird3, role, pose, left, top) => `<span class="keepsake-bird" data-family-guide-role="${role}" style="left:${left}%;top:${top}%" aria-hidden="true">${portrait3(bird3, pose, "data-family-guide-bird")}</span>`;
  const childAction = memory.actions[1], gesture = familyGuideGestures[childAction];
  const name = observations ? "" : `<strong>${esc2(memory.observation)}</strong><br>`;
  const comparable = (b) => b.name.normalize("NFKC").replace(/\s+/g, "");
  const label = (b) => esc2(b.name) + (candidates.some((item) => item.child.id !== b.id && comparable(item.child) === comparable(b)) ? "（番号 " + esc2(b.id.slice(1)) + "）" : "");
  const options = candidates.length > 1 ? `<div role="group" aria-label="あんないは だれ？">${name}<span>あんないは だれ？</span><div class="leaf-gift-choices" style="grid-template-columns:minmax(0,1fr)">${candidates.map((item) => {
    const hint = familyGuideGestures[item.memory.actions[1]], pressed = item.child.id === child.id;
    return `<button type="button" data-family-guide-child="${esc2(item.child.id)}" aria-pressed="${pressed}" style="display:grid;grid-template-columns:28px minmax(0,1fr);align-items:center;gap:.45rem;text-align:left"><span aria-hidden="true">${portrait3(item.child, hint.pose, "data-family-guide-candidate-bird")}</span><span>${pressed ? '<span aria-hidden="true">✓ </span>' : ""}${label(item.child)}<small>${hint.short}</small></span></button>`;
  }).join("")}</div></div>` : "";
  const cue = options || `<p data-family-guide-cue="${childAction}" style="display:grid;grid-template-columns:36px minmax(0,1fr);align-items:center;gap:.45rem"><span aria-hidden="true">${portrait3(child, gesture.pose, "data-family-guide-cue-bird")}</span><span>${name}${esc2(child.name)}が ${gesture.cue}</span></p>`;
  const childPose = follow ? childAction === "talk" ? "left" : childAction === "rest" ? "right" : listen ? "right" : "peck" : childAction === "rest" ? "rest" : listen || childAction === "talk" ? "left" : "right";
  const parentPose = follow ? "right" : parent.personality.caution > parent.personality.curiosity ? "rest" : "tilt";
  const detail = familyGuideDetails[memory.path][memory.approach][follow ? 0 : 1];
  const scene3 = choice ? `<div role="status" data-family-guide-result="${choice}"><p>${gesture[choice]} <span data-family-guide-detail>${detail}</span></p><div class="expedition-keepsake"><div class="expedition-keepsake-art" data-keepsake-place="${memory.path}"><img class="keepsake-paper" src="${esc2(base)}game-art/keepsakes/${memory.path}.webp" width="960" height="960" alt="" loading="lazy" draggable="false">${sprite(parent, "parent", parentPose, follow ? 12 : 19, follow ? 17 : 9)}${sprite(child, "child", childPose, follow ? 57 : 46, 9)}${observationStamp(memory, follow)}<span class="keepsake-lettering"><span class="keepsake-title">${esc2(memory.observation)}</span></span></div></div></div>` : "";
  return `<section data-family-guide-key="${esc2(key)}" data-family-guide-selected="${esc2(memoryKey)}" data-family-guide-selected-child="${esc2(child.id)}"><h4 tabindex="-1">${label(child)}が あんないするよ</h4>${observations}${cue}<div class="leaf-gift-choices">${button("follow", "あとを ついていく")}${button("stay", listen ? "ここで いっしょに きく" : "ここで いっしょに みる")}</div>${scene3}</section>`;
}
function renderExpedition(w, { base = "/buncho-ureshi/", celebrationId = null, familyGuide = null, guideChoice = null } = {}) {
  if (!w.encounters.garden.open) return "";
  const s = expeditionStatus(w), e = s.entry;
  const active = e && e.completedTick === null;
  const revisited = w.expedition?.entries.find((entry) => entry.revisitApproach && entry.gardenId === w.encounters.garden.id && celebrationId === `${entry.id}:revisit`);
  const blocked = w.paused ? "いまは おやすみちゅう。さいかいしたら つづきを みよう。" : !s.safe ? "いまは ほかの とりとの やりとりちゅう。おちついたら ここへ もどってね。" : "";
  let body = "";
  if (w.paused) body = "<div data-expedition-unavailable>" + pausedEventMessage() + "</div>";
  else if (blocked) body = `<p data-expedition-unavailable>${blocked}</p>`;
  else if (revisited) body = revisitResult(revisited, base);
  else if (active && e.gardenId !== w.encounters.garden.id) body = `<p>たんけんの つづきは「${esc2(gardenById(e.gardenId)?.name || "もとの にわ")}」にあるよ。いつ もどっても だいじょうぶ。</p><button type="button" data-expedition-go-garden="${esc2(e.gardenId)}">つづきの にわへ</button>`;
  else if (active && e.approach === null) body = scene(e, base) + `<p class="expedition-step">たんけんちゅう · ${EXPEDITION_PATH_LABELS[e.path]}</p>` + trailConversation(e);
  else if (active) body = scene(e, base) + `<h4>${EXPEDITION_PATH_LABELS[e.path]}</h4>` + expeditionNarrative(e) + result(e, base) + `<p>この はっけんを にっきに のこそう。</p><div class="leaf-gift-choices"><button type="button" data-expedition-complete>おもいでを もちかえる</button>${expeditionObservation(e) ? `<button type="button" data-expedition-choice="${e.approach === "listen" ? "look" : "listen"}">${e.approach === "listen" ? "こんどは よく みる" : "こんどは みみを すます"}</button>` : ""}<button type="button" data-expedition-later>つづきは あとで</button></div>`;
  else if (e && e.completedTick !== null && e.id === celebrationId) body = `<div class="expedition-celebration" role="status"><p class="expedition-step">たんけんの おもいで</p><h4>いっしょに みつけたね！</h4>${scene(e, base)}${result(e, base)}${returnConversation(e)}<p class="leaf-gift-note">${e.goldAward} Gold を うけとりずみ。おもいでは にっきに のこったよ。</p></div><div class="leaf-gift-choices">${diaryButton()}<button type="button" data-expedition-next>${s.remaining.length ? "べつの たんけんを みる" : "にわへ もどる"}</button></div>`;
  else if (s.phase === "complete") body = `<p>みっつの たんけんが、おもいでに なったよ。ふたりで みつけたものは、にっきで いつでも よみかえせるよ。</p>${e ? scene(e, base) + result(e, base) : ""}${diaryButton()}`;
  else if (s.known.length < 2) body = '<p>にわの ともだちと おはなししたり、あそんだりしてみよう。ふたりと こうりゅうしたら、たんけんに さそえるよ。</p><p class="leaf-gift-note">なかよしの てんすうは ひつようないよ。いそがなくて だいじょうぶ。</p>';
  else {
    const choose = (i) => storyFriendPicker("expedition", i, s.known, { base });
    body = `${e ? "<p>おもいでを にっきに のこしたよ。べつの みちも、すきなときに たのしもう。</p>" + diaryButton() : ""}<p>こうりゅうした ともだちを ふたり さそおう。すきなことが ちがうと、はっけんも かわるよ。</p><div class="expedition-invitations">${choose(0)}${choose(1)}</div><p>どこを たんけんする？</p><div class="leaf-gift-choices">${s.remaining.map((path) => `<button type="button" data-expedition-start="${path}">${EXPEDITION_PATH_LABELS[path]}<small>${hints[path]}</small></button>`).join("")}<button type="button" data-expedition-later>いまは みおくる</button></div>${storyRewardNote("どの みちも おれいは おなじ。ひとつの みちは いちどだけ、2 Gold と ふたりの なかよし +1。Gems は つかわないよ。まちじかんも ないよ。", "expedition-reward")}`;
  }
  if (s.safe && !active) body = discoveryPlay(w, base) + body;
  if (!revisited) body += revisitChoices(w, s);
  if (!body.includes("data-story-scene=")) body = gardenStoryArt("expedition", { base, actors: e ? e.actorIds.map(bird) : [] }) + body;
  if (familyGuide) body = (familyGuide.exchange ? familyExchangeMarkup(familyGuide.exchange) : "") + familyGardenGuideMarkup(familyGuide, guideChoice, base) + body;
  return `<details name="garden-story" class="leaf-gift expedition-gift" data-garden-details="expedition" data-expedition-world="${esc2(w.worldId)}" data-expedition-revision="${w.revision}"><summary aria-label="鳥たちの小さな探検をひらく" title="鳥たちの小さな探検">${eventIcon(base)}<span class="garden-story-label" aria-hidden="true">たんけん</span></summary><div class="leaf-gift-content"><header class="garden-story-header"><h3 class="garden-story-title">${title}</h3><button type="button" class="garden-story-close" data-garden-story-close aria-label="探検を閉じる"><span aria-hidden="true">×</span><span>とじる</span></button></header>${body}</div></details>`;
}
function expeditionStudioSeed(w, key) {
  const [id, requested] = String(key || "").split(":");
  const source = w.expedition?.entries?.find((entry) => entry.id === id);
  const approach = requested || source?.approach, e = source && { ...source, approach };
  if (!e || !Number.isSafeInteger(e.completedTick) || e.completedTick < 0 || !expeditionObservation(e) || !Array.isArray(e.actorIds) || e.actorIds.length !== 2 || e.actorIds[0] === e.actorIds[1]) return null;
  if (!expeditionObservations(source).some((x) => x.approach === approach)) return null;
  const actors = e.actorIds.map(bird);
  if (actors.some((b) => !b)) return null;
  const picture = observationPictures[e.path]?.[e.approach];
  if (!picture) return null;
  return { source: "game", event: "expedition", observation: e.path + ":" + e.approach, title: picture[0], birds: actors.map((b) => ({ id: b.id, name: b.name, color: b.appearance.color, stage: "adult" })) };
}
function diaryDiscovery(w, key) {
  for (const entry of w.expedition?.entries || []) {
    if (entry.completedTick === null) continue;
    for (const observation of expeditionObservations(entry)) {
      const recordedKey = observation.approach === entry.approach ? entry.id : entry.id + ":" + observation.approach;
      if (recordedKey === key) return { key, label: observation.label, choice: "discovery:" + key };
    }
  }
  return null;
}
function renderExpeditionDiary(w, { base = "/buncho-ureshi/", shareDiscovery = () => "", playTogether = () => "" } = {}) {
  const entries = w.expedition?.entries || [];
  if (!entries.length) return "";
  return `<section class="leaf-gift leaf-gift-diary expedition-diary"><h3>${title}</h3><ol>${entries.map((e) => `<li><h4>${EXPEDITION_PATH_LABELS[e.path]}</h4>${e.completedTick !== null ? playTogether(e.id) : ""}<p>${e.actorIds.map((id) => esc2(bird(id)?.name || "ともだち")).join(" と ")}</p>${e.approach === null ? "<p>ふたりで みちの ひみつを さがしているよ。はっけんは、つづきを たのしんでから。</p>" : expeditionObservations(e).map((o) => {
    const view = { ...e, approach: o.approach }, key = o.approach === e.approach ? e.id : e.id + ":" + o.approach;
    return `<div data-expedition-diary-observation="${o.approach}">${expeditionNarrative(view)}${result(view, base)}${e.completedTick !== null ? shareDiscovery(key) : ""}${expeditionStudioSeed(w, key) ? `<button type="button" data-game-expedition-art="${esc2(key)}">${esc2(o.label)}を こうぼうで えにする</button>` : ""}</div>`;
  }).join("")}${e.completedTick === null ? `<p>つづきは いつでも だいじょうぶ。</p><button type="button" data-expedition-go-garden="${esc2(e.gardenId)}" data-expedition-world="${esc2(w.worldId)}">たんけんの にわへ</button>` : `<p class="leaf-gift-note">おもいでを もちかえったよ。${e.goldAward} Gold を うけとりずみ。おれいは いちどだけだよ。</p>`}</li>`).join("")}</ol></section>`;
}

// garden-showcase-ui.js
import { GARDEN_REGULARS as GARDEN_REGULARS2 } from "../../src/garden-friends.js?v=7690c4d4db2e";
import { gardenById as gardenById2 } from "../../src/data/gardens.js?v=7690c4d4db2e";
import { showcaseStatus, SHOWCASE_THEMES, SHOWCASE_ITEMS } from "../../src/garden-showcase.js?v=7690c4d4db2e";
var esc3 = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var bird2 = (id) => GARDEN_REGULARS2.find((r) => r.id === id);
var title2 = "<ruby>庭<rt>にわ</rt></ruby>の<ruby>発表会<rt>はっぴょうかい</rt></ruby>";
var SHOWCASE_LABELS = Object.freeze({ song: "うた", discovery: "みつけたもの", style: "おしゃれ" });
var themeHints = { song: "ふたりの すきな おとを かさねよう", discovery: "あの はっけんを みんなに はなそう", style: "ふたりらしい すがたを おひろめしよう" };
var favorites2 = { chat: "おはなしが すき", watch: "よく みるのが すき", play: "あそぶのが すき" };
var icons = { ribbon: "❀", bell: "♪", frame: "▧" };
var art2 = () => '<svg class="leaf-gift-art" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><path d="M13 28Q48 43 83 28M18 29V70M78 29V70" fill="none" stroke="#82694e" stroke-width="3" stroke-linecap="round"/><path d="m24 33 13 3-8 13Zm24 6 13-2-5 14Zm21-5 10-3-2 14Z" fill="#c88e74"/><path d="M20 73h56" stroke="#82694e" stroke-width="5" stroke-linecap="round"/><path d="M48 55v12m0-12 11-3v12" fill="none" stroke="#647c61" stroke-width="3"/><ellipse cx="43" cy="68" rx="6" ry="4" fill="#647c61"/><ellipse cx="54" cy="65" rx="6" ry="4" fill="#647c61"/></svg>';
var eventIcon2 = (base) => `<img class="leaf-gift-art garden-botanical-icon" data-event-icon="06-showcase" src="${esc3(base)}game-art/event-icons/botanical-showcase-v1.png" width="192" height="192" alt="" aria-hidden="true" draggable="false" decoding="async">`;
function stage(e, base) {
  return `<div class="showcase-stage story-showcase-stage" data-theme="${esc3(e.theme)}" data-decor="${esc3(e.itemId || "none")}" role="img" aria-label="${e.actorIds.map((id) => esc3(bird2(id)?.name || "ともだち")).join("と")}の ${SHOWCASE_LABELS[e.theme]}の ぶたい"><img class="story-scene-backdrop" src="${esc3(base)}game-art/event-scenes/showcase-v1.webp" width="960" height="640" alt="" draggable="false" decoding="async">${e.actorIds.map((id, i) => {
    const b = bird2(id), color = ["white", "sakura", "silver", "cinnamon"].includes(b?.appearance?.color) ? b.appearance.color : "white";
    return `<figure class="showcase-performer" data-showcase-performer="${esc3(id)}"><img src="${esc3(base)}game-art/${color}.webp" width="1160" height="1359" alt="" draggable="false"><figcaption>${esc3(b?.name || "ともだち")}</figcaption></figure>`;
  }).join("")}${e.itemId === "ribbon" ? '<span class="showcase-ribbon" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' : e.itemId ? `<span class="showcase-prop showcase-prop-${esc3(e.itemId)}" aria-hidden="true">${e.itemId === "bell" ? "♩" : "✧"}</span>` : ""}</div>`;
}
function showcaseNarrative(w, e) {
  if (!e) return "";
  const a = bird2(e.actorIds[0]), b = bird2(e.actorIds[1]);
  const lines = { song: { chat: "「おはなしみたいに、ひとこえずつ うたってみよう」", watch: "「かぜの おとを きいてから、そっと はじめよう」", play: "「トントン、ちいさな リズムも いっしょに！」" }, discovery: { chat: "「みつけたときの おはなしを、みんなに きいてほしいな」", watch: "「この ちいさな もよう。そばで みると、おもしろいよ」", play: "「あのときの ポーズを まねしたら、おもいだせるかな？」" }, style: { chat: "「となりに いてくれると、じぶんらしく いられるね」", watch: "「いろの ちがいも、はねの かたちも、みんな すてきだね」", play: "「むきを かえると、ほら！ べつの すてきが みつかった」" } };
  const reply = { chat: "「ふたりの おはなしが、みんなの おもいでに なったね」", watch: "「きみの すてきなところ、また ひとつ みつけたよ」", play: "「ぴったりじゃなくても たのしいね。また いっしょに やろう！」" };
  const memory = e.leafMemory === "deliver" ? "あの はっぱを とどけた日の ゆうきが、きょうの ひとこえを おしてくれた。" : e.leafMemory === "display" ? "はっぱを かざって まった日のように、ふたりの ペースで はじめた。" : "";
  const discovery = w.expedition?.entries?.find((x) => x.id === e.discoveryId && x.completedTick !== null);
  const item = SHOWCASE_ITEMS.find((x) => x.id === e.itemId);
  return `<div class="showcase-dialogue"><p><strong>${esc3(a?.name || "ともだち")}</strong>${lines[e.theme]?.[a?.favorite] || lines.song.watch}</p><p><strong>${esc3(b?.name || "ともだち")}</strong>${reply[b?.favorite] || reply.watch}</p></div>${memory ? `<p class="showcase-memory">${memory}</p>` : ""}${discovery ? `<p class="showcase-memory">「${esc3(expeditionDiscovery(discovery)[0])}」も ぶたいへ。あの日の はっけんを、きょうは みんなと わけあった。</p>` : ""}${item ? `<p class="showcase-memory">${esc3(item.name)}が ふたりの ぶたいを いろどった。${item.id === "bell" ? "ちいさな おとが、はじめの あいずになった。" : item.id === "frame" ? "たいせつな はっけんを、そっと かざって みせた。" : "やさしい いろが、ふたりの すがたを ひきたてた。"}</p>` : ""}`;
}
function result2(w, e, base) {
  const discovery = w.expedition?.entries?.find((x) => x.id === e.discoveryId && x.completedTick !== null);
  return `<section class="showcase-result"><p class="expedition-step">ふたりの ${SHOWCASE_LABELS[e.theme]}の おもいで</p>${stage(e, base)}${showcaseNarrative(w, e)}${e.theme === "discovery" && discovery ? `<div class="expedition-keepsake">${expeditionKeepsakeArt(discovery, base)}</div>` : ""}</section>`;
}
function shop(w, s) {
  return `<details class="showcase-shop" data-garden-details="showcase-shop"><summary>ちいさなおみせを のぞく</summary><h4><ruby>庭<rt>にわ</rt></ruby>の<ruby>小<rt>ちい</rt></ruby>さなお<ruby>店<rt>みせ</rt></ruby></h4><p class="showcase-intro">かざりが なくても、どの はっぴょうも たのしめるよ。かざりは いちど もらうと、ずっと つかえるよ。</p><p class="leaf-gift-note">もっている Gold：${w.economy.gold} · はっけんとの こうかんでも、にっきの おもいでは きえないよ。</p><ul class="showcase-stock">${SHOWCASE_ITEMS.map((item) => {
    const owned = s.owned.includes(item.id), discovery = w.expedition?.entries?.find((e) => e.path === item.path && e.completedTick !== null), usable2 = s.safe && s.unlocked && s.phase !== "active";
    return `<li><span class="showcase-item-icon" aria-hidden="true">${icons[item.id] || "✧"}</span><h5>${esc3(item.name)}</h5><p>${esc3(item.description)}<br>もっている かず：${owned ? 1 : 0}</p><div class="showcase-buy-options">${owned ? '<p class="showcase-owned">✓ もっているよ。はっぴょうで えらべるよ。</p>' : `<button type="button" data-showcase-buy="${esc3(item.id)}" data-showcase-payment="gold" ${!usable2 || w.economy.gold < item.gold ? "disabled" : ""}>${item.gold} Gold で もらう${w.economy.gold < item.gold ? "（Gold が たりないよ）" : ""}</button><button type="button" data-showcase-buy="${esc3(item.id)}" data-showcase-payment="discovery" ${!usable2 || !discovery ? "disabled" : ""}>${discovery ? `「${esc3(expeditionDiscovery(discovery)[0])}」を おてほんに つくる（0 Gold）` : `${{ brook: "みずべ", grove: "こかげ", flower: "はな" }[item.path]}の たんけんが おわると つくれるよ`}</button>`}</div></li>`;
  }).join("")}</ul></details>`;
}
function renderShowcase(w, { base = "/buncho-ureshi/", celebration = null } = {}) {
  if (!w.encounters.garden.open) return "";
  const s = showcaseStatus(w), e = s.entry;
  let body = "";
  if (w.paused) body = "<div data-showcase-unavailable>" + pausedEventMessage() + "</div>";
  else if (!s.safe) body = '<h4>ほかの とりとの やりとりちゅう</h4><p data-showcase-unavailable>いまは はっぴょうを はじめられないよ。にわに もどって、とりとの やりとりを おえてから、この アイコンを ひらいてね。</p><button type="button" data-garden-story-close>にわに もどる</button>';
  else if (!s.unlocked) {
    const leaf = w.leafEvent?.entry?.completedTick != null, expedition = (w.expedition?.entries || []).some((x) => x.completedTick !== null);
    const checks = [[leaf, "はっぱの おくりものを おえる"], [expedition, "たんけんを ひとつ おえる"], [s.known.length >= 2, "ともだち ふたりと こうりゅうする"]];
    body = '<h4>はっぴょうかいの じゅんびちゅう</h4><p>つぎの みっつが そろうと、はっぴょうかいと おみせで あそべるよ。</p><ul class="showcase-progress">' + checks.map(([done, label]) => '<li data-complete="' + done + '">' + (done ? "✓ できた：" : "これから：") + label + "</li>").join("") + '</ul><p class="showcase-intro">つぎは、' + (!leaf ? "はっぱの アイコンから おくりものの おはなしを すすめよう。" : !expedition ? "たんけんの アイコンから ひとつ おもいでを もちかえろう。" : "にわの ともだちと おはなししたり あそんだりしよう。（いま " + Math.min(s.known.length, 2) + "／2わ）") + '</p><button type="button" data-garden-story-close>にわに もどって すすめる</button><p class="leaf-gift-note">さんかは むりょう。じかんの きまりも ないよ。</p>';
  } else if (s.phase === "active" && e.gardenId !== w.encounters.garden.id) body = `<p>「${esc3(gardenById2(e.gardenId)?.name || "もとの にわ")}」で、はっぴょうの つづきを まっているよ。</p><button type="button" data-showcase-go-garden="${esc3(e.gardenId)}">つづきの にわへ</button>`;
  else if (s.phase === "active") body = `<p class="expedition-step">ふたりの ${SHOWCASE_LABELS[e.theme]}の はっぴょう</p>${result2(w, e, base)}<div class="leaf-gift-choices"><button type="button" data-showcase-complete>はくしゅを おくって、おもいでにする</button><button type="button" data-garden-story-close>つづきは あとで</button></div><p class="leaf-gift-note">とじても、つづきから たのしめるよ。</p>`;
  else if (celebration) body = `${result2(w, celebration, base)}<p class="leaf-gift-note">この はっぴょうを たのしんだよ。さいしょの おもいでは にっきに のこっているよ。</p><div class="leaf-gift-choices"><button type="button" data-showcase-diary>にっきの おもいでを みる</button><button type="button" data-showcase-next>はっぴょうと おみせへ</button></div>`;
  else {
    const select = (i) => storyFriendPicker("showcase", i, s.known, { base });
    body = `<h4>きょうは なにを おひろめする？</h4><p class="showcase-intro">じょうずに できたかより、ふたりらしさが たからもの。おなじ テーマでも、ともだちが かわると おはなしも かわるよ。</p><ul class="showcase-progress">${SHOWCASE_THEMES.map((t) => `<li data-complete="${s.completed.includes(t)}">${s.completed.includes(t) ? "✓ " : ""}${SHOWCASE_LABELS[t]}</li>`).join("")}</ul><div class="showcase-form">${select(0)}${select(1)}<label for="showcase-item">ぶたいの かざり</label><select id="showcase-item" data-showcase-item><option value="">かざりなし（むりょう）</option>${SHOWCASE_ITEMS.filter((i) => s.owned.includes(i.id)).map((i) => `<option value="${esc3(i.id)}">${esc3(i.name)}</option>`).join("")}</select></div><div class="showcase-themes">${SHOWCASE_THEMES.map((t) => `<button type="button" data-showcase-start="${t}">${SHOWCASE_LABELS[t]}${s.completed.includes(t) ? "を もういちど" : "を はっぴょうする"}<small>${themeHints[t]}</small></button>`).join("")}</div>${storyRewardNote(`さんかは 0 Gold・0 Gems。みっつの テーマを はじめて そろえると 5 Gems。くりかえしは、おかねや なかよしの てんすうを ふやさず たのしめるよ。${s.completed.length === 3 ? "みっつの おもいでは そろっているよ。" : ""}`, "showcase-reward")}${shop(w, s)}`;
  }
  if (!body.includes("story-showcase-stage")) body = gardenStoryArt("showcase", { base }) + body;
  return `<details name="garden-story" class="leaf-gift showcase-gift" data-garden-details="showcase" data-showcase-world="${esc3(w.worldId)}" data-showcase-revision="${w.revision}"><summary aria-label="庭の発表会と小さなお店をひらく" title="庭の発表会と小さなお店">${eventIcon2(base)}<span class="garden-story-label" aria-hidden="true">発表会</span></summary><div class="leaf-gift-content"><header class="garden-story-header"><h3 class="garden-story-title">${title2}と お<ruby>店<rt>みせ</rt></ruby></h3><button type="button" class="garden-story-close" data-garden-story-close aria-label="発表会とお店を閉じる"><span aria-hidden="true">×</span><span>とじる</span></button></header>${body}</div></details>`;
}
function renderShowcaseDiary(w, { base = "/buncho-ureshi/" } = {}) {
  const entries = w.showcase?.entries || [];
  if (!entries.length) return "";
  return `<section class="leaf-gift leaf-gift-diary showcase-diary"><h3>${title2}の おもいで</h3><p>さいしょの はっぴょうを、たいせつに のこしたよ。</p><ol>${entries.map((e) => `<li>${result2(w, e, base)}<button type="button" data-showcase-go-garden="${esc3(e.gardenId)}" data-showcase-world="${esc3(w.worldId)}">この おもいでの にわへ</button></li>`).join("")}</ol></section>`;
}

// garden-leaf-event-ui.js
import { gardenById as gardenById3 } from "../../src/data/gardens.js?v=7690c4d4db2e";
import { leafEventStatus, LEAF_EVENT_ENABLED } from "../../src/garden-leaf-event.js?v=7690c4d4db2e";
var esc4 = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var title3 = "<ruby>落<rt>お</rt></ruby>ち<ruby>葉<rt>ば</rt></ruby>のおくりもの";
var leafArt = () => '<svg class="leaf-gift-art" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><path d="M22 76C5 45 35 13 78 15C79 55 58 85 22 76Z" fill="#c89855" stroke="#766144" stroke-width="2"/><path d="M17 85L65 29M28 71L27 49M42 56L42 35M41 55L62 55M53 41L70 41" fill="none" stroke="#795e3e" stroke-width="2" stroke-linecap="round"/></svg>';
var eventIcon3 = (base) => `<img class="leaf-gift-art garden-botanical-icon" data-event-icon="06-leaf" src="${esc4(base)}game-art/event-icons/botanical-leaf-v1.png" width="192" height="192" alt="" aria-hidden="true" draggable="false" decoding="async">`;
var portrait2 = (bird3, base, side) => bird3 ? `<figure class="leaf-gift-bird ${side}"><img src="${esc4(base)}game-art/${["white", "sakura", "silver", "cinnamon"].includes(bird3.appearance?.color) ? bird3.appearance.color : "white"}.webp" width="1160" height="1359" alt="" draggable="false"><figcaption>${esc4(bird3.name)}</figcaption></figure>` : "";
var scene2 = (status, base) => gardenStoryArt("leaf", { base, actors: [status.source, status.recipient] });
function leafGiftNarrative(status, { thanks = false } = {}) {
  const e = status.entry, a = esc4(status.source?.name || "ともだち"), b = esc4(status.recipient?.name || "ともだち");
  if (!e || !e.choice) return `${a}が、きれいな はっぱを みつけたよ。だれかに あげたいけれど、ちょっぴり どきどき。${b}は よろこんでくれるかな？`;
  const kind = e.branch || status.recipient?.favorite || "watch";
  if (e.choice === "deliver") return thanks ? `${b}が、はっぱを たいせつにしていたよ。${kind === "play" ? "はっぱの かげで あそんだ おはなしを きかせてくれた。" : kind === "chat" ? "「あのとき、いっしょに きてくれて ありがとう」と おはなししてくれた。" : "はっぱの すじを じっとみて、にっこりしてくれた。"} ${a}も、もう どきどきしていないみたい。` : `${a}と いっしょに、${b}へ はっぱを とどけた。${kind === "play" ? "くるりと はっぱを かたむけて、かげの かたちを みせてくれた。" : kind === "chat" ? "「どこで みつけたの？」と、おしゃべりが はじまった。" : "しずかに となりに すわって、はっぱを ながめた。"}`;
  return thanks ? `${b}が、かざった はっぱを みつけてくれた。${kind === "play" ? "そのそばで、かげを おいかけて あそんでいたよ。" : kind === "chat" ? "「すてきな はっぱだね」と、${a}に あいさつしてくれた。".replace("${a}", a) : "となりに ちいさな はっぱを そえてくれたよ。"} じぶんの ペースで まっていた ${a}も、うれしそう。` : `${a}と、はっぱを にわに かざった。むりに こえを かけなくても だいじょうぶ。${b}が みつけてくれるのを、のんびり まとう。`;
}
function renderLeafGift(w, { base = "/buncho-ureshi/" } = {}) {
  const s = leafEventStatus(w);
  if (!LEAF_EVENT_ENABLED || !w.encounters.garden.open) return "";
  const blocked = w.paused ? "いまは おやすみちゅう。さいかいしたら おはなしできるよ。" : w.encounters.raptor?.active || w.encounters.crow?.active ? "いまは ほかの とりが きているよ。おちついたら おはなしを みよう。" : w.encounters.active ? "まずは おきゃくさまとの おはなしを おえてから、ここへ もどってね。" : s.phase !== "complete" && s.entry && s.entry.gardenId !== w.encounters.garden.id ? `この おはなしは「${esc4(gardenById3(s.entry.gardenId)?.name || "もとの にわ")}」で つづくよ。にっきから その にわへ いけるよ。` : s.phase === "unavailable" ? "いまは はっぱを みつける ともだちが いないみたい。べつの にわへ あそびに いってみよう。" : "";
  const waiting = s.phase === "waiting", complete = s.phase === "complete";
  let body = "";
  if (w.paused) body = "<div data-leaf-unavailable>" + pausedEventMessage() + "</div>";
  else if (blocked) body = `<p data-leaf-unavailable>${blocked}</p>`;
  else if (s.phase === "available") body = '<p>はっぱを みつけた ともだちがいるよ。</p><button type="button" data-leaf-start>そっと よってみる</button>';
  else if (s.phase === "choice") body = scene2(s, base) + `<p>${leafGiftNarrative(s)}</p><div class="leaf-gift-choices"><button type="button" data-leaf-choice="deliver"><ruby>一緒<rt>いっしょ</rt></ruby>に<ruby>届<rt>とど</rt></ruby>ける<small>そばで ゆうきを わけよう</small></button><button type="button" data-leaf-choice="display"><ruby>庭<rt>にわ</rt></ruby>に<ruby>飾<rt>かざ</rt></ruby>って<ruby>待<rt>ま</rt></ruby>つ<small>そのこの ペースを だいじに</small></button><button type="button" data-leaf-choice="later">あとで<ruby>考<rt>かんが</rt></ruby>える</button></div><p class="leaf-gift-note">いつ きめても だいじょうぶ。どちらを えらんでも、おれいは おなじだよ。</p>`;
  else if (waiting) body = scene2(s, base) + `<p>${leafGiftNarrative(s)}</p><p>また このにわに あそびにきたら、つづきを みてみよう。いそがなくて いいよ。</p>`;
  else if (s.phase === "ready") body = scene2(s, base) + `<p>はっぱの おはなしに、つづきが あるみたい。</p><button type="button" data-leaf-complete>ともだちの ようすを みる</button>`;
  else if (complete && s.entry.gardenId !== w.encounters.garden.id) body = "<p>この おはなしは おわって、おもいでに なったよ。にっきで よみかえせるよ。ふたりに また あったら、いつもの おはなしも してみてね。</p>";
  else if (complete) body = scene2(s, base) + `<p>${leafGiftNarrative(s, { thanks: true })}</p><p>はっぱの しおりが、おもいでに なったよ。ふたりに また あったら、いつもの おはなしも してみてね。</p>${storyRewardNote(`おれいの ${s.entry.goldAward} Gold と、にわの なかよし +2 は いちどだけ。にっきにも のこしたよ。`, "leaf-reward")}<button type="button" data-leaf-display="${!s.entry.displayed}" aria-pressed="${s.entry.displayed}">${s.entry.displayed ? "しおりを しまう" : "しおりを にわに かざる"}</button>`;
  if (!body.includes("data-story-scene=")) body = (complete && s.entry.gardenId !== w.encounters.garden.id ? gardenStoryArt("leaf", { base }) : scene2(s, base)) + body;
  return `<details name="garden-story" class="leaf-gift" data-garden-details="leaf-gift" data-leaf-world="${esc4(w.worldId)}" data-leaf-revision="${w.revision}"><summary aria-label="落ち葉のおくりものをひらく" title="落ち葉のおくりもの">${eventIcon3(base)}<span class="garden-story-label" aria-hidden="true">はっぱ</span></summary><div class="leaf-gift-content"><header class="garden-story-header"><h3 class="garden-story-title">${title3}</h3><button type="button" class="garden-story-close" data-garden-story-close aria-label="落ち葉のおくりものを閉じる"><span aria-hidden="true">×</span><span>とじる</span></button></header>${body}</div></details>`;
}
var bookmarkArt = (base) => `<img class="leaf-bookmark-object" src="${esc4(base)}game-art/keepsakes/pressed-leaf.webp" alt="" draggable="false" decoding="async">`;
function renderLeafKeepsake(w, { base = "/buncho-ureshi/" } = {}) {
  const e = w.leafEvent?.entry;
  return LEAF_EVENT_ENABLED && e?.displayed && e?.gardenId === w.encounters.garden.id ? `<div class="leaf-gift-keepsake" data-garden-bookmark hidden role="img" aria-label="おもいでの はっぱの しおり"><span class="leaf-bookmark-stand" aria-hidden="true"></span>${bookmarkArt(base)}</div>` : "";
}
function renderLeafDiary(w, { base = "/buncho-ureshi/" } = {}) {
  const s = leafEventStatus(w);
  if (!s.entry) return "";
  return `<section class="leaf-gift leaf-gift-diary"><h3>${title3}</h3><button type="button" data-leaf-go-garden="${esc4(s.entry.gardenId)}" data-leaf-world="${esc4(w.worldId)}">この おはなしの にわへ</button><ol>${s.entry.diary.map((d) => `<li>${d.kind === "found" ? "はっぱを みつけた ともだち。どうしようか、ゆっくり かんがえよう。" : leafGiftNarrative(s, { thanks: d.kind === "thanks" })}</li>`).join("")}</ol>${s.phase === "complete" ? `<div class="leaf-gift-diary-keepsake">${bookmarkArt(base)}<p>はっぱの しおり<br>あのときの やさしさを、ずっと。</p></div>` : ""}</section>`;
}

// collection-ending-player.js
import { encounterFriendship } from "../../src/encounters.js?v=7690c4d4db2e";
import { collectionEndingStatus, pendingCollectionEnding, claimCollectionEnding, recordCollectionEndingPlayback, releaseCollectionEnding } from "../../src/collection-endings.js?v=7690c4d4db2e";
var MOVIES = Object.freeze({ garden: "omochi-ending02-revised-87.mp4", crows: "omochi-ending03-approved-40.mp4", raptors: "raptors-v5.mp4", "garden-tour": "buncho-ending-01-rich-final-review.mp4" });
var TITLES = { "garden-tour": "どこへ行っても、帰る場所", garden: "<ruby>庭<rt>にわ</rt></ruby>の<ruby>鳥<rt>とり</rt></ruby>との<ruby>出会<rt>であ</rt></ruby>い", crows: "カラスたちとの<ruby>出会<rt>であ</rt></ruby>い", raptors: "<ruby>大空<rt>おおぞら</rt></ruby>の<ruby>鳥<rt>とり</rt></ruby>たちとの<ruby>出会<rt>であ</rt></ruby>い" };
var FRIENDSHIP_MOVIES = Object.freeze({
  "hooded-siskin": Object.freeze({
    bird: "ズグロヒワ",
    title: "ズグロヒワと なかよしになった記念",
    file: "friendship-hooded-siskin-cc-by-nc.mp4",
    independentTitleCard: "friendship-hooded-siskin-card-logo09.webp",
    copy: "黒い頭、ひかる黄色。枝から、草のそばへ。",
    source: "https://archive.org/details/fefdba/",
    sourceTitle: "Flora & Fauna di Buenos Aires",
    license: "https://creativecommons.org/licenses/by-nc/3.0/",
    licenseLabel: "CC BY-NC 3.0",
    creator: "Gabriele Magurno / Quarto D Bue",
    place: "アルゼンチン・ブエノスアイレス州（原典は2014年撮影）",
    edit: "原典13分37.5秒から原速の15秒を縦画面に切り出し、原音を除いています。映像は非営利用途に限ります。ゲームのタイトルカードは別の作品です。"
  }),
  "eurasian-tree-sparrow": Object.freeze({
    bird: "スズメ",
    title: "スズメと なかよしになった記念",
    file: "friendship-eurasian-tree-sparrow-logo09.mp4",
    source: "https://commons.wikimedia.org/wiki/File:Eurasian_tree_sparrows_(Passer_montanus)_in_Japan.webm",
    license: "https://creativecommons.org/licenses/by/4.0/",
    licenseLabel: "CC BY 4.0",
    creator: "The Nature Box",
    place: "城北中央公園（東京都、2016年）"
  }),
  "eurasian-bullfinch": Object.freeze({
    bird: "ウソ",
    title: "ウソと なかよしになった記念",
    file: "friendship-eurasian-bullfinch-logo09.mp4",
    source: "https://commons.wikimedia.org/wiki/File:Male_bullfinch_(Pyrrhula_pyrrhula)_feeding_on_sunflower_seed.webm",
    license: "https://creativecommons.org/licenses/by/3.0/",
    licenseLabel: "CC BY 3.0",
    creator: "Tony Whitehead",
    place: "英国（2010年12月27日）"
  }),
  "hawfinch": Object.freeze({
    bird: "シメ",
    title: "シメと なかよしになった記念",
    file: "friendship-hawfinch-logo09.mp4",
    source: "https://commons.wikimedia.org/wiki/File:Hawfinch_(Coccothraustes_coccothraustes).webm",
    license: "https://creativecommons.org/licenses/by/3.0/",
    licenseLabel: "CC BY 3.0",
    creator: "Lubo Ondrasko",
    place: "原典に記載なし"
  }),
  "tricolored-munia": Object.freeze({
    bird: "ギンパラ",
    title: "ギンパラと なかよしになった記念",
    file: "friendship-tricolored-munia-logo09.mp4",
    source: "https://commons.wikimedia.org/wiki/File:A_Tricolored_Munia_(Finch)_Preening.webm",
    license: "https://creativecommons.org/licenses/by/2.0/",
    licenseLabel: "CC BY 2.0",
    creator: "Hari K Patibanda",
    place: "原典に記載なし"
  }),
  "gouldian-finch": Object.freeze({
    bird: "コキンチョウ",
    title: "コキンチョウと なかよしになった記念",
    file: "friendship-gouldian-finch-logo09.mp4",
    source: "https://pixabay.com/videos/bird-gouldian-finch-multicoloured-174987/",
    license: "https://pixabay.com/service/terms/",
    licenseLabel: "Pixabay Content License",
    creator: "NickyPe",
    place: "原典に記載なし",
    edit: "原速の5.25秒の抜粋を使い、書き下ろしのことば・音楽・演出を加えて15秒の作品に仕上げています。"
  }),
  "red-crossbill": Object.freeze({
    bird: "イスカ",
    title: "イスカと なかよしになった記念",
    file: "friendship-red-crossbill-logo09.mp4",
    source: "https://www.nps.gov/media/video/view.htm?id=7aee6259-50b8-49e3-8536-d78ab098df87",
    license: "https://www.nps.gov/media/video/view.htm?id=7aee6259-50b8-49e3-8536-d78ab098df87",
    licenseLabel: "Public Domain（原典の権利表示）",
    creator: "U.S. National Park Service",
    place: "米国マウントレーニア国立公園 ロングマイア・メドウ（2021年8月）",
    edit: "原速の映像を縦向きに切り出し、書き下ろしのことばと音楽を加えています。"
  }),
  "red-avadavat": Object.freeze({
    bird: "ベニスズメ",
    title: "ベニスズメと なかよしになった記念",
    file: "friendship-red-avadavat-logo09.mp4",
    source: "https://www.flickr.com/photos/krishnacolor/51482148959/",
    license: "https://creativecommons.org/licenses/by/2.0/",
    licenseLabel: "CC BY 2.0",
    creator: "Hari K Patibanda",
    place: "インド・テランガーナ州",
    edit: "原速の映像を縦向きに切り出し、書き下ろしのことばと音楽を加えています。"
  }),
  "eurasian-siskin": Object.freeze({
    bird: "マヒワ",
    title: "マヒワと なかよしになった記念",
    file: "friendship-eurasian-siskin-logo09.mp4",
    source: "https://pixabay.com/videos/siskins-garden-birds-bird-feeder-2226/",
    license: "https://pixabay.com/service/terms/",
    licenseLabel: "Pixabay Content License",
    creator: "jLasWilson",
    place: "原典に記載なし",
    edit: "原速の5.25秒の抜粋を使い、書き下ろしのことば・音楽・演出を加えて15秒の作品に仕上げています。"
  }),
  "common-redpoll": Object.freeze({
    bird: "ベニヒワ",
    title: "ベニヒワと なかよしになった記念",
    file: "friendship-common-redpoll-logo09.mp4",
    source: "https://commons.wikimedia.org/wiki/File:Common_redpolls_(Acanthis_flammea).webm",
    license: "https://creativecommons.org/licenses/by/2.0/",
    licenseLabel: "CC BY 2.0",
    creator: "Seabamirum",
    place: "米国ネバダ州ワショー郡ドライバレー（2012年12月28日）",
    edit: "原速の6.5秒を、2羽の体が切れない幅で縦型の画面に収め、書き下ろしのことばと音楽を加えています。"
  }),
  "zebra-finch": Object.freeze({
    bird: "キンカチョウ",
    title: "キンカチョウと なかよしになった記念",
    file: "friendship-zebra-finch-logo09.mp4",
    photoReferences: Object.freeze([
      Object.freeze({ credit: "Janet’s Photos 2012", source: "https://commons.wikimedia.org/wiki/File:Taeniopygia_guttata_-Australia_-male-8a.jpg", license: "https://creativecommons.org/licenses/by/2.0/", label: "CC BY 2.0" }),
      Object.freeze({ credit: "PookieFugglestein（Broken Hill）", source: "https://commons.wikimedia.org/wiki/File:Zebra_Finch_in_hand.JPG", license: "https://creativecommons.org/publicdomain/zero/1.0/", label: "CC0" })
    ])
  }),
  "diamond-firetail": Object.freeze({
    bird: "ダイヤモンドフィンチ",
    title: "ダイヤモンドフィンチと なかよしになった記念",
    file: "friendship-diamond-firetail-logo09.mp4",
    photoReferences: Object.freeze([
      Object.freeze({ credit: "Andrew Allen", source: "https://commons.wikimedia.org/wiki/File:Stagonopleura_guttata_49654460.jpg", license: "https://creativecommons.org/licenses/by/4.0/", label: "CC BY 4.0" }),
      Object.freeze({ credit: "aussiegall", source: "https://commons.wikimedia.org/wiki/File:Stagonopleura_guttata_-Auburn_Botanical_Gardens,_New_South_Wales,_Australia-8.jpg", license: "https://creativecommons.org/licenses/by/2.0/", label: "CC BY 2.0" })
    ])
  }),
  "evening-grosbeak": Object.freeze({
    bird: "キビタイシメ",
    title: "キビタイシメと なかよしになった記念",
    file: "friendship-evening-grosbeak-cc-by-sa.mp4",
    independentTitleCard: "friendship-evening-grosbeak-card-logo09.webp",
    copy: "黄色いまゆで、右、左。冬の枝で、きみを見つけた。",
    source: "https://commons.wikimedia.org/wiki/File:Hesperiphona_vespertina_CT1.ogv",
    sourceTitle: "Hesperiphona vespertina CT1",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    licenseLabel: "CC BY-SA 3.0",
    creator: "Cephas",
    place: "カナダ・ケベック州、カップ・トゥルマント国立野生生物保護区（2013年2月2日）",
    edit: "原速の19〜34秒を縦に切り出し、音声を除いています。映像部分は CC BY-SA 3.0 です。ゲームのタイトルカードは別の作品です。"
  }),
  "double-barred-finch": Object.freeze({
    bird: "カノコスズメ",
    title: "カノコスズメと なかよしになった記念",
    file: "friendship-double-barred-finch-cc-by-sa.mp4",
    independentTitleCard: "friendship-double-barred-finch-card-logo09.webp",
    copy: "白い胸に、ふたつの輪。こっちを、ちらり。",
    source: "https://commons.wikimedia.org/wiki/File:Double-barred_Finch94.ogv",
    sourceTitle: "Double-barred Finch94",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    licenseLabel: "CC BY-SA 3.0",
    creator: "Aviceda",
    place: "オーストラリア・クイーンズランド州、サムソンベール湖（1994年10月）",
    edit: "1994年の記録映像です。原速の17.7〜32.7秒を縦画面に合わせ、音声を除いています。映像部分は CC BY-SA 3.0 です。ゲームのタイトルカードは別の作品です。"
  }),
  "pine-grosbeak": Object.freeze({
    bird: "ギンザンマシコ",
    title: "ギンザンマシコと なかよしになった記念",
    file: "friendship-pine-grosbeak-cc-by-sa.mp4",
    independentTitleCard: "friendship-pine-grosbeak-card-logo09.webp",
    copy: "ばら色の羽、きらり。ついばんで、ひょいっと顔を上げた。",
    source: "https://commons.wikimedia.org/wiki/File:Pinicola_enucleator_CT2.ogv",
    sourceTitle: "Pinicola enucleator CT2",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    licenseLabel: "CC BY-SA 3.0",
    creator: "Cephas",
    place: "カナダ・ケベック州カップ・トゥルマント（2013年2月4日）",
    edit: "原速の15.05〜30.05秒を縦画面に収め、音声を除いています。映像部分は CC BY-SA 3.0 です。ゲームのタイトルカードは別の作品です。"
  }),
  "oriental-greenfinch": Object.freeze({
    bird: "カワラヒワ",
    title: "カワラヒワと なかよしになった記念",
    file: "friendship-oriental-greenfinch-cc-by-sa.mp4",
    independentTitleCard: "friendship-oriental-greenfinch-card-logo09.webp",
    copy: "水しぶき。ひらいた羽に、黄色のひとすじ。",
    source: "https://commons.wikimedia.org/wiki/File:Carduelis_sinica_bathing_and_flying_x40_slowmotion.webm",
    sourceTitle: "Carduelis sinica bathing and flying x40 slowmotion",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    licenseLabel: "CC BY-SA 4.0",
    creator: "Phonon.b",
    place: "日本・東海地方（2020年の記録）",
    edit: "40倍のスローモーション原版を約16倍のゆっくりした映像に調整し、縦画面に切り出した15秒の実写です。映像部分は CC BY-SA 4.0、ゲームのタイトルカードは別の作品です。"
  }),
  "star-finch": Object.freeze({
    bird: "コモンチョウ",
    title: "コモンチョウと なかよしになった記念",
    file: "friendship-star-finch-logo09.mp4",
    silent: true,
    photoReferences: Object.freeze([
      Object.freeze({ credit: "exiter™", source: "https://commons.wikimedia.org/wiki/File:Neochmia_ruficauda_2.jpg", license: "https://creativecommons.org/licenses/by/2.0/", label: "CC BY 2.0" })
    ])
  }),
  "white-headed-munia": Object.freeze({
    bird: "ヘキチョウ",
    title: "ヘキチョウと なかよしになった記念",
    file: "friendship-white-headed-munia-logo09.mp4",
    silent: true,
    photoReferences: Object.freeze([
      Object.freeze({ "credit": "fishhead", "source": "https://commons.wikimedia.org/wiki/File:Lonchura_maja_350602573.jpg", "license": "https://creativecommons.org/publicdomain/zero/1.0/", "label": "CC0" }),
      Object.freeze({ "credit": "anukma", "source": "https://commons.wikimedia.org/wiki/File:White-headed_Munia_imported_from_iNaturalist_photo_22501381_on_23_June_2024.jpg", "license": "https://creativecommons.org/licenses/by/4.0/", "label": "CC BY 4.0" })
    ])
  }),
  "pin-tailed-whydah": Object.freeze({
    bird: "テンニンチョウ",
    title: "テンニンチョウと なかよしになった記念",
    file: "friendship-pin-tailed-whydah-logo09.mp4",
    silent: true,
    photoReferences: Object.freeze([
      Object.freeze({ "credit": "Derek Keats", "source": "https://commons.wikimedia.org/wiki/File:Pin-tailed_whydah,_Vidua_macroura,_at_Pilanesberg_National_Park,_Northwest_Province,_South_Africa_(male)_(16372460383).jpg", "license": "https://creativecommons.org/licenses/by/2.0/", "label": "CC BY 2.0" }),
      Object.freeze({ "credit": "Derek Keats", "source": "https://commons.wikimedia.org/wiki/File:Pin-tailed_whydah,_Vidua_macroura,_at_Pilanesberg_National_Park,_Northwest_Province,_South_Africa_(male)_(16992580755).jpg", "license": "https://creativecommons.org/licenses/by/2.0/", "label": "CC BY 2.0" })
    ])
  }),
  "long-tailed-paradise-whydah": Object.freeze({
    bird: "ホウオウジャク",
    title: "ホウオウジャクと なかよしになった記念",
    file: "friendship-long-tailed-paradise-whydah-logo09.mp4",
    silent: true,
    inlineStart: true,
    edit: "別々の二枚の写真から構図と動きを整えた作品です。長い尾を、向きの異なる二つの角度から見ることができます。",
    photoReferences: Object.freeze([
      Object.freeze({ "credit": "Jonathan Whitaker", "source": "https://www.inaturalist.org/observations/73393777", "license": "https://creativecommons.org/publicdomain/zero/1.0/", "label": "CC0" }),
      Object.freeze({ "credit": "Manuel Schwarz", "source": "https://www.inaturalist.org/observations/61857889", "license": "https://creativecommons.org/licenses/by/4.0/", "label": "CC BY 4.0" })
    ])
  }),
  "black-rumped-waxbill": Object.freeze({
    bird: "カエデチョウ",
    title: "カエデチョウと なかよしになった記念",
    file: "friendship-black-rumped-waxbill-logo09.mp4",
    silent: true,
    inlineStart: true,
    edit: "別々の二枚の写真から構図と動きを整えた作品です。前半はゆっくり見せています。",
    photoReferences: Object.freeze([
      Object.freeze({ "credit": "Daniel S. Katz", "source": "https://www.inaturalist.org/observations/150770962", "license": "https://creativecommons.org/licenses/by/4.0/", "label": "CC BY 4.0" }),
      Object.freeze({ "credit": "liam1294", "source": "https://www.inaturalist.org/observations/111442855", "license": "https://creativecommons.org/licenses/by/4.0/", "label": "CC BY 4.0" })
    ])
  }),
  "scaly-breasted-munia": Object.freeze({
    bird: "シマキンパラ",
    title: "シマキンパラと なかよしになった記念",
    file: "friendship-scaly-breasted-munia-logo09.mp4",
    silent: true,
    inlineStart: true,
    edit: "二枚の写真をもとに構図と動きを整えた作品です。草地のカットはゆっくり見せています。",
    photoReferences: Object.freeze([
      Object.freeze({ "credit": "Michael Kuhn", "source": "https://commons.wikimedia.org/wiki/File:Scaly-Breasted_Munia_on_a_Palm_Tree_Leaf_-_Mauritius.jpg", "license": "https://creativecommons.org/licenses/by/4.0/", "label": "CC BY 4.0" }),
      Object.freeze({ "credit": "Donald Hobern", "source": "https://commons.wikimedia.org/wiki/File:Lonchura_punctulata_(15661442197).jpg", "license": "https://creativecommons.org/licenses/by/2.0/", "label": "CC BY 2.0" })
    ])
  }),
  "chestnut-munia": Object.freeze({
    bird: "キンパラ",
    title: "キンパラと なかよしになった記念",
    file: "friendship-chestnut-munia-logo09.mp4",
    silent: true,
    inlineStart: true,
    photoReferences: Object.freeze([
      Object.freeze({ "credit": ". Ray in Manila", "source": "https://www.flickr.com/photos/rayinmanila/51444908516/", "license": "https://creativecommons.org/licenses/by/2.0/", "label": "CC BY 2.0" }),
      Object.freeze({ "credit": "Tareq Uddin Ahmed", "source": "https://commons.wikimedia.org/wiki/File:Chestnut_munia_(25186787513).jpg", "license": "https://creativecommons.org/licenses/by/2.0/", "label": "CC BY 2.0" })
    ])
  }),
  "japanese-grosbeak": Object.freeze({
    bird: "イカル",
    title: "イカルと なかよしになった記念",
    file: "friendship-japanese-grosbeak-logo09.mp4",
    silent: true,
    inlineStart: true,
    photoReferences: Object.freeze([
      Object.freeze({ "credit": "mami_t_t", "source": "https://www.inaturalist.org/observations/334600328", "license": "https://creativecommons.org/licenses/by/4.0/", "label": "CC BY 4.0" }),
      Object.freeze({ "credit": "H yamaguchi", "source": "https://commons.wikimedia.org/wiki/File:%E3%82%A4%E3%82%AB%E3%83%AB.jpg", "license": "https://creativecommons.org/licenses/by/2.0/", "label": "CC BY 2.0" })
    ])
  }),
  "brambling": Object.freeze({
    bird: "アトリ",
    title: "アトリと なかよしになった記念",
    file: "friendship-brambling-cc-by-sa.mp4",
    independentTitleCard: "friendship-brambling-card-logo09.webp",
    copy: "草の中に、だいだい色。ひと跳びして、もうひと粒。",
    source: "https://commons.wikimedia.org/wiki/File:Keep_op_de_voerplek-4961722.webm",
    sourceTitle: "Keep op de voerplek",
    license: "https://creativecommons.org/licenses/by-sa/3.0/nl/deed.en",
    licenseLabel: "CC BY-SA 3.0 NL",
    creator: "Natuur Digitaal (Marc Plomp)／Stichting Natuurbeelden",
    place: "オランダ（2009年の記録）",
    edit: "原速の190〜205秒を縦画面に収め、音声を除いています。映像部分は CC BY-SA 3.0 NL です。ゲームのタイトルカードは別の作品です。"
  }),
  "red-throated-parrotfinch": Object.freeze({
    bird: "ヒノマルチョウ",
    title: "ヒノマルチョウと なかよしになった記念",
    file: "friendship-red-throated-parrotfinch-logo09.mp4",
    photoReferences: Object.freeze([
      Object.freeze({ credit: "Ben Keen（映像のもとになった写真）", source: "https://www.inaturalist.org/observations/324096623", license: "https://creativecommons.org/publicdomain/zero/1.0/", label: "CC0" }),
      Object.freeze({ credit: "Lennart Hudel（姿の確認に使った写真）", source: "https://www.inaturalist.org/observations/69886942", license: "https://creativecommons.org/licenses/by/4.0/", label: "CC BY 4.0" })
    ])
  })
});
function unlockedFriendshipMovies(w) {
  if (!Array.isArray(w?.encounters?.discoveries)) return [];
  return Object.keys(FRIENDSHIP_MOVIES).filter((id) => w.encounters.discoveries.some((d) => d.id === id) && encounterFriendship(w, id).points >= 100);
}
function newlyUnlockedFriendshipMovies(previousIds, expectedWorld, next) {
  return next.worldId === expectedWorld ? unlockedFriendshipMovies(next).filter((id) => !previousIds.includes(id)) : [];
}
function friendshipMovieCredit(film) {
  if (film.photoReferences) return `<p>実写ではなく、写真を参考にした生成映像です。参考写真：${film.photoReferences.map((ref) => `<a href="${ref.source}">${ref.credit}</a>（<a href="${ref.license}">${ref.label}</a>）`).join("、")}。</p>`;
  return `<p>撮影地：${film.place}。ゲームの庭を撮ったものではありません。映像：${film.creator}（<a href="${film.source}">${film.sourceTitle ?? "原典"}</a>／<a href="${film.license}">${film.licenseLabel}</a>）。${film.edit ?? "縦向きに切り出し、文字と音楽を加えています。"}${film.independentTitleCard ? ` <a href="${new URL(`../game-endings/${film.file}`, new URL("../../src/collection-ending-player.js", import.meta.url).href).href}">映像のみ（MP4）</a>。` : ""}</p>`;
}
var movieButton = (id, label) => `<button type="button" data-friendship-movie-open="${id}"><span aria-hidden="true">▶</span> ${label}</button>`;
function renderFriendshipMovieCard(w, id) {
  const film = Object.hasOwn(FRIENDSHIP_MOVIES, id) ? FRIENDSHIP_MOVIES[id] : null;
  if (!film) return "";
  const unlocked = unlockedFriendshipMovies(w).includes(id);
  return `<section class="game-ending-diary game-friendship-movie-card" aria-label="なかよし記念の映像"><h4>なかよし記念の<ruby>映像<rt>えいぞう</rt></ruby></h4>${unlocked ? movieButton(id, film.title) + friendshipMovieCredit(film) : "<p><ruby>親<rt>した</rt></ruby>しみが100ポイントになると、見られるよ。</p>"}</section>`;
}
function renderFriendshipMovieDiary(w) {
  const ids = unlockedFriendshipMovies(w);
  if (!ids.length) return "";
  return `<section class="game-ending-diary" aria-label="なかよし記念の映像"><h3>なかよし記念の<ruby>映像<rt>えいぞう</rt></ruby></h3><div>${ids.map((id) => movieButton(id, FRIENDSHIP_MOVIES[id].title)).join("")}</div></section>`;
}
function renderFriendshipMovieOffer(id, { announce = true } = {}) {
  const film = Object.hasOwn(FRIENDSHIP_MOVIES, id) ? FRIENDSHIP_MOVIES[id] : null;
  if (!film) return "";
  return `<aside class="game-friendship-movie-offer" data-friendship-movie-offer="${id}" aria-label="なかよし記念のお知らせ"><p${announce ? ' role="status"' : ""}>${film.bird}と<ruby>親<rt>した</rt></ruby>しみ100ポイント！<br>記念の<ruby>映像<rt>えいぞう</rt></ruby>が見られるよ。</p><div>${movieButton(id, "見る")}<button type="button" data-friendship-movie-dismiss="${id}">あとで</button></div></aside>`;
}
function renderEndingDiary(world) {
  const entries = collectionEndingStatus(world).filter((e) => e.unlocked);
  if (!entries.length) return "";
  return `<section class="game-ending-diary" aria-label="エンディング"><h3>おもいでのエンディング</h3><p><ruby>達成<rt>たっせい</rt></ruby>したエンディングは、いつでも<ruby>見<rt>み</rt></ruby>られるよ。</p><div>${entries.map((e) => `<button type="button" data-ending-replay="${e.id}"><span aria-hidden="true">▶</span> ${TITLES[e.id]}</button>`).join("")}</div></section>`;
}
function mountCollectionEndingPlayer(root, { getWorld, transact, canPresent = () => true, onActive = () => {
}, onClose = () => {
}, now = () => Date.now() } = {}) {
  const doc = root.ownerDocument, win = doc.defaultView, owner = globalThis.crypto?.randomUUID?.() || `ending-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let alive = true, dialog = null, video = null, current = null, flight = false, closing = false, retiring = 0, lastFocus = null, blocked = /* @__PURE__ */ new Set();
  const active = () => !!current || flight || closing || retiring > 0;
  const notify = (value) => {
    doc.body.toggleAttribute("data-game-ending-active", value);
    doc.dispatchEvent(new win.CustomEvent("buncho-game-ending", { detail: { active: value } }));
    onActive(value);
  };
  const transactFor = async (worldId, fn) => transact((w) => {
    if (w.worldId === worldId) fn(w);
    return w;
  });
  async function savePlayback(playback) {
    const c = current;
    if (!c || !c.recordable) return;
    let recorded = false;
    await transactFor(c.worldId, (w) => {
      const result3 = recordCollectionEndingPlayback(w, c.id, owner, playback), entry = w.collectionEndings.entries.find((e) => e.id === c.id);
      recorded = result3.changed || entry?.playback === playback || entry?.playback === "completed";
    });
    if (!recorded) throw Error("Ending claim changed");
    if (current === c) c.acked = true;
  }
  function message(text) {
    const p = dialog?.querySelector("[role=status]");
    if (p) p.textContent = text;
  }
  function enterFullscreen() {
    const d = dialog?.querySelector(".game-ending-screen"), v = video;
    if (!d || !v || closing || retiring || current.fullscreenPending || doc.fullscreenElement === d || v.webkitDisplayingFullscreen) return;
    try {
      if (d.requestFullscreen) {
        const c = current;
        c.fullscreenPending = true;
        c.fullscreenRequest = Promise.resolve(d.requestFullscreen()).catch(() => {
        }).finally(() => {
          c.fullscreenPending = false;
        });
      } else if (v.webkitEnterFullscreen) {
        v.webkitEnterFullscreen();
      }
    } catch {
      if (current) current.fullscreenPending = false;
    }
  }
  function showIndependentFilm(d, show) {
    d.toggleAttribute("data-film-started", show);
    const cover = d.querySelector(".game-ending-independent-cover");
    if (cover) cover.hidden = show;
  }
  async function play({ fullscreen = false } = {}) {
    const c = current, v = video, d = dialog;
    if (!v || !c || closing || retiring) return;
    const independent = d?.hasAttribute("data-independent-title-card");
    if (independent) {
      v.muted = true;
      showIndependentFilm(d, true);
    } else if (fullscreen) enterFullscreen();
    try {
      if (v.error) v.load();
      await v.play();
    } catch {
      if (current !== c || video !== v) return;
      if (independent) showIndependentFilm(d, false);
      d?.removeAttribute("data-playing");
      message("▶ をおすと、エンディングが はじまるよ。");
    }
  }
  async function leaveFullscreen(c, d, v) {
    await c?.fullscreenRequest;
    if (d?.contains(doc.fullscreenElement)) await doc.exitFullscreen?.();
    if (v?.webkitDisplayingFullscreen) await new Promise((resolve, reject) => {
      let timer;
      const finish = (error) => {
        clearTimeout(timer);
        v.removeEventListener("webkitendfullscreen", ended);
        error ? reject(error) : resolve();
      }, ended = () => finish();
      v.addEventListener("webkitendfullscreen", ended, { once: true });
      timer = setTimeout(() => finish(v.webkitDisplayingFullscreen ? Error("Fullscreen exit pending") : null), 2e3);
      try {
        v.webkitExitFullscreen();
        if (!v.webkitDisplayingFullscreen) finish();
      } catch (error) {
        finish(error);
      }
    });
  }
  async function close({ acknowledge = true, playback = "deferred" } = {}) {
    if (closing || !current) return;
    closing = true;
    const c = current, d = dialog, v = video;
    try {
      v?.pause();
    } catch {
    }
    if (playback === "completed") c.completed = true;
    try {
      if (acknowledge) await savePlayback(c.completed ? "completed" : playback);
      else await transactFor(c.worldId, (w) => releaseCollectionEnding(w, c.id, owner));
    } catch {
      closing = false;
      if (current !== c) return;
      message("きろくを ほぞんできませんでした。つうしんを たしかめて、もういちど とじるを おしてね。");
      return;
    }
    try {
      await leaveFullscreen(c, d, v);
    } catch {
      closing = false;
      if (current === c) message("全画面を とじてから、もういちど とじるを おしてね。");
      return;
    }
    if (current !== c) {
      closing = false;
      return;
    }
    if (!acknowledge) blocked.add(`${c.worldId}:${c.id}`);
    remove(false);
    closing = false;
    onClose(c);
  }
  function remove(exit = true) {
    const old = dialog, v = video, c = current;
    current = null;
    dialog = null;
    video = null;
    try {
      v?.pause();
    } catch {
    }
    const unload = () => {
      try {
        v?.removeAttribute("src");
        v?.load();
      } catch {
      }
    };
    if (exit && c && (c.fullscreenRequest || old?.contains(doc.fullscreenElement) || v?.webkitDisplayingFullscreen)) {
      retiring++;
      void leaveFullscreen(c, old, v).catch(() => {
      }).finally(() => {
        unload();
        retiring--;
      });
    } else unload();
    if (old) {
      if (old.open) old.close();
      old.remove();
    }
    notify(false);
    if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }
  async function open(id, { automatic = false, friendship = false, trigger = null } = {}) {
    if (!alive || active() || doc.hidden || !canPresent()) return false;
    const w = getWorld(), mini = friendship && Object.hasOwn(FRIENDSHIP_MOVIES, id) ? FRIENDSHIP_MOVIES[id] : null;
    if (friendship && (automatic || !mini || !unlockedFriendshipMovies(w).includes(id))) return false;
    const status = mini ? { title: mini.title, unlocked: true, acknowledged: true } : collectionEndingStatus(w).find((e) => e.id === id), file = mini?.file || MOVIES[id], title4 = mini?.title || TITLES[id];
    if (!status?.unlocked || !file) return false;
    flight = true;
    const worldId = w.worldId;
    let claimed = false;
    try {
      if (!status.acknowledged) await transactFor(worldId, (latest) => {
        claimed = claimCollectionEnding(latest, id, owner, now()).changed;
      });
      if (!alive || doc.hidden || getWorld().worldId !== worldId || !canPresent() || automatic && !claimed) return false;
      current = { id, worldId, friendship: !!mini, acked: status.acknowledged || !claimed, recordable: !mini && (status.acknowledged || claimed) };
      lastFocus = trigger || doc.activeElement;
      notify(true);
      dialog = doc.createElement("dialog");
      dialog.className = "game-ending-dialog";
      dialog.setAttribute("aria-labelledby", "game-ending-title");
      dialog.innerHTML = `<div class="game-ending-screen"><header><h2 id="game-ending-title">${title4}</h2><button type="button" data-ending-close aria-label="${mini ? "記念の映像を閉じる" : "エンディングを閉じる"}">とじる</button></header><video controls playsinline preload="none" aria-label="${status.title}"></video><div class="game-ending-actions"><button type="button" data-ending-play>▶ <ruby>再生<rt>さいせい</rt></ruby></button><button type="button" data-ending-fullscreen><ruby>全画面<rt>ぜんがめん</rt></ruby></button><button type="button" data-ending-skip>あとで<ruby>見<rt>み</rt></ruby>る</button></div><p role="status" aria-live="polite"></p></div>`;
      if (mini?.independentTitleCard) {
        dialog.setAttribute("data-independent-title-card", "");
        const cover = doc.createElement("img");
        cover.className = "game-ending-independent-cover";
        cover.src = new URL(`../game-endings/${mini.independentTitleCard}`, new URL("../../src/collection-ending-player.js", import.meta.url).href).href;
        cover.alt = `なかよし100。 ${mini.bird}。 ${mini.copy}`;
        dialog.querySelector("video").after(cover);
      }
      if (id === "garden-tour" || id === "garden" || id === "crows") {
        dialog.dataset.film = id === "garden-tour" ? "tour" : id;
        const controls = doc.createElement("div");
        controls.className = "game-ending-tour-controls";
        controls.append(dialog.querySelector("[role=status]"), dialog.querySelector(".game-ending-actions"));
        dialog.querySelector(".game-ending-screen").append(controls);
      }
      root.append(dialog);
      video = dialog.querySelector("video");
      video.tabIndex = 0;
      video.volume = 0.5;
      if (mini?.inlineStart) {
        video.preload = "metadata";
        video.muted = true;
      }
      video.src = new URL(`../game-endings/${file}`, new URL("../../src/collection-ending-player.js", import.meta.url).href).href;
      const session = current, media = video, isCurrent = () => alive && current === session && video === media;
      video.addEventListener("playing", () => {
        if (!isCurrent() || closing) return;
        dialog?.setAttribute("data-playing", "");
        if (doc.activeElement?.matches("[data-ending-play]")) video?.focus({ preventScroll: true });
        message("");
        void savePlayback("started").catch(() => {
          if (isCurrent()) message("きろくの ほぞんを まっています。");
        });
      });
      video.addEventListener("pause", () => {
        if (!isCurrent()) return;
        dialog?.removeAttribute("data-playing");
      });
      video.addEventListener("ended", () => {
        if (!isCurrent()) return;
        void close({ playback: "completed" });
      });
      video.addEventListener("error", () => {
        if (!isCurrent()) return;
        if (mini?.independentTitleCard) showIndependentFilm(dialog, false);
        message("どうがを よみこめませんでした。つうしんを たしかめて、もういちど ▶ をおしてね。");
      });
      dialog.addEventListener("click", (ev) => {
        if (!isCurrent()) return;
        ev.stopPropagation();
        if (ev.target.closest("[data-ending-play]")) void play({ fullscreen: !mini?.inlineStart });
        else if (ev.target.closest("[data-ending-fullscreen]")) enterFullscreen();
        else if (ev.target.closest("[data-ending-close],[data-ending-skip]")) void close();
      });
      dialog.addEventListener("cancel", (ev) => {
        if (!isCurrent()) return;
        ev.preventDefault();
        ev.stopPropagation();
        void close();
      });
      dialog.addEventListener("keydown", (ev) => {
        if (!isCurrent()) return;
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          void close();
        } else if (ev.key === "Tab") {
          const controls = [...dialog.querySelectorAll("button,video")].filter((e) => !e.disabled && (!mini?.independentTitleCard || win.getComputedStyle(e).visibility !== "hidden"));
          const i = controls.indexOf(doc.activeElement);
          if (ev.shiftKey && i <= 0) {
            ev.preventDefault();
            controls.at(-1)?.focus();
          } else if (!ev.shiftKey && i === controls.length - 1) {
            ev.preventDefault();
            controls[0]?.focus();
          }
        }
      });
      dialog.showModal();
      dialog.querySelector("[data-ending-play]").focus({ preventScroll: true });
      if (mini) {
        dialog.dataset.friendshipMovie = id;
        dialog.querySelector("[data-ending-play]").textContent = mini.independentTitleCard || mini.silent ? "▶ 15秒の映像を再生" : "▶ 音と映像を再生";
        message(mini.silent ? "写真を参考にした生成映像です。音声はありません。" : mini.independentTitleCard ? `野鳥の実写・音声なし。撮影：${mini.creator}。` : mini.photoReferences ? "写真を参考にした生成映像と、音楽を使った短い作品です。" : "実写と音楽を使った短い作品です。");
      } else if (id === "garden-tour") {
        dialog.querySelector("[data-ending-play]").textContent = "▶ 音声と映像を再生";
        message("35の庭を訪ねた記念の作品です。あなたの訪問順や個体を再現した映像ではありません。");
      } else if (id === "garden") {
        dialog.querySelector("[data-ending-play]").textContent = "▶ 音声と映像を再生";
        message("▶ をおすと、35種の鳥との出会いを祝う作品がはじまります。ゲームの世界を描いた創作映像です。");
      } else if (id === "crows") {
        dialog.querySelector("[data-ending-play]").textContent = "▶ 音声と映像を再生";
        message("▶ をおすと、5種のカラスとの出会いを祝う作品がはじまります。ゲームの世界を描いた創作映像です。");
      } else void play();
      return true;
    } catch {
      if (current) remove();
      return false;
    } finally {
      flight = false;
      if (!current && claimed) void transactFor(worldId, (w2) => releaseCollectionEnding(w2, id, owner)).catch(() => {
      });
    }
  }
  function sync() {
    if (!alive) return;
    if (current && getWorld().worldId !== current.worldId) {
      remove();
      return;
    }
    if (active() || doc.hidden || !canPresent()) return;
    const entry = pendingCollectionEnding(getWorld());
    if (entry && !blocked.has(`${getWorld().worldId}:${entry.id}`)) void open(entry.id, { automatic: true });
  }
  const pause = () => {
    try {
      video?.pause();
    } catch {
    }
  };
  const viewBlocked = () => {
    if (doc.body.dataset.gameViewBlocked) pause();
  };
  const visibility = () => {
    if (doc.hidden) pause();
    else sync();
  };
  win.addEventListener("pagehide", pause);
  doc.addEventListener("buncho-game-view-visibility", viewBlocked);
  doc.addEventListener("visibilitychange", visibility);
  return { active, sync, open, openFriendship: (id, trigger) => open(id, { friendship: true, trigger }), destroy() {
    alive = false;
    const c = current;
    if (c && !c.acked) void transactFor(c.worldId, (w) => releaseCollectionEnding(w, c.id, owner)).catch(() => {
    });
    remove();
    doc.removeEventListener("visibilitychange", visibility);
    win.removeEventListener("pagehide", pause);
    doc.removeEventListener("buncho-game-view-visibility", viewBlocked);
  } };
}

// data/raptor-art.js
var RAPTOR_ART = { "black-kite": { "width": 900, "height": 900, "lengthPx": 1050.67, "footX": 0.6761111111111111, "footY": 0.9455555555555556 }, "northern-goshawk": { "width": 900, "height": 900, "lengthPx": 1018.4, "footX": 0.6311111111111111, "footY": 0.9766666666666667 }, "peregrine-falcon": { "width": 900, "height": 900, "lengthPx": 1034.44, "footX": 0.6583333333333333, "footY": 0.9755555555555555 }, "ural-owl": { "width": 900, "height": 900, "lengthPx": 887.52, "footX": 0.6188888888888889, "footY": 0.9766666666666667 }, "common-kestrel": { "width": 900, "height": 900, "lengthPx": 1029.54, "footX": 0.6805555555555556, "footY": 0.9344444444444444 }, "japanese-sparrowhawk": { "width": 900, "height": 900, "lengthPx": 958.45, "footX": 0.6022222222222222, "footY": 0.9444444444444444 }, "golden-eagle": { "width": 900, "height": 900, "lengthPx": 1074.85, "footX": 0.6327777777777778, "footY": 0.9888888888888889 }, "brown-hawk-owl": { "width": 900, "height": 900, "lengthPx": 898.07, "footX": 0.6, "footY": 0.97 }, "osprey": { "width": 900, "height": 900, "lengthPx": 1013.08, "footX": 0.5983333333333334, "footY": 0.9611111111111111 } };
var JAVA_LENGTH_AXIS = { "white": 1.0606608, "sakura": 1.1135009, "silver": 1.0933892, "cinnamon": 1.1350259 };

// garden-raptor-ui.js
import { RAPTOR_SPECIES } from "../../src/data/raptor-species.js?v=7690c4d4db2e";
import { raptorScene, raptorTarget, raptorFriendship, RAPTOR_RULES } from "../../src/garden-raptors.js?v=7690c4d4db2e";
import { JAVA_LENGTH_CM, CROW_RULES } from "../../src/garden-crows.js?v=7690c4d4db2e";
import { PREDATOR_ENTRY_RULES } from "../../src/garden-predator-clock.js?v=7690c4d4db2e";
var time = (ms) => ms % 36e5 === 0 ? `${ms / 36e5}時間` : ms % 6e4 === 0 ? `${ms / 6e4}分` : `${ms / 1e3}秒`;
function renderPredatorTiming() {
  const rule = PREDATOR_ENTRY_RULES;
  return `<p>庭で${time(rule.dwellMs)}過ごし、鳥が来られるときにくじ引き。次は最短で${time(rule.retryMs)}後だよ。カラスと猛禽をあわせて、毎回${rule.chance * 100}%の確率で来るよ。</p><p>次に会えるのは、カラスは${time(CROW_RULES.cooldownMs)}後から、猛禽は${time(RAPTOR_RULES.visitCooldownMs)}後からだよ。</p>`;
}
var esc5 = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var image = (id, base) => `${esc5(base)}game-art/raptors/${esc5(id)}.webp`;
function renderRaptorNotice(w, { homeAttribute = "data-game-raptor-home" } = {}) {
  const s = raptorScene(w);
  if (!s) return "";
  const seconds = Math.ceil(s.remainingMs / 1e3), urgent = s.hostile && s.remainingMs <= 1e4, bird3 = raptorTarget(w), hostile = s.hostile, friendly = raptorFriendship(w, s.species.id).friendly;
  return `<aside class="game-raptor-notice ${hostile ? "is-danger" : "is-friendly"}" data-raptor-notice data-raptor-urgent="${urgent}" data-raptor-kind="${s.species.id}" data-raptor-phase="${hostile ? "warning" : "visiting"}" data-raptor-friendly="${friendly}" role="status" aria-live="polite"><div><strong data-raptor-heading>${esc5(s.species.name)}${urgent ? "・すぐおうちへ！" : hostile ? "が近づいている！" : s.species.harmless ? "が水辺に来たよ" : friendly ? "が遊びに来たよ" : "が庭に来たよ"}</strong>${hostile ? `<span class="game-raptor-deadline">自動で帰るまで <b data-raptor-seconds aria-live="off">${seconds}</b> 秒</span><span class="game-raptor-instruction">${esc5(bird3?.name || "主人公")}をおうちへ。今すぐ帰ってもいいよ。</span>` : `<span class="game-raptor-instruction">${s.species.harmless ? "魚を捕る水辺の仲間。文鳥は襲わないよ。" : friendly ? "もうなかよしだから、襲わないよ。" : "庭を訪れています。そっと観察してみよう。"}</span>`}</div><button type="button" ${homeAttribute}>${urgent ? "今すぐ帰る" : "おうちへ戻る"}</button></aside>`;
}
function updateRaptorNotice(root, w) {
  const s = raptorScene(w);
  for (const notice of root.querySelectorAll("[data-raptor-notice]")) {
    if (!s) notice.remove();
    else if (notice.dataset.raptorPhase !== s.phase || notice.dataset.raptorKind !== s.species.id || notice.dataset.raptorFriendly !== String(raptorFriendship(w, s.species.id).friendly)) notice.outerHTML = renderRaptorNotice(w);
  }
  if (s) {
    for (const dialog of root.querySelectorAll("dialog[open]")) if (!dialog.matches(".game-raptor-return-dialog") && !dialog.querySelector("[data-raptor-notice]")) dialog.insertAdjacentHTML("afterbegin", renderRaptorNotice(w));
  }
  if (s) for (const notice of root.querySelectorAll("[data-raptor-notice]")) {
    const urgent = s.hostile && s.remainingMs <= 1e4;
    if (notice.dataset.raptorUrgent !== String(urgent)) {
      notice.dataset.raptorUrgent = String(urgent);
      const heading = notice.querySelector("[data-raptor-heading]");
      if (heading) heading.textContent = s.species.name + (urgent ? "・すぐおうちへ！" : s.hostile ? "が近づいている！" : s.species.harmless ? "が水辺に来たよ" : raptorFriendship(w, s.species.id).friendly ? "が遊びに来たよ" : "が庭に来たよ");
      const home = notice.querySelector("button");
      if (home) home.textContent = urgent ? "今すぐ帰る" : "おうちへ戻る";
    }
  }
  for (const node of root.querySelectorAll("[data-raptor-seconds]")) node.textContent = String(Math.ceil((s?.remainingMs || 0) / 1e3));
}
function renderRaptorScene(w, { base = "/buncho-ureshi/" } = {}) {
  const s = raptorScene(w), b = raptorTarget(w);
  if (!s) return "";
  const art3 = RAPTOR_ART[s.species.id];
  if (!art3) return "";
  const javaLength = JAVA_LENGTH_AXIS[b?.color] || JAVA_LENGTH_AXIS.white;
  const ratio = s.species.lengthCm / JAVA_LENGTH_CM, canvasRatio = ratio * javaLength / (art3.lengthPx / art3.width), heightRatio = canvasRatio * art3.height / art3.width;
  const left = 1.5, width = Math.max(2.6, left + canvasRatio), topHeight = Math.max(1.2, heightRatio * art3.footY);
  return `<div class="finch-raptor-scale-scene" data-raptor-species="${s.species.id}" data-length-ratio="${ratio}" data-length-axis="${art3.lengthPx / art3.width}" style="--raptor-span:${width};--raptor-height:${topHeight};--raptor-canvas-ratio:${canvasRatio};--raptor-aspect:${art3.width}/${art3.height};--raptor-foot-y:${art3.footY};--raptor-foot-x:${art3.footX}" aria-label="${b ? `${esc5(b.name)}と${esc5(s.species.name)}。同じ縮尺で描いた全長の目安。` : `${esc5(s.species.name)}。文鳥約14cmを基準にした全長の目安。`}">${b ? `<div class="finch-raptor-java">${renderGardenBirdSprite(b.color, "raptor-protagonist", { base, pose: "right" })}<span>${esc5(b.name)} · 約14cm</span></div>` : ""}<figure class="finch-raptor-actor"><img src="${image(s.species.id, base)}" width="${art3.width}" height="${art3.height}" alt="${esc5(s.species.name)}の全身イラスト" decoding="async"><figcaption>${esc5(s.species.name)} · 約${s.species.lengthCm}cm</figcaption>${s.species.harmless ? '<span class="finch-raptor-fish" aria-label="魚を捕っています"><svg viewBox="0 0 50 24" aria-hidden="true"><path d="M5 12 0 3v18L5 12C17-1 33 0 48 12 33 24 17 25 5 12Z" fill="#86a2a4" stroke="#405e67" stroke-width="2"/><circle cx="38" cy="10" r="2" fill="#243e49"/></svg></span>' : ""}</figure></div>`;
}
function renderRaptorFriendship(w, id) {
  const s = RAPTOR_SPECIES.find((s2) => s2.id === id), bond = raptorFriendship(w, id), visit = w.encounters.raptor?.visits.find((v) => v.id === id);
  if (!s || !bond.discovered) return "";
  return `<section class="finch-friendship" data-raptor-friendship><div class="finch-bond-heading"><strong>${bond.friendly ? "なかよし" : "親しみの記録"}</strong><span>庭で会った回数 ${visit?.count || 0} 回</span></div><label>親しみ <span data-raptor-points>${bond.points}</span> ポイント<meter min="0" max="${RAPTOR_RULES.friendPoints}" value="${Math.min(bond.points, RAPTOR_RULES.friendPoints)}">${Math.min(bond.points, RAPTOR_RULES.friendPoints)}</meter></label><p>${s.harmless ? "ミサゴは最初から文鳥を襲いません。なでて、もっと親しくなれます。" : bond.friendly ? "もう襲わないよ。この種類は、これからも安心していっしょに過ごせるよ。" : "絵をなでると少しずつ親しくなるよ。親しみ100でなかよしになると、この種類はもう襲わなくなるよ。"}</p><p>指やマウスを絵の上で動かしてね。キーボードはEnterまたはスペース。</p></section>`;
}
function renderRaptorCatalog(w, { base = "/buncho-ureshi/", includeTiming = true } = {}) {
  const cards = (harmless) => RAPTOR_SPECIES.filter((s) => s.harmless === harmless).map((s, i) => {
    const known = raptorFriendship(w, s.id).discovered;
    return `<button type="button" class="finch-card finch-raptor-card" data-raptor-entry="${s.id}" ${known ? "" : "disabled"}><img class="finch-art${known ? "" : " is-silhouette"}" src="${image(s.id, base)}" alt="${known ? s.name : "まだ出会っていない鳥の影"}" draggable="false"><strong>${known ? s.name : `まだ出会っていない鳥 ${i + 1}`}</strong>${known ? `<small>${s.harmless ? "襲わない水辺の仲間" : raptorFriendship(w, s.id).friendly ? "なかよし · 襲わない" : "天敵"}</small>` : ""}</button>`;
  }).join("");
  const seen = w.encounters.raptor?.visits?.length || 0;
  return `<section class="finch-raptor-catalog"><h4>猛禽類の記録</h4><p>出会い ${seen} / ${RAPTOR_SPECIES.length} 種類</p>${includeTiming ? renderPredatorTiming() : ""}<p>猛禽の警告は、すべての庭と種類をあわせて${time(RAPTOR_RULES.threatCooldownMs)}に1回まで。その間も図鑑を増やせるよ。「にわに のこる」を選んでも、のこり時間がゼロになると自動で帰るよ。</p><div class="finch-catalog">${cards(false)}</div><h4>水辺の仲間 · 襲わない鳥</h4><div class="finch-catalog">${cards(true)}</div></section>`;
}
function renderRaptorNotebook(w, { base = "/buncho-ureshi/", id = null } = {}) {
  const s = RAPTOR_SPECIES.find((s2) => s2.id === id), visit = w.encounters.raptor?.visits.find((v) => v.id === id);
  if (!s || !visit) return `<section class="finch-notebook"><h3 tabindex="-1">猛禽類の記録</h3>${renderRaptorCatalog(w, { base })}<div class="finch-page-actions"><button data-crow-notebook>天敵の記録へ</button><button data-finch-go-garden>庭へ戻る</button></div></section>`;
  return `<article class="finch-entry finch-record-card finch-predator-record finch-raptor-entry"><h3 tabindex="-1">${s.name}</h3><p><i>${s.scientific}</i></p><figure class="finch-record-portrait"><div data-encounter-rub="${id}" tabindex="0" role="button" aria-label="${s.name}のゲームの絵をなでる。Enterまたはスペース。"><img src="${image(id, base)}" alt="${s.name}の全身イラスト" draggable="false"></div><figcaption class="finch-predator-relation">${s.harmless ? "文鳥を襲わない、水辺の仲間" : "親しみ100から、襲わない仲間"}</figcaption></figure>${renderRaptorFriendship(w, id)}<p class="finch-predator-pet"><strong>絵をなでて、もっと親しく。</strong><small>ゲーム用のオリジナルイラスト。現実の野鳥には触れず、離れて観察してね。</small></p><p>${s.description}</p><details data-notebook-reading="ecology"><summary>くわしい説明</summary><p>全長の目安 約${s.lengthCm}cm。文鳥約14cmを基準に、約${(s.lengthCm / JAVA_LENGTH_CM).toFixed(1)}倍の全長として描いています。立ち姿や個体差で見え方は変わります。</p><p>${s.harmless ? "ミサゴは魚を捕る非攻撃の仲間です。" : "お知らせと自動で帰るしくみは、ゲームの中のルールです。猛禽類を悪者とするものではありません。"}現実の文鳥を屋外に放すことは勧めていません。</p></details>${s.sources?.length ? `<details data-notebook-reading="sources"><summary>資料と出典</summary><ul>${s.sources.map((q) => `<li><a href="${esc5(q.url)}" target="_blank" rel="noopener noreferrer">${esc5(q.title)}</a></li>`).join("")}</ul></details>` : ""}<nav class="finch-page-actions finch-route-actions" aria-label="ページの移動"><button type="button" data-finch-go-garden>庭へ戻る</button><button type="button" data-finch-go-home>おうちへ</button><button type="button" data-crow-notebook>天敵の記録へ</button></nav></article>`;
}

// garden-companion-ui.js
import { isAlive } from "../../src/life-care.js?v=7690c4d4db2e";
import { gardenCompanionRoster } from "../../src/data/gardens.js?v=7690c4d4db2e";
var esc6 = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var eligibleCompanions = (world) => world.birds.filter((b) => b.home === "resident" && isAlive(world, b) && ["juvenile", "adult"].includes(b.stage));
var companionPreferences = (world) => ({ accompany: world.encounters.gardenFriends.accompany, companions: [...world.encounters.gardenFriends.companions] });
var sameCompanionPreferences = (a, b) => a.accompany === b.accompany && a.companions.length === b.companions.length && a.companions.every((id) => b.companions.includes(id));
function createCompanionDraft(world) {
  const saved = companionPreferences(world), eligible = new Set(eligibleCompanions(world).map((b) => b.id));
  return { ...saved, companions: saved.companions.filter((id) => eligible.has(id)), saved, worldId: world.worldId, gardenId: world.encounters.garden.id };
}
var icon = (kind) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${kind === "home" ? '<path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7"/>' : '<path d="M20 3C8 1 1 7 5 16c6 6 14 1 15-13ZM4 21 16 8"/>'}</svg>`;
function renderCompanionSettings(world, { draft = null, message = "", base = "/buncho-ureshi/", readableDock = false } = {}) {
  const saved = companionPreferences(world), choice = draft || createCompanionDraft(world), family = eligibleCompanions(world), current = gardenCompanionRoster(world);
  const selected = new Set(choice.companions), dirty = !sameCompanionPreferences(choice, saved), on = choice.accompany;
  const names = (ids) => ids.map((id) => world.birds.find((b) => b.id === id)?.name).filter(Boolean).map(esc6).join("、");
  const next = on ? selected.size ? `${names(choice.companions)}と` : "いっしょに行く子を選んでね" : "家族はお留守番";
  const savedText = saved.accompany ? saved.companions.length ? `${names(saved.companions)}と` : "家族と（まだ選んでいないよ）" : "家族はお留守番";
  return `<details name="garden-tools" data-garden-details="companions" class="finch-companion-settings"><summary data-companion-summary aria-label="${readableDock ? "おとも、" : ""}いっしょに来た家族と次回のおでかけ設定"><span class="finch-companion-closed-title">${readableDock ? '<span class="finch-dock-wide">おとも</span><span class="finch-dock-narrow">お供</span>' : "同行"}</span><span class="finch-companion-open-title">いっしょにおでかけ</span></summary><div class="finch-companion-current">${icon("home")}<p><small>今回のおでかけ</small><strong>${current.length ? `${current.map((b) => esc6(b.name)).join("、")}といっしょ` : "家族はみんな、おうちでお留守番"}</strong></p></div><p class="finch-companion-intro">今度は、どんな顔ぶれで行こう？</p><div class="finch-companion-label"><strong>ふだんのおでかけ</strong><small>次から使う初期設定</small></div><div class="finch-companion-mode" role="group" aria-label="ふだんのおでかけ"><button type="button" data-garden-accompany="true" aria-pressed="${on}">${icon("leaf")}<span>家族といっしょ</span><span class="finch-companion-mode-check" aria-hidden="true">✓</span></button><button type="button" data-garden-accompany="false" aria-pressed="${!on}">${icon("home")}<span>おうちでお留守番</span><span class="finch-companion-mode-check" aria-hidden="true">✓</span></button></div>${!on ? '<p class="finch-companion-off">家族は、おうちでのんびり。<br><small>選んだ顔ぶれは、ちゃんと覚えておくよ。</small></p>' : ""}<div class="finch-companion-label"><strong>${on ? "いっしょに行く子" : "覚えておく顔ぶれ"}</strong><span class="finch-companion-count">${selected.size} / 4羽</span></div><div class="finch-companion-cards" role="group" aria-label="いっしょに行く家族" aria-disabled="${!on}">${family.map((b) => {
    const picked = selected.has(b.id), color = ["white", "sakura", "cinnamon", "silver"].includes(b.color) ? b.color : "white", art3 = `${b.stage === "juvenile" ? "juvenile-" : ""}${color}.webp`;
    return `<button type="button" class="finch-companion-card" data-garden-companion="${esc6(b.id)}" aria-pressed="${picked}" aria-label="${esc6(b.name)}。${!on ? picked ? "次のおでかけ用に覚えている子。いまは家族がお留守番" : "いまはお留守番" : picked ? "選択中。お留守番にする" : "お留守番。いっしょに連れていく"}" ${!on ? "disabled" : ""}><span class="finch-companion-check" aria-hidden="true">${picked ? "✓" : ""}</span><img src="${esc6(base + "game-art/" + art3)}" alt="" width="1160" height="1359" decoding="async" draggable="false"><strong>${esc6(b.name)}</strong><span class="finch-companion-card-state">${picked ? on ? "いっしょに行く" : "覚えている子" : "お留守番"}</span></button>`;
  }).join("")}</div>${!family.length ? '<p class="finch-companion-help">いっしょに行ける家族が育つのを、待っていよう。</p>' : `<p class="finch-companion-help">${on ? "タップで選ぶ。もう一度でお留守番に。" : "家族と行くときは、上で切り替えてね。"}</p>`}<div class="finch-companion-footer"><p class="finch-companion-next"><strong>${dirty ? "選んでいる次回の設定" : "覚えている次回の設定"}：${next}</strong>${dirty ? `<small class="finch-companion-saved">いま覚えている設定：${savedText}</small>` : ""}<small>いったんおうちへ戻ったあと、次の出発から。</small></p><button type="button" data-garden-companions-save ${on && !selected.size ? "disabled" : ""}>✓ この選び方を覚えておく</button><p class="finch-companion-feedback" role="status">${esc6(message || (dirty ? "まだ覚えていないよ。「覚えておく」で決めよう。" : "この選び方を、次のおでかけから使うよ。"))}</p><small class="finch-companion-footnote">閉じると、まだ覚えていない変更は取り消します。<br>親しい友達とは、庭で偶然会えるよ。</small></div></details>`;
}

// garden-crow-ui.js
import { CROW_SPECIES, JAVA_LENGTH_CM as JAVA_LENGTH_CM2, crowScene, crowSpecies, crowFriendship, CROW_RULES as CROW_RULES2 } from "../../src/garden-crows.js?v=7690c4d4db2e";
var esc7 = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var CROW_ART = { "large-billed-crow": { "width": 1254, "height": 1254, "artWidthFraction": 0.9505582137161085, "footX": 0.6188197767145136, "footY": 0.9082934609250398 }, "carrion-crow": { "width": 1254, "height": 1254, "artWidthFraction": 0.9513556618819776, "footX": 0.5988835725677831, "footY": 0.9122807017543859 }, "rook": { "width": 1254, "height": 1254, "artWidthFraction": 0.9186602870813397, "footX": 0.5801435406698564, "footY": 0.9346092503987241 }, "common-raven": { "width": 1254, "height": 1254, "artWidthFraction": 0.9617224880382775, "footX": 0.6339712918660287, "footY": 0.8763955342902712 }, "hooded-crow": { "width": 1254, "height": 1254, "artWidthFraction": 0.9529505582137161, "footX": 0.6471291866028708, "footY": 0.9242424242424242 } };
var JAVA_ART_LENGTH = { white: 0.8917647058823529, sakura: 0.9529411764705882, silver: 0.9035294117647059, cinnamon: 0.9576470588235294 };
var sources = {
  "large-billed-crow": ["Canon 野鳥写真図鑑", "https://global.canon/ja/bird-branch/photo-gallery/hashibutogarasu/"],
  "carrion-crow": ["サントリーの愛鳥活動", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1477.html"],
  rook: ["国土交通省 山国川の鳥図鑑", "https://www.qsr.mlit.go.jp/yamakuni/birds/bird/miyamagarasu.html"],
  "common-raven": ["Cornell Lab of Ornithology", "https://www.allaboutbirds.org/guide/Common_Raven/id/"],
  "hooded-crow": ["RSPB", "https://www.rspb.org.uk/birds-and-wildlife/hooded-crow"]
};
var crowImage = (id, base) => `${esc7(base)}game-art/crows/${esc7(id)}.webp`;
function renderCrowNotice(w, { warning = null, now = Date.now() } = {}) {
  const scene3 = crowScene(w, now), name = w.birds.find((b) => b.id === scene3?.targetBirdId)?.name || "文鳥";
  if (warning) return `<aside class="finch-crow-notice" role="status" data-crow-phase="warning"><strong>大きな影！ おうちへ戻ろう</strong><span>影の合図から${CROW_RULES2.warningMs / 1e3}秒でカラスが来るよ。来る前に「おうちへ戻る」を押してね。</span><button type="button" data-finch-go-home>おうちへ戻る</button></aside>`;
  if (!scene3) return "";
  const friendly = crowFriendship(w, scene3.species.id).friendly;
  return `<aside class="finch-crow-notice" role="status" data-crow-phase="${scene3.phase}"><strong>${scene3.phase === "visiting" ? esc7(scene3.species.name) + "が来たよ" : "カラスは飛んでいったよ"}</strong><span>${!scene3.retreat ? friendly ? "なかよしのカラスだよ。みんな安心していっしょに過ごせるよ。" : scene3.phase === "visiting" ? "庭を訪れています。そっと観察してみよう。" : "庭で出会ったカラスのことを、記録で見られるよ。" : scene3.phase === "visiting" ? `友達は安全な場所へ。${esc7(name)}の元気は半分に。おうちでお世話すると回復できるよ。` : "友達は少し休んでいるよ。しばらくすると戻ってくるよ。"}</span><button type="button" data-finch-go-home>おうちへ戻る</button><button type="button" data-crow-entry="${scene3.species.id}">カラスの記録</button></aside>`;
}
function renderCrowScene(w, { base = "/buncho-ureshi/", warning = null, now = Date.now() } = {}) {
  if (warning) return '<div class="finch-crow-shadow" aria-hidden="true"><svg viewBox="0 0 600 200"><path d="M300 150C250 190 205 100 20 20Q170 15 275 95L300 70 325 95Q430 15 580 20C395 100 350 190 300 150L320 195H280Z" fill="currentColor"/></svg></div>';
  const scene3 = crowScene(w, now);
  if (scene3?.phase !== "visiting") return "";
  const b = w.birds.find((b2) => b2.id === scene3.targetBirdId);
  const ratio = scene3.species.lengthCm / JAVA_LENGTH_CM2, art3 = CROW_ART[scene3.species.id], javaWidth = JAVA_ART_LENGTH[b?.color] || JAVA_ART_LENGTH.white;
  const imageRatio = ratio * javaWidth / art3.artWidthFraction;
  return `<div class="finch-crow-scale-scene" data-crow-species="${scene3.species.id}" data-length-ratio="${ratio}" aria-label="${b ? `${esc7(b.name)}と${esc7(scene3.species.name)}。同じ縮尺での全長の目安。` : `${esc7(scene3.species.name)}。文鳥約14cmを基準にした全長の目安。`}">${b ? `<div class="finch-crow-java">${renderGardenBirdSprite(b.color, "crow-omochi", { base, pose: "right" })}<span>${esc7(b.name)} · 約14cm</span></div>` : ""}<figure class="finch-crow-actor" style="--crow-ratio:${imageRatio};--crow-foot-y:${art3.footY}"><img src="${crowImage(scene3.species.id, base)}" width="1254" height="1254" alt="${esc7(scene3.species.name)}のオリジナルイラスト" decoding="async"><figcaption>${esc7(scene3.species.name)} · 約${scene3.species.lengthCm}cm</figcaption></figure></div>`;
}
function renderCrowFriendship(w, id) {
  const bond = crowFriendship(w, id), visit = w.encounters.crow?.visits.find((v) => v.id === id);
  if (!bond.discovered) return "";
  return `<section class="finch-friendship" data-crow-friendship><div class="finch-bond-heading"><strong>${bond.friendly ? "なかよし" : "親しみの記録"}</strong><span>庭で会った回数 ${visit?.count || 0} 回</span></div><label>親しみ <span data-crow-points>${bond.points}</span> ポイント<meter min="0" max="${CROW_RULES2.friendPoints}" value="${Math.min(bond.points, CROW_RULES2.friendPoints)}">${Math.min(bond.points, CROW_RULES2.friendPoints)}</meter></label><p>${bond.friendly ? "もう襲わないよ。文鳥の元気は減らず、友達も逃げずに過ごせるよ。" : "絵をなでると少しずつ親しくなるよ。親しみ100でなかよしになると、もう襲わなくなるよ。"}</p><p>絵の上を指やマウスで動かしてなでてね。キーボードは絵に合わせてEnterまたはスペース。</p></section>`;
}
function renderCrowNotebook(w, { base = "/buncho-ureshi/", id = null } = {}) {
  const seen = w.encounters.crow?.visits || [], s = id && crowSpecies(id), visit = seen.find((v) => v.id === id);
  if (s && visit) {
    const [title4, url] = sources[id];
    return `<article class="finch-entry finch-record-card finch-predator-record finch-crow-entry"><h3 tabindex="-1">${s.name}</h3><p><i>${s.scientific}</i></p><figure class="finch-record-portrait"><div data-encounter-rub="${id}" tabindex="0" role="button" aria-label="${s.name}のゲームの絵をなでる。指やマウスを動かすか、Enterまたはスペース。"><img src="${crowImage(id, base)}" width="1254" height="1254" alt="${s.name}のゲーム用イラスト" draggable="false"></div><figcaption class="finch-predator-relation">親しみ100から、襲わない仲間</figcaption></figure>${renderCrowFriendship(w, id)}<p class="finch-predator-pet"><strong>絵をなでて、もっと親しく。</strong><small>ゲーム用に作ったオリジナルイラスト。現実の野鳥には触れず、離れて観察してね。</small></p><p>${s.description}</p><details data-notebook-reading="ecology"><summary>くわしい説明</summary><p>全長の目安 約${s.range || s.lengthCm}cm。文鳥の約14cmを基準に、庭では約${(s.lengthCm / JAVA_LENGTH_CM2).toFixed(1)}倍の全長で描いています。姿勢や個体差で見え方は変わります。</p><p>庭の来訪・退避・元気の変化はゲームの演出です。カラスは悪者という意味ではありません。現実の文鳥を屋外に放すことは勧めていません。</p></details><details data-notebook-reading="sources"><summary>資料と出典</summary><ul><li><a href="${url}" target="_blank" rel="noopener noreferrer">${title4}</a></li><li><a href="https://www.nies.go.jp/biodiversity/invasive/DB/detail/20250.html" target="_blank" rel="noopener noreferrer">国立環境研究所：ブンチョウ（全長約14cm）</a></li></ul></details><nav class="finch-page-actions finch-route-actions" aria-label="ページの移動"><button type="button" data-finch-go-garden>庭へ戻る</button><button type="button" data-finch-go-home>おうちへ</button><button type="button" data-crow-notebook>天敵の記録へ</button></nav></article>`;
  }
  return `<section class="finch-notebook finch-crow-notebook"><h3 tabindex="-1">天敵の記録</h3><p>出会い ${seen.length} / ${CROW_SPECIES.length} 種類</p>${renderPredatorTiming()}<p>大きな影が見えたら、おうちへ戻ろう。</p><div class="finch-catalog">${CROW_SPECIES.map((s2, i) => {
    const known = seen.some((v) => v.id === s2.id);
    return `<button type="button" data-crow-entry="${s2.id}" ${known ? "" : "disabled"}>${known ? `<img src="${crowImage(s2.id, base)}" width="1254" height="1254" alt="${s2.name}">` : `<span class="finch-crow-unknown" aria-hidden="true"><img src="${crowImage(s2.id, base)}" width="1254" height="1254" alt="" draggable="false" decoding="async"></span>`}<strong>${known ? s2.name : `まだ出会っていないカラス ${i + 1}`}</strong></button>`;
  }).join("")}</div>${renderRaptorCatalog(w, { base, includeTiming: false })}<div class="finch-page-actions"><button type="button" data-encounter-back>庭の鳥図鑑へ戻る</button><button type="button" data-finch-go-garden>庭へ戻る</button></div></section>`;
}

export {
  syncStoryFriendPortraits,
  terrainFor,
  actorTerrainFor,
  trailTerrainFor,
  hasSharedStageLease,
  renderGardenBirdSprite,
  mountGardenBirdMotion,
  renderMemoryGarden,
  gardenFamilyGuide,
  renderExpedition,
  expeditionStudioSeed,
  diaryDiscovery,
  renderExpeditionDiary,
  renderShowcase,
  renderShowcaseDiary,
  renderLeafGift,
  renderLeafKeepsake,
  renderLeafDiary,
  unlockedFriendshipMovies,
  newlyUnlockedFriendshipMovies,
  renderFriendshipMovieCard,
  renderFriendshipMovieDiary,
  renderFriendshipMovieOffer,
  renderEndingDiary,
  mountCollectionEndingPlayer,
  renderRaptorNotice,
  updateRaptorNotice,
  renderRaptorScene,
  renderRaptorFriendship,
  renderRaptorNotebook,
  eligibleCompanions,
  createCompanionDraft,
  renderCompanionSettings,
  renderCrowNotice,
  renderCrowScene,
  renderCrowFriendship,
  renderCrowNotebook
};
