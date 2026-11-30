const NOS = { A:'Igreja da Sé (Olinda)', B:'TI Rio Doce', C:'TI Cais de Santa Rita', D:'Est. Joana Bezerra', E:'TI Barro', F:'Igrejinha de Piedade' };
const MOD = { onibus:['🚌','Ônibus (SEI)'], carro:['🚗','Carro elétrico'], moto:['🛵','Moto elétrica'], bike:['🚲','Bicicleta'], bikee:['⚡🚲','Bike elétrica'], metro:['🚆','Metrô/Trem'], patinete:['🛴','Patinete elétrico'], pe:['🚶','A pé'] };
// [de, para, modal, tempo(min), custo(R$), CO2(kg)]  (valores estimados)
const E = [
  ['A','B','onibus',12,2.9,.35],['A','B','carro',9,3.5,.25],['A','B','moto',7,2,.1],['A','B','bike',18,0,0],['A','B','bikee',13,.5,.02],
  ['B','C','onibus',22,0,.55],['B','C','carro',16,4.2,.35],['B','C','moto',13,2.6,.15],['B','C','bikee',24,.6,.03],
  ['C','D','metro',9,0,.08],['C','D','onibus',13,0,.28],['C','D','carro',11,2.1,.18],['C','D','bike',16,0,0],
  ['D','E','metro',19,0,.2],['D','E','onibus',31,1.1,.7],['D','E','carro',18,4.8,.45],['D','E','moto',15,3.1,.22],
  ['E','F','onibus',12,1.1,.3],['E','F','carro',8,2.6,.2],['E','F','moto',6,1.6,.08],['E','F','bike',17,0,0],['E','F','patinete',14,1.5,.04],['E','F','pe',46,0,0]
];
const PERF = { rapido:[.7,.2,.1], economico:[.15,.7,.15], sustentavel:[.2,.2,.6], equilibrado:[1/3,1/3,1/3] };
const $ = id => document.getElementById(id);
let ultima = null; // última rota calculada (usada para salvar)

// Trânsito (hora do dia) e chuva alteram o tempo de cada modal
function ajusta(hm, chuva) {
  const h = hm[0] + hm[1] / 60;
  const pico = (h >= 6 && h < 9.5) || (h >= 16 && h < 19.5), meio = (h >= 9.5 && h < 16);
  const tr = pico ? 1.5 : meio ? 1.15 : 1;
  return E.map(([a, b, m, t, c, e]) => {
    let f = 1;
    if (['carro','moto','onibus'].includes(m)) f *= tr;
    if (chuva) {
      if (['bike','bikee','patinete','pe'].includes(m)) f *= 1.3;
      else if (m === 'moto') f *= 1.2;
      else if (m !== 'metro') f *= 1.1;
    }
    return { a, b, m, t: t * f, c, e };
  });
}
// Lista de adjacência não-direcionada
function adj(es) {
  const g = {};
  for (const x of es) { (g[x.a] ??= []).push(x); (g[x.b] ??= []).push({ ...x, a: x.b, b: x.a }); }
  return g;
}
// Peso = soma ponderada de tempo, custo e CO2 normalizados
function norm(es, w) {
  const r = k => [Math.min(...es.map(x => x[k])), Math.max(...es.map(x => x[k]))];
  const R = [r('t'), r('c'), r('e')], n = (v, [lo, hi]) => hi === lo ? 0 : (v - lo) / (hi - lo);
  return x => w[0] * n(x.t, R[0]) + w[1] * n(x.c, R[1]) + w[2] * n(x.e, R[2]);
}
// Dijkstra (grafo pequeno: busca linear do menor)
function dijkstra(g, s, d, peso) {
  const dist = {}, prev = {}, vis = new Set();
  Object.keys(g).forEach(k => dist[k] = Infinity); dist[s] = 0;
  while (true) {
    let u = null;
    for (const k in dist) if (!vis.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || dist[u] === Infinity) break;
    vis.add(u); if (u === d) break;
    for (const x of g[u]) { const n = dist[u] + peso(x); if (n < dist[x.b]) { dist[x.b] = n; prev[x.b] = x; } }
  }
  const p = []; let c = d;
  while (prev[c]) { p.unshift(prev[c]); c = prev[c].a; }
  return p;
}
// Fronteira de Pareto por enumeração (DFS)
function pareto(g, s, d) {
  const all = [], vis = new Set([s]);
  (function f(u, p) {
    if (u === d) { all.push([...p]); return; }
    for (const x of g[u]) if (!vis.has(x.b)) { vis.add(x.b); p.push(x); f(x.b, p); p.pop(); vis.delete(x.b); }
  })(s, []);
  const tot = p => [p.reduce((a, x) => a + x.t, 0), p.reduce((a, x) => a + x.c, 0), p.reduce((a, x) => a + x.e, 0)];
  const C = all.map(p => [p, tot(p)]);
  const dom = (a, b) => a.every((v, i) => v <= b[i]) && a.some((v, i) => v < b[i]);
  return C.filter(([p, t]) => !C.some(([q, u]) => q !== p && dom(u, t)));
}

function calcular() {
  const [h, m] = ($('hora').value || '08:00').split(':').map(Number);
  const es = ajusta([h, m], +$('clima').value), g = adj(es), w = PERF[$('perfil').value];
  const rota = dijkstra(g, 'A', 'F', norm(es, w));
  const T = rota.reduce((a, x) => a + x.t, 0), C = rota.reduce((a, x) => a + x.c, 0), G = rota.reduce((a, x) => a + x.e, 0);
  ultima = { perfil: $('perfil').value, saida: $('hora').value, chuva: +$('clima').value, tempo: Math.round(T), custo: +C.toFixed(2), co2: +G.toFixed(2), modais: rota.map(x => x.m) };
  $('res').innerHTML = `<h2>Rota recomendada <span class="tag">${$('perfil').selectedOptions[0].text}</span></h2>` +
    rota.map(x => `<div class="step"><div class="ic">${MOD[x.m][0]}</div><div><b>${MOD[x.m][1]}</b><br><span class="mu">${NOS[x.a]} → ${NOS[x.b]} · ${Math.round(x.t)} min</span></div></div>`).join('') +
    `<div class="tot"><div><b>${Math.round(T)} min</b>tempo</div><div><b>R$ ${C.toFixed(2)}</b>custo</div><div><b>${G.toFixed(2)} kg</b>CO₂</div></div>
     <div class="row"><button id="salvar">💾 Salvar viagem</button></div>`;
  $('salvar').onclick = () => window.salvarViagem ? window.salvarViagem(ultima) : alert('Login ainda não configurado.');
  const P = pareto(g, 'A', 'F').map(([p, t]) => ({ p, t })).sort((a, b) => a.t[0] - b.t[0]);
  const step = Math.max(1, Math.floor(P.length / 6)), pick = P.filter((_, i) => i % step === 0).slice(0, 7);
  $('alt').innerHTML = `<table><tr><th>Tempo</th><th>Custo</th><th>CO₂</th><th>Modais</th></tr>` +
    pick.map(({ p, t }) => `<tr><td>${Math.round(t[0])} min</td><td>R$ ${t[1].toFixed(2)}</td><td>${t[2].toFixed(2)} kg</td><td>${p.map(x => MOD[x.m][0]).join(' ')}</td></tr>`).join('') +
    `</table><p class="mu">${P.length} soluções não dominadas.</p>`;
}
function horaAtual() { const d = new Date(); $('hora').value = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
$('go').onclick = calcular;
$('agora').onclick = () => { horaAtual(); calcular(); };
horaAtual(); calcular();