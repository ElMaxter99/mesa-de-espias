// Busca umbrales de color que lean bien TODAS las fotos reales de tests/fixtures (verdad abajo). Uso: node --no-warnings scripts/ajustar-colores.mjs
import { readPng } from "../tests/helpers-png.ts";
import { readKeyCard, TUNE } from "../src/lib/vision/keycard.ts";
const T = "rbbbrrnbbbbrrnkrrbnn";
const fotos = {
  "caja-imagenes-empieza-rojo": "bnbbrrbbbrnnrrnkbrrr",
  "caja-imagenes-empieza-azul": "rnbbrrrrrbbbnbbkrnbn",
  "iphone-original-empieza-azul": T, "iphone-camara-fotograma-empieza-azul": T, "iphone-mano-teclado-azul-empieza-azul": T,
};
const imgs = Object.fromEntries(Object.keys(fotos).map((f) => [f, readPng(`tests/fixtures/${f}.png`)]));
const rot = (g) => { let c = 5, r = 4, x = g.split(""), o = []; for (let t = 0; t < 4; t++) { o.push(x.join("")); const n = []; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) n[j * r + (r - 1 - i)] = x[i * c + j]; x = n; [c, r] = [r, c]; } return o; };
const score = () => Object.entries(fotos).filter(([f, v]) => { const r = readKeyCard(imgs[f]); return r.ok && r.size === "4x5" && rot(v).includes(r.grid.join("")); }).length;
const grid = { redS: [0.25, 0.3, 0.34, 0.38], redHMax: [12, 22], blueS: [0.2, 0.24, 0.3, 0.38], blueHMin: [205, 212], nHMin: [40, 48, 55], nSMax: [0.45] };
let best = { n: -1 }; const keys = Object.keys(grid), ok = [];
(function rec(i, cur) { if (i === keys.length) { Object.assign(TUNE, cur); const n = score(); if (n === Object.keys(fotos).length) ok.push({ ...cur }); if (n > best.n) best = { n, ...cur }; return; } for (const v of grid[keys[i]]) rec(i + 1, { ...cur, [keys[i]]: v }); })(0, {});
console.log("mejor", best, "\ncombinaciones que leen todas:", ok.length); for (const o of ok) console.log(Object.values(o).join(" "));
