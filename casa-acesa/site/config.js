// Tudo o que muda quando os dados reais chegarem fica aqui.
export const LOJA = {
  nome: 'Casa Acesa',            // provisório
  cidade: 'Belém do São Francisco',
  whatsapp: '5587991704414',     // provisório: número do David
};

export const COMODOS = {
  sala: { nome: 'Sala', em: 'na sala', problemas: ['Tomada sem energia', 'Lâmpada piscando', 'Disjuntor cai', 'Quero trocar a luminária', 'Ponto novo para TV'] },
  cozinha: { nome: 'Cozinha', em: 'na cozinha', problemas: ['Disjuntor cai', 'Tomada esquentando', 'Tomada nova na bancada', 'Lâmpada não acende', 'Choque na geladeira'] },
  quarto: { nome: 'Quarto', em: 'no quarto', problemas: ['Instalar ventilador de teto', 'Tomada para ar-condicionado', 'Interruptor com defeito', 'Lâmpada piscando', 'Tomada sem energia'] },
  banheiro: { nome: 'Banheiro', em: 'no banheiro', problemas: ['Chuveiro não esquenta', 'Choque no chuveiro', 'Instalar chuveiro novo', 'Disjuntor cai no banho', 'Luz do espelho'] },
  laje: { nome: 'Laje', em: 'na laje', problemas: ['Iluminação nova', 'Tomada para área externa', 'Bomba ou boia da caixa d’água', 'Fio exposto', 'Luz não acende'] },
  fachada: { nome: 'Fachada', em: 'na fachada', problemas: ['Casa toda sem luz', 'Luz de fora não acende', 'Sensor de presença', 'Interfone ou portão', 'Padrão e medidor'] },
};

// Consumo típico em watts. Circuito de tomadas de 20 A em 220 V.
export const APARELHOS = [
  ['Air fryer', 1500], ['Micro-ondas', 1400], ['Ferro de passar', 1200], ['Cafeteira', 800], ['Sanduicheira', 750], ['Liquidificador', 600], ['Geladeira', 200],
];
export const CIRCUITO = { amperes: 20, volts: 220 };

// Sinais de risco: o que a pessoa percebe e o que uma revisão evita.
export const SINAIS = [
  ['Tomada ou plugue fica quente', 'Fio derretendo e princípio de incêndio'],
  ['A luz enfraquece quando ligo o chuveiro', 'Fio fino trabalhando no limite'],
  ['Uso benjamim ou extensão todo dia', 'Sobrecarga, uma das maiores causas de incêndio em casa'],
  ['Sinto um choquinho na geladeira ou na máquina', 'Choque grave por falta de aterramento'],
  ['O quadro não tem DR (o que tem botão de teste)', 'Choque sem corte automático da energia'],
  ['A instalação é antiga e nunca foi revisada', 'Curto dentro da parede, onde ninguém vê'],
];
