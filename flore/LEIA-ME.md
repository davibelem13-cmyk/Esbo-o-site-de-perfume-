# Florê: agendamento para salão feminino

Site estático (sem build) + Supabase. Mesmas funções da Barber Shop Belém, com agenda separada (tabelas `flo_`).

- `site/`: o que vai para o Vercel. `index.html`/`app.js` é o site da cliente, `painel.html`/`painel.js` é a área da equipe.
- `site/config.js`: WhatsApp, equipe, serviços, preços, duração, horários e cores de esmalte.
- `supabase/flore.sql`: cópia completa do banco (já aplicado).
- `fonte/`: imagens originais e o recorte (`recorta.py`).

## Para virar um salão de verdade
1. Nomes, serviços, duração e horários existem em dois lugares: `site/config.js` e o banco (`flo_profissionais`, `flo_servicos`, `flo_prof_servicos`, `flo_expediente`). Mude nos dois.
2. Troque o WhatsApp em `config.js` e a senha provisória do painel.
3. Tire `<meta name="robots" content="noindex">` do `index.html`.
4. Ao trocar uma imagem, mude o nome do arquivo: `/assets` fica guardado 1 ano no aparelho da cliente.

Hoje são exemplos: nome, equipe, fotos (geradas por IA), serviços, preços, horários e WhatsApp.

## Testar sem mexer no banco
`/?demo` e `/painel?demo` guardam tudo só no navegador.

## Fotos
`fonte/recorta2.py` recorta as fotos em uso (`campanha.png` e `servicos-2.png`); `fonte/unhas.py` separa o esmalte da mão. As pastas e fotos sem `-2` em `site/assets/servicos` e `maos-1` são da versão anterior e não aparecem mais no site.

## Interação e imersão (23/12/2026)

- `site/imersao.js`: entrada pela flor ao rolar, pétalas que reagem ao dedo ou ao mouse (abertura e noivas) e cartões da equipe que inclinam. É só cenário: sem ele o agendamento continua funcionando.
- `site/app.js`, bloco do esmalte: pinta todas as unhas ou uma por uma. As cores escolhidas vão na mensagem do WhatsApp.
- `fonte/recorte-campanha.py`: tira o fundo da foto da abertura (`campanha/pc-2.webp` e `cel-2.webp`). Usar só sobre a cor pitaya.
- Em telas com menos de 620 px de altura, a abertura rola normalmente, sem a entrada na flor.

## Carrossel da equipe (23 e 24/12/2026)

- Dois modelos, escolhidos em `config.js` (`carrossel`): `baralho` (cartas empilhadas no celular, leque no computador; o atual) e `tela` (uma pessoa em tela cheia). Para comparar: `/?carrossel=tela#equipe`.

- Uma profissional por vez, em tela cheia: rolar para baixo passa para a próxima; também passa com o dedo para o lado e pelas barras no alto. Fica em `site/app.js` (bloco Equipe).
- `config.js`, em cada pessoa da `equipe`: `fotoGrande` (assets/equipe-2, feita por `fonte/recorte-equipe.py`), `cor` e `qualidades` (até 3 frases curtas, hoje de exemplo).

## Abrir sempre no topo (27/12/2026)

`site/topo.js`: ignora `#parte` no link de entrada e não volta para onde a cliente parou. O menu continua levando a cada parte.
