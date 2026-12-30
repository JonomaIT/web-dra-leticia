# DESIGN.md: Dra. Letícia Penin

Os valores ficam em `site/css/tokens.css`.

## Ideia
A costura do jaleco. As cores vêm da foto da Dra. e a flor do esboço dela aparece bordada, ponto a ponto, na abertura.

## Cores
| Token | Valor | Uso |
|---|---|---|
| `--jaleco` | `#332c51` | abertura, topo, rodapé. É a cor do tecido na foto (mediana) |
| `--linha` / `--linha-suave` | `#ffffff` / `#d9d6ee` | texto sobre o jaleco |
| `--lilas` | `#ecebf5` | seções alternadas e bolso dos tratamentos |
| `--tinta` / `--tinta-suave` | `#221e47` / `#55517a` | texto no claro |
| `--coral` | `#cc4822` | só o botão de agendar |
| `--dourado` | `#e3c15c` | miolo, folhas e caule da flor; foco no escuro |
| `--estrela` | `#f5b50a` | só as estrelas das avaliações |

## Letras
Overlock 700 e 900 nos títulos, DM Sans 400 e 700 no texto. As duas têm licença OFL e ficam no próprio site.

## Tamanhos
Texto em 16 px, título de seção até 36 px, título da abertura até 52 px. Conteúdo com até 68rem de largura e no máximo 60 px de respiro acima e abaixo de cada seção. A página é compacta: espaço vazio só para separar assuntos.

## Fotos
- Abertura: até 480 px de largura, metade do arquivo de 1080 px, para ficar nítida em tela de alta densidade. No computador ela encosta em cima e embaixo da faixa.
- Atendimento: quadro do vídeo original em 2,86 s, somado aos vizinhos para tirar o ruído. O rosto da paciente não aparece.
- Só recorte, cor e limpeza de ruído. Nada de aumentar ou refazer rosto com IA.

## Avaliações do Google
- Cartão com inicial, nome, estrelas e o texto como a pessoa escreveu. Sem foto do paciente.
- Nota, quantidade e data da conferência aparecem juntas. Não é busca ao vivo: ao atualizar, mude os três.
- Só entra avaliação vista no perfil do Google na data mostrada. São quatro, em ordem que deixa as colunas parelhas; até 899 px, três, sem a mais longa.
- Sem data em cada avaliação e sem `aggregateRating` nos dados para buscadores.

## Regras
- A flor bordada aparece uma vez por página. O logo usa a versão simples.
- O pesponto (linha tracejada) fica só no bolso dos tratamentos, que reúne as quatro áreas.
- Títulos em frase normal, sem etiqueta acima e sem palavra em destaque.
- Números só nos passos de agendamento, que são uma sequência.
- O único movimento automático é a flor, cerca de 2,4 s. Com movimento reduzido, ela aparece pronta.
- Fotos reais da Dra. Sem imagem gerada de pessoas, do consultório ou de resultados.
- Alvos de toque com 44 px ou mais. A página funciona sem JavaScript.
