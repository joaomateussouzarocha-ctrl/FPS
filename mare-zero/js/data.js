// Dados do jogo: armas, agentes, economia e regras.
const RULES = { winAt: 7, half: 6, buy: 22, live: 100, fuse: 40, plant: 3.5, defuse: 6.5, end: 5,
  startMoney: 900, win: 3000, lose: 1900, streak: 400, kill: 200, plantBonus: 300, maxMoney: 9000, ult: 6 };

// dmg = corpo, head = multiplicador, spread em radianos, kick = coice por tiro
const WEAPONS = {
  faca:     { name:'Mariposa',   slot:'melee', cost:0, dmg:55, head:1.5, rate:2, mag:1, res:0, reload:0, spread:0, move:0, kick:0, range:2.3, auto:true, desc:'Canivete borboleta, corrida mais rápida' },
  pingo:    { name:'Pingo',      slot:'sec', cost:0,    dmg:26, head:3,   rate:6,   mag:12, res:36, reload:1.5, spread:.006, move:.022, kick:.010, fall:28, desc:'Pistola padrão' },
  trovoada: { name:'Trovoada',   slot:'sec', cost:800,  dmg:55, head:2.9, rate:3.4, mag:6,  res:24, reload:2.1, spread:.004, move:.05,  kick:.034, fall:32, desc:'Pistola pesada, mata na cabeça' },
  arpeu:    { name:'Arpéu',      slot:'pri', cost:1400, dmg:13, head:1.6, rate:1.3, mag:6,  res:24, reload:2.4, spread:.055, move:.012, kick:.04, pellets:11, fall:9, desc:'Escopeta, letal de perto' },
  siri:     { name:'Siri',       slot:'pri', cost:1600, dmg:25, head:2.6, rate:13,  mag:30, res:90, reload:2.1, spread:.011, move:.016, kick:.0065, auto:true, fall:18, desc:'Submetralhadora ágil' },
  ventosul: { name:'Vento Sul',  slot:'pri', cost:2300, dmg:62, head:2.4, rate:4.6, mag:14, res:56, reload:2.3, spread:.002, move:.06,  kick:.02, zoom:2, desc:'Fuzil semiautomático com mira' },
  rajada:   { name:'Rajada',     slot:'pri', cost:2900, dmg:38, head:4,   rate:9.6, mag:25, res:75, reload:2.4, spread:.0035, move:.055, kick:.0098, auto:true, zoom:1.3, desc:'Fuzil de assalto completo' },
  albatroz: { name:'Albatroz',   slot:'pri', cost:4500, dmg:150, head:1.8, rate:.75, mag:5, res:15, reload:3.2, spread:.045, move:.1, kick:.05, zoom:4.5, scope:true, desc:'Sniper, um tiro no corpo derruba' },
};
const SHIELDS = { leve:{ name:'Colete leve', cost:400, v:25 }, pesado:{ name:'Colete pesado', cost:1000, v:50 } };

// Cada agente: Q (comprável), E (uma carga grátis por rodada), X (suprema)
const AGENTS = {
  jaca: { name:'Jaci', role:'Entrada', color:0xff7a1a, skin:0x8a5230, hair:0x24140e, kit:'bandana', bio:'Remadora de regata. Entra primeiro e não freia.',
    q:{ id:'dash',  name:'Arrancada', cost:200, max:2, desc:'Disparo rápido na direção em que você anda' },
    e:{ id:'flash', name:'Clarão', cost:250, max:2, desc:'Sinalizador que cega quem estiver olhando' },
    x:{ id:'frenzy', name:'Maré alta', desc:'10 s de velocidade, cadência maior e munição infinita' } },
  bruma: { name:'Bruma', role:'Controle', color:0x7d6bd6, skin:0xd9a47c, hair:0xe9e6f5, kit:'hood', bio:'Meteorologista. Decide o que o inimigo enxerga.',
    q:{ id:'smoke', name:'Nevoeiro', cost:200, max:2, desc:'Esfera de névoa que bloqueia a visão por 14 s' },
    e:{ id:'slow',  name:'Lodo', cost:200, max:2, desc:'Poça que deixa os inimigos lentos por 9 s' },
    x:{ id:'strike', name:'Ressaca', desc:'Onda que explode no ponto mirado, atravessa paredes' } },
  farol: { name:'Tibério', role:'Informação', color:0xf2c215, skin:0x5b3623, hair:0x111111, kit:'cap', bio:'Faroleiro aposentado. Nada chega na costa sem ele ver.',
    q:{ id:'flash', name:'Lampejo', cost:250, max:2, desc:'Luz que cega quem estiver olhando' },
    e:{ id:'sonar', name:'Sonar', cost:300, max:1, desc:'Revela inimigos num raio de 24 m por 4 s' },
    x:{ id:'beacon', name:'Holofote', desc:'Revela todos os inimigos por 9 s' } },
  coral: { name:'Coralina', role:'Suporte', color:0x18b98a, skin:0xc68a5c, hair:0xb5382a, kit:'bun', bio:'Bióloga marinha. Conserta gente e fecha passagem.',
    q:{ id:'wall', name:'Recife', cost:300, max:1, desc:'Parede de coral que bloqueia tiros por 14 s' },
    e:{ id:'heal', name:'Curativo', cost:200, max:1, desc:'Recupera 60 de vida do aliado mirado, ou a sua' },
    x:{ id:'revive', name:'Segundo fôlego', desc:'Revive o aliado caído mais próximo (até 12 m)' } },
};
const AGENT_IDS = Object.keys(AGENTS);

const LEVELS = {
  facil:  { name:'Fácil',   react:.62, err:.075, turn:4.5, burst:3 },
  normal: { name:'Normal',  react:.40, err:.045, turn:7,   burst:5 },
  dificil:{ name:'Difícil', react:.24, err:.026, turn:11,  burst:7 },
};
