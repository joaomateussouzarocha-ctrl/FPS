/* Todo o texto do curso fica aqui. Para mudar uma aula, edite só este arquivo. */
const GUIA = `GUIA DE ESTILO (vale para o projeto inteiro)
- Formato: vertical 1080x1920, 30 quadros por segundo.
- Desenho: cartoon 2D plano, feito 100% com código (canvas ou SVG). Formas grandes e simples, cabeça grande e corpo pequeno.
- Contorno: grosso, em ameixa escuro #3a1f2d, com pontas arredondadas. Nunca preto puro.
- Sombra: um único plano mais escuro no lado direito de cada forma. Sombra oval no chão embaixo de cada personagem.
- Céu do entardecer: degradê #3b2f86 > #7d4f9f > #f08a78. Noite: #191a52 > #2c2b82 > #54479c. Lua creme #fde7a3 bem grande.
- Casas ao fundo: silhueta azul-marinho #23265f com janelas amarelas acesas.
- Cores de apoio: creme #fdf0d2, vermelho-tomate #dc4155, laranja #ef9335, amarelo #ffd23f.
- Legenda: no terço de baixo, 2 a 4 palavras por vez, letra branca bem grossa (Poppins 800) com contorno escuro. A palavra que está sendo falada fica amarela #ffd23f.
- Movimento: ninguém fica congelado. Todo personagem respira, pisca a cada 3 segundos e balança a cabeça de leve. A câmera sempre se aproxima devagar.`;

const HISTORIA = {
  titulo: 'O gato que visitava', cenas: [
    { texto: 'Toda noite, o Bigode sumia.', fundo: 'cidade', hora: 'noite', clima: 'nada', plano: 'aberto', elenco: ['gato'], emocao: 'neutro' },
    { texto: 'Chovia. E ele ia mesmo assim.', fundo: 'rua', hora: 'noite', clima: 'chuva', plano: 'medio', elenco: ['gato'], emocao: 'triste' },
    { texto: 'Um dia, eu fui atrás.', fundo: 'rua', hora: 'noite', clima: 'nada', plano: 'aberto', elenco: ['menino'], emocao: 'surpreso' },
    { texto: 'Ele ia pra casa da Dona Rosa.', fundo: 'rua', hora: 'entardecer', clima: 'nada', plano: 'medio', elenco: ['vo', 'gato'], emocao: 'neutro' },
    { texto: 'Fazia um ano que ela morava sozinha.', fundo: 'sala', hora: 'noite', clima: 'nada', plano: 'close', elenco: ['vo'], emocao: 'triste' },
    { texto: 'Com ele ali, ela sorria.', fundo: 'sala', hora: 'noite', clima: 'coracoes', plano: 'medio', elenco: ['vo', 'gato'], emocao: 'feliz' },
    { texto: 'E você? Quem tá esperando a sua visita?', fundo: 'cidade', hora: 'entardecer', clima: 'nada', plano: 'close', elenco: ['gato'], emocao: 'neutro' }
  ]
};
const MODELOS = [
  { nome: 'História que emociona', ...HISTORIA },
  { nome: 'Confusão engraçada', titulo: 'O gato que parou o relógio', cenas: [
    { texto: 'Ninguém na cidade sabia que horas eram.', fundo: 'torre', hora: 'dia', clima: 'nada', plano: 'aberto', elenco: ['menina', 'velhinho'], emocao: 'surpreso' },
    { texto: 'O padeiro abriu à meia-noite.', fundo: 'rua', hora: 'noite', clima: 'nada', plano: 'medio', elenco: ['velhinho'], emocao: 'dormindo' },
    { texto: 'A escola começou no jantar.', fundo: 'sala', hora: 'noite', clima: 'nada', plano: 'medio', elenco: ['menino', 'menina'], emocao: 'bravo' },
    { texto: 'E a culpa… era dele.', fundo: 'torre', hora: 'noite', clima: 'nada', plano: 'close', elenco: ['gato'], emocao: 'neutro' },
    { texto: 'Pediram pra ele consertar.', fundo: 'torre', hora: 'dia', clima: 'nada', plano: 'aberto', elenco: ['gato', 'menina', 'velhinho'], emocao: 'triste' },
    { texto: 'Ele dormiu.', fundo: 'torre', hora: 'dia', clima: 'nada', plano: 'close', elenco: ['gato'], emocao: 'dormindo' }] },
  { nome: 'Data especial', titulo: 'O último minuto', cenas: [
    { texto: 'Faltava um minuto pro ano acabar.', fundo: 'torre', hora: 'noite', clima: 'nada', plano: 'aberto', elenco: ['menino'], emocao: 'neutro' },
    { texto: 'E eu ainda não tinha pedido desculpa.', fundo: 'cidade', hora: 'noite', clima: 'nada', plano: 'close', elenco: ['menino'], emocao: 'triste' },
    { texto: 'Corri pra casa do meu avô.', fundo: 'rua', hora: 'noite', clima: 'neve', plano: 'medio', elenco: ['menino', 'gato'], emocao: 'surpreso' },
    { texto: 'Ele já tava na porta.', fundo: 'rua', hora: 'noite', clima: 'nada', plano: 'medio', elenco: ['velhinho'], emocao: 'feliz' },
    { texto: 'Meia-noite. Deu tempo.', fundo: 'cidade', hora: 'noite', clima: 'fogos', plano: 'aberto', elenco: ['menino', 'velhinho'], emocao: 'feliz' }] }
];

const NOMES = {
  plano: { aberto: 'Aberto', medio: 'Médio', close: 'Close' },
  fundo: { cidade: 'Cidade', rua: 'Rua', estacao: 'Estação', torre: 'Torre', sala: 'Sala' },
  hora: { dia: 'Dia', entardecer: 'Entardecer', noite: 'Noite' },
  clima: { nada: 'Nada', chuva: 'Chuva', neve: 'Neve', coracoes: 'Corações', fogos: 'Fogos' },
  elenco: { gato: 'Bigode', menino: 'Menino', menina: 'Menina', vo: 'Vó', velhinho: 'Velhinho' },
  emocao: { neutro: 'Calmo', feliz: 'Feliz', triste: 'Triste', surpreso: 'Surpreso', bravo: 'Bravo', dormindo: 'Dormindo' }
};
/* Como cada opção é descrita no pedido para o Claude */
const DESCREVE = {
  plano: { aberto: 'plano aberto, personagem de corpo inteiro e bastante cenário', medio: 'plano médio, mais perto dos personagens', close: 'close no rosto do primeiro personagem' },
  fundo: { cidade: 'mirante com silhueta da cidade ao fundo', rua: 'rua de casinhas coloridas com calçamento', estacao: 'plataforma de estação de trem com banco, placa, relógio e toldo listrado', torre: 'praça com uma torre de relógio', sala: 'sala aconchegante com janela, quadro do gato na parede e tapete' },
  hora: { dia: 'de dia, céu azul claro', entardecer: 'ao entardecer', noite: 'à noite' },
  clima: { nada: '', chuva: 'chovendo', neve: 'nevando', coracoes: 'corações subindo', fogos: 'fogos de artifício no céu' },
  elenco: {
    gato: 'BIGODE: gato laranja #ef9335 com listras #c96a1a, olhos verdes enormes com dois brilhos, focinho e peito creme, rabo que balança.',
    menino: 'MENINO: uns 8 anos, pele marrom, cabelo cacheado escuro, camiseta amarela com uma estrela laranja, calça azul.',
    menina: 'MENINA: uns 7 anos, pele marrom, dois coques no cabelo, casaco amarelo com botões creme, calça azul.',
    vo: 'VÓ: cabelo cinza preso em coque, óculos redondos, blusa roxa abotoada, saia verde, chinelo vermelho.',
    velhinho: 'VELHINHO: boina marrom, cabelo e bigode brancos, óculos dourados, casaco azul, cachecol mostarda.' }
};

const AULAS = [
  { id: 'aula-1', min: 4, titulo: 'O Claude não filma, ele desenha com código',
    abre: 'Esse é o segredo do estilo. Você não pede “um vídeo de um gato”. Você pede um <b>programa que desenha o gato</b> em qualquer instante. Trinta desenhos por segundo, um atrás do outro, viram animação.',
    demo: 'tempo', demoTitulo: 'Arraste o tempo e veja o desenho mudar',
    pontos: ['<b>O personagem nunca muda de cara.</b> É sempre o mesmo código, então o gato da primeira cena é igual ao da última.', '<b>Dá para consertar só um pedaço.</b> “Aumenta o olho” muda o olho e deixa todo o resto como estava.', '<b>O tempo manda em tudo.</b> Peça sempre: “a cena é uma função do tempo t”. Isso deixa a voz, a legenda e o desenho juntos.'],
    pedido: 'Quero testar uma animação feita só com código.\n\nCrie uma página HTML com um canvas vertical (1080x1920) que mostra um gato laranja cartoon sentado, de frente, com contorno grosso ameixa escuro #3a1f2d, olhos verdes enormes e peito creme.\n\nRegra importante: o desenho inteiro deve ser uma função do tempo, desenha(t), com t em segundos. O gato respira, pisca a cada 3 segundos e balança o rabo.\n\nColoque um botão de tocar/pausar e uma barra para arrastar o tempo.',
    tarefa: 'Cole o pedido no Claude e veja o seu primeiro gato piscar.' },
  { id: 'aula-2', min: 7, titulo: 'Escreva a história antes de desenhar',
    abre: 'Animação bonita sem história ninguém termina de ver. Este é o vídeo do gato da estação, de 1 minuto, aberto em seis batidas. Repare que cada batida muda <b>uma coisa só</b>.',
    demo: 'anatomia', demoTitulo: 'Anatomia de uma história de 1 minuto',
    pontos: ['<b>Escreva como se fala.</b> “Que você tava aí” funciona. “Que você estava naquele local” trava a narração.', '<b>Uma frase, uma imagem.</b> Se a frase precisa de dois desenhos, corte em duas.', '<b>Guarde um segredo.</b> No começo o gato espera o dono. No fim, era o dono que esperava também.', '<b>Troque de plano a cada 3 segundos, mais ou menos.</b> É o ritmo médio dos três vídeos do curso.'],
    pedido: 'Você é roteirista de vídeos curtos narrados em português do Brasil.\n\nTema: [escreva aqui. Exemplo: um cachorro que guarda o lugar do dono na fila]\nEmoção no final: [saudade, riso, alívio...]\n\nEscreva 3 versões de uma história de 60 segundos, com 100 a 130 palavras cada:\n1. Gancho nos 3 primeiros segundos: uma situação estranha ou uma rotina com hora marcada.\n2. Uma promessa ou regra simples.\n3. O problema.\n4. Alguém ou algo novo chega.\n5. A virada: um detalhe do começo ganha outro sentido.\n6. Final curto, com imagem forte ou uma pergunta para quem assiste.\n\nFrases de até 8 palavras, jeito de falar, sem palavra difícil. Depois diga qual das três você escolheria e por quê.',
    tarefa: 'Escolha uma das três versões e leia em voz alta. Mude toda frase em que você tropeçar.' },
  { id: 'aula-3', min: 6, titulo: 'Crie a ficha do personagem',
    abre: 'O Claude desenha melhor quando recebe uma <b>ficha</b>: cor exata, formato, roupa e a lista de emoções. Guarde a ficha e cole em toda conversa nova. É ela que mantém o seu personagem sempre o mesmo.',
    demo: 'ficha', demoTitulo: 'Monte a sua ficha',
    pontos: ['<b>Comece por uma forma.</b> Cabeça oval, corpo em sino. Se dá para reconhecer só pela sombra, está bom.', '<b>Olho grande, boca pequena.</b> Quase toda a emoção sai da pálpebra e da sobrancelha.', '<b>Um detalhe só dele.</b> Bigode comprido, boina, estrela na camiseta.'],
    pedido: null,
    tarefa: 'Peça a folha com todas as emoções lado a lado. Só siga em frente quando gostar de todas.' },
  { id: 'aula-4', min: 5, titulo: 'Monte o cenário em camadas',
    abre: 'O fundo parece rico, mas é papel recortado: céu, lua, casas, chão, personagem e clima, um na frente do outro. Quando a câmera anda, o que está longe se mexe menos. Isso dá <b>profundidade</b>.',
    demo: 'camadas', demoTitulo: 'Tire e ponha as camadas',
    pontos: ['<b>A luz conta a emoção.</b> Entardecer é saudade, noite é segredo, dia claro é alegria.', '<b>Fundo escuro, personagem claro.</b> As casas são azul-marinho para o gato laranja saltar.', '<b>Reaproveite o cenário.</b> A mesma estação com chuva, neve e noite mostra o tempo passando.'],
    pedido: 'Usando o mesmo guia de estilo, crie o cenário [estação de trem] em camadas separadas, do fundo para a frente:\n1. céu em degradê, com estrelas que cintilam\n2. lua creme bem grande\n3. casas ao longe, mais claras\n4. silhueta das casas próximas com janelas acesas\n5. plataforma, banco, placa e relógio\n6. personagem\n7. clima na frente de tudo (chuva, neve ou nada)\n\nQuando a câmera se aproximar, as camadas de trás devem se mover menos que as da frente.\nDeixe trocar hora do dia e clima por parâmetro: cenario({hora:"noite", clima:"chuva"}).\nMostre 4 imagens paradas: entardecer, noite, chuva e neve.',
    tarefa: 'Peça o mesmo cenário em dois climas e compare o que cada um faz você sentir.' },
  { id: 'aula-5', min: 5, titulo: 'Dê vida com quatro movimentos',
    abre: 'Um desenho parado parece erro. Você não precisa de movimento complicado: precisa de <b>quatro movimentos pequenos que nunca param</b>. Ligue um de cada vez e sinta a diferença.',
    demo: 'vida', demoTitulo: 'Do congelado ao vivo',
    pontos: ['<b>Pequeno é melhor.</b> Respirar é mudar cerca de 1% do tamanho. Mais que isso vira gelatina.', '<b>Nada começa ou para de repente.</b> Peça “aceleração suave no começo e no fim”.', '<b>Desencontre os tempos.</b> Dois personagens piscando juntos parecem robôs.', '<b>Movimento grande só na hora importante.</b> O salto, o abraço, a corrida.'],
    pedido: 'Os personagens estão com cara de congelados. Adicione vida sem mudar o desenho:\n- respiração: corpo estica e encolhe 1,4%, num ciclo de uns 2,6 segundos\n- piscar: olhos fecham por 0,15 segundo a cada 3,3 segundos, em momentos diferentes para cada personagem\n- cabeça inclina 1 a 2 graus, bem devagar\n- rabo e braços balançam de leve\n- câmera se aproxima 8% durante cada plano, com aceleração suave\n\nNas emoções fortes, faça uma pequena antecipação antes do movimento (abaixa antes de pular) e um assentamento depois.\nTudo continua sendo função do tempo t.',
    tarefa: 'Assista à sua cena sem som. Se em algum momento nada se mexe, peça para corrigir ali.' },
  { id: 'aula-6', min: 6, titulo: 'Faça a voz e a legenda andarem juntas',
    abre: 'A <b>voz vem antes</b> da animação final, porque é ela que decide quanto dura cada cena. A legenda mostra poucas palavras e pinta de amarelo a que está sendo falada. Escreva abaixo e veja.',
    demo: 'legenda', demoTitulo: 'Teste a sua frase na tela',
    pontos: ['<b>Grave no celular.</b> Quarto fechado, celular a um palmo da boca, fala calma. Uma voz de IA também serve, se você tiver direito de usar.', '<b>Mande o áudio junto com o pedido.</b> Peça para marcar o início e o fim de cada palavra.', '<b>Deixe silêncios.</b> Um respiro antes da virada vale mais que qualquer efeito.', '<b>Música bem abaixo da voz.</b> E só música que você pode usar.'],
    pedido: 'Estou enviando a narração em áudio (narracao.mp3) e o roteiro em texto.\n\n1. Descubra o tempo de início e fim de cada palavra. Use o roteiro para corrigir palavras entendidas errado.\n2. Salve numa lista: palavra, início, fim.\n3. Ajuste a duração de cada cena para trocar de plano no começo da frase certa.\n4. Faça a legenda em grupos de 2 a 4 palavras, quebrando sempre em vírgula e ponto. Branca, Poppins 800, contorno escuro, no terço de baixo. A palavra falada fica amarela #ffd23f.\n5. A legenda não pode cobrir o rosto de ninguém.\n\nMe mostre a lista de cenas com os tempos antes de montar o vídeo.',
    tarefa: 'Grave a sua história uma vez inteira, sem parar para corrigir. A segunda gravação quase sempre é a boa.' },
  { id: 'aula-7', min: 6, titulo: 'Monte tudo e receba o vídeo pronto',
    abre: 'Agora o Claude junta as cenas, a voz e a legenda e entrega um arquivo <b>MP4</b>. Escolha onde você está para ver o caminho.',
    demo: 'exportar', demoTitulo: 'Onde você vai fazer?',
    pontos: ['<b>Primeiro as imagens paradas, depois o vídeo.</b> Montar demora. Aprovar imagens leva segundos.', '<b>Confira o tamanho.</b> 1080x1920 e 30 quadros por segundo servem para Reels, TikTok e Shorts.', '<b>Se o Claude disser que não conseguiu gerar o MP4,</b> peça a página HTML com a animação e grave a tela do aparelho.'],
    pedido: 'As cenas estão aprovadas. Monte o vídeo final:\n- desenhe cada quadro chamando desenha(t), com t = quadro / 30, sem gravar a tela em tempo real\n- junte tudo com ffmpeg em MP4 (H.264, yuv420p), 1080x1920, 30 fps\n- coloque a narração com volume confortável e a música, se houver, bem baixa atrás da voz\n- antes de entregar, extraia 1 quadro a cada 3 segundos, olhe um por um e corrija: legenda cortada, personagem fora da tela, objeto atravessando outro, cena parada\n- confira se o som e a imagem terminam juntos\n\nMe entregue o arquivo MP4 e diga o que você corrigiu.',
    tarefa: 'Mande o MP4 para o seu celular e assista em tela cheia, com som.' },
  { id: 'aula-8', min: 5, titulo: 'Assista, anote e corrija',
    abre: 'A primeira versão nunca é a final. A diferença está em <b>como você pede a correção</b>: diga o segundo, o que viu e o que queria ver. Toque num problema para copiar a frase certa.',
    demo: 'correcoes', demoTitulo: 'O que está te incomodando?',
    pontos: ['<b>Junte as correções.</b> Assista inteiro, anote tudo e mande uma lista só.', '<b>Diga o que não pode mudar.</b> “Mantenha o resto igual” evita surpresa.', '<b>Mostre para alguém sem explicar.</b> Se a pessoa não entendeu, o problema é da história.'],
    pedido: 'Assisti ao vídeo. Corrija só o que está na lista e mantenha todo o resto igual:\n\n- 0:03: [o que vi] > [o que quero ver]\n- 0:12: [o que vi] > [o que quero ver]\n- 0:40: [o que vi] > [o que quero ver]\n\nAntes de montar de novo, me mostre uma imagem parada de cada ponto corrigido.\nDepois, atualize o arquivo ESTILO.md do projeto com o que aprendemos, para o próximo vídeo já nascer certo.',
    tarefa: 'Publique. O seu segundo vídeo vai sair mais rápido, porque o personagem e os cenários já existem.' }
];

const ANATOMIA = [
  ['Gancho', '“Todo dia, às seis da tarde, esse gato sentava na estação…”', 'Rotina com hora marcada. Quem vê já pergunta: por quê?'],
  ['Promessa', '“Me espera aqui. Eu volto.”', 'Uma frase simples que o final vai cobrar.'],
  ['Ferida', '“E não voltou.” Veio a chuva, veio o frio.', 'O cenário muda, o gato não. O tempo passa sem explicação.'],
  ['Chegada', '“E desceu só uma menina, com uma carta na mão.”', 'Alguém novo quebra a rotina.'],
  ['Virada', '“Meu amigo, fiquei velho demais pra viagem.”', 'O abandono vira saudade. Tudo muda de sentido.'],
  ['Final', '“Tinha um velhinho esperando. Todo dia… às seis da tarde.”', 'A primeira frase volta, agora do outro lado. O abraço é sem fala.']
];
const CORRECOES = [
  ['O personagem muda de cara', 'O rosto do personagem está diferente entre as cenas. Use uma única função para desenhar esse personagem em todas elas, com as medidas e cores da ficha, e mude só emoção, posição e tamanho.'],
  ['Está parado demais', 'Entre [0:10] e [0:14] nada se mexe. Mantenha respiração, piscada e aproximação lenta da câmera durante todo o plano.'],
  ['O movimento está robótico', 'Os movimentos começam e param de repente. Use aceleração suave no começo e no fim, uma pequena antecipação antes e um leve balanço depois.'],
  ['A legenda está atrasada', 'A legenda está fora do tempo da voz. Refaça a marcação de início e fim de cada palavra a partir do áudio e confira em três pontos: começo, meio e fim.'],
  ['A legenda cobre o desenho', 'A legenda está em cima do rosto em [0:08]. Suba o enquadramento dos personagens nessa cena e mantenha a legenda no terço de baixo.'],
  ['Não dá para entender a emoção', 'Em [0:20] a emoção não fica clara. Exagere a pálpebra, a sobrancelha e a boca, aproxime a câmera e deixe meio segundo de silêncio depois da frase.'],
  ['A imagem está vazia', 'O cenário de [0:05] está vazio. Adicione uma camada ao fundo, um objeto na frente cortado pela borda e um detalhe que se mexe, sem tirar a atenção do personagem.'],
  ['O final não emociona', 'O final está rápido demais. Corte a última explicação, repita uma imagem do começo com um detalhe diferente e segure o último plano por 2 segundos sem fala.']
];
const CAMINHOS = {
  celular: ['Abra o aplicativo do Claude e entre na aba <b>Código</b> (Code), que é o Claude Code na nuvem. Pode exigir plano pago. Ele trabalha num computador da Anthropic, por isso o celular aguenta.', 'Se ele pedir um repositório, crie um vazio e privado no GitHub. É a pasta onde o projeto fica salvo.', 'Envie a narração gravada no celular e cole o pedido feito no Estúdio.', 'Aprove as imagens paradas de cada cena e peça o vídeo.', 'Baixe o MP4 e publique direto do aparelho.'],
  computador: ['Instale o Claude Code, no aplicativo para computador ou no terminal.', 'Crie uma pasta para o vídeo e coloque nela a <code>narracao.mp3</code>.', 'Abra o Claude Code nessa pasta e cole o pedido feito no Estúdio.', 'Peça para ele conferir se o <code>ffmpeg</code> está instalado. É ele que junta as imagens e o som.', 'Aprove as imagens paradas, peça o vídeo e abra o MP4 na própria pasta.'],
  conversa: ['Abra uma conversa normal no Claude, no celular ou no navegador.', 'Cole o pedido da aula 1, 3 ou 4 e peça o resultado como página (artifact).', 'Assista à animação ali mesmo e peça as correções.', 'É o melhor jeito de treinar personagem e cenário. Para o MP4 com voz, use um dos outros dois caminhos.']
};
