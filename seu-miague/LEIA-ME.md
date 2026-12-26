# Seu Miague, restaurante e sushi bar

Site de uma página: abertura (o selo da logo vira a travessa), preparo que toca sozinho e que o cliente corta com o dedo, cardápio, combos e pedido pelo WhatsApp.

- `site/config.js`: WhatsApp, pratos, preços, combos, etapas do preparo e pontos da travessa. É o único arquivo que a casa precisa trocar.
- `site/app.js`: o preparo é uma sequência de 12 fotos (`assets/preparo-1`). `ENTRA` define como cada foto aparece e `FICA` por quanto tempo.
- `fonte/imagens.py`: gera as imagens do site a partir das fotos do esboço (`/mnt/project-files/seu-miague`), alinhando a esteira de bambu.
- Ao trocar uma imagem, mude o nome da pasta (`preparo-1` para `preparo-2`), porque o navegador guarda por 1 dia.

Provisório: WhatsApp, descrições e modo de preparo dos pratos, preços (vindos da página pública da casa no pede.ai) e `noindex`.
Letras: Potta One e Zen Kaku Gothic New (licença OFL).
