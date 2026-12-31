# Maré Zero

FPS tático 4x4 contra bots, original, que roda no navegador. Abra `index.html` (não precisa instalar nada).

- Primeiro a 7 rodadas, com troca de lado depois da 6ª. O ataque planta o Sifão em A ou B; a defesa impede ou desarma.
- 4 agentes, 7 armas e um canivete borboleta, economia por rodada, 3 dificuldades de bot.
- Teclado e mouse ou toque. Os controles estão em Ajustes.

| Arquivo | O que tem |
|---|---|
| `js/data.js` | Regras, armas, agentes e dificuldade: mexa aqui para balancear |
| `js/world.js` | Mapa, colisão, caminhos e cenário |
| `js/game.js` | Rodadas, combate, habilidades e bots |
| `js/models.js` | Modelos 3D dos agentes |
| `js/guns.js` | Armas: texturas, formas, mãos e animações |
| `js/fx.js` | Efeitos visuais das habilidades |
| `js/main.js` | Câmera, controles e interface |
| `js/audio.js` | Sons sintetizados |

Usa [three.js](https://threejs.org) 0.159 (MIT), incluído em `lib/`.
