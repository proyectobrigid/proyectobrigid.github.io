// Proyecto BRIGID, versión 2. Sin dependencias ni llamadas a servidores.
{
const $ = id => document.getElementById(id), todos = s => [...document.querySelectorAll(s)], serie = n => [...Array(n).keys()];

// ---------- Supuestos (fuentes en "¿De dónde salen los números?"). Los pares son [peor caso, mejor caso] ----------
const TASA_HOY = 27, TASA_IRLANDA = 12.5;  // impuesto a las empresas, tasa general, en %
const PIB_POR_PUNTO = [0.3, 1.0];          // % de PIB a 10 años por cada punto menos (Comisión Marfán)
const INVERSION_POR_PUNTO = [2.37, 4.8];   // % de inversión total a 10 años por punto (UDP, DT 41)
const COSTO_POR_PUNTO = 0.105;             // % del PIB al año: 0,42 / 4 puntos (Dipres, tabla 5, año 4)
// Las otras medidas, completas (nivel "Mucho"; "Un poco" es la mitad): % de PIB a 10 años y costo en % del PIB al año.
// "dif" (puntos de dificultad) y "meses" (para ponerla en marcha) van por nivel: supuestos del proyecto, los mismos de la versión 1
const OTRAS = {
  con: {pib: [0.39, 1.29], costo: 0.25, dif: 10, meses: 12},     // UDP, Informe 76, rango; costo en 2032 según su tabla A1, con datos de Dipres
  cap: {pib: [0.24, 0.83], costo: 0.5, dif: 6, meses: 9},        // FMI, WP 18/285: reforma típica (gráfico 11a) y nivel OCDE (gráfico 8); costo, gráfico 9
  inn: {pib: [0.26, 1.40], costo: 0.4, dif: 8, meses: 15},       // FMI, igual que la anterior
  tra: {pib: [1.0 * 10 / 15, 4.4], costo: 0, dif: 4, meses: 6}   // OCDE 2025, tabla 1.5: 1,0 % en 15 años; Hacienda, citado por UDP: 4,4 puntos. Costo sin cifra
};
const MESES_IMPUESTO = 36;                 // el calendario de la ley 21.850: de 2027 a 2029
const PIB_POR_HABITANTE = 357371e6 / 19.86e6; // US$, Banco Mundial, 2025
const OCUPADOS = 9.399e6;                  // Banco Mundial con datos OIT, 2025
const SIN_TRABAJO_HOY = 9.0;               // % en Chile, 2025, Banco Mundial con datos OIT
const SIN_TRABAJO_IRLANDA = 4.3;           // % en Irlanda, 2000. Es también el tope prudente: nunca mostramos menos
// Poco, normal y mucho
const EMPLEO_POR_PIB = [0.2, 0.4, 0.7];    // % de empleo por cada 1 % de PIB. Cálculo propio: regresión anual 1992-2019, 0,43 ± 0,23
const VUELVE_POR_PIB = [0.13, 0.16, 0.216]; // puntos del PIB que recupera el Estado por cada 1 % de PIB: Dipres, Comisión Marfán y todo el ingreso extra sin más gasto (Dipres, páginas 38, 44 y 45)

// ---------- Cálculo ----------
const PERSONAS = OCUPADOS / (1 - SIN_TRABAJO_HOY / 100);     // trabajan o buscan trabajo
const IRLANDA = PERSONAS * (SIN_TRABAJO_HOY - SIN_TRABAJO_IRLANDA) / 100;   // empleos que faltan para estar como Irlanda en 2000
const HOY = {imp: TASA_HOY, con: 0, cap: 0, inn: 0, tra: 0}, CLAVES = Object.keys(OTRAS);
const medio = ([a, b]) => (a + b) / 2, tres = x => [x[0], medio(x), x[1]], segun = (x, n) => [0, ...x][n];
const aEmpleos = pib => OCUPADOS * pib / 100 * EMPLEO_POR_PIB[1];
const aDolares = pib => pib / 100 * PIB_POR_HABITANTE;
const igual = (a, b) => Object.keys(b).every(k => a[k] === b[k]);

// Calculadora 1: todas las medidas, a 10 años y con el punto medio de los estudios
function calcular(p) {
  const puntos = TASA_HOY - p.imp, partes = {imp: PIB_POR_PUNTO.map(x => x * puntos)};
  for (const k of CLAVES) partes[k] = OTRAS[k].pib.map(x => x * p[k] / 2);
  const suma = i => CLAVES.reduce((t, k) => t + partes[k][i], 0);
  const pib = [0, 1].map(i => partes.imp[i] + suma(i)), empleos = aEmpleos(medio(pib));
  const dif = CLAVES.reduce((t, k) => t + OTRAS[k].dif * p[k], 0);
  return {
    empleos,
    rango: pib.map(aEmpleos),
    aportes: Object.fromEntries(Object.keys(partes).map(k => [k, aEmpleos(medio(partes[k]))])),
    sin: Math.max(SIN_TRABAJO_IRLANDA, SIN_TRABAJO_HOY - empleos / PERSONAS * 100),
    inversion: 100 + medio([0, 1].map(i => puntos * INVERSION_POR_PUNTO[i] + suma(i))),
    costo: aDolares(puntos * COSTO_POR_PUNTO + CLAVES.reduce((t, k) => t + OTRAS[k].costo * p[k] / 2, 0)),
    dificultad: igual(p, HOY) ? '–' : ![23, TASA_HOY].includes(p.imp) || dif > 43 ? 'Alta' : dif > 25 ? 'Media' : 'Baja',
    meses: Math.max(puntos ? MESES_IMPUESTO : 0, ...CLAVES.map(k => OTRAS[k].meses * p[k]))
  };
}

// Calculadora 2: solo el impuesto, en el año t (1 = 2027 … 10 = 2036). Cada rebaja se nota de a poco durante 10 años
const HOY_ANIO = 2026, ANIOS = serie(10).map(i => i + 1);
const LEY = {tasa: 23, ani: 3};
const tramos = n => n === 3 ? [.375, .375, .25] : Array(n).fill(1 / n);     // en 3 años, el calendario de la ley 21.850
const aplicado = (t, n) => tramos(n).slice(0, t).reduce((s, x) => s + x, 0);
const madura = (t, n) => tramos(n).slice(0, t).reduce((s, x, i) => s + x * (t - i) / 10, 0);
const avance = (t, n) => madura(t, n) / madura(10, 3);                      // los estudios dan el efecto a 10 años con el ritmo de la ley
function rebaja(p, t) {                    // inv, emp y gan: cuánto responden las empresas (0 nada, 1 poco, 2 normal, 3 mucho)
  const puntos = TASA_HOY - p.tasa, a = avance(t, p.ani), hecho = aplicado(t, p.ani), pib = puntos * segun(tres(PIB_POR_PUNTO), p.inv) * a;
  return {
    empleos: OCUPADOS * pib / 100 * segun(EMPLEO_POR_PIB, p.emp),
    inversion: 100 + puntos * segun(tres(INVERSION_POR_PUNTO), p.inv) * a,
    impuesto: TASA_HOY - puntos * hecho,
    estado: aDolares(pib * segun(VUELVE_POR_PIB, p.gan) - puntos * COSTO_POR_PUNTO * hecho)
  };
}

// ---------- Textos ----------
const num = x => Math.round(x).toLocaleString('es-CL');
const cerca = x => { const s = x < 20000 ? 1000 : 5000; return Math.round(x / s) * s; };
const miles = x => num(cerca(x));
const decimal = x => x.toLocaleString('es-CL', {maximumFractionDigits: 1});
const dolares = x => 'US$\u00a0' + num(x);
const limpio = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const plazo = m => m < 12 || m === 15 ? `${m} meses` : `${Math.floor(m / 12)} ${m < 24 ? 'año' : 'años'}${m % 12 ? ' y medio' : ''}`;

// ---------- Lo que se elige: [valor, botón, frase]; "d" es la frase cuando no cambia ----------
const NIVELES = [[0, 'Hoy'], [1, 'Un poco'], [2, 'Mucho']], RESPUESTAS = [[0, 'Nada'], [1, 'Poco'], [2, 'Normal'], [3, 'Mucho']];
const RELOJ = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', CONTRATO = '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M19 8v6M16 11h6"/>';
const MEDIDAS = [
  {k: 'imp', n: 'Impuesto a empresas', c: 'Impuesto', op: [[27, '27 %', 'Lo que Chile cobra hoy.'], [23, '23 %', 'Lo que fija la ley para 2029.'], [12.5, '12,5 %', 'La tasa general de Irlanda.']],
   i: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/>'},
  {k: 'con', n: 'Ayuda para contratar', c: 'Contratar', d: 'Menos impuesto por dar empleo.', op: NIVELES, i: CONTRATO},
  {k: 'cap', n: 'Formación laboral', c: 'Formación', d: 'Cursos para encontrar trabajo.', op: NIVELES,
   i: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.500V16c3 2.500 9 2.500 12 0v-4.500M22 9v6"/>'},
  {k: 'inn', n: 'Innovación', c: 'Innovación', d: 'Más investigación y tecnología.', op: NIVELES,
   i: '<path d="M9 18h6M10 21h4M8.500 15C6.900 13.900 6 12 6 10a6 6 0 0 1 12 0c0 2-.9 3.900-2.500 5z"/>'},
  {k: 'tra', n: 'Trámites', c: 'Trámites', d: 'Permisos más rápidos.', op: NIVELES, i: RELOJ}
];
const REBAJA = [
  {k: 'ani', n: '¿En cuántos años?', d: 'La ley lo hace en 3.', op: serie(6).map(i => [i + 1, i + 1]), i: RELOJ},
  {k: 'inv', n: 'Invertirían más', d: 'Con lo que ya no pagan.', op: RESPUESTAS, i: '<path d="M3 20h18M6 16v-4M11 16V9M16 16V5M13 7l3-3 3 3"/>'},
  {k: 'emp', n: 'Contratarían más', d: 'Más inversión, más trabajo.', op: RESPUESTAS, i: CONTRATO},
  {k: 'gan', n: 'Ganarían más', d: 'El Estado recupera una parte.', op: RESPUESTAS, i: '<circle cx="12" cy="12" r="9"/><path d="M15 9.300c-.5-1-1.600-1.600-3-1.600-1.700 0-3 .8-3 2.200 0 3.100 6.200 1.400 6.200 4.600 0 1.400-1.400 2.200-3.200 2.200-1.500 0-2.700-.6-3.200-1.700M12 6v12"/>'}
];
const icono = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const opciones = (k, op) => op.map(([v, t]) => `<label><input type="radio" name="${k}" value="${v}"><span>${t}</span></label>`).join('');
const fila = m => `<div class="medida" role="radiogroup" aria-labelledby="n-${m.k}">
  <button type="button" class="nombre" data-ficha="${m.k}" title="Ver un ejemplo">${icono(m.i)}<span id="n-${m.k}">${m.n}</span><i aria-hidden="true">?</i></button>
  <div class="botones">${opciones(m.k, m.op)}</div><small id="f-${m.k}">${m.d || ''}</small></div>`;
$('elige-medidas').innerHTML = MEDIDAS.map(fila).join('');
$('elige-rebaja').insertAdjacentHTML('beforeend', fila(REBAJA[0]) + '<h3>Con menos impuesto, las empresas…</h3>' + REBAJA.slice(1).map(fila).join(''));
$('marcas').innerHTML = [[TASA_IRLANDA, 'Irlanda'], [LEY.tasa, 'Ley'], [TASA_HOY, 'Hoy']].map(([v, t]) => `<button type="button" data-tasa="${v}" style="--x:${(v - 12) / 15}" aria-label="${t}: ${decimal(v)} %">${t}</button>`).join('');

// ---------- Lo elegido vive en la dirección, así se puede compartir ----------
const INICIO = {tasa: 20, ani: 5, inv: 2, emp: 2, gan: 2};   // con lo que parte la calculadora de impuestos, como en la versión 1
let modo = 'medidas', e = {...HOY}, q = {...INICIO}, espera = 0;
const codigo = () => modo === 'medidas' ? `#plan=${e.imp}-${CLAVES.map(k => e[k]).join('')}` : `#impuesto=${q.tasa}-${q.ani}${q.inv}${q.emp}${q.gan}`;
function anotar() {                        // se escribe al terminar: los navegadores bloquean muchos cambios seguidos, como al arrastrar el control
  clearTimeout(espera);
  espera = setTimeout(() => history.replaceState(null, '', modo === 'medidas' && igual(e, HOY) ? location.pathname + location.search : codigo()), 200);
}
function leerEnlace() {
  const [, tipo, tasa, resto] = /^#(plan|impuesto)=(27|(?:1[2-9]|2[0-6])(?:\.5)?)-(\d{4})(?:-[1-6][0-3])?$/.exec(location.hash) || [], v = [...resto || ''].map(Number);
  if (tipo === 'plan' && v.every(x => x < 3)) { e = {imp: +tasa, ...Object.fromEntries(CLAVES.map((k, i) => [k, v[i]]))}; modo = 'medidas'; }
  if (tipo === 'impuesto' && v[0] > 0 && v[0] < 7 && v.slice(1).every(x => x < 4)) { q = {tasa: +tasa, ani: v[0], inv: v[1], emp: v[2], gan: v[3]}; modo = 'impuestos'; }
}

// ---------- Movimiento: paso(0…1) en cada cuadro; el reloj asegura el final aunque la pestaña esté oculta ----------
const calma = matchMedia('(prefers-reduced-motion:reduce)');
function animar(ms, paso) {
  if (calma.matches) { paso(1); return () => {}; }
  const t0 = performance.now();
  let cuadro, fin;
  const sigue = t => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); paso(k); if (k < 1) cuadro = requestAnimationFrame(sigue); else clearTimeout(fin); };
  cuadro = requestAnimationFrame(sigue);
  fin = setTimeout(() => { cancelAnimationFrame(cuadro); paso(1); }, ms + 80);
  return () => { cancelAnimationFrame(cuadro); clearTimeout(fin); };
}
const contados = {};
function contar(id, meta, escribe, directo) {                // el número sube o baja hasta la cifra nueva
  const antes = contados[id];
  antes?.parar();
  const yo = contados[id] = {v: antes && !directo ? antes.v : meta, parar() {}}, desde = yo.v;
  yo.parar = animar(700, k => { yo.v = desde + (meta - desde) * (1 - (1 - k) ** 3); $(id).textContent = escribe(yo.v); });
}

// ---------- La escalera: la usan las dos calculadoras. Irlanda es la torre del final ----------
const SUELO = 238, ALTO = 178;             // ALTO es la altura de la torre cuando mide empleos
const PERSONA = 'M12 .500a4.900 4.900 0 1 1 0 9.800a4.900 4.900 0 1 1 0-9.800M8 11.800h8a4 4 0 0 1 3.900 3l3.300 11.700-3 .9-2.700-8.400L20.800 34h-3.900v12h-4.300V34h-1.200v12H7.100V34H3.200l3.300-15-2.700 8.400-3-.9 3.300-11.700a4 4 0 0 1 3.900-3z';
function crearEscalera(id, rotulos, alTocar, espejo) {
  const caja = $(id), n = rotulos.length, paso = 356 / n, en = i => 14 + paso * i, cien = x => x / 4.6 + '%';
  caja.innerHTML = `<div class="marco"><div class="dibujo"><svg viewBox="0 -8 460 248" aria-hidden="true">
      <path class="raya" stroke="#7fb3a5" stroke-width="2.500" stroke-dasharray="1 7" stroke-linecap="round" d="M14 0H376"/>
      <g class="torre"><rect x="390" width="58" fill="#102e48"/><rect x="390" width="58" height="7" fill="#1d4463"/><text fill="#fff" text-anchor="middle"><tspan x="419" y="33"></tspan><tspan x="419" dy="22"></tspan></text>
        <path stroke="#102e48" stroke-width="2.500" stroke-linecap="round" d="M411 0v-40"/><path fill="#009960" d="M412-40h10v19h-10z"/><path fill="#fff" stroke="#dce5e4" stroke-width=".8" d="M422-40h10v19h-10z"/><path fill="#ff893e" d="M432-40h10v19h-10z"/></g>
      ${serie(n).map(i => `<g class="escalon" transform="translate(${en(i)})">${['#cfe3dd', '#006955', '', '#006955'].map(c => `<rect width="${paso - 2}" fill="${c}"/>`).join('')}</g>`).join('')}
      <path class="ley" fill="none" stroke="#b25d25" stroke-width="3" stroke-linejoin="round"/>
      <g class="chile"><g${espejo ? ' transform="scale(-1 1)"' : ''}><path fill="#102944" transform="translate(-11 -42) scale(.913)" d="${PERSONA}"/><path stroke="#102944" stroke-width="2.200" stroke-linecap="round" d="M12-14V-46"/><path fill="#fff" stroke="#dce5e4" stroke-width=".8" d="M13-46h22v7H13z"/><path fill="#df2e32" d="M13-39h22v7H13z"/><path fill="#1146a3" d="M13-46h8v7h-8z"/></g></g>
      <path fill="#c5d3d1" d="M0 237h460v3H0z"/></svg><span class="hasta"></span></div>
    ${rotulos.map((r, i) => `<button type="button" class="peldano" data-i="${i}" style="left:${cien(en(i))};width:${cien(paso)}">${r}</button>`).join('')}<span class="peldano irlandes" style="left:${cien(388)};width:${cien(62)}"><span>Irlanda</span></span></div>`;
  const uno = s => caja.querySelector(s), [raya, torre, ley, chile, hasta, irlandes] = ['.raya', '.torre', '.ley', '.chile', '.hasta', '.irlandes'].map(uno);
  const escalones = [...caja.querySelectorAll('.escalon')], botones = [...caja.querySelectorAll('button')];
  const barra = (x, desde, hasta) => { x.setAttribute('y', SUELO - hasta); x.setAttribute('height', Math.max(0, hasta - desde)); };
  let visto = null, final = null, parar = () => {};
  function dibujar(v) {                    // v: tres alturas por peldaño (antes, ahora, hoy), la torre, la raya, dónde está la persona y la ley
    visto = v;
    const sube = i => { const h = v[3 * i + 1]; return h + 4 * Math.max(0, 1 - h / 8); };   // el peldaño vacío también se ve
    escalones.forEach((g, i) => {
      const [antes, ahora, hoy] = v.slice(3 * i, 3 * i + 3), lleno = Math.min(antes, ahora), [base, nuevo, hueco, borde] = g.children;
      barra(base, 0, lleno); barra(nuevo, lleno, ahora); barra(hueco, ahora, hoy); barra(borde, sube(i) - 4, sube(i));
      borde.setAttribute('fill', ahora - antes > .4 ? '#006955' : '#9fb6b1');
    });
    const [t, r, donde, ...l] = v.slice(3 * n), p = Math.max(0, Math.min(n - 1, donde)), i = Math.floor(p), f = p - i;
    torre.setAttribute('transform', `translate(0 ${SUELO - t})`); torre.firstElementChild.setAttribute('height', Math.max(0, t));
    raya.setAttribute('transform', `translate(0 ${SUELO - r})`); hasta.style.top = (SUELO - r + 8) / 2.48 + '%';
    chile.setAttribute('transform', `translate(${en(p) + paso / 2 - 1} ${SUELO - (f ? sube(i) + (sube(i + 1) - sube(i)) * f : sube(i))})`);
    ley.setAttribute('d', l.map((h, i) => `${i ? 'L' : 'M'}${en(i)} ${SUELO - h}h${paso - 2}`).join(''));
  }
  function ubicar() {                     // el rótulo de la raya va en el primer hueco libre: que no lo tapen los peldaños, la ley ni la persona
    if (!final || !caja.offsetWidth) return;
    const {alturas, r, donde, l} = final, ancho = hasta.offsetWidth / caja.offsetWidth * 460 + 4, medio = en(donde) + paso / 2, pies = alturas[donde];
    const [izq, der] = espejo ? [medio - 36, medio + 12] : [medio - 12, medio + 36];
    const libre = x => !alturas.some((h, i) => en(i) < x + ancho && en(i) + paso > x && (h > r + 2 || l[i] > r + 2)) && !(izq < x + ancho && der > x && pies < r + 28 && pies + 48 > r);
    const x = serie(n).map(en).find(x => x + ancho <= 382 && libre(x));
    caja.classList.toggle('tapado', x === undefined);
    if (x !== undefined) hasta.style.left = cien(x);
  }
  new ResizeObserver(ubicar).observe(caja);
  caja.onclick = ev => { const b = ev.target.closest('button'); if (b) alTocar(+b.dataset.i); };
  return ({peldanos, torre: t, raya: r, donde, ley: l = [], texto = '', dentro = '', hueco = 'none', avisos}) => {
    const meta = [...peldanos.flat(), t || 0, r ?? 0, donde, ...l], desde = visto || meta;
    caja.classList.toggle('sin-torre', !t); caja.classList.toggle('sin-raya', r === undefined);
    hasta.textContent = texto; caja.querySelectorAll('tspan').forEach((x, i) => { x.textContent = dentro.split(' ')[i] || ''; });
    escalones.forEach(g => g.children[2].setAttribute('fill', hueco));
    botones.forEach((b, i) => { b.setAttribute('aria-label', avisos[i]); b.classList.toggle('no', !l.length && peldanos[i][1] - peldanos[i][0] < .4); });
    final = {alturas: peldanos.map(x => x[1]), r, donde, l}; ubicar();
    parar();
    parar = animar(900, k => { const x = k - 1, s = 1 + 2.1 * x ** 3 + 1.1 * x ** 2; dibujar(meta.map((m, i) => desde[i] + (m - desde[i]) * s)); });   // llega con un pequeño rebote
  };
}

// ---------- Calculadora 1: medidas ----------
const escalera = crearEscalera('escalera', MEDIDAS.map(m => icono(m.i) + `<span>${m.c}</span>`), () => $('aportes').click());
const marcar = o => { for (const k in o) todos(`input[name=${k}]`).forEach(x => { x.checked = +x.value === o[k]; }); };
function cambiar(nuevo) { e = {...e, ...nuevo}; pintar(); anotar(); }
$('elige-medidas').onchange = ev => cambiar({[ev.target.name]: +ev.target.value});
$('reiniciar').onclick = () => cambiar(HOY);
function pintar() {
  marcar(e);
  const frase = MEDIDAS[0].op.find(o => o[0] === e.imp);
  $('f-imp').textContent = frase ? frase[2] : `Elegiste ${decimal(e.imp)} %.`;
  const r = calcular(e), nada = igual(e, HOY), [a, b] = r.rango;
  contar('empleos', r.empleos, miles);
  $('rango').textContent = nada ? 'Elige una medida y mira cuánto sube Chile.' : `Podrían ser entre ${miles(a)} y ${miles(b)}.${e.imp < 23 ? ' Es poco seguro.' : ''}`;
  const u = ALTO / Math.max(IRLANDA, r.empleos / 1.1);       // la torre no se mueve, salvo que Chile la pase por mucho
  let suma = 0;
  escalera({
    peldanos: MEDIDAS.map(({k}) => { const antes = suma; suma += r.aportes[k]; return [antes * u, suma * u, 0]; }),
    torre: IRLANDA * u, raya: IRLANDA * u, texto: 'Hasta aquí llegó Irlanda', donde: MEDIDAS.length - 1,
    avisos: MEDIDAS.map(m => `${m.n}: ${miles(r.aportes[m.k])} empleos`)
  });
  $('sin').textContent = r.empleos && num(r.sin) === num(SIN_TRABAJO_HOY) ? 'casi 9' : num(r.sin);
  $('inversion').textContent = '$' + num(r.inversion);
  const sinCifra = e.tra && !r.costo;
  $('costo').textContent = sinCifra ? 'Sin cifra' : dolares(r.costo);
  $('costo-nota').textContent = sinCifra ? 'para los trámites' : 'al año por habitante';
  $('dificultad').textContent = r.dificultad;
  $('plazo').textContent = nada ? '–' : plazo(r.meses);
  $('aportes').disabled = nada;
  $('reiniciar').disabled = nada;
  if (modo === 'medidas') decir(miles(r.empleos), 'empleos más', nada ? '' : `${miles(r.empleos)} empleos más. ${r.empleos < IRLANDA * .97 ? 'Más abajo que Irlanda.' : r.empleos > IRLANDA * 1.03 ? 'Más arriba que Irlanda.' : 'Igual que Irlanda.'}`);
  pintarPlanes();
}

// ---------- Calculadora 2: impuestos. Cada tema dibuja otra cosa con la misma escalera ----------
const TEMAS = [
  {k: 'empleos', n: 'Empleo', torre: IRLANDA, raya: IRLANDA, texto: 'Hasta aquí llegó Irlanda', hoy: 0, escala: v => [0, Math.max(IRLANDA, ...v.map(x => x / 1.1))],
   di: x => x && x < 500 ? 'Menos de 1.000' : miles(x), tras: () => 'empleos más'},
  {k: 'inversion', n: 'Inversión', hoy: 100, escala: () => [100, 172], di: x => '$' + (x < 110 ? decimal(x) : num(x)), tras: () => 'de inversión por cada $100 de hoy'},
  {k: 'impuesto', n: 'Impuesto', torre: TASA_IRLANDA, dentro: decimal(TASA_IRLANDA) + ' %', raya: TASA_HOY, texto: `Hoy: ${TASA_HOY} %`, hoy: TASA_HOY, hueco: '#eef3f3', escala: () => [0, TASA_HOY],
   di: x => decimal(x) + ' %', tras: () => 'de impuesto a las empresas'},
  {k: 'estado', n: 'Estado', raya: 0, texto: 'Lo que recibe hoy', hoy: 0, hueco: '#f3d9c4', escala: (v, maxima) => [Math.min(-140, ...maxima.map(x => x * 1.1)), Math.max(40, ...maxima)],
   di: x => Math.abs(x) < .5 ? 'Igual' : dolares(Math.abs(x)), tras: x => Math.abs(x) < .5 ? 'que hoy para el Estado' : `${x < 0 ? 'menos' : 'más'} para el Estado`, nota: 'al año, por habitante'}
];
// El dibujo que cada control mueve siempre: se muestra si el que está a la vista no cambia
const MUEVE = {tasa: 'impuesto', ani: 'impuesto', inv: 'inversion', emp: 'empleos', gan: 'estado'};
let tema = TEMAS[0], anio = 10;
const escaleraAnual = crearEscalera('escalera-anual', ANIOS.map(t => `<span>${HOY_ANIO + t}</span>`), i => { anio = i + 1; pintarRebaja(); }, true);
$('temas').innerHTML = opciones('tema', TEMAS.map((x, i) => [i, x.n]));
$('temas').onchange = ev => { tema = TEMAS[ev.target.value]; pintarRebaja(true); };
function cambiarRebaja(nuevo) {
  const antes = q, visto = tema;
  q = {...q, ...nuevo};
  const cambia = k => ANIOS.some(t => rebaja(antes, t)[k] !== rebaja(q, t)[k]);
  if (!cambia(tema.k)) tema = TEMAS.find(x => x.k === MUEVE[Object.keys(nuevo)[0]] && cambia(x.k)) || tema;
  pintarRebaja(tema !== visto); anotar();
}
$('elige-rebaja').onchange = ev => { if (ev.target.name) cambiarRebaja({[ev.target.name]: +ev.target.value}); };
$('tasa').oninput = ev => cambiarRebaja({tasa: +ev.target.value});
$('marcas').onclick = ev => { const v = ev.target.dataset.tasa; if (v) cambiarRebaja({tasa: +v}); };
$('reiniciar-rebaja').onclick = () => { const otro = tema !== TEMAS[0]; anio = 10; tema = TEMAS[0]; q = {...INICIO}; pintarRebaja(otro); anotar(); };
function pintarRebaja(otroTema) {
  marcar(q);
  $('tasa').value = q.tasa; $('tasa').style.setProperty('--p', (q.tasa - 12) / 15);
  $('tasa').setAttribute('aria-valuetext', decimal(q.tasa) + ' %'); $('tasa-valor').textContent = decimal(q.tasa) + ' %';
  todos('input[name=tema]').forEach((x, i) => { x.checked = TEMAS[i] === tema; });
  // lo que no puede cambiar el resultado se apaga y dice por qué
  const fija = q.tasa === TASA_HOY;
  for (const {k, d} of REBAJA) {
    const quieta = fija || (!q.inv && (k === 'emp' || k === 'gan'));
    todos(`input[name=${k}]`).forEach(x => { x.disabled = quieta; });
    $('f-' + k).textContent = !quieta ? d : fija ? 'Sin rebaja, esto no cambia.' : 'Si no invierten más, no cambia.';
  }
  const yo = ANIOS.map(t => rebaja(q, t)[tema.k]), ley = ANIOS.map(t => rebaja({...q, ...LEY}, t)[tema.k]);
  const maxima = ANIOS.map(t => rebaja({...q, tasa: 12}, t)[tema.k]);        // la mayor rebaja posible: así el dibujo no se reescala al mover el impuesto
  const [bajo, alto] = tema.escala([...yo, ...ley], maxima), h = x => ALTO * (x - bajo) / (alto - bajo);
  const x = yo[anio - 1], y = ley[anio - 1], tras = tema.tras(x), cuando = HOY_ANIO + anio, dice = v => `${tema.di(v)} ${tema.tras(v)}${tema.nota ? ' ' + tema.nota : ''}`;
  todos('.en-anio').forEach(z => { z.textContent = 'En ' + cuando; });
  contar('valor', x, tema.di, otroTema); $('unidad').textContent = tras;
  $('valor').classList.toggle('menos', tema.k === 'estado' && x < -.5); $('falta').hidden = tema.k !== 'estado';
  $('contra-ley').textContent = fija ? 'Con 27 % no hay rebaja. Mueve el impuesto.' : igual(q, LEY) ? 'Es la ley ya aprobada.'
    : `${tema.nota ? 'Al año, por habitante. Con la ley' : 'Con la ley ya aprobada'}: ${tema.di(y).toLowerCase().replace('us$', 'US$')}${tema.k === 'estado' && Math.abs(y) >= .5 ? (y < 0 ? ' menos' : ' más') : ''}.`;
  escaleraAnual({
    peldanos: yo.map((v, i) => [h(i ? yo[i - 1] : tema.hoy), h(v), h(tema.hoy)]), ley: ley.map(h), donde: anio - 1,
    torre: tema.torre && h(tema.torre), raya: tema.raya === undefined ? undefined : h(tema.raya), texto: tema.texto, dentro: tema.dentro, hueco: tema.hueco,
    avisos: yo.map((v, i) => `${HOY_ANIO + 1 + i}: ${dice(v)}`)
  });
  [...$('escalera-anual').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === anio));
  const tasa = rebaja(q, anio).impuesto;
  $('empate').textContent = tema.k !== 'estado' || fija ? '' : x < -.5 ? `Para recibir lo mismo, las empresas deberían ganar ${decimal((TASA_HOY / tasa - 1) * 100)} % más.` : 'Cobra menos a cada empresa, pero ganan más.';
  $('reiniciar-rebaja').disabled = igual(q, INICIO) && anio === 10 && tema === TEMAS[0];
  if (modo === 'impuestos') decir(tema.di(x), tras, `En ${cuando}: ${dice(x)}.`);
  pintarRebajas();
}

// ---------- Cambiar de calculadora ----------
const VISTAS = {medidas: ['medidas', 'comparar'], impuestos: ['impuestos', 'comparar-rebajas']};
function ver(m) {
  modo = m;
  for (const k in VISTAS) $(k).hidden = k !== m;
  todos('input[name=modo]').forEach(x => { x.checked = x.value === m; });
  todos('nav a').forEach(x => { x.hash === '#' + m ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); });
  m === 'medidas' ? pintar() : pintarRebaja();
}
$('modos').onchange = ev => { ver(ev.target.value); anotar(); };
function decir(cifra, texto, voz) {        // la barra del teléfono y los lectores de pantalla
  const [b, s] = $('barra').firstChild.children;
  b.textContent = cifra; s.textContent = texto; $('voz').textContent = voz;
  todos('.compartir').forEach(x => { x.textContent = 'Compartir'; }); todos('.copia').forEach(x => { x.hidden = true; });
}

// ---------- Comparar: cada barra contra la línea de Irlanda ----------
function pintarLista(id, lista) {
  const tope = Math.max(IRLANDA, ...lista.map(x => x.empleos));
  $(id).style.setProperty('--irl', IRLANDA / tope);
  $(id).innerHTML = '<li class="cabeza" aria-hidden="true"><span class="tira"><u><i class="irlanda"></i>Irlanda</u></span></li>' + lista.map(({n, empleos, datos, usar = '', borrar = ''}, i) => `<li${i ? '' : ' class="mio"'}>
    <b>${limpio(n)}</b><span class="tira"><i style="--p:${empleos / tope}"></i></span><span class="dato"><b>${miles(empleos)}</b> empleos</span>${datos.map(([v, t]) => `<span class="dato"><b>${v}</b> ${t}</span>`).join('')}
    <span class="usar">${usar !== '' ? `<button type="button" class="enlace" data-usar="${usar}" aria-label="Usar ${limpio(n)}">Usar</button>` : ''}${borrar !== '' ? `<button type="button" class="enlace" data-borrar="${borrar}" aria-label="Borrar ${limpio(n)}">Borrar</button>` : ''}</span></li>`).join('');
}
const PLANES = [
  {n: 'Ley ya aprobada', p: {imp: 23, con: 0, cap: 0, inn: 0, tra: 0}},
  {n: 'Un poco de todo', p: {imp: 23, con: 1, cap: 1, inn: 1, tra: 1}},
  {n: 'Más empleo', p: {imp: 23, con: 2, cap: 2, inn: 0, tra: 1}},
  {n: 'Más innovación', p: {imp: 23, con: 1, cap: 1, inn: 2, tra: 1}},
  {n: 'Todo al máximo', p: {imp: TASA_IRLANDA, con: 2, cap: 2, inn: 2, tra: 2}}
];
const CAJON = 'brigid2';
let guardados = [];
try { guardados = JSON.parse(localStorage.getItem(CAJON) || '[]').filter(x => typeof x.n === 'string' && x.p && Object.keys(HOY).every(k => typeof x.p[k] === 'number')); } catch {}
const recordar = () => { try { localStorage.setItem(CAJON, JSON.stringify(guardados)); return true; } catch { return false; } };
const planes = () => [{n: 'Tu plan', p: e}, ...PLANES, ...guardados];
const soloPlan = p => Object.fromEntries(Object.keys(HOY).map(k => [k, p[k]]));
function pintarPlanes() {
  const lista = planes().map(({n, p}, i) => { const r = calcular(p); return {n, empleos: r.empleos, datos: [[num(r.sin), 'sin trabajo'], ['$' + num(r.inversion), 'inversión'], [dolares(r.costo), 'costo']], usar: i || '', borrar: i > PLANES.length ? i - PLANES.length - 1 : ''}; });
  pintarLista('planes', lista);
  const d = cerca(lista[0].empleos) - cerca(lista[1].empleos);
  $('frente').textContent = igual(e, HOY) ? 'Pulsa «Usar» para cargar un plan.' : d ? `Tu plan da ${num(Math.abs(d))} empleos ${d > 0 ? 'más' : 'menos'} que la ley ya aprobada.` : 'Tu plan da los mismos empleos que la ley ya aprobada.';
}
const irA = id => $(id).scrollIntoView({behavior: calma.matches ? 'auto' : 'smooth'});
$('planes').onclick = ev => {
  const {usar, borrar} = ev.target.dataset;
  if (usar) { const x = planes()[usar]; cambiar(soloPlan(x.p)); irA('modos'); avisar(`Cargaste «${x.n}».`); }
  if (borrar) {
    const [x] = guardados.splice(borrar, 1); recordar(); pintarPlanes();
    avisar(`Borraste «${x.n}».`, 'Deshacer', () => { guardados.splice(borrar, 0, x); recordar(); pintarPlanes(); });
  }
};
const REBAJAS = [{n: 'Ley ya aprobada', p: LEY}, {n: 'Impuesto de Irlanda', p: {tasa: TASA_IRLANDA}}, {n: 'Sin rebaja', p: {tasa: TASA_HOY}}];
function pintarRebajas() {
  $('solo-impuesto').textContent = rebaja({...q, tasa: TASA_IRLANDA}, anio).empleos < IRLANDA * .97 ? 'Solo con el impuesto de Irlanda no se llega a la línea: allá hicieron varias cosas a la vez.' : 'La línea marca hasta dónde llegó Irlanda.';
  pintarLista('rebajas', [{n: 'Tu rebaja', p: {}}, ...REBAJAS].map(({n, p}, i) => {
    const r = rebaja({...q, ...p}, anio), s = Math.abs(r.estado) < .5 ? '' : r.estado < 0 ? 'menos ' : 'más ';
    return {n, empleos: r.empleos, datos: [[decimal(r.impuesto) + ' %', 'impuesto'], ['$' + num(r.inversion), 'inversión'], s ? [dolares(Math.abs(r.estado)), s + 'al Estado'] : ['Igual', 'al Estado']], usar: i || ''};
  }));
}
$('rebajas').onclick = ev => {
  const x = REBAJAS[ev.target.dataset.usar - 1];
  if (x) { cambiarRebaja(x.p); irA('modos'); avisar(`Cargaste «${x.n}».`); }
};
$('guardar').onclick = () => {
  abrir('Guarda tu plan', '<form><label for="nombre">Ponle un nombre</label><input id="nombre" required maxlength="26" autocomplete="off" placeholder="Ej.: Mi plan"><button class="boton">Guardar</button></form>');
  const campo = $('nombre');
  campo.focus();
  campo.oninput = () => campo.setCustomValidity('');
  campo.form.onsubmit = ev => {
    ev.preventDefault();
    const n = campo.value.trim();
    if (!n || planes().some(x => x.n.toLowerCase() === n.toLowerCase())) {
      campo.setCustomValidity(n ? 'Ya hay un plan con ese nombre.' : 'Escribe un nombre.');
      return campo.reportValidity();
    }
    guardados.push({n, p: {...e}});
    const queda = recordar();
    ventana.close(); pintarPlanes();
    avisar(queda ? `Guardaste «${n}».` : 'Guardado solo hasta que cierres la página.', 'Ver', () => irA('comparar'));
  };
};

// ---------- Descargas para Excel ----------
function bajar(nombre, filas) {
  const celda = x => { x = typeof x === 'number' ? x.toLocaleString('es-CL', {maximumFractionDigits: 2, useGrouping: false}) : String(x); return `"${(/^[=+@-]/.test(x) && !/^-[\d,]+$/.test(x) ? "'" + x : x).replace(/"/g, '""')}"`; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + filas.map(f => f.map(celda).join(';')).join('\r\n')], {type: 'text/csv;charset=utf-8'}));
  a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('bajar-planes').onclick = () => bajar('BRIGID-planes.csv', [
  ['Plan', 'Impuesto a empresas (%)', ...MEDIDAS.slice(1).map(m => m.n), 'Empleos más en 10 años', 'Caso más bajo', 'Caso más alto', 'Personas sin trabajo de cada 100', 'Inversión por cada $100 de hoy', 'Costo al año por habitante (US$)', 'Dificultad', 'Plazo (meses)'],
  ...planes().map(({n, p}) => { const r = calcular(p); return [n, p.imp, ...CLAVES.map(k => NIVELES[p[k]][1]), cerca(r.empleos), ...r.rango.map(cerca), Math.round(r.sin), Math.round(r.inversion), Math.round(r.costo), r.dificultad, r.meses]; })]);
$('bajar-rebaja').onclick = () => bajar('BRIGID-impuestos.csv', [
  ['Año', ...['Tu rebaja', 'Ley ya aprobada'].flatMap(n => ['Empleos más', 'Inversión por cada $100 de hoy', 'Impuesto a empresas (%)', 'Cambio en lo que recibe el Estado, por habitante (US$)'].map(x => `${n}: ${x}`)), 'Impuesto elegido (%)', 'Años para aplicarlo', ...REBAJA.slice(1).map(m => m.n)],
  ...ANIOS.map(t => [HOY_ANIO + t, ...[q, {...q, ...LEY}].flatMap(p => { const r = rebaja(p, t); return [cerca(r.empleos), r.inversion, r.impuesto, r.estado]; }), q.tasa, q.ani, ...['inv', 'emp', 'gan'].map(k => RESPUESTAS[q[k]][1])])]);

// ---------- Ventana: fichas, aportes y guardar ----------
const ventana = document.querySelector('dialog');
function abrir(titulo, html) { $('d-titulo').textContent = titulo; $('d-texto').innerHTML = html; ventana.showModal(); $('d-titulo').focus(); ventana.scrollTop = 0; }
$('cerrar').onclick = () => ventana.close();
ventana.onclick = ev => { if (ev.target === ventana) ventana.close(); };
const SII = ['Calendario del SII', 'https://www.sii.cl/noticias/2026/191026noti01pcr.htm'], DIPRES = 'https://www.dipres.gob.cl/604/articles-416537_doc_pdf.pdf#page=';
const FICHAS = {       // qué es, en Irlanda, en Chile, ojo y enlaces
  imp: ['La parte de sus ganancias que las empresas pagan al Estado.', 'La tasa general es 12,5 %.', 'Hoy es 27 %. Por ley bajará a 25,5 % en 2027, a 24 % en 2028 y a 23 % en 2029.', 'El Estado recibe menos dinero. Y las empresas podrían repartir esa ganancia en vez de invertirla.',
    [SII, ['Ley 21.850', 'https://www.bcn.cl/leychile/navegar?idNorma=1229250&tipoVersion=0']]],
  con: ['Un descuento de impuestos para las empresas que dan empleo.', 'IDA Ireland, la agencia que atrae empresas, da ayudas por crear empleos permanentes.', 'La ley ya da un descuento así a empresas que venden servicios tecnológicos al extranjero. Esta medida lo daría por muchos más empleos. Se podría probar primero en una región.', 'Se podría pagar por empleos que igual se iban a crear.',
    [['Ayudas de IDA Ireland', 'https://www.idaireland.com/doing-business-in-ireland/grants-supports/training-and-upskilling-grants'], ['Ley 21.850', 'https://www.bcn.cl/leychile/navegar?idNorma=1229250&tipoVersion=0']]],
  cap: ['Cursos y prácticas para conseguir trabajo o uno mejor.', 'Skillnet Ireland junta a empresas de un mismo rubro para formar a su gente.', 'SENCE ya tiene el programa Aprendices. Se podría crear una red de empresas y centros técnicos en Biobío para formar en mantenimiento industrial.', 'Las empresas podrían enseñar y no contratar. Hay que ver cuántos siguen trabajando un año después.',
    [['Skillnet Ireland', 'https://www.neh.gov.ie/business-supports/skillnet-ireland-training-programme'], ['Aprendices de SENCE', 'https://sence.gob.cl/empresas/incentivos-y-bonos-para-las-empresas/subsidios-a-la-contratacion/programa-aprendices']]],
  inn: ['Más dinero para investigar y crear tecnología.', 'IDA Ireland ayuda a pagar estudios y proyectos de investigación.', 'Se podría probar en Antofagasta tecnología para ahorrar agua, con proveedores de la minería y universidades.', 'Un buen invento puede quedarse sin quien lo compre.',
    [['Ayudas de IDA Ireland', 'https://www.idaireland.com/doing-business-in-ireland/grants-supports/rdi-grants'], ['Incentivo chileno, hasta 2025', 'https://www.chileatiende.gob.cl/fichas/820/1/pdf']]],
  tra: ['Permisos más rápidos para abrir o ampliar una empresa.', 'National Enterprise Hub reúne en un solo sitio las ayudas para empresas.', 'Existe SUPER, una plataforma que cerró 2025 con 251 trámites. Se podría sumar una persona que acompañe cada proyecto.', 'Hacerlo por internet no basta si la espera pasa a otra oficina. Las revisiones ambientales deben seguir.',
    [['National Enterprise Hub', 'https://www.neh.gov.ie/about-us'], ['Plataforma SUPER', 'https://www.economia.gob.cl/2026/02/13/nuevo-avance-en-la-lmas-se-inicia-aplicacion-obligatoria-y-gradual-de-la-tramitacion-digital-de-permisos-a-traves-de-la-plataforma-super.htm']]]
};
const PREGUNTAS = {    // qué es, cuánto suponemos, ojo y enlaces
  ani: ['En cuánto tiempo baja el impuesto, desde el 27 % de hoy hasta el que elegiste.', 'La ley ya aprobada lo hace en 3 años: 25,5 % en 2027, 24 % en 2028 y 23 % en 2029.', 'Si baja más rápido, los empleos llegan antes, pero el Estado también deja de recibir dinero antes.', [SII]],
  inv: ['Si las empresas pagan menos impuesto, les queda más dinero para máquinas, locales y proyectos.', 'Por cada punto menos de impuesto, la inversión subiría 2,4 % (Poco), 3,6 % (Normal) o 4,8 % (Mucho) en 10 años.', 'También podrían repartir ese dinero entre los dueños. Con «Nada» ves solo lo que deja de recibir el Estado.', [['Estudio de la Universidad Diego Portales', 'https://ocec.udp.cl/cms/wp-content/uploads/2026/04/DT41.pdf']]],
  emp: ['Cuando las empresas invierten, suelen necesitar más gente.', 'Por cada 1 % que crece la economía habría 0,2 % (Poco), 0,4 % (Normal) o 0,7 % (Mucho) más de personas trabajando. Es un cálculo propio con datos de Chile de 1992 a 2019.', 'A veces compran máquinas en vez de contratar.', [['Datos del Banco Mundial', 'https://data.worldbank.org/indicator/SL.EMP.TOTL.SP.ZS?locations=IE-CL']]],
  gan: ['Si las empresas venden y ganan más, pagan más impuestos aunque la tasa sea más baja. Así el Estado recupera una parte.', 'Por cada 1 % que crece la economía, el Estado recuperaría 0,13 % (Poco), 0,16 % (Normal) o 0,216 % (Mucho) de la economía.', '«Mucho» supone que el Estado no gasta nada más. «Poco» es la cifra de la Dirección de Presupuestos.', [['Dirección de Presupuestos, página 45', DIPRES + 45]]]
};
document.addEventListener('click', ev => {
  const k = ev.target.closest?.('[data-ficha]')?.dataset.ficha;
  if (!k) return;
  const parrafo = (t, x, c) => `<h3 class="banderas">${c ? `<i class="${c}"></i>` : ''}${t}</h3><p>${x}</p>`, suya = FICHAS[k], [que, ...resto] = suya || PREGUNTAS[k];
  const enlaces = resto.pop(), ojo = resto.pop();
  abrir([...MEDIDAS, ...REBAJA].find(m => m.k === k).n, `<p>${que}</p>${suya ? parrafo('En Irlanda', resto[0], 'irlanda') + parrafo('En Chile', resto[1], 'chile') : parrafo('Cuánto suponemos', resto[0])}<p class="ojo"><b>Ojo.</b> ${ojo}</p><p>${enlaces.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('')}</p>`);
});
$('aportes').onclick = () => {
  const r = calcular(e), tope = Math.max(...Object.values(r.aportes)) || 1;
  abrir('Qué aporta cada medida', `<p>Empleos más en 10 años.</p><ul class="aportes">${MEDIDAS.map(m => `<li><span>${m.n}</span><span class="tira"><i style="--p:${r.aportes[m.k] / tope}"></i><b>${miles(r.aportes[m.k])}</b></span></li>`).join('')}</ul><p>En total, <b>${miles(r.empleos)}</b>. La suma puede variar un poco porque redondeamos.</p>`);
};

// ---------- Aviso corto abajo ----------
let reloj = 0;
function avisar(texto, boton, hacer) {
  const [t, b] = $('aviso').children;
  t.textContent = texto; b.textContent = boton || ''; b.hidden = !boton;
  b.onclick = () => { $('aviso').hidden = true; hacer(); };
  $('aviso').hidden = false;
  clearTimeout(reloj); reloj = setTimeout(() => { $('aviso').hidden = true; }, 6000);
}

// ---------- Menú: no toca la dirección, que guarda lo elegido ----------
document.querySelector('nav').onclick = ev => {
  const id = ev.target.hash?.slice(1);
  if (!id) return;
  ev.preventDefault();
  if (VISTAS[id]) { ver(id); anotar(); return irA('modos'); }
  if (id === 'fuentes') $(id).open = true;
  irA(id === 'comparar' ? VISTAS[modo][1] : id);
};

// ---------- En el teléfono, el número va en una barra abajo hasta que se llega al resultado ----------
const visible = new Set();
const mira = new IntersectionObserver(xs => {
  xs.forEach(x => visible[x.isIntersecting ? 'add' : 'delete'](x.target));
  const hay = c => [...visible].some(x => x.classList.contains(c));
  $('barra').hidden = !hay('mandos') || hay('cifra');
}, {rootMargin: '0px 0px -60px 0px'});
todos('.mandos,.cifra').forEach(x => mira.observe(x));
$('barra').onclick = ev => { ev.preventDefault(); $(modo).querySelector('.resultado').scrollIntoView({behavior: calma.matches ? 'auto' : 'smooth'}); };

// ---------- Compartir ----------
todos('.compartir').forEach(boton => boton.onclick = async () => {
  const url = location.href.split('#')[0] + codigo(), copia = boton.closest('section').querySelector('.copia');
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({title: document.title, text: '¿Y si Chile hiciera lo que hizo Irlanda?', url}); return; }
    catch (x) { if (x.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); boton.textContent = 'Enlace copiado'; $('voz').textContent = 'Enlace copiado.'; }
  catch { copia.hidden = false; copia.value = url; copia.focus(); copia.select(); boton.textContent = 'Copia este enlace:'; }
});

// ---------- Arranque ----------
addEventListener('hashchange', () => { leerEnlace(); ver(modo); });
leerEnlace();
ver(modo);
}
