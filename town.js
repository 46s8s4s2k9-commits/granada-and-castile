// Communities
var communityGuide = {
  christian: { name: "Christian", clothing: "Flat red cap, short russet cape" },
  jewish: { name: "Jewish", clothing: "Round indigo cap, blue mantle with twin pale bands" },
  muslim: { name: "Muslim", clothing: "Ivory headwrap, long teal robe with a sash" }
};
var C = "christian";
var J = "jewish";
var M = "muslim";
var rosters = {
  castilian: [C, C, C, J, C, C, M, C],
  nasrid: [M, M, M, J, M, M, C, M],
  village: [M, M, M, M, M, M, M, M],
  frontier: [M, C, J, C, M, C, M, C],
  resettledPort: [C, C, M, C, C, C, M, C],
  handover: [M, C, J, M, M, C, M, M],
  settlers: [M, C, M, C, M, C, M, M],
  ruralSettlement: [M, M, C, M, M, M, M, M],
  minority: [C, C, M, C, C, C, C, C],
  baptized: [C],
  egypt: [M, C, M, J, M, M, C, M],
  diaspora: [M, M, J, M, M, M, J, M]
};
function streetRoster(place, year, beforeTransfer = false, springSettlement = false) {
  if (place === "egypt") return rosters.egypt;
  if (place === "abroad" || place === "north-africa") return rosters.diaspora;
  const port = place === "malaga" || place === "south-port";
  const city = place === "granada";
  const rural = place === "mecina";
  const inGranada = city || rural || port || place === "inland";
  if (year > 1502 || year >= 1501 && inGranada && !(rural && springSettlement)) return rosters.baptized;
  if (year > 1492) {
    if (rural) return rosters.ruralSettlement;
    return city ? rosters.settlers : rosters.minority;
  }
  if (rural) return rosters.village;
  if (port && (year > 1487 || year === 1487 && !beforeTransfer)) return rosters.resettledPort;
  if (city && year === 1492 && !beforeTransfer) return rosters.handover;
  if (city || port || place === "inland") return rosters.nasrid;
  return place === "frontier" ? rosters.frontier : rosters.castilian;
}
function residentCommunity(roster, index) {
  return roster[index % roster.length];
}
function characterCommunity(id, roster) {
  if (/Christian judge/i.test(id)) return C;
  if (/Muslim (judge|merchant)|^local:(ledger|apprentice|neighbor)|jaen-neighbor|^(Amina|Yusuf)|^chat:amina/i.test(id)) return M;
  if (id === "strategy-market") return roster[0];
  const slot = Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return residentCommunity(roster, slot);
}

// Resident
var palettes = {
  christian: [11750974, 10634295, 12541509],
  jewish: [4418732, 4678558, 5207726],
  muslim: [3570545, 3241583, 4687227]
};
var skin = [13934969, 12091744, 14724992, 13012840];
function paintResident(rect, community, variant = 0, facing = 1, step = 0, job) {
  const cloth = palettes[community][variant % 3];
  const face = skin[variant % skin.length];
  const outline = 3616298;
  rect(outline, -7, -7 + step, 5, 7 - step);
  rect(outline, 2, -7 - step, 5, 7 + step);
  rect(outline, -9, -23, 18, 18);
  rect(cloth, -7, -22, 14, 16);
  rect(cloth, -10, -20, 4, 10);
  rect(cloth, 6, -20, 4, 10);
  rect(face, -10, -11, 3, 3);
  rect(face, 7, -11, 3, 3);
  if (community === "christian") {
    rect(7420206, -12, -19, 24, 5);
    rect(cloth, -10, -22, 20, 5);
    rect(14583648, -8, -23, 16, 2);
    rect(15387017, -1, -20, 3, 3);
    rect(6506035, -7, -10, 14, 2);
  } else if (community === "jewish") {
    rect(3164528, -10, -19, 20, 15);
    rect(cloth, -8, -21, 16, 16);
    rect(15325615, -8, -12, 16, 2);
    rect(15325615, -8, -7, 16, 2);
  } else {
    rect(2445132, -10, -12, 20, 10);
    rect(cloth, -8, -14, 16, 11);
    rect(15187835, -8, -14, 16, 3);
    rect(14001247, 3, -11, 3, 6);
  }
  if (job === "guard") {
    rect(5784367, 12, -33, 2, 31);
    rect(13028289, 11, -36, 4, 5);
  } else if (job === "merchant" || job === "traveler") {
    rect(5848367, 6, -12, 6, 7);
    rect(13014620, 6, -12, 6, 2);
  } else if (job === "worker") {
    rect(7955268, -9, -10, 4, 4);
  }
  rect(outline, -7, -33, 14, 11);
  rect(face, -6, -30, 12, 8);
  rect(5848624, facing < 0 ? -5 : 3, -28, 2, 2);
  if (community === "christian") {
    rect(7420206, -10, -35, 20, 5);
    rect(cloth, -8, -37, 16, 5);
    rect(14782569, -7, -37, 13, 2);
    rect(6371377, -10, -32, 20, 2);
  } else if (community === "jewish") {
    rect(3160401, -8, -34, 16, 4);
    rect(4542338, -7, -37, 14, 5);
    rect(6584485, -4, -39, 8, 3);
    rect(12634069, -7, -33, 14, 2);
  } else {
    rect(12822916, -9, -36, 18, 7);
    rect(16181449, -6, -39, 13, 5);
    rect(16049084, -9, -35, 18, 4);
    rect(14141092, -8, -34, 9, 2);
    rect(15719610, facing < 0 ? 5 : -9, -30, 4, 13);
  }
}

// Movement
var distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var footClearance = 19;
function slide(point, dx, dy, walkable) {
  const x = walkable({ x: point.x + dx, y: point.y }) ? point.x + dx : point.x;
  const y = walkable({ x, y: point.y + dy }) ? point.y + dy : point.y;
  return { x, y };
}
function avoidPeople(point, dx, dy, people, walkable) {
  return slide(point, dx, dy, (next) => walkable(next) && people.every((person) => {
    const gap = distance(next, person);
    return gap >= footClearance || gap > distance(point, person);
  }));
}
function yieldToPlayer(candidate, previous, player, walkable) {
  const gap = distance(candidate, player);
  if (gap >= footClearance) return candidate;
  const left = { x: candidate.x, y: player.y - footClearance - 2 };
  const right = { x: candidate.x, y: player.y + footClearance + 2 };
  const near = candidate.y < player.y ? left : right;
  const far = near === left ? right : left;
  if (distance(candidate, previous) < 30 && distance(previous, player) >= footClearance) return previous;
  return [near, far, previous].find((point) => walkable(point) && distance(point, player) >= footClearance);
}

// Buildings
var palettes2 = [
  { wall: "#e2c59c", side: "#94765c", top: "#c37354", dark: "#8b4836" },
  { wall: "#d8bc93", side: "#907756", top: "#b8664c", dark: "#814035" },
  { wall: "#ead5ab", side: "#a58964", top: "#d08b63", dark: "#955b43" },
  { wall: "#cead8c", side: "#8a6c55", top: "#ae624a", dark: "#7b443b" }
];
function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}
function fill(ctx, style, ...points) {
  path(ctx, points);
  ctx.fillStyle = style;
  ctx.fill();
}
function buildingFootprint(b) {
  return { left: b.x + 2, top: b.y + Math.round(b.h * 0.46), width: b.w - 4, bottom: b.y + b.h - 1 };
}
function texture(b) {
  const canvas = document.createElement("canvas");
  const x = Math.floor(b.x / 2) * 2 - 44;
  const y = Math.floor(b.y / 2) * 2 - 36;
  canvas.width = Math.ceil(b.w / 2) + 46;
  canvas.height = Math.ceil(b.h / 2) + 34;
  const ctx = canvas.getContext("2d");
  ctx.translate(-x / 2, -y / 2);
  return { x, y, canvas, ctx };
}
function roofTiles(ctx, face, top, bottom, left, right, color, seed) {
  ctx.save();
  path(ctx, face);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(left, top, right - left, bottom - top);
  for (let row = 0, y = top + 3; y < bottom; y += 4, row++) {
    ctx.fillStyle = "#3e262b31";
    ctx.fillRect(left, y, right - left, 1);
    for (let col = 0, x = left + row % 3 * 2; x < right; x += 5, col++) {
      ctx.fillStyle = (row * 19 + col * 13 + seed) % 7 < 3 ? "#ffd0a34e" : "#5e332b3d";
      ctx.fillRect(x, y - 2, 1, 2);
    }
  }
  ctx.restore();
}
function arch(ctx, x, y, width, bottom, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, bottom);
  ctx.lineTo(x, y + width / 2);
  ctx.quadraticCurveTo(x, y + 1, x + width / 2, y);
  ctx.quadraticCurveTo(x + width, y + 1, x + width, y + width / 2);
  ctx.lineTo(x + width, bottom);
  ctx.fill();
}
function buildingOverlay(site, b, index) {
  const { canvas, ctx, x, y } = texture(b);
  const base = buildingFootprint(b);
  const left = Math.floor(base.left / 2), right = Math.floor((base.left + base.width) / 2);
  const front = Math.floor(base.bottom / 2), back = Math.ceil(base.top / 2);
  const width = right - left;
  const isTower = b.type === "tower";
  const isArcade = b.type === "arcade";
  const stone = isTower && site.architecture !== "granada";
  const height = Math.round(b.h * (isTower ? 0.27 : 0.185));
  const inset = Math.min(13, Math.round((front - back) * 0.44));
  const ridge = Math.round((front + back) / 2 - height - b.h * 0.025);
  const eave = front - height;
  const rearEave = back - height;
  const palette = palettes2[(index + (site.accent & 3)) % palettes2.length];
  const facade = ctx.createLinearGradient(0, eave, 0, front);
  facade.addColorStop(0, stone ? "#c5b193" : palette.wall);
  facade.addColorStop(0.72, stone ? "#ac987b" : palette.wall);
  facade.addColorStop(1, "#a38362");
  fill(ctx, stone ? "#80755e" : palette.side, [right, front], [right - inset, back], [right - inset, rearEave], [right, eave]);
  const side = ctx.createLinearGradient(0, rearEave, 0, front);
  side.addColorStop(0, "#f5d7a734");
  side.addColorStop(0.52, "#69513a0a");
  side.addColorStop(1, "#4b382a78");
  fill(ctx, side, [right, front], [right - inset, back], [right - inset, rearEave], [right, eave]);
  fill(ctx, "#41342935", [left - 2, front + 1], [right + 2, front + 1], [right + 2, front - 4], [left - 1, front - 3]);
  fill(ctx, facade, [left, front], [right, front], [right, eave], [left, eave]);
  fill(ctx, "#fff0bc35", [left, front - 1], [left + 2, front - 1], [left + 2, eave], [left, eave]);
  const lights = [];
  ctx.save();
  ctx.translate(left, front);
  ctx.fillStyle = "#54372735";
  ctx.fillRect(0, -height, width, 4);
  ctx.fillRect(0, -4, width, 4);
  for (let row = 6; row < height - 3; row += stone ? 5 : 8) {
    for (let i = (row * 3 + index * 7) % 15; i < width - 6; i += 15) {
      ctx.fillStyle = stone ? "#6c604535" : "#fff2c846";
      ctx.fillRect(i, -row, stone ? 12 : 5, 1);
    }
  }
  if (isArcade) {
    const bays = Math.floor((width - 6) / 17);
    const archWidth = Math.floor((width - 10) / bays);
    for (let i = 0; i < bays; i++) {
      const archX = 5 + i * archWidth;
      arch(ctx, archX, -height + 3, archWidth - 2, -1, "#f2dbac");
      arch(ctx, archX + 1, -height + 5, archWidth - 4, -1, "#514336");
      ctx.fillStyle = "#827062";
      ctx.fillRect(archX + 1, -4, archWidth - 4, 3);
    }
    if (site.architecture === "granada") {
      ctx.fillStyle = "#538171";
      ctx.fillRect(1, -3, width - 2, 2);
      ctx.fillStyle = "#d5cd94";
      for (let i = 6; i < width - 4; i += 7) ctx.fillRect(i, -3, 2, 1);
    }
  } else {
    const door = Math.round(width * 0.53);
    const doorHeight = Math.min(height - 5, isTower ? 22 : 15);
    arch(ctx, door - 6, -doorHeight - 1, 13, 0, "#614734");
    ctx.fillStyle = "#996745";
    ctx.fillRect(door - 4, -doorHeight + 4, 8, doorHeight - 4);
    ctx.fillStyle = "#5e4633";
    ctx.fillRect(door, -doorHeight + 4, 1, doorHeight - 4);
    ctx.fillStyle = "#d3a772";
    ctx.fillRect(door + 2, -6, 1, 1);
    const sill = -Math.round(height * 0.48);
    for (const wx of [9, width - 16]) {
      const windowWidth = isTower ? 4 : 7;
      arch(ctx, wx, sill - 8, windowWidth, sill, "#4d4135");
      ctx.fillStyle = "#f0d7a5";
      ctx.fillRect(wx - 1, sill, windowWidth + 2, 2);
      lights.push({ x: (left + wx + windowWidth / 2) * 2, y: (front + sill - 3) * 2 });
    }
  }
  ctx.restore();
  if (isTower) {
    fill(ctx, stone ? "#727963" : "#876354", [left - inset, rearEave], [right - inset, rearEave], [right, eave], [left, eave]);
    fill(ctx, stone ? "#a3a188" : "#b48770", [left - inset + 6, rearEave + 4], [right - inset - 2, rearEave + 4], [right - 4, eave - 3], [left + 2, eave - 3]);
    for (const yy of [rearEave, eave]) {
      const edge = yy === rearEave ? left - inset : left;
      ctx.fillStyle = stone ? "#a99c7c" : "#a4755d";
      ctx.fillRect(edge - 1, yy - 4, width + 1, 5);
      for (let i = 0; i + 6 <= width; i += 10) {
        ctx.fillStyle = stone ? "#c9b99a" : "#d9ab86";
        ctx.fillRect(edge + i, yy - 7, 6, 6);
        ctx.fillStyle = "#fff2c270";
        ctx.fillRect(edge + i, yy - 7, 5, 1);
      }
    }
    fill(ctx, stone ? "#8f8269" : "#8d624f", [right - inset - 2, rearEave], [right - inset + 2, rearEave], [right + 2, eave], [right - 2, eave]);
    for (let yy = rearEave + 5; yy < eave - 6; yy += 8) {
      ctx.fillStyle = stone ? "#a99b81" : "#ae8268";
      ctx.fillRect(right - inset + Math.round((yy - rearEave) / (eave - rearEave) * inset) - 2, yy - 3, 5, 5);
    }
  } else {
    const roofLeft = left - 3, roofRight = right + 3;
    const ridgeLeft = roofLeft - Math.round(inset / 2) + 2;
    const ridgeRight = roofRight - Math.round(inset / 2) - 1;
    fill(ctx, palette.side, [roofRight - inset, rearEave], [roofRight, eave], [ridgeRight, ridge]);
    const backFace = [[roofLeft - inset, rearEave], [roofRight - inset, rearEave], [ridgeRight, ridge], [ridgeLeft, ridge]];
    const frontFace = [[ridgeLeft, ridge], [ridgeRight, ridge], [roofRight, eave], [roofLeft, eave]];
    roofTiles(ctx, backFace, rearEave, ridge + 1, roofLeft - inset, roofRight, palette.dark, index + 3);
    roofTiles(ctx, frontFace, ridge, eave + 1, roofLeft - inset, roofRight, palette.top, index);
    fill(ctx, "#593b2c", [roofLeft, eave - 1], [roofRight, eave - 1], [roofRight - 2, eave + 2], [roofLeft, eave + 2]);
    fill(ctx, "#4c3b32", [roofRight - inset, rearEave], [ridgeRight, ridge], [roofRight, eave], [roofRight - 2, eave + 1], [ridgeRight - 1, ridge + 1]);
    ctx.fillStyle = "#e2a078";
    ctx.fillRect(ridgeLeft, ridge - 1, ridgeRight - ridgeLeft, 2);
    ctx.fillStyle = "#7e4939";
    for (let i = ridgeLeft + 3; i < ridgeRight - 2; i += 7) ctx.fillRect(i, ridge, 1, 1);
    if (b.type === "workshop") {
      const chimneyX = Math.round(ridgeRight - width * 0.23);
      const chimneyY = ridge + 6;
      fill(ctx, "#533e3368", [chimneyX, chimneyY], [chimneyX + 9, chimneyY], [chimneyX + 20, chimneyY + 6], [chimneyX + 9, chimneyY + 7]);
      fill(ctx, "#84604b", [chimneyX + 7, chimneyY], [chimneyX + 11, chimneyY - 3], [chimneyX + 11, chimneyY - 13], [chimneyX + 7, chimneyY - 10]);
      ctx.fillStyle = "#d3ac82";
      ctx.fillRect(chimneyX, chimneyY - 11, 8, 12);
      fill(ctx, "#eed0a5", [chimneyX - 1, chimneyY - 11], [chimneyX + 4, chimneyY - 15], [chimneyX + 12, chimneyY - 15], [chimneyX + 8, chimneyY - 11]);
      ctx.fillStyle = "#554336";
      ctx.fillRect(chimneyX + 4, chimneyY - 14, 5, 2);
    }
  }
  const depth = isArcade ? b.y + Math.round(b.h * 0.86) : base.bottom;
  return { canvas, lights, x, y, depth };
}
function windowGlow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d");
  const halo = ctx.createRadialGradient(24, 24, 1, 24, 24, 24);
  halo.addColorStop(0, "#ffad4e60");
  halo.addColorStop(0.38, "#f3993e36");
  halo.addColorStop(1, "#ff883300");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 48, 48);
  arch(ctx, 21, 20, 6, 28, "#ffc371");
  ctx.fillStyle = "#ffdfac";
  ctx.fillRect(22, 23, 4, 3);
  return canvas;
}

// Art
var WIDTH = 960;
var HEIGHT = 560;
var STREET_WIDTH = 1760;
var streetGate = { x: 1600, y: 271, w: 78, h: 106 };
var buildingGroundShear = 0.29 / 0.8;
var sceneWidth = (site) => site.street ? STREET_WIDTH : WIDTH;
var deck = { left: 62, right: 897, top: 189, bottom: 466 };
var feet = { x: 8, y: 5 };
var inside = (p, x, y, w, h) => p.x > x - feet.x && p.x < x + w + feet.x && p.y > y - feet.y && p.y < y + h + feet.y;
var arcadeColumnMargin = 5.5;
var arcadeBayCount = 3;
function rng(seed) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}
function polygon(ctx, fill2, points) {
  ctx.fillStyle = fill2;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}
var granadaPool = { x: 337, y: 140, width: 57, height: 26 };
var townBarrels = [[165, 128], [247, 179], [393, 174], [97, 182]];
var mainStalls = [[312, 147], [372, 150]];
var eastStalls = [[518, 146], [681, 152]];
var roadsideTrees = [[17, 123], [195, 123], [236, 130], [342, 132], [459, 129], [109, 211], [224, 246], [467, 226]];
var eastTrees = [[553, 135], [643, 133], [722, 122], [775, 188], [855, 141]];
var orchardTrees = [
  [130, 106],
  [161, 81],
  [197, 108],
  [230, 89],
  [265, 105],
  [303, 88],
  [368, 138],
  [117, 196],
  [152, 216],
  [184, 200],
  [208, 233],
  [260, 214],
  [306, 223],
  [365, 217],
  [415, 202],
  [444, 177]
];
function sceneryFor(site) {
  if (site.terrain === "interior" || site.terrain === "ship") return [];
  const trees = roadsideTrees.filter(([, y]) => site.terrain !== "port" || y < 198).map(([x, y]) => ({ x, y, kind: x % 2 ? "cypress" : "olive" }));
  if (site.terrain === "orchard") trees.push(...orchardTrees.map(([x, y]) => ({ x, y, kind: "olive" })));
  if (site.street) trees.push(...eastTrees.map(([x, y]) => ({ x, y, kind: x % 2 ? "olive" : "cypress" })));
  if (site.terrain === "town" || site.terrain === "port") {
    trees.push(...mainStalls.map(([x, y], i) => ({
      x,
      y,
      kind: "stall",
      tone: i === 1 ? "#8e5144" : site.terrain === "port" ? "#396f6b" : "#81584e"
    })));
  }
  if (site.street) trees.push(...eastStalls.map(([x, y], i) => ({ x, y, kind: "stall", tone: i ? "#a47250" : "#49716b" })));
  return trees;
}
function tree(ctx, x, y, kind, random) {
  ctx.fillStyle = "#33392c44";
  ctx.fillRect(x - 4, y - 1, 15, 4);
  ctx.fillStyle = "#67492f";
  ctx.fillRect(x - 1, y - 7, 3, 9);
  const high = kind === "cypress" ? 24 : 15;
  const wide = kind === "cypress" ? 5 : 10;
  polygon(ctx, "#304839", [
    [x - wide, y - 5],
    [x - wide, y - high / 2],
    [x - 2, y - high + 4],
    [x + 1, y - high],
    [x + wide, y - high / 2],
    [x + wide, y - 4],
    [x + 3, y - 3]
  ]);
  for (let i = 0; i < 27; i++) {
    const py = 4 + Math.floor(random() * (high - 5));
    const px = Math.floor((random() - 0.5) * wide * (py > high * 0.7 ? 0.7 : 1.55));
    ctx.fillStyle = ["#597347", "#48643f", "#72905b"][i % 3];
    ctx.fillRect(x + px, y - py, i % 2 + 1, 2);
  }
}
function stall(ctx, x, y, tone) {
  polygon(ctx, "#433a313b", [[x + 3, y + 20], [x + 42, y + 20], [x + 51, y + 24], [x + 12, y + 24]]);
  ctx.fillStyle = "#72543d";
  ctx.fillRect(x + 3, y + 2, 2, 20);
  ctx.fillRect(x + 41, y + 2, 2, 20);
  ctx.fillStyle = "#a07146";
  ctx.fillRect(x + 4, y + 15, 38, 4);
  polygon(ctx, "#724735", [[x + 4, y + 19], [x + 42, y + 19], [x + 40, y + 21], [x + 5, y + 21]]);
  polygon(ctx, tone, [[x, y + 12], [x + 5, y], [x + 41, y], [x + 46, y + 12]]);
  for (let stripe = 5; stripe < 43; stripe += 8) {
    polygon(ctx, "#ead3a5", [[x + stripe - 1, y + 11], [x + stripe + 1, y], [x + stripe + 4, y], [x + stripe + 3, y + 11]]);
  }
  ctx.fillStyle = tone;
  ctx.fillRect(x, y + 11, 46, 4);
  ctx.fillStyle = "#342b283f";
  ctx.fillRect(x, y + 14, 46, 1);
}
function wovenCloth(ctx, x, y) {
  ctx.fillStyle = "#5b3731";
  ctx.fillRect(x, y, 28, 12);
  ctx.fillStyle = "#b07d49";
  ctx.fillRect(x + 1, y + 2, 26, 2);
  ctx.fillStyle = "#557472";
  ctx.fillRect(x + 1, y + 5, 26, 4);
  for (let i = 3; i < 26; i += 6) {
    polygon(ctx, "#edd2a0", [[x + i, y + 7], [x + i + 2, y + 5], [x + i + 4, y + 7], [x + i + 2, y + 9]]);
  }
}
function sceneryOverlay(item, architecture) {
  const canvas = document.createElement("canvas");
  canvas.width = item.kind === "stall" ? 62 : 40;
  canvas.height = item.kind === "stall" ? 29 : 37;
  const ctx = canvas.getContext("2d");
  if (item.kind === "stall") {
    stall(ctx, 4, 2, item.tone);
    if (architecture === "granada" && item.x === mainStalls[0][0]) wovenCloth(ctx, 12, 20);
    return { canvas, x: (item.x - 4) * 2, y: (item.y - 2) * 2, depth: (item.y + 19) * 2 };
  }
  tree(ctx, 18, 30, item.kind, rng(item.x + item.y * 37));
  return { canvas, x: (item.x - 18) * 2, y: (item.y - 30) * 2, depth: item.y * 2 };
}
function paving(ctx, left, right, top, bottom, seed) {
  const random = rng(seed);
  for (let row = 0, y = top; y < bottom; row++, y += 6) {
    for (let x = left + row % 2 * 7; x < right - 10; x += 14) {
      if (random() < 0.32) continue;
      const w = 8 + Math.floor(random() * 7), dy = Math.floor(random() * 3);
      polygon(ctx, "#68594323", [[x, y + dy + 4], [x + w, y + dy + 4], [x + w - 1, y + dy + 6], [x + 1, y + dy + 6]]);
      polygon(ctx, "#ead4a95a", [[x, y + dy + 1], [x + 2, y + dy], [x + w - 2, y + dy], [x + w, y + dy + 4], [x, y + dy + 4]]);
    }
  }
}
function interior(ctx) {
  ctx.fillStyle = "#594936";
  ctx.fillRect(0, 0, 480, 280);
  ctx.fillStyle = "#ad8860";
  ctx.fillRect(66, 49, 347, 181);
  ctx.fillStyle = "#c5a77a";
  ctx.fillRect(74, 65, 330, 151);
  for (let y = 69; y < 216; y += 6) {
    ctx.fillStyle = "#ac8e68";
    ctx.fillRect(75, y, 328, 1);
    for (let x = 86 + y % 7 * 3; x < 399; x += 35) ctx.fillRect(x, y, 1, 6);
  }
  ctx.fillStyle = "#816449";
  ctx.fillRect(66, 49, 12, 181);
  ctx.fillRect(400, 49, 13, 181);
  ctx.fillStyle = "#9b7954";
  ctx.fillRect(78, 56, 322, 10);
  ctx.fillStyle = "#dfc59a";
  ctx.fillRect(78, 55, 322, 3);
  ctx.fillStyle = "#745a41";
  ctx.fillRect(79, 217, 199, 13);
  ctx.fillRect(316, 217, 84, 13);
  ctx.fillStyle = "#ebc891";
  ctx.fillRect(279, 217, 36, 13);
  ctx.fillStyle = "#8c614e";
  ctx.fillRect(127, 77, 103, 35);
  ctx.fillRect(281, 78, 85, 31);
  ctx.fillStyle = "#674635";
  ctx.fillRect(127, 112, 103, 7);
  ctx.fillRect(281, 109, 85, 8);
  for (const [x, w, color] of [
    [135, 22, "#618781"],
    [164, 29, "#aa5e4d"],
    [200, 24, "#d1b267"],
    [288, 32, "#9e664e"],
    [328, 30, "#6e8f7b"]
  ]) {
    ctx.fillStyle = color;
    ctx.fillRect(x, 81, w, 22);
    ctx.fillStyle = "#e3c89f";
    ctx.fillRect(x + 3, 84, w - 6, 2);
  }
  ctx.fillStyle = "#6a4b37";
  ctx.fillRect(93, 156, 29, 55);
  ctx.fillStyle = "#916d47";
  ctx.fillRect(97, 158, 21, 49);
  ctx.fillStyle = "#c5a572";
  ctx.fillRect(101, 161, 3, 42);
  ctx.fillStyle = "#9f6558";
  ctx.fillRect(198, 148, 78, 53);
  ctx.fillStyle = "#c79572";
  ctx.fillRect(202, 152, 70, 45);
  ctx.fillStyle = "#9f6558";
  ctx.fillRect(207, 156, 60, 37);
  for (let x = 213; x < 267; x += 8) {
    ctx.fillStyle = "#c79572";
    ctx.fillRect(x, 162, 3, 25);
  }
}
function terrain(ctx, site, random) {
  const harbor = site.terrain === "port" || site.terrain === "ship";
  const orchard = site.terrain === "orchard";
  const camp = site.terrain === "camp";
  ctx.fillStyle = harbor ? "#4c7b7c" : orchard ? "#9e9d6b" : site.terrain === "road" || camp ? "#b3a376" : "#b8a481";
  ctx.fillRect(0, 0, 480, 280);
  for (let i = 0; i < 1150; i++) {
    const x = Math.floor(random() * 480), y = Math.floor(random() * 280);
    ctx.fillStyle = harbor ? ["#69948e", "#3c696e", "#568687"][i % 3] : ["#b19c76", "#c5af88", "#aa9873"][i % 3];
    ctx.fillRect(x, y, 1 + Math.floor(random() * (harbor ? 8 : 5)), i % 5 === 0 ? 2 : 1);
  }
  if (site.terrain === "ship") {
    polygon(ctx, "#443a30", [[29, 87], [416, 87], [467, 116], [464, 226], [433, 245], [38, 244], [16, 220], [16, 116]]);
    polygon(ctx, "#8e694e", [[32, 92], [415, 93], [460, 119], [455, 219], [429, 238], [41, 238], [24, 215], [24, 120]]);
    ctx.fillStyle = "#b49169";
    ctx.fillRect(31, 109, 413, 121);
    for (let y = 111; y < 232; y += 6) {
      ctx.fillStyle = "#73583f";
      ctx.fillRect(34, y, 409, 1);
      for (let x = 36 + y % 5 * 6; x < 443; x += 31) {
        ctx.fillStyle = "#a47d57";
        ctx.fillRect(x, y + 1, 1, 5);
      }
    }
    for (const x of [115, 339]) {
      ctx.fillStyle = "#62523b";
      ctx.fillRect(x + 3, 139, 9, 28);
      ctx.fillStyle = "#4f3b2b";
      ctx.fillRect(x, 52, 5, 109);
      polygon(ctx, "#e2d7ac", [[x + 4, 59], [x + 55, 90], [x + 3, 124]]);
      polygon(ctx, "#c4b78e", [[x + 4, 60], [x + 43, 90], [x + 3, 123]]);
    }
    return;
  }
  if (site.terrain === "port") {
    polygon(ctx, "#d2b58e", [[0, 0], [480, 0], [480, 199], [371, 201], [355, 194], [261, 197], [172, 201], [0, 201]]);
    ctx.fillStyle = "#887258";
    ctx.fillRect(0, 197, 480, 4);
    ctx.fillStyle = "#a0815d";
    ctx.fillRect(30, 197, 66, 49);
    ctx.fillRect(350, 197, 57, 49);
    for (const x of [30, 350]) {
      for (let y = 198; y < 245; y += 4) {
        ctx.fillStyle = "#755b48";
        ctx.fillRect(x, y, x === 30 ? 66 : 57, 1);
      }
    }
    polygon(ctx, "#645146", [[94, 223], [114, 213], [226, 214], [235, 229], [220, 241], [115, 242]]);
    polygon(ctx, "#c6a477", [[103, 224], [117, 217], [222, 218], [227, 228], [218, 235], [118, 237]]);
    ctx.fillStyle = "#775340";
    ctx.fillRect(158, 184, 3, 47);
    polygon(ctx, "#e6d6b3", [[160, 185], [189, 209], [160, 215]]);
  } else {
    polygon(ctx, "#c6b18a", [
      [0, 136],
      [78, 139],
      [130, 126],
      [197, 139],
      [313, 136],
      [392, 145],
      [480, 139],
      [480, 206],
      [370, 203],
      [318, 211],
      [205, 199],
      [124, 208],
      [48, 202],
      [0, 211]
    ]);
  }
  if (site.terrain === "road" || site.terrain === "farm" || orchard || camp) {
    for (const [j, color] of ["#778065", "#8d8a68", "#a09971", "#aea279"].entries()) {
      polygon(ctx, color, [
        [0, 20 + j * 12],
        [63, 9 + j * 13],
        [108, 21 + j * 12],
        [153, 16 + j * 17],
        [219, 30 + j * 12],
        [291, 5 + j * 16],
        [367, 20 + j * 15],
        [424, 15 + j * 15],
        [480, 26 + j * 15],
        [480, 0],
        [0, 0]
      ]);
    }
    if (orchard) {
      for (const [x, y] of orchardTrees) {
        ctx.fillStyle = "#7f7952";
        ctx.fillRect(x - 12, y - 4, 26, 8);
      }
      ctx.fillStyle = "#748070";
      ctx.fillRect(246, 153, 74, 15);
      ctx.fillStyle = "#6e9d93";
      ctx.fillRect(249, 157, 68, 7);
      ctx.fillStyle = "#9fc0a0";
      ctx.fillRect(251, 158, 61, 1);
    }
    if (camp) {
      for (const [x, y] of [[112, 119], [148, 126], [209, 108], [300, 117], [378, 133]]) {
        polygon(ctx, "#4e4736", [[x - 2, y + 3], [x + 16, y - 23], [x + 36, y + 3]]);
        polygon(ctx, "#a99569", [[x, y], [x + 16, y - 22], [x + 33, y]]);
        polygon(ctx, "#d1b786", [[x + 4, y - 2], [x + 16, y - 22], [x + 14, y - 2]]);
      }
      ctx.fillStyle = "#756348";
      ctx.fillRect(260, 203, 22, 11);
      ctx.fillStyle = "#a65c39";
      ctx.fillRect(266, 202, 11, 6);
      ctx.fillStyle = "#d9a352";
      ctx.fillRect(269, 199, 4, 9);
    }
    if (site.terrain === "farm") {
      ctx.fillStyle = "#726854";
      ctx.fillRect(197, 141, 283, 15);
      ctx.fillStyle = "#497a77";
      ctx.fillRect(197, 144, 283, 8);
      ctx.fillStyle = "#8aa79c";
      ctx.fillRect(198, 146, 282, 2);
      for (const y of [87, 204]) {
        ctx.fillStyle = "#877150";
        ctx.fillRect(292, y, 164, 51);
        for (let row = 2; row < 49; row += 8) {
          ctx.fillStyle = "#aa8d5e";
          ctx.fillRect(294, y + row, 160, 3);
          for (let x = 299; x < 454; x += 7) {
            ctx.fillStyle = y < 150 ? "#7b8b49" : "#49664a";
            ctx.fillRect(x, y + row + 2, 4, 3);
          }
        }
      }
    }
  } else {
    ctx.fillStyle = "#93856d";
    ctx.fillRect(0, 34, 480, 12);
    for (let x = 0; x < 480; x += 14) {
      ctx.fillStyle = "#a6977d";
      ctx.fillRect(x, 34, 12, 3);
      ctx.fillRect(x + 5, 30, 6, 4);
      ctx.fillStyle = "#b4a184";
      ctx.fillRect(x, 42, 13, 2);
    }
  }
  for (let i = 0; i < 140; i++) {
    const x = Math.floor(random() * 480), y = 130 + Math.floor(random() * 65);
    ctx.fillStyle = i % 3 === 0 ? "#a89572" : "#d3bd93";
    ctx.fillRect(x, y, 2 + i % 5, 1 + i % 2);
  }
}
function localArchitecture(ctx, site) {
  if (site.architecture === "jaen") {
    polygon(ctx, "#787c63", [[0, 28], [40, 22], [74, 12], [140, 4], [214, 13], [257, 26], [310, 35], [0, 35]]);
  } else if (site.architecture === "granada" && site.terrain === "town") {
    const { x, y, width, height } = granadaPool;
    ctx.fillStyle = "#ad9977";
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = "#e4d7ac";
    ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
    ctx.fillStyle = "#527e75";
    ctx.fillRect(x + 6, y + 6, width - 12, height - 12);
    ctx.fillStyle = "#75a197";
    ctx.fillRect(x + 8, y + 7, width - 16, height - 15);
    ctx.fillStyle = "#bcd2b3";
    ctx.fillRect(x + 13, y + 9, 28, 1);
  }
}
var streetBuildings = [
  { x: 942, y: 107, w: 155, h: 130, type: "workshop" },
  { x: 1124, y: 111, w: 142, h: 104, type: "arcade" },
  { x: 1310, y: 130, w: 156, h: 111, type: "house" },
  { x: 998, y: 447, w: 162, h: 108, type: "house" },
  { x: 1232, y: 430, w: 137, h: 115, type: "workshop" },
  { x: 1492, y: 126, w: 176, h: 120, type: "tower" },
  { x: 1498, y: 391, w: 180, h: 123, type: "tower" }
];
var streetGround = streetBuildings.filter((item) => item.y >= 391);
var buildingsForSite = /* @__PURE__ */ new WeakMap();
function exteriorBuildings(site) {
  if (site.terrain === "interior" || site.terrain === "ship") return [];
  if (!site.street) return site.buildings;
  let exterior = buildingsForSite.get(site);
  if (!exterior) {
    exterior = [...site.buildings, ...site.terrain === "port" ? streetGround : streetBuildings];
    buildingsForSite.set(site, exterior);
  }
  return exterior;
}
function drawStreet(ctx, site, random) {
  ctx.fillStyle = site.terrain === "port" ? "#507d7d" : "#b8a481";
  ctx.fillRect(480, 0, 400, 280);
  ctx.fillStyle = "#b8a481";
  ctx.fillRect(480, 0, 400, site.terrain === "port" ? 199 : 280);
  polygon(ctx, "#c6b18a", [
    [480, 139],
    [625, 133],
    [714, 140],
    [880, 139],
    [880, 195],
    [742, 202],
    [648, 194],
    [480, 206]
  ]);
  ctx.fillStyle = "#93856d";
  ctx.fillRect(480, 34, 400, 11);
  for (let x = 483; x < 879; x += 14) {
    ctx.fillStyle = "#a6977d";
    ctx.fillRect(x, 34, 10, 3);
    ctx.fillStyle = "#b4a184";
    ctx.fillRect(x + 2, 42, 10, 2);
  }
  for (let i = 0; i < 400; i++) {
    const x = 480 + Math.floor(random() * 400), y = 52 + Math.floor(random() * 145);
    ctx.fillStyle = i % 2 ? "#ac9975" : "#d4bf98";
    ctx.fillRect(x, y, 2 + i % 5, 1 + i % 2);
  }
  paving(ctx, 480, 880, 158, 193, site.accent + 23);
  ctx.fillStyle = "#866249";
  ctx.fillRect(591, 128, 8, 7);
  ctx.fillStyle = "#b99a70";
  ctx.fillRect(592, 128, 6, 2);
}
function makeLandscape(site) {
  const canvas = document.createElement("canvas");
  canvas.width = sceneWidth(site) / 2;
  canvas.height = HEIGHT / 2;
  const ctx = canvas.getContext("2d");
  const random = rng(site.accent);
  if (site.terrain === "interior") {
    interior(ctx);
    return canvas;
  }
  terrain(ctx, site, random);
  localArchitecture(ctx, site);
  if (site.terrain === "town" || site.terrain === "port") {
    paving(ctx, 2, 480, 168, 194, site.accent);
    for (const [x, y] of townBarrels) {
      ctx.fillStyle = "#715e43";
      ctx.fillRect(x, y, 8, 7);
      ctx.fillStyle = "#9e794d";
      ctx.fillRect(x + 1, y, 6, 5);
      ctx.fillStyle = "#c19c6a";
      ctx.fillRect(x + 2, y + 1, 4, 1);
    }
  }
  if (site.street) drawStreet(ctx, site, random);
  return canvas;
}
function canStand(site, p) {
  if (site.terrain === "ship") {
    return p.x >= deck.left && p.x <= deck.right && p.y >= deck.top && p.y <= deck.bottom;
  }
  if (site.terrain === "interior") {
    const inRoom = p.x >= 164 && p.x <= 792 && p.y >= 142 && p.y <= 428;
    const inDoorway = p.x >= 566 && p.x <= 626 && p.y > 428 && p.y <= 451;
    return (inRoom || inDoorway) && ![
      { x: 254, y: 155, w: 206, h: 82 },
      { x: 562, y: 156, w: 170, h: 76 },
      { x: 186, y: 312, w: 58, h: 110 },
      { x: 396, y: 296, w: 156, h: 106 }
    ].some((b) => inside(p, b.x, b.y, b.w, b.h));
  }
  const bottom = site.terrain === "port" ? 390 : HEIGHT - 15;
  if (p.x < 17 || p.x > sceneWidth(site) - 17 || p.y < 78 || p.y > bottom) return false;
  const underStall = ([x, y]) => inside(p, (x + 4) * 2, (y + 15) * 2, 76, 10);
  if ((site.terrain === "town" || site.terrain === "port") && (mainStalls.some(underStall) || townBarrels.some(([x, y]) => inside(p, x * 2, (y + 2) * 2, 16, 10)) || site.architecture === "granada" && inside(p, 642, 334, 50, 8))) return false;
  if (site.street) {
    if (eastStalls.some(underStall)) return false;
    const gate = buildingFootprint(streetGate);
    const ground = { x: p.x - (gate.bottom - p.y) * buildingGroundShear, y: p.y };
    if (inside(ground, gate.left, gate.top, 10, gate.bottom - gate.top) || inside(ground, gate.left + gate.width - 10, gate.top, 10, gate.bottom - gate.top)) return false;
  }
  if (site.architecture === "granada" && site.terrain === "town") {
    const { x, y, width, height } = granadaPool;
    if (inside(p, x * 2, y * 2, width * 2, height * 2)) return false;
  }
  return !exteriorBuildings(site).some((b) => {
    const { left, top, width, bottom: bottom2 } = buildingFootprint(b);
    if (p.y <= top - feet.y || p.y >= bottom2 + feet.y + 1) return false;
    const groundX = p.x - Math.max(0, bottom2 - p.y) * buildingGroundShear - left;
    if (groundX <= -feet.x || groundX >= width + feet.x) return false;
    if (b.type !== "arcade") return p.y < bottom2 + feet.y;
    const backWall = b.y + Math.round(b.h * 0.76);
    if (p.y < backWall + feet.y) return true;
    if (p.y <= bottom2 - 6 - feet.y) return false;
    const gap = (width - 2 * arcadeColumnMargin) / arcadeBayCount;
    const index = Math.max(0, Math.min(arcadeBayCount, Math.round((groundX - arcadeColumnMargin) / gap)));
    const columnX = arcadeColumnMargin + index * gap;
    return Math.abs(groundX - columnX) < 4.25 + feet.x;
  });
}

// Atmosphere
var puddles = [
  { x: 249, y: 414, width: 116, height: 16 },
  { x: 376, y: 321, width: 62, height: 12 },
  { x: 721, y: 408, width: 170, height: 22 },
  { x: 836, y: 301, width: 74, height: 12 }
];
function waterSurfaces(site) {
  switch (site.terrain) {
    case "port":
      return [
        { x: 5, y: 505, width: sceneWidth(site) - 10, height: 55 },
        { x: 485, y: 417, width: 197, height: 130 }
      ];
    case "ship":
      return [{ x: 8, y: 501, width: 944, height: 52 }];
    case "orchard":
      return [{ x: 504, y: 317, width: 126, height: 9 }];
    case "farm":
      return [{ x: 401, y: 290, width: 542, height: 12 }];
    case "town": {
      if (site.architecture !== "granada") return [];
      const { x, y, width, height } = granadaPool;
      return [{ x: x * 2 + 17, y: y * 2 + 16, width: width * 2 - 35, height: height * 2 - 31 }];
    }
    default:
      return [];
  }
}
var Atmosphere = class {
  water;
  rain;
  reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  site;
  surfaces = [];
  frame = -1;
  raining = false;
  constructor(scene) {
    this.water = scene.add.graphics().setDepth(0.25);
    this.rain = scene.add.graphics().setScrollFactor(0).setDepth(600.2);
  }
  update(time, site, raining) {
    const changedScene = this.site !== site;
    if (changedScene) {
      this.site = site;
      this.surfaces = waterSurfaces(site);
    }
    const reduced = this.reduceMotion.matches;
    const frame = reduced ? 0 : Math.floor(time / 48);
    if (!changedScene && frame === this.frame && raining === this.raining) return;
    this.frame = frame;
    this.raining = raining;
    const motion = frame * 48;
    this.water.clear();
    for (const { x, y, width, height } of this.surfaces) {
      for (let i = 0; i < Math.ceil(width / 35); i++) {
        const length = Math.min(19 + i % 5 * 4, width / 2);
        const left = x + (i * 73 + motion * 0.014) % (width - length);
        const top = y + i * 13 % height;
        const gleam = 0.13 + (Math.sin(motion / 620 + i * 2) + 1) * 0.18;
        this.water.fillStyle(13032906, gleam).fillRect(left, top, length, 1);
      }
    }
    this.rain.clear();
    if (!raining) return;
    this.drawPuddles(motion);
    this.rain.fillStyle(4745337, 0.21).fillRect(0, 0, WIDTH, HEIGHT);
    this.rain.lineStyle(1.2, 13294562, 0.5);
    const streaks = reduced ? 22 : 82;
    for (let i = 0; i < streaks; i++) {
      const x = (i * 197 - motion * 0.09 % WIDTH + WIDTH) % WIDTH;
      const y = (i * 79 + motion * (0.42 + i % 4 * 0.055)) % HEIGHT;
      this.rain.lineBetween(x, y, x - 6, y + 14);
    }
  }
  drawPuddles(time) {
    for (const [i, { x, y, width, height }] of puddles.entries()) {
      this.water.fillStyle(6709072, 0.38).fillEllipse(x, y + 2, width + 12, height + 7);
      this.water.fillStyle(7573646, 0.62).fillEllipse(x, y, width, height);
      for (let j = 0; j < 2; j++) {
        const ripple = (time + i * 95 + j * 410) % 840 / 840;
        this.water.lineStyle(1, 13162965, (1 - ripple) * 0.65).strokeEllipse(x + (j - 0.5) * width / 2, y, 3 + ripple * 23, 1 + ripple * 7);
      }
    }
  }
};

// Daylight
var phaseDuration = 3e4;
var dayDuration = phaseDuration * 4;
var keyframes = [
  { tint: [236, 173, 111], haze: 0.17, shadowX: 51, shadowY: 24, shade: 0.29, windows: 0.02, walkers: 13 },
  { tint: [255, 232, 178], haze: 0.035, shadowX: 9, shadowY: 14, shade: 0.22, windows: 0, walkers: 26 },
  { tint: [193, 106, 66], haze: 0.25, shadowX: -52, shadowY: 22, shade: 0.31, windows: 0.37, walkers: 16 },
  { tint: [19, 34, 64], haze: 0.54, shadowX: -16, shadowY: 6, shade: 0.13, windows: 1, walkers: 5 }
];
var maxWalkers = Math.max(...keyframes.map((frame) => frame.walkers));
function sampleDaylight(elapsed) {
  const position = elapsed % dayDuration / phaseDuration;
  const phase = Math.floor(position);
  const t = position - phase;
  const ease = t * t * (3 - 2 * t);
  const a = keyframes[phase], b = keyframes[(phase + 1) % keyframes.length];
  const mix = (from, to) => from + (to - from) * ease;
  const [red, green, blue] = a.tint.map((channel, i) => Math.round(mix(channel, b.tint[i])));
  return {
    phase,
    tint: red << 16 | green << 8 | blue,
    haze: mix(a.haze, b.haze),
    shadowX: mix(a.shadowX, b.shadowX),
    shadowY: mix(a.shadowY, b.shadowY),
    shade: mix(a.shade, b.shade),
    windows: mix(a.windows, b.windows),
    walkers: mix(a.walkers, b.walkers)
  };
}

// Wardrobe
var outfits = ["worker", "cap", "wrap"];

// World
var Phaser = window.Phaser;
var buildingsAtlas = "building-models";
var pixel = (value) => Math.round(value / 2) * 2;
var RADIUS = 45;
var arrows = ["UP", "DOWN", "LEFT", "RIGHT"];
function figure(graphics, x, y, community, facing, step = 0, outfit = "cap", variant = 0) {
  x = pixel(x);
  y = pixel(y);
  graphics.fillStyle(3418657, 0.3).fillEllipse(x + 1, y + 1, 31, 9);
  paintResident((color, dx, dy, width, height) => {
    graphics.fillStyle(color).fillRect(x + dx, y + dy, width, height);
  }, community, variant, facing, step, outfit);
}
function pathTo(site, from, target, radius, people = []) {
  if (distance(from, target) <= radius) return [from];
  const grid = 16;
  const clearSegment = (start, end) => {
    const steps = Math.max(1, Math.ceil(distance(start, end) / 4));
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const point2 = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
      if (!canStand(site, point2) || people.some((person) => distance(person, point2) < 20 && distance(person, point2) <= distance(person, from))) return false;
    }
    return true;
  };
  const cols = Math.ceil(sceneWidth(site) / grid);
  const rows = Math.ceil(HEIGHT / grid);
  const cell = (x, y) => y * cols + x;
  const point = (index) => ({ x: index % cols * grid + grid / 2, y: Math.floor(index / cols) * grid + grid / 2 });
  const sx = Math.floor(from.x / grid), sy = Math.floor(from.y / grid);
  const parents = new Int16Array(cols * rows).fill(-2);
  const queue = [];
  for (let y = Math.max(0, sy - 1); y <= Math.min(rows - 1, sy + 1); y++) {
    for (let x = Math.max(0, sx - 1); x <= Math.min(cols - 1, sx + 1); x++) {
      const index = cell(x, y), next = point(index);
      if (distance(from, next) < 24 && clearSegment(from, next)) {
        parents[index] = -1;
        queue.push(index);
      }
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const index = queue[head], current = point(index);
    if (distance(current, target) <= radius) {
      const path2 = [current];
      for (let parent = parents[index]; parent >= 0; parent = parents[parent]) path2.unshift(point(parent));
      return path2;
    }
    const x = index % cols, y = Math.floor(index / cols);
    for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || xx >= cols || yy < 0 || yy >= rows) continue;
      const child = cell(xx, yy);
      if (parents[child] !== -2 || !clearSegment(current, point(child))) continue;
      parents[child] = index;
      queue.push(child);
    }
  }
  return [];
}
var World = class extends Phaser.Scene {
  constructor(interaction, prompt) {
    super("explore");
    this.interaction = interaction;
    this.prompt = prompt;
  }
  current;
  avatar;
  guide;
  guideTarget;
  scrollX = -1;
  guideOrigin;
  markers = [];
  landscape;
  exteriors = [];
  windows = [];
  atmosphere;
  sceneTextures = /* @__PURE__ */ new WeakMap();
  groundShadows;
  people = [];
  pedestrians = [];
  walkBlockers = [];
  retryPathAt = 0;
  footTraffic = [];
  lightTint;
  dayElapsed = 0;
  dayPhase = -1;
  lightingFrame = -1;
  positions = /* @__PURE__ */ new Map();
  p = { x: 185, y: 380 };
  path = [];
  target;
  destination;
  lock = true;
  facing = 1;
  keys;
  hint = "";
  crop;
  supplyCart;
  cameraX() {
    return Math.min(sceneWidth(this.current.site) - WIDTH / 2, Math.max(WIDTH / 2, this.p.x));
  }
  centerCamera() {
    const left = this.cameraX() - WIDTH / 2;
    if (left === this.scrollX) return;
    this.scrollX = left;
    this.cameras.main.centerOn(left + WIDTH / 2, HEIGHT / 2);
    this.game.canvas.dataset.cameraX = String(left);
  }
  preload() {
    const assets = "./buildings";
    this.load.atlas(buildingsAtlas, assets + ".webp", assets + ".json");
  }
  create() {
    this.game.canvas.setAttribute("aria-label", "Top-down town. Walk with WASD or the arrow keys, or click a place in the scene.");
    this.game.canvas.setAttribute("role", "img");
    const keyboard = this.input.keyboard;
    this.keys = keyboard?.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT", false);
    keyboard?.on("keydown-E", (event) => {
      if (this.lock || event.repeat) return;
      const nearest = this.nearTarget();
      if (nearest) this.interaction(nearest.id);
    });
    if (!this.lock) keyboard?.addCapture(arrows);
    this.input.on("pointerdown", (pointer) => {
      if (this.lock || !this.current || pointer.event.target !== this.game.canvas) return;
      const event = pointer.event;
      const contact = "changedTouches" in event ? Array.from(event.changedTouches).find((touch) => touch.identifier === pointer.identifier) : event;
      const bounds = this.game.canvas.getBoundingClientRect();
      if (!contact || !bounds.width || !bounds.height) return;
      const aim = this.cameras.main.getWorldPoint(
        (contact.clientX - bounds.left) * WIDTH / bounds.width,
        (contact.clientY - bounds.top) * HEIGHT / bounds.height
      );
      const target = this.current.targets.filter((item) => distance({ x: item.point.x, y: item.point.y - (item.unmarked ? 8 : 20) }, aim) < (item.unmarked ? 24 : 42)).sort((a, b) => distance(a.point, aim) - distance(b.point, aim))[0];
      if (target) this.go(target.id);
      else {
        this.target = void 0;
        this.destination = aim;
        this.path = pathTo(this.current.site, this.p, aim, 17, this.walkBlockers);
      }
    });
    this.avatar = this.add.graphics().setDepth(5);
    this.guide = this.add.graphics().setDepth(1);
    this.footTraffic = Array.from({ length: maxWalkers }, () => this.add.graphics().setVisible(false));
    this.groundShadows = this.add.graphics().setDepth(0.5);
    this.lightTint = this.add.rectangle(0, 0, WIDTH, HEIGHT, 2504273, 0).setOrigin(0).setScrollFactor(0).setDepth(600);
    this.textures.addCanvas("window-glow", windowGlow());
    this.atmosphere = new Atmosphere(this);
    if (this.current) this.renderStage(true);
  }
  stage(stage) {
    const reset = this.current?.resetKey !== stage.resetKey;
    const targetsChanged = JSON.stringify(this.current?.targets) !== JSON.stringify(stage.targets);
    const rosterChanged = this.current?.roster !== stage.roster;
    const propChanged = this.current?.playerCommunity !== stage.playerCommunity;
    if (reset && this.current && this.avatar) this.positions.set(this.current.site.title, this.p);
    this.current = stage;
    if (rosterChanged) this.lightingFrame = -1;
    if (this.avatar && (reset || targetsChanged || rosterChanged)) this.renderStage(reset);
    else if (propChanged) this.drawAvatar(0);
  }
  resetPositions() {
    this.positions.clear();
    this.dayElapsed = 0;
    this.dayPhase = -1;
    this.lightingFrame = -1;
  }
  track(id) {
    if (id === this.guideTarget) return;
    this.guideTarget = id;
    this.guideOrigin = void 0;
    this.drawGuide();
  }
  drawGuide() {
    if (!this.guide || !this.current) return;
    this.guide.clear();
    const target = this.current.targets.find((item) => item.id === this.guideTarget);
    this.game.canvas.toggleAttribute("data-route-guide", Boolean(target));
    this.guideOrigin = { ...this.p };
    if (!target) return;
    const path2 = pathTo(this.current.site, this.p, target.point, RADIUS - 3, this.people);
    if (!path2.length) return;
    const dots = [this.p, ...path2];
    for (let i = 1; i < dots.length; i++) {
      const a = dots[i - 1], b = dots[i];
      this.guide.fillStyle(4667425, 0.75).fillCircle((a.x + b.x) / 2, (a.y + b.y) / 2, 5);
      this.guide.fillStyle(16767881).fillCircle((a.x + b.x) / 2, (a.y + b.y) / 2, 3);
    }
    this.guide.lineStyle(3, 16767881).strokeEllipse(target.point.x, target.point.y, 46, 18);
  }
  blocked(value) {
    if (this.lock === value) return;
    this.lock = value;
    if (value) {
      this.hint = "";
      this.input?.keyboard?.removeCapture(arrows);
      this.path = [];
      this.target = void 0;
      this.destination = void 0;
    } else {
      this.input?.keyboard?.addCapture(arrows);
    }
  }
  nearTarget() {
    return this.current?.targets.map((item) => ({ item, distance: distance(this.p, item.point) })).filter(({ item, distance: distance2 }) => distance2 <= RADIUS).sort((a, b) => a.distance - b.distance)[0]?.item;
  }
  go(id) {
    if (this.lock || !this.current) return;
    const target = this.current.targets.find((item) => item.id === id);
    if (!target) return;
    const radius = RADIUS;
    if (distance(this.p, target.point) <= radius) {
      this.interaction(id);
      return;
    }
    this.target = target;
    this.destination = void 0;
    this.path = pathTo(this.current.site, this.p, target.point, radius - 3, this.walkBlockers);
    if (!this.path.length) this.path = pathTo(this.current.site, this.p, target.point, radius - 3, this.people);
    if (!this.path.length) this.prompt("Move closer to the marker.");
  }
  loadSceneTextures(site, prefix) {
    const cached = this.sceneTextures.get(site);
    if (cached) return cached;
    const atlas = this.textures.get(buildingsAtlas);
    const baked = (id) => {
      const frame = `${site.title}:${id}`;
      if (!atlas.has(frame)) return;
      const { building } = atlas.get(frame).customData;
      const { x, y, depth, lights } = building;
      return { key: buildingsAtlas, frame, scale: 1, x, y, depth: 10 + depth, windows: lights };
    };
    const draw = (suffix, { canvas, x, y, depth }, windows = []) => {
      const key = `${prefix}:${suffix}`;
      this.textures.addCanvas(key, canvas)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      return { key, x, y, depth: 10 + depth, scale: 2, windows };
    };
    const buildings = exteriorBuildings(site);
    const entries = buildings.flatMap((item, i) => {
      const model = baked(i);
      if (model) {
        const columns = item.type === "arcade" ? baked(`${i}:columns`) : void 0;
        return columns ? [model, columns] : [model];
      }
      const drawing = buildingOverlay(site, item, i);
      return draw(`building:${i}`, drawing, drawing.lights);
    });
    const gate = site.street ? baked(buildings.length) : void 0;
    if (gate) entries.push(gate);
    if (site.architecture === "jaen") {
      const fortress = baked("fortress");
      if (fortress) entries.push(fortress);
    }
    sceneryFor(site).forEach((item, i) => entries.push(draw(`scenery:${i}`, sceneryOverlay(item, site.architecture))));
    this.sceneTextures.set(site, entries);
    return entries;
  }
  renderStage(reset) {
    const current = this.current;
    const sceneDescription = current.handoverBanners ? "The cross and royal banners fly over the tower in Granada." : "Top-down town. Walk with WASD or the arrow keys, or click a place in the scene.";
    const depicted = [...new Set(current.roster)].map((key) => communityGuide[key].name);
    this.game.canvas.setAttribute("aria-label", sceneDescription + (current.streetTraffic && current.site.terrain !== "interior" && current.site.terrain !== "ship" ? " The scene depicts " + depicted.join(", ") + " public communities." : ""));
    if (reset) {
      const key = "landscape:" + current.site.title;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, makeLandscape(current.site))?.setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.landscape?.destroy();
      this.landscape = this.add.image(0, 0, key).setOrigin(0).setScale(2).setDepth(0);
      this.exteriors.forEach((image) => image.destroy());
      this.windows.forEach((image) => image.destroy());
      this.exteriors = [];
      this.windows = [];
      for (const { key: texture2, frame, x, y, depth, scale, windows } of this.loadSceneTextures(current.site, key)) {
        this.exteriors.push(this.add.image(x, y, texture2, frame).setOrigin(0).setScale(scale).setDepth(depth));
        for (const light of windows) this.windows.push(this.add.image(light.x, light.y, "window-glow").setDepth(600.1));
      }
      this.p = { ...this.positions.get(current.site.title) ?? current.site.spawn };
      this.cameras.main.setBounds(0, 0, sceneWidth(current.site), HEIGHT);
      this.scrollX = -1;
      this.centerCamera();
      this.dayPhase = -1;
      this.lightingFrame = -1;
      for (const person of this.footTraffic) person.setVisible(false);
      this.pedestrians = [];
      this.crop?.fx.destroy();
      this.crop = void 0;
      if (this.supplyCart) {
        this.tweens.killTweensOf(this.supplyCart);
        this.supplyCart.destroy();
        this.supplyCart = void 0;
      }
    }
    this.path = [];
    this.target = void 0;
    this.destination = void 0;
    this.markers.forEach((marker) => marker.destroy());
    this.markers = current.targets.flatMap((target) => this.drawMarker(target));
    if (current.handoverBanners) {
      const flags = this.add.graphics().setDepth(225);
      flags.fillStyle(6439458).fillRect(826, 55, 3, 28).fillRect(846, 49, 4, 33).fillRect(839, 56, 18, 4).fillRect(864, 55, 3, 28);
      for (const x of [829, 867]) {
        flags.fillStyle(11089714).fillRect(x, 55, 16, 10);
        flags.fillStyle(14922572).fillRect(x, 55, 8, 5).fillRect(x + 8, 60, 8, 5);
      }
      this.markers.push(flags);
    }
    this.people = current.targets.filter((item) => item.kind === "person").map((item) => item.point);
    this.updateWalkBlockers();
    this.drawGuide();
    this.drawAvatar(0);
    this.updateDaylight(0);
  }
  updateDaylight(elapsed) {
    const current = this.current;
    const site = current.site;
    const active = current.streetTraffic && site.terrain !== "interior";
    if (active && (!this.lock || !this.current?.targets.length)) this.dayElapsed += Math.min(elapsed, 100);
    const light = sampleDaylight(active ? this.dayElapsed : 0);
    const phase = active ? light.phase : -1;
    const frame = active ? Math.floor(this.dayElapsed / 48) : 0;
    if (this.lightingFrame === frame && this.dayPhase === phase) return;
    this.lightingFrame = frame;
    this.dayPhase = phase;
    this.lightTint?.setFillStyle(light.tint, site.terrain === "interior" ? 0 : light.haze);
    this.windows.forEach((window2, i) => window2.setAlpha(Math.max(0, light.windows - i % 5 * 0.075)));
    const shadows = this.groundShadows?.clear().fillStyle(3484466, light.shade);
    for (const building of exteriorBuildings(site)) {
      const { left, top, width, bottom } = buildingFootprint(building);
      const reach = building.h / 128 * (building.type === "tower" ? 1.34 : 1);
      const right = left + width;
      const dx = light.shadowX * reach, dy = light.shadowY * reach;
      const near = dx >= 0 ? right : left;
      const far = dx >= 0 ? left : right;
      const rearShift = (bottom - top) * buildingGroundShear;
      shadows?.fillPoints([
        { x: near + rearShift, y: top },
        { x: near + rearShift + dx, y: top + dy },
        { x: near + dx, y: bottom + dy },
        { x: far + dx, y: bottom + dy },
        { x: far, y: bottom },
        { x: far, y: top }
      ], true);
    }
    if (active && site.terrain !== "ship") {
      this.drawStreetTraffic(site, site.street ? light.walkers : Math.ceil(light.walkers / 3));
    }
  }
  drawStreetTraffic(site, walkers) {
    const length = sceneWidth(site);
    const next = [];
    const canWalk = (p) => canStand(site, p) && !this.people.some((person) => distance(person, p) < 19);
    for (const [i, ink] of this.footTraffic.entries()) {
      ink.setVisible(false);
      const presence = Phaser.Math.Clamp((walkers - i) * 0.75, 0, 1);
      if (!presence) continue;
      const direction = i % 2 ? -1 : 1;
      const span = length + 80;
      const start = (i * 5 % 13 + (i < 13 ? 0.5 : 0.85)) * span / 13;
      const travel = direction * this.dayElapsed * (0.022 + i % 5 * 6e-3);
      const ideal = {
        x: ((start + travel) % span + span) % span - 40,
        y: 276 + i % 6 * 17 + Math.sin(this.dayElapsed / 2300 + i) * 4
      };
      if (!canWalk(ideal)) continue;
      const previous = this.pedestrians[i] ?? ideal;
      const position = yieldToPlayer(ideal, previous, this.p, canWalk);
      if (!position) continue;
      if (presence >= 0.4) next[i] = position;
      ink.clear().setDepth(10 + position.y).setAlpha(presence).setVisible(true);
      figure(
        ink,
        position.x,
        position.y,
        residentCommunity(this.current.roster, i),
        direction,
        position === previous ? 0 : Math.round(Math.sin(this.dayElapsed / 95 + i) * 2),
        outfits[i % outfits.length],
        i
      );
    }
    this.pedestrians = next;
    this.updateWalkBlockers();
  }
  updateWalkBlockers() {
    this.walkBlockers = this.current?.site.street ? [...this.people, ...this.pedestrians.filter((point) => point !== void 0)] : [...this.people];
  }
  drawMarker({ id, point, color, label, kind, main, unmarked }) {
    const x = point.x, y = point.y;
    const ink = this.add.graphics().setDepth(3);
    ink.fillStyle(2369310, 0.24).fillEllipse(x, y + 1, 39, 12);
    ink.lineStyle(2, color, 0.95).strokeEllipse(x, y + 1, 39, 13);
    if (kind === "person") figure(ink, x, y, characterCommunity(id, this.current.roster), -1, 0, "cap");
    else if (kind === "plot") {
      ink.fillStyle(4549477).fillRect(x - 12, y - 14, 24, 13);
      ink.fillStyle(6441783).fillRect(x - 12, y - 19, 24, 8).fillRect(x - 12, y - 11, 4, 11).fillRect(x + 8, y - 11, 4, 11);
      ink.fillStyle(11850935).fillRect(x - 5, y - 7, 10, 2);
    } else {
      ink.fillStyle(7361082).fillRect(x - 11, y - 15, 22, 15);
      ink.fillStyle(15125408).fillRect(x - 8, y - 22, 16, 14);
      ink.fillStyle(8409659).fillRect(x - 4, y - 18, 8, 2).fillRect(x - 4, y - 14, 6, 2);
    }
    const text = this.add.text(x, y - (kind === "person" ? 43 : 32), label, {
      color: main ? "#ffebad" : "#d7ebd8",
      fontFamily: "Georgia, serif",
      fontSize: "17px",
      backgroundColor: main ? "#282820" : "#253b30",
      padding: { x: 6, y: 3 }
    }).setDepth(6).setOrigin(0.5, 1);
    text.x = Phaser.Math.Clamp(x, text.width / 2 + 5, sceneWidth(this.current.site) - text.width / 2 - 5);
    if (main) ink.fillStyle(16176522).fillTriangle(x - 4, text.y + 1, x + 4, text.y + 1, x, text.y + 7);
    ink.setDepth(10 + y);
    text.setDepth(603);
    return [ink, text];
  }
  water(kind) {
    this.crop?.fx.destroy();
    const turn = kind === "food" ? 206 : 442;
    const path2 = new Phaser.Curves.Path(484, 298).lineTo(622, 298).lineTo(622, turn).lineTo(830, turn);
    this.crop = { start: this.time.now, fx: this.add.graphics().setDepth(4), path: path2, complete: false };
  }
  sendSupplyCart() {
    if (!this.current || !this.avatar || this.supplyCart) return;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const roadY = 369;
    const cart = this.add.graphics({ x: reducedMotion ? 768 : 525, y: roadY }).setDepth(10 + roadY);
    cart.fillStyle(3484450, 0.32).fillEllipse(0, 1, 66, 10);
    cart.fillStyle(4797220).fillRect(-28, -18, 53, 12).fillRect(25, -12, 15, 3);
    cart.fillStyle(9658681).fillRect(-28, -17, 53, 4);
    cart.fillStyle(13874036).fillRoundedRect(-24, -28, 21, 11, 3).fillRoundedRect(0, -25, 19, 8, 3);
    cart.fillStyle(4929577).fillCircle(-18, -5, 7).fillCircle(15, -5, 7);
    cart.fillStyle(12358491).fillCircle(-18, -5, 2).fillCircle(15, -5, 2);
    figure(cart, 45, 0, characterCommunity("carter", this.current.roster), 1, 1, "worker");
    this.supplyCart = cart;
    this.tweens.add({
      targets: cart,
      x: reducedMotion ? cart.x : 1e3,
      duration: 2100,
      onComplete: () => {
        cart.destroy();
        this.supplyCart = void 0;
      }
    });
  }
  drawAvatar(step) {
    if (!this.current || !this.avatar) return;
    this.avatar.clear();
    this.avatar.setDepth(10 + this.p.y);
    const x = pixel(this.p.x), y = pixel(this.p.y + 1);
    this.avatar.fillStyle(2567205, 0.7).fillEllipse(x, y, 46, 19);
    this.avatar.lineStyle(4, 16768120).strokeEllipse(x, y, 44, 17);
    this.avatar.lineStyle(1, 16774095).strokeEllipse(x, y, 47, 20);
    figure(this.avatar, this.p.x, this.p.y, this.current.playerCommunity, this.facing, step, "merchant");
  }
  update(time, elapsed) {
    if (this.current) {
      this.updateDaylight(elapsed);
      this.atmosphere?.update(time, this.current.site, this.current.raining);
    }
    if (this.crop && !this.crop.complete) {
      const { start, fx, path: path2 } = this.crop;
      const t = Phaser.Math.Clamp((time - start) / 1450, 0, 1);
      this.crop.complete = t === 1;
      fx.clear().lineStyle(8, 3767421, 0.75);
      fx.beginPath();
      fx.moveTo(484, 298);
      for (let i = 0; i <= 46 * t; i++) {
        const point = path2.getPoint(i / 46);
        fx.lineTo(point.x, point.y);
      }
      fx.strokePath();
      const tip = path2.getPoint(t);
      fx.fillStyle(13492413, 0.8).fillCircle(tip.x, tip.y, 4);
    }
    if (this.lock || !this.current || !this.keys) return;
    const { A, D, W, S, LEFT, RIGHT, UP, DOWN } = this.keys;
    const nearest = this.nearTarget();
    const hint = nearest ? `E · ${nearest.label}` : "WASD / arrows to walk · E or click to interact";
    if (hint !== this.hint) {
      this.hint = hint;
      this.prompt(hint);
    }
    let dx = Number(D.isDown || RIGHT.isDown) - Number(A.isDown || LEFT.isDown);
    let dy = Number(S.isDown || DOWN.isDown) - Number(W.isDown || UP.isDown);
    if (dx || dy) {
      this.path = [];
      this.target = void 0;
      this.destination = void 0;
    } else {
      if (this.target && distance(this.p, this.target.point) <= RADIUS) {
        this.interaction(this.target.id);
        return;
      }
      if (this.path[0] && distance(this.p, this.path[0]) < 0.01) this.path.shift();
      const destination2 = this.path[0];
      if (destination2) {
        dx = destination2.x - this.p.x;
        dy = destination2.y - this.p.y;
      }
    }
    const length = Math.hypot(dx, dy);
    const seconds = Math.min(elapsed, 34) / 1e3;
    const speed = 268 * seconds;
    const walkable = (point) => canStand(this.current.site, point);
    let next = this.p;
    if (length > 0) {
      const scale = Math.min(speed, this.path.length ? length : speed) / length;
      if (Math.abs(dx) > 0.4) this.facing = Math.sign(dx);
      const safe = avoidPeople(this.p, dx * scale, dy * scale, this.walkBlockers, walkable);
      next = safe;
    }
    const destination = this.target?.point ?? this.destination;
    if (destination && distance(next, this.p) < 0.02 && time >= this.retryPathAt) {
      this.retryPathAt = time + 300;
      const radius = this.target ? RADIUS - 3 : 17;
      this.path = pathTo(this.current.site, this.p, destination, radius, this.walkBlockers);
      if (!this.path.length) this.path = pathTo(this.current.site, this.p, destination, radius, this.people);
      if (!this.target && distance(this.p, destination) <= radius) this.destination = void 0;
    }
    this.p = next;
    if (this.guideTarget && (!this.guideOrigin || distance(this.p, this.guideOrigin) >= 16)) this.drawGuide();
    if (this.current.site.street) this.centerCamera();
    this.drawAvatar(length ? Math.round(Math.sin(time / 60) * 3) : 0);
  }
};
function createWorld(parent, interaction, prompt) {
  const scene = new World(interaction, prompt);
  new Phaser.Game({
    type: Phaser.CANVAS,
    width: WIDTH,
    height: HEIGHT,
    parent,
    scene,
    pixelArt: true,
    audio: { noAudio: true },
    input: { keyboard: { capture: [] } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    backgroundColor: "#9c9274",
    banner: false
  });
  return scene;
}
export {
  createWorld,
  streetRoster
};
