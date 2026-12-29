# Hana no Mar

Aventura pixel art retrô de barco e ilhas, estrelada pela husky siberiana **Hana**.

Navegue pelo arquipélago, atraque em enseadas, cave tesouros, converse com a turma do cais e reúna os **4 Fragmentos da Bússola Estelar** para abrir o caminho até a **Ilha da Aurora**.

## Como jogar

Abra o `index.html` em um navegador, ou sirva a pasta:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

Na tela inicial, escolha **Novo Jogo** ou **Continuar**. O progresso fica salvo automaticamente no navegador.

## Controles (PC)

| Tecla | Ação |
| --- | --- |
| WASD ou setas | Virar o veleiro / andar na ilha |
| Shift | Impulso de vela / corrida |
| E ou Espaço | Atracar, embarcar, cavar, falar, pegar |
| F | Latir (a Hana fareja pistas) |
| M ou Tab | Carta náutica |
| Esc | Pausa e controles |
| V | Ligar ou desligar o som |

O mouse também funciona nos botões da interface e da loja.

No celular, o direcional na esquerda move o barco e a Hana. À direita ficam **Interagir**, **Turbo** e **Latir**. **Mapa**, **Som** e **Pausa** ficam no topo.

## O arquipélago

- **Porto Patinha** — cais natal, Pelicano Pipo e a loja de melhorias
- **Ilha dos Corais** — recifes rosados e o Caranguejo Caco
- **Ilha do Farol Antigo** — o Faroleiro Lume e a torre teimosa
- **Enseada dos Naufrágios** — cascos partidos e a Gaivota Gilda
- **Ilha da Aurora** — neve, pinheiros e a Raposa da Neve (exige os 4 fragmentos)

## Melhorias

Na loja do Porto Patinha, troque conchas por:

- **Velas Reforçadas** — veleja mais rápido
- **Casco de Carvalho** — resiste melhor aos recifes
- **Lanterna do Farol** — clareia a névoa da Aurora
- **Faro Aguçado** — destaca tesouros enterrados

## Técnica

Jogo em HTML5 Canvas, com sprites e tiles desenhados em código, áudio chiptune via Web Audio API e loop em `requestAnimationFrame`. Não usa imagens externas.
