{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, k => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k]);
  const copia = o => JSON.parse(JSON.stringify(o));
  const seg = n => n.toFixed(1).replace('.', ',') + ' s';
  const tela = $('#tela'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- o que fica salvo neste aparelho ---------- */
  const CHAVE = 'oficina-bigode-1';
  let estado = { feitas: [], filme: { titulo: HISTORIA.titulo, cenas: copia(HISTORIA.cenas) }, frase: 'Todo dia, às seis da tarde, esse gato sentava na estação…', exemplo: true };
  try { const v = JSON.parse(localStorage.getItem(CHAVE)); if (v && Array.isArray(v.feitas) && v.filme?.cenas?.length) estado = { ...estado, ...v }; } catch {}
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch {} };

  let some;
  function avisar(txt, acao, faz) {
    const a = $('#aviso'); a.textContent = txt; clearTimeout(some);
    if (acao) { const b = document.createElement('button'); b.textContent = acao; b.onclick = () => { faz(); a.className = ''; }; a.append(b); }
    a.className = 'on'; some = setTimeout(() => a.className = '', acao ? 7000 : 2600);
  }
  async function copiar(txt, alvo) {
    try { await navigator.clipboard.writeText(txt); avisar('Copiado. Agora cole no Claude.'); }
    catch { if (alvo) { const r = document.createRange(); r.selectNodeContents(alvo); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } avisar(alvo ? 'O texto está selecionado. Copie pelo menu do aparelho.' : 'Não consegui copiar. Abra a aba Pedidos e selecione o texto.'); }
  }

  /* ---------- telas animadas: um único relógio para todas ---------- */
  let vivas = [];
  const vista = new IntersectionObserver(es => es.forEach(e => { const v = vivas.find(x => x.el === e.target); if (v) v.visivel = e.isIntersecting; }));
  function animar(el, desenhar) { const v = { el, c: el.getContext('2d'), desenhar, visivel: true }; vivas.push(v); vista.observe(el); return v; }
  function pincel(v) {
    const w = Math.max(1, Math.round(v.el.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.round(w * Motor.H / Motor.W);
    if (v.el.width !== w || v.el.height !== h) { v.el.width = w; v.el.height = h; }
    v.c.setTransform(w / Motor.W, 0, 0, w / Motor.W, 0, 0); return v.c;
  }
  let antes = 0;
  requestAnimationFrame(function roda(ms) {
    const dt = Math.min(.1, (ms - antes) / 1000); antes = ms;
    for (const v of vivas) if (v.visivel && v.el.clientWidth) v.desenhar(pincel(v), dt);
    requestAnimationFrame(roda);
  });
  const quadro = (rotulo, extra = '') => `<div class="fone"><canvas role="img" aria-label="${esc(rotulo)}"></canvas>${extra}</div>`;

  /* tocador de filme: devolve o controle */
  function tocador(raiz, cenas, aoMudar = () => {}) {
    const el = $('canvas', raiz), bt = $('.play', raiz), barra = $('.barra', raiz), rot = $('.rel', raiz);
    const p = { t: 0, toca: !calmo };
    const pinta = () => { bt.innerHTML = p.toca ? '<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>'; bt.setAttribute('aria-label', p.toca ? 'Pausar' : 'Tocar'); };
    p.alterna = v => { p.toca = v ?? !p.toca; pinta(); };
    bt.onclick = () => p.alterna(); el.onclick = () => p.alterna(); pinta();
    if (barra) barra.oninput = () => { p.t = +barra.value / 1000 * Motor.total(cenas()); p.alterna(false); };
    let ult = -1;
    animar(el, (c, dt) => {
      const T = Motor.total(cenas()); if (p.toca) p.t = (p.t + dt) % T; p.t = Math.min(p.t, T - .01);
      const i = Motor.filme(c, cenas(), p.t); if (barra) barra.value = p.t / T * 1000; if (rot) rot.textContent = `${seg(p.t)} de ${seg(T)}`;
      if (i !== ult) aoMudar(ult = i, p);
    });
    return p;
  }
  const PLAYER = (r, simples) => `<div class="filme">${quadro(r, '<button class="play"></button>')}${simples ? '' : '<div class="tempo"><input type="range" class="barra" min="0" max="1000" value="0" aria-label="Posição no vídeo"><span class="rel"></span></div>'}</div>`;

  const chips = (nome, ops, atual, multi) => `<div class="chips" role="group" aria-label="${esc(nome)}" data-g="${nome}">${Object.entries(ops).map(([k, v]) => `<button data-v="${k}" aria-pressed="${multi ? atual.includes(k) : atual === k}">${v}</button>`).join('')}</div>`;
  const marcar = (g, vals) => $$('button', g).forEach(b => b.setAttribute('aria-pressed', [].concat(vals).includes(b.dataset.v)));
  const caixaPedido = (txt, titulo = 'Pedido pronto') => `<div class="pedido"><div class="ptopo"><h3>${titulo}</h3><button class="copia">Copiar</button></div><pre tabindex="0">${esc(txt)}</pre></div>`;
  tela.addEventListener('click', e => { const b = e.target.closest('.copia'); if (b) { const p = $('pre', b.closest('.pedido')); copiar(p.textContent, p); } });

  /* ---------- aulas ---------- */
  function vAulas() {
    const n = estado.feitas.length, prox = AULAS.find(a => !estado.feitas.includes(a.id));
    tela.innerHTML = `<section class="ceu"><div class="caixa heroi"><div><h1>Aprenda a fazer animações com o Claude</h1>
      <p>Oito aulas curtas, do primeiro gato piscando ao vídeo narrado de um minuto. Você conta a história e o Claude desenha, com código, cada quadro.</p>
      <div class="acoes"><a class="bt" href="#${prox ? prox.id : 'estudio'}">${n === 0 ? 'Começar a aula 1' : prox ? 'Continuar na aula ' + (AULAS.indexOf(prox) + 1) : 'Criar outro vídeo'}</a><a class="bt claro" href="#estudio">Abrir o Estúdio</a></div></div>
      ${PLAYER('História animada de exemplo: o gato que visitava a Dona Rosa', true)}</div><div class="telhados" aria-hidden="true"></div></section>
      <section class="papel"><div class="caixa"><div class="linha"><h2>O caminho até o seu vídeo</h2><p class="conta">${n} de ${AULAS.length} aulas feitas</p></div>
      <ol class="trilha">${AULAS.map((a, i) => `<li><a href="#${a.id}" class="${estado.feitas.includes(a.id) ? 'feita' : ''}"><span class="num">${estado.feitas.includes(a.id) ? '<svg viewBox="0 0 24 24" aria-label="Feita"><path d="M5 13l5 5L20 6"/></svg>' : i + 1}</span><span><b>${a.titulo}</b><small>Cerca de ${a.min} min</small></span></a></li>`).join('')}</ol></div></section>
      <section class="tomate"><div class="caixa duas"><div><h2>Já tem uma história na cabeça?</h2><p>No Estúdio você monta cena por cena, vê a prévia se mexendo e sai com o pedido completo para colar no Claude.</p></div><a class="bt claro" href="#estudio">Montar minha história</a></div></section>`;
    tocador($('.filme'), () => HISTORIA.cenas);
  }

  function vAula(a) {
    const i = AULAS.indexOf(a), prox = AULAS[i + 1], ant = AULAS[i - 1];
    tela.innerHTML = `<section class="ceu baixo"><div class="caixa"><a class="volta" href="#aulas">Todas as aulas</a><h1>${a.titulo}</h1><p>${a.abre}</p></div></section>
      <section class="papel"><div class="caixa"><h2>${a.demoTitulo}</h2><div id="demo"></div></div></section>
      <section class="creme"><div class="caixa lado"><div><h2>Guarde isto</h2><ul class="pontos">${a.pontos.map(p => `<li>${p}</li>`).join('')}</ul></div>
      <div><div id="ped">${a.pedido ? caixaPedido(a.pedido, 'Cole isto no Claude') : ''}</div><p class="nota">Troque o que estiver entre [colchetes]. Na primeira mensagem do projeto, mande antes o <a href="#pedidos">guia de estilo</a>.</p></div></div></section>
      <section class="tomate"><div class="caixa duas"><div><h2>Sua tarefa</h2><p>${a.tarefa}</p></div><div class="acoes"><button class="bt claro" id="feita"></button>${prox ? `<a class="bt" href="#${prox.id}">Aula ${i + 2}</a>` : '<a class="bt" href="#estudio">Ir para o Estúdio</a>'}${ant ? `<a class="liga" href="#${ant.id}">Voltar à aula ${i}</a>` : ''}</div></div></section>`;
    const f = $('#feita'), pinta = () => { const ok = estado.feitas.includes(a.id); f.textContent = ok ? 'Aula feita. Desmarcar' : 'Marcar como feita'; f.setAttribute('aria-pressed', ok); };
    f.onclick = () => { estado.feitas = estado.feitas.includes(a.id) ? estado.feitas.filter(x => x !== a.id) : [...estado.feitas, a.id]; salvar(); pinta(); }; pinta();
    DEMOS[a.demo]($('#demo'));
    const pr = $('#demo.lado > :first-child'); if (pr) { const w = document.createElement('div'); w.className = 'presa'; pr.replaceWith(w); w.append(pr); }
  }

  const TUDO = { respira: 1, pisca: 1, rabo: 1, camera: 1 };
  const DEMOS = {
    tempo(d) {
      d.className = 'lado'; d.innerHTML = quadro('Gato laranja sentado, desenhado no instante escolhido') + `<div class="painel"><label for="tt">Tempo da cena</label><input type="range" id="tt" min="0" max="149" value="24"><div class="leitura"><div><b id="rt"></b><span>tempo t</span></div><div><b id="rq"></b><span>quadro</span></div><div><b id="ro"></b><span>olhos</span></div><div><b id="rr"></b><span>corpo</span></div></div><button class="bt" id="tp"></button><p>Cada posição da barra é um desenho completo. O programa faz a conta com o valor de <b>t</b> e descobre onde está o rabo, se o olho está aberto e quanto o corpo esticou.</p></div>`;
      let q = 24, toca = false; const r = $('#tt'), b = $('#tp'), nome = () => b.textContent = toca ? 'Pausar' : 'Tocar os 150 quadros';
      r.oninput = () => { q = +r.value; toca = false; nome(); }; b.onclick = () => { toca = !toca; nome(); }; nome();
      const s = { fundo: 'estacao', hora: 'entardecer', clima: 'nada', plano: 'medio', elenco: ['gato'], emocao: 'neutro' };
      animar($('canvas', d), (c, dt) => {
        if (toca) { q = (q + dt * 30) % 150; r.value = q; } const n = Math.floor(q), t = n / 30; Motor.cena(c, s, t, 5);
        $('#rt').textContent = t.toFixed(2).replace('.', ',') + ' s'; $('#rq').textContent = n; $('#ro').textContent = ((t + 1.1) % 3.3) < .15 ? 'fechados' : 'abertos'; $('#rr').textContent = (100 + Math.sin(t * 2.4) * 1.4).toFixed(1).replace('.', ',') + '%';
      });
    },
    anatomia(d) {
      d.innerHTML = `<ol class="fita">${ANATOMIA.map(([n, f, p], i) => `<li><img src="img/quadro${i + 1}.jpg" width="360" height="640" alt="Quadro do vídeo do gato da estação: ${n.toLowerCase()}"><h3>${n}</h3><q>${f.replace(/^“|”$/g, m => m)}</q><p>${p}</p></li>`).join('')}</ol>`;
    },
    ficha(d) {
      const cores = { '#ef9335|#c96a1a': 'Laranja', '#8d8fa3|#5f6178': 'Cinza', '#f3e3c8|#d2a86d': 'Creme', '#5a4152|#2f1f2d': 'Preto' };
      const f = { q: 'gato', e: 'feliz', cor: Object.keys(cores)[0] };
      d.className = 'lado'; d.innerHTML = quadro('Personagem escolhido') + `<div class="painel"><h3>Quem é?</h3>${chips('q', NOMES.elenco, f.q)}<h3>O que está sentindo?</h3>${chips('e', NOMES.emocao, f.e)}<div id="cg"><h3>Cor do gato</h3>${chips('cor', cores, f.cor)}</div></div>`;
      const ped = () => {
        const [cor, risca] = f.cor.split('|'); let desc = DESCREVE.elenco[f.q];
        if (f.q === 'gato') desc = desc.replace('laranja #ef9335', `${cores[f.cor].toLowerCase()} ${cor}`).replace('#c96a1a', risca);
        $('#ped').innerHTML = caixaPedido(`Crie a ficha oficial deste personagem, seguindo o guia de estilo:\n\n${desc}\n\nProporção: cabeça ocupa quase metade da altura. Contorno ameixa #3a1f2d. Um plano de sombra à direita.\n\nDesenhe com uma única função de código, personagem({t, emocao, posicao, tamanho}), para ele nunca mudar de cara entre as cenas.\n\nMostre uma folha com 6 versões lado a lado: calmo, feliz, triste, surpreso, bravo e dormindo. Só pálpebras, sobrancelhas, boca e postura mudam.\n\nA emoção principal dele na história é: ${NOMES.emocao[f.e].toLowerCase()}. Capriche nela.\nNão avance para as cenas até eu aprovar a ficha.`, 'Sua ficha, pronta para o Claude');
        $('#cg').hidden = f.q !== 'gato';
      };
      $$('.chips', d).forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (b) { f[g.dataset.g] = b.dataset.v; marcar(g, b.dataset.v); ped(); } }); ped();
      let t = 0; animar($('canvas', d), (c, dt) => { t += calmo ? 0 : dt; const [cor, risca] = f.cor.split('|'); Motor.cena(c, { fundo: 'cidade', hora: 'entardecer', clima: 'nada', plano: 'medio', elenco: [f.q], emocao: f.e, cor, risca }, t, 1e9); });
    },
    camadas(d) {
      const N = { ceu: 'Céu', astro: 'Lua ou sol', casas: 'Casas', palco: 'Chão e objetos', elenco: 'Personagem', clima: 'Clima' }, off = {}, s = { fundo: 'estacao', hora: 'entardecer', clima: 'chuva', plano: 'aberto', elenco: ['gato'], emocao: 'triste' };
      d.className = 'lado'; d.innerHTML = quadro('Cenário em camadas') + `<div class="painel"><h3>Camadas, do fundo para a frente</h3>${chips('cam', N, Object.keys(N), true)}<h3>Hora do dia</h3>${chips('hora', NOMES.hora, s.hora)}<h3>Clima</h3>${chips('clima', NOMES.clima, s.clima)}<h3>Lugar</h3>${chips('fundo', { cidade: 'Cidade', rua: 'Rua', estacao: 'Estação', torre: 'Torre' }, s.fundo)}<p>A câmera está indo e voltando. Olhe a lua: ela quase não sai do lugar.</p></div>`;
      $$('.chips', d).forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v;
        if (g.dataset.g === 'cam') { off[v] = !off[v]; marcar(g, Object.keys(N).filter(k => !off[k])); } else { s[g.dataset.g] = v; if (g.dataset.g === 'clima') s.emocao = v === 'coracoes' || v === 'fogos' ? 'feliz' : v === 'nada' ? 'neutro' : 'triste'; marcar(g, v); } });
      let t = 0; animar($('canvas', d), (c, dt) => { t += calmo ? 0 : dt; Motor.cena(c, s, t, 4, { some: off, mov: TUDO, zoom: 1 + .22 * (1 - Math.cos(t * .7)) }); });
    },
    vida(d) {
      const N = { respira: 'Respirar', pisca: 'Piscar', rabo: 'Balançar o rabo', camera: 'Câmera se aproximar' }, on = {};
      d.className = 'lado'; d.innerHTML = quadro('Dois personagens com movimentos ligados ou desligados') + `<div class="painel"><h3>Ligue os movimentos</h3>${chips('v', N, [], true)}<button class="bt" id="todos">Ligar todos</button><p id="diz" aria-live="polite"></p></div>`;
      const falas = ['Congelado. Parece uma foto.', 'Já tem alguma coisa ali dentro.', 'Agora parece que eles estão pensando.', 'Quase. Falta só um.', 'Vivo. E nenhum movimento passou de alguns pixels.'];
      const up = () => { const l = Object.keys(N).filter(k => on[k]); marcar($('.chips', d), l); $('#diz').textContent = falas[l.length]; $('#todos').textContent = l.length === 4 ? 'Desligar todos' : 'Ligar todos'; };
      $('.chips', d).onclick = e => { const b = e.target.closest('button'); if (b) { on[b.dataset.v] = !on[b.dataset.v]; up(); } };
      $('#todos').onclick = () => { const v = Object.keys(N).some(k => !on[k]); for (const k in N) on[k] = v; up(); }; up();
      let t = 0; animar($('canvas', d), (c, dt) => { t += dt; Motor.cena(c, { fundo: 'rua', hora: 'entardecer', clima: 'nada', plano: 'medio', elenco: ['menina', 'gato'], emocao: 'neutro' }, t, 1, { mov: { ...on, camera: 0 }, zoom: on.camera ? 1 + .06 * (1 - Math.cos(t * .8)) : 1 }); });
    },
    legenda(d) {
      d.className = 'lado'; d.innerHTML = PLAYER('Legenda andando com a frase') + `<div class="painel"><label for="fr">Sua frase</label><textarea id="fr" rows="4" maxlength="400"></textarea><h3>Como ela é dividida</h3><ol class="grupos"></ol><p>O tempo aqui é estimado pelo tamanho das palavras. No vídeo de verdade, ele vem da sua voz.</p></div>`;
      const x = $('#fr'), s = { fundo: 'estacao', hora: 'entardecer', clima: 'nada', plano: 'medio', elenco: ['gato'], emocao: 'neutro' }; x.value = estado.frase;
      const lista = [s], up = () => { s.texto = x.value.trim() || 'Escreva a sua frase.'; $('.grupos').innerHTML = Motor.legendas(s.texto).grupos.map(g => `<li><span>${esc(g.palavras.map(p => p.w).join(' '))}</span><small>${seg(g.fim - g.ini)}</small></li>`).join(''); };
      up(); const p = tocador($('.filme', d), () => lista); x.oninput = () => { estado.frase = x.value; salvar(); up(); p.t = 0; };
    },
    exportar(d) {
      const N = { celular: 'No celular', computador: 'No computador', conversa: 'Só para treinar' }; let a = innerWidth < 760 ? 'celular' : 'computador';
      const up = () => { d.innerHTML = chips('onde', N, a) + `<ol class="passos">${CAMINHOS[a].map(p => `<li>${p}</li>`).join('')}</ol><p class="nota">Menus, planos e limites mudam com o tempo. Confira em <a href="https://code.claude.com/docs/en/claude-code-on-the-web" target="_blank" rel="noopener">code.claude.com</a> (em inglês).</p>`;
        $('.chips', d).onclick = e => { const b = e.target.closest('button'); if (b) { a = b.dataset.v; up(); $(`[data-v=${a}]`, d).focus(); } }; }; up();
    },
    correcoes(d) {
      d.innerHTML = `<div class="corr">${CORRECOES.map(([p, r], i) => `<button data-i="${i}"><b>${p}</b><span>${esc(r)}</span><i>Copiar</i></button>`).join('')}</div>`;
      $('.corr', d).onclick = e => { const b = e.target.closest('button'); if (b) copiar(CORRECOES[b.dataset.i][1], $('span', b)); };
    }
  };

  /* ---------- estúdio ---------- */
  function pedidoFinal() {
    const { titulo, cenas } = estado.filme, elenco = [...new Set(cenas.flatMap(s => s.elenco))]; let T = 0;
    const linhas = cenas.map((s, i) => { const d = Motor.duracao(s), ini = T; T += d;
      return `CENA ${i + 1} (${seg(ini)} a ${seg(T)})\nNarração: "${s.texto.trim() || '(sem fala)'}"\nImagem: ${DESCREVE.fundo[s.fundo]}, ${DESCREVE.hora[s.hora]}${DESCREVE.clima[s.clima] ? ', ' + DESCREVE.clima[s.clima] : ''}. ${s.elenco.length ? 'Em cena: ' + s.elenco.map(q => NOMES.elenco[q].toLowerCase()).join(' e ') + `, expressão: ${NOMES.emocao[s.emocao].toLowerCase()}.` : 'Sem personagens.'}\nCâmera: ${s.elenco.length ? DESCREVE.plano[s.plano] : 'enquadramento do cenário'}, aproximando devagar.`; });
    return `Quero criar um vídeo de animação narrado chamado "${titulo.trim() || 'Minha história'}", com cerca de ${Math.round(T)} segundos.\n\n${GUIA}\n\nPERSONAGENS (devem ser idênticos em todas as cenas)\n${elenco.length ? elenco.map(q => '- ' + DESCREVE.elenco[q]).join('\n') : '- Nenhum.'}\n\nROTEIRO\n\n${linhas.join('\n\n')}\n\nCOMO CONSTRUIR\n- Escreva uma função de desenho por personagem e uma por cenário, e reaproveite em todas as cenas.\n- O vídeo inteiro é uma função do tempo: desenha(t). Nada de sorteio que mude de um quadro para o outro.\n- Os tempos acima são estimativas. Se eu enviar a narração em áudio, use os tempos reais da voz.\n- Gere os quadros um a um e junte com ffmpeg em MP4 (H.264, yuv420p, 1080x1920, 30 fps).\n\nORDEM DE TRABALHO\n1. Salve o guia de estilo e os personagens em ESTILO.md.\n2. Mostre a ficha dos personagens e espere minha aprovação.\n3. Mostre uma imagem parada de cada cena, já com a legenda, e espere minha aprovação.\n4. Só então monte o vídeo.\n5. Antes de entregar, olhe um quadro a cada 3 segundos e corrija legenda cortada, personagem fora da tela e cena parada.`;
  }

  let sel = 0;
  function vEstudio() {
    const F = () => estado.filme;
    sel = Math.min(sel, F().cenas.length - 1);
    tela.innerHTML = `<section class="ceu estudio"><div class="caixa mesa"><div class="visor">${PLAYER('Prévia da sua história')}</div>
      <div class="edita"><label for="titulo" class="oculto">Título do vídeo</label><input id="titulo" maxlength="80" placeholder="Título do vídeo" autocomplete="off">
      <p class="resumo" id="resumo"></p><div class="cenas" id="cenas" role="group" aria-label="Cenas"></div><div id="form" class="form"></div></div></div></section>
      <section class="papel"><div class="caixa lado"><div><h2>Seu pedido está pronto</h2><p>Ele muda junto com as cenas. Copie, abra o Claude e cole. Se já gravou a narração, envie o áudio na mesma mensagem.</p><p>A prévia aqui é um rascunho. No Claude você pode pedir outros personagens, lugares e movimentos, no mesmo estilo.</p><h3>Começar de um modelo</h3><div class="acoes" id="mods">${MODELOS.map((m, i) => `<button class="bt claro" data-i="${i}">${m.nome}</button>`).join('')}<button class="bt claro" data-i="-1">Em branco</button></div></div><div id="final"></div></div></section>`;
    $('#titulo').value = F().titulo;
    const p = tocador($('.visor'), () => F().cenas, i => { const m = $$('#cenas .mini'); m.forEach((x, k) => x.classList.toggle('no-ar', k === i)); });
    const mudou = () => { estado.exemplo = false; salvar(); resumo(); };
    const inicio = i => Motor.total(F().cenas.slice(0, i)) + .05;
    const resumo = () => { const T = Motor.total(F().cenas), n = F().cenas.length; $('#resumo').textContent = `${n} ${n === 1 ? 'cena' : 'cenas'}, cerca de ${Math.round(T)} segundos${estado.exemplo ? '. História de exemplo, pode mudar tudo.' : T > 95 ? '. Está longo: tente ficar abaixo de 90.' : ''}`; $('#final').innerHTML = caixaPedido(pedidoFinal(), 'Pedido completo'); };
    const mini = i => { const b = $$('#cenas .mini')[i]; if (!b) return; const c = $('canvas', b).getContext('2d'); c.setTransform(108 / Motor.W, 0, 0, 108 / Motor.W, 0, 0); Motor.cena(c, F().cenas[i], .4, 4); };
    const tiras = () => { $('#cenas').innerHTML = F().cenas.map((s, i) => `<button class="mini" aria-pressed="${i === sel}" aria-label="Cena ${i + 1}: ${esc(s.texto || 'sem fala')}"><canvas width="108" height="192"></canvas><span>${i + 1}</span></button>`).join('') + '<button class="mais" id="mais"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Cena</button>';
      F().cenas.forEach((_, i) => mini(i)); $$('#cenas .mini').forEach((b, i) => b.onclick = () => ir(i));
      $('#mais').onclick = () => { if (F().cenas.length >= 40) return avisar('O limite é de 40 cenas.'); const n = copia(F().cenas[sel]); n.texto = ''; F().cenas.splice(sel + 1, 0, n); sel++; refaz(); $('#fala').focus(); }; };
    const ir = i => { sel = i; p.t = inicio(i); $$('#cenas .mini').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); form(); };
    const refaz = () => { mudou(); tiras(); ir(sel); const b = $$('#cenas .mini')[sel], c = $('#cenas'); c.scrollLeft = b.offsetLeft - c.clientWidth / 2 + 32; };
    const trocar = (novo, msg) => { const velho = copia(estado), vs = sel; estado.filme = novo; sel = Math.min(sel, novo.cenas.length - 1); $('#titulo').value = novo.titulo; refaz(); avisar(msg, 'Desfazer', () => { estado.filme = velho.filme; sel = vs; if (!$('#cenas')) return salvar(); $('#titulo').value = velho.filme.titulo; refaz(); }); };
    const form = () => {
      const s = F().cenas[sel], G = [['elenco', 'Quem aparece (até 3)'], ['emocao', 'Expressão'], ['plano', 'Câmera'], ['fundo', 'Lugar'], ['hora', 'Hora do dia'], ['clima', 'Clima']];
      $('#form').innerHTML = `<label for="fala">O que o narrador diz na cena ${sel + 1}</label><textarea id="fala" rows="2" maxlength="220" placeholder="Uma frase curta, jeito de falar."></textarea><p class="dica" id="dica"></p>${G.map(([k, n]) => `<div class="campo"><h3>${n}</h3>${chips(k, NOMES[k], s[k], k === 'elenco')}</div>`).join('')}
        <div class="acoes"><button class="bt claro" id="esq" ${sel ? '' : 'disabled'}>Mover antes</button><button class="bt claro" id="dir" ${sel < F().cenas.length - 1 ? '' : 'disabled'}>Mover depois</button><button class="bt claro" id="dup">Duplicar</button><button class="bt claro" id="del" ${F().cenas.length > 1 ? '' : 'disabled'}>Excluir</button></div>`;
      const x = $('#fala'); x.value = s.texto; const dica = () => { const n = s.texto.trim().split(/\s+/).filter(Boolean).length; $('#dica').textContent = !n ? 'Sem fala, a cena vira um silêncio curto.' : n > 12 ? `${n} palavras, ${seg(Motor.duracao(s))}. Tente dividir em duas cenas.` : `${n} ${n === 1 ? 'palavra' : 'palavras'}, ${seg(Motor.duracao(s))}`; }; dica();
      x.oninput = () => { s.texto = x.value; mudou(); dica(); p.t = inicio(sel); };
      $$('.chips', $('#form')).forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = g.dataset.g, v = b.dataset.v;
        if (k === 'elenco') { if (s.elenco.includes(v)) s.elenco = s.elenco.filter(q => q !== v); else if (s.elenco.length < 3) s.elenco.push(v); else return avisar('Cabem 3 por cena. Tire um antes.'); } else s[k] = v;
        marcar(g, s[k]); mudou(); mini(sel); p.t = inicio(sel); });
      const mover = d => { const c = F().cenas; [c[sel], c[sel + d]] = [c[sel + d], c[sel]]; sel += d; refaz(); };
      $('#esq').onclick = () => mover(-1); $('#dir').onclick = () => mover(1);
      $('#dup').onclick = () => { if (F().cenas.length >= 40) return avisar('O limite é de 40 cenas.'); F().cenas.splice(sel + 1, 0, copia(s)); sel++; refaz(); };
      $('#del').onclick = () => { const n = copia(F()); n.cenas.splice(sel, 1); trocar(n, 'Cena excluída.'); };
    };
    $('#titulo').oninput = e => { F().titulo = e.target.value; mudou(); };
    $('#mods').onclick = e => { const b = e.target.closest('button'); if (!b) return; const m = MODELOS[b.dataset.i]; sel = 0;
      trocar(m ? { titulo: m.titulo, cenas: copia(m.cenas) } : { titulo: '', cenas: [{ ...copia(HISTORIA.cenas[0]), texto: '' }] }, m ? 'Modelo aberto.' : 'História em branco aberta.'); scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' }); };
    tiras(); form(); resumo();
  }

  /* ---------- pedidos ---------- */
  function vPedidos() {
    const L = [['Guia de estilo', GUIA, 'Mande este primeiro, em todo projeto novo.'], ...AULAS.filter(a => a.pedido).map((a, i) => [['Primeiro teste', 'Roteiro', 'Cenário em camadas', 'Dar vida', 'Voz e legenda', 'Montar o vídeo', 'Lista de correções'][i], a.pedido, `Explicado na aula ${AULAS.indexOf(a) + 1}.`, a.id]),
      ['Começar o próximo vídeo', 'Leia o arquivo ESTILO.md deste projeto e me diga em 5 linhas o que você entendeu do estilo e dos personagens.\n\nVamos fazer um vídeo novo com o mesmo estilo, reaproveitando as funções de personagem e cenário que já existem.\n\nTema novo: [escreva aqui]\n\nAntes de desenhar, me proponha 3 ideias de história em uma frase cada e diga quais personagens e cenários dá para reaproveitar.', 'Para o segundo vídeo em diante.']];
    tela.innerHTML = `<section class="ceu baixo"><div class="caixa"><h1>Pedidos prontos para copiar</h1><p>Troque o que estiver entre [colchetes], copie e cole no Claude. O pedido da sua história, com todas as cenas, fica no <a href="#estudio">Estúdio</a>.</p></div></section><section class="papel"><div class="caixa pilha">${L.map(([n, t, q, id], i) => `<details ${i ? '' : 'open'}><summary><span><b>${n}</b><small>${q}</small></span></summary>${caixaPedido(t, 'Texto do pedido')}${id ? `<a class="liga" href="#${id}">Ver a aula</a>` : ''}</details>`).join('')}</div></section>`;
  }

  /* ---------- navegação ---------- */
  let primeira = true;
  function rota() {
    const h = location.hash.slice(1) || 'aulas', a = AULAS.find(x => x.id === h);
    vivas.forEach(v => vista.unobserve(v.el)); vivas = [];
    const aba = a ? 'aulas' : ['estudio', 'pedidos'].includes(h) ? h : 'aulas';
    $$('nav a').forEach(x => x.dataset.aba === aba ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
    a ? vAula(a) : { aulas: vAulas, estudio: vEstudio, pedidos: vPedidos }[aba](); scrollTo(0, 0); if (!primeira) tela.focus({ preventScroll: true }); primeira = false;
  }
  addEventListener('hashchange', rota);
  { const c = $('#logo').getContext('2d'); c.fillStyle = '#f08a78'; c.fillRect(0, 0, 96, 96); c.scale(.34, .34); c.translate(-129, -395); Motor.cena(c, { fundo: 'cidade', hora: 'entardecer', clima: 'nada', plano: 'aberto', elenco: ['gato'], emocao: 'feliz' }, .5); }
  rota();
}
