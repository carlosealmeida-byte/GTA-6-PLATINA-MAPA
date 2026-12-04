# Análise das quatro fontes e verificação de consistência

Jogo: **Grand Theft Auto VI** (Leonida). Lançado em 19/11/2026 para PS5 e Xbox Series X|S ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI)). Os dados abaixo foram lidos em **04/12/2026**, 15 dias depois do lançamento, e todos os mapas ainda estão sendo preenchidos.

## 1. O que cada site é, de verdade

| Site | O que encontrei | Independente? |
|---|---|---|
| [MapGenie](https://mapgenie.io/grand-theft-auto-6/maps/leonida) | 4.086 locais em 120+ categorias. Tiles próprios (`day-v2`, `night-v3`) e sistema de coordenadas próprio. As coordenadas dos pontos vêm de uma API interna. | Sim |
| [IGN](https://www.ign.com/maps/gta-6/leonida) | O HTML declara `mapType: "mapgenie"`, `mapId: 1100`, `mapGenieGameId: 353`, com os mesmos ids de categoria do MapGenie (a IGN é dona do MapGenie). | **Não: é o MapGenie com outra interface** |
| [gta6map.io](https://gta6map.io/pt) | Cerca de 4.000 locais. Os tiles do mapa-base são do **gtadb.org** (CC BY 4.0). Os créditos dizem: *"o mapa-base é uma reconstrução da comunidade desenhada antes do lançamento; os locais foram compilados a partir de gameplay desde o lançamento"*. As páginas de categoria dizem *"confirmados até agora — há mais no jogo"*. | Sim (dados próprios) |
| [GTABase](https://www.gtabase.com/pt/gta-6/mapa/) | 7.275 locais em 117 categorias ("atualizado em 4/12/2026"). Os tiles também são do **gtadb.org**. Os marcadores são entregues **ofuscados de propósito** (cifra de substituição em `markers.js`). | Sim |

Na prática há **três** fontes independentes de contagem, não quatro. Duas delas (gta6map e GTABase) usam o mesmo mapa-base aberto, o do gtadb.org, que esta ferramenta também usa. As coordenadas delas estão, portanto, no mesmo sistema do jogo usado aqui.

Também encontrei uma quinta fonte, aberta, que sustenta duas das quatro: o **[gtadb.org](https://github.com/rolux/gtadb.org)**. É um projeto de código aberto (MIT) com dados e tiles em CC BY 4.0. Traz 5.723 marcos com coordenadas do jogo, atualizados até 03/12/2026, além de marcações explícitas de "pode não existir" e "duplicata". Ela é a base de pontos desta ferramenta.

## 2. O que foi possível importar, e o que não foi

| Fonte | Contagens por categoria | Coordenadas dos pontos | Motivo |
|---|---|---|---|
| MapGenie / IGN | ✔ (HTML público) | ✘ | Os pontos saem de uma API interna; o acesso foi bloqueado pela política de permissões desta sessão como acesso não autorizado. |
| gta6map.io | ✔ (HTML público) | ✘ | Os pontos são carregados dinamicamente; não houve extração automática do banco do site. |
| GTABase | ✔ (HTML público) | ✘ | Os marcadores são ofuscados de propósito pelo site. Decodificá-los seria contornar uma proteção que o dono escolheu. |
| gtadb.org | n/a | ✔ **5.629 pontos** | Licença aberta (CC BY 4.0); o autor convida o reúso via `git`. |

**Consequência prática.** As categorias de colecionáveis (meteoritos, flamingos, cartas, acrobacias etc.) estão no catálogo com a **contagem esperada** de cada site. Porém, **ainda não têm coordenadas** nesta ferramenta: o painel mostra `0/125 cadastrados`. Os pontos com coordenadas vêm do gtadb: 5.391 marcos e prédios mais 238 locais classificados no jogo (postos, Ammu-Nation, esconderijos, lojas de conveniência, esculturas e curiosidades WAiNK etc.). Para preencher os colecionáveis, a ferramenta oferece:

- **cadastro manual**: modo de edição, clique no mapa e informe categoria, fonte e status;
- **importação** de JSON, CSV, GeoJSON ou coleções do [markers.gtadb.org](https://markers.gtadb.org), no mesmo sistema de coordenadas, com rejeição automática de duplicatas (< 8 m na mesma categoria) e de pontos fora do mapa;
- a pasta `pacotes/`, para compartilhar conjuntos de pontos.

Não inventei nenhuma coordenada.

## 3. Verificação de consistência entre os mapas

Comparei categoria a categoria (tabela completa em [`RELATORIO-VALIDACAO.md`](RELATORIO-VALIDACAO.md#3-comparação-de-contagens-entre-os-mapas)). O mapeamento cobre 100% do MapGenie: a soma das categorias catalogadas dá exatamente os 4.086 locais que o site publica.

- **59 categorias consistentes**: os três mapas dão o mesmo número. Exemplos: acrobacias (130 saltos, 202 pontes, 40 voos de faca, 25 BASE), as 18 coleções de cartas (480 cartas), descobertas subaquáticas (33), Ammu-Nation (24), postos (57).
- **14 com divergência leve (≤ 15%)**: por exemplo, WAiNK curiosidades 35/36/36 e carregadores elétricos 126/100/126.
- **25 com divergência grave**: tratadas como **duvidosas** até verificação no jogo.

| Categoria | MapGenie/IGN | gta6map | GTABase | Leitura provável |
|---|---|---|---|---|
| Meteoritos | 304 | 125 | 156 | Mapeamento incompleto; o gta6map avisa que "há mais no jogo". |
| Cofres | 40 | 59 | 312 | Critérios diferentes (o GTABase inclui cofres menores?). |
| Eventos aleatórios | — | 105 | 560 | Pontos de surgimento × eventos únicos. |
| Pacotes escondidos | — | 1 | 205 | Só o GTABase cataloga; não confirmado por outra fonte. |
| Veículos de destaque | 85 | 169 | 262 | Critério de "destaque" difere. |
| Flamingos de cocaína | 125 | 101 | 113 | 125 bate com os guias de 100% ("100 de 125"); os outros dois estão incompletos. |
| Arte de rua AHOL | 112 | 93 | 113 | gta6map incompleto. |
| Caixas eletrônicos | 223 | 334 | 227 | gta6map pode contar os rebocáveis juntos. |

**Locais sem confirmação cruzada** (só um site lista; 19 categorias): caixas de saque (754), contêineres SCOOP (217), easter eggs (170), mensagens na garrafa (6), dobrões de ouro (99) e outras. Ficam visíveis apenas no Mapa completo e marcadas como fonte única.

## 4. Requisitos de 100% e de troféus (platina)

Os sites de mapa **não dizem** o que é obrigatório. Busquei guias de 100% e listas de troféus publicados após o lançamento. As páginas não puderam ser abertas nesta sessão (o acesso foi negado), então trabalhei com os **resultados de busca** (links em [`data-src/sources.json`](../data-src/sources.json)). Regras adotadas:

- nenhum requisito aparece como verificado no jogo; cada um traz **confiança "média"** (vários guias concordam e as contagens dos mapas batem) ou **"baixa"** (guias divergem, ou o vínculo com a categoria do mapa é hipótese);
- 100% e Platina são **filtros separados**. O consenso dos guias é que o troféu **"A Long Road"** (ouro) exige 100%, e a Platina "Vice Got a Price!" exige todos os troféus. Portanto o Modo Platina **contém** o Modo 100% e acrescenta os requisitos específicos de troféus. Um interruptor "só o que vai além do 100%" mostra apenas o excedente.

Cruzamento entre guias e mapas:

| Requisito (guias) | Mapas | Situação |
|---|---|---|
| 22 golpes em bancos | 14 + 8 grandes = 22 nos três | ✔ bate |
| 7 empréstimos Payday | 7 / 7 / 7 | ✔ bate |
| 34 de 35 Smash 'n' Grab | 35 / 35 / 35 | ✔ bate |
| 300 de 397 acrobacias | 130 + 202 + 40 + 25 = 397 nos três | ✔ bate |
| 100 de 108 WAiNK | 108 (MapGenie, gta6map); 111 (GTABase) | ✔ quase |
| 33 descobertas subaquáticas | 33 / 33 / 33 | ✔ bate |
| 15 de 18 coleções de cartas | 18 coleções nos três | ✔ bate |
| 100 de 125 flamingos | 125 / 101 / 113 | ✔ bate com MapGenie |
| 39 operações de gangue | 40 nos três | ✘ diferença de 1 |
| 50 de 91 assaltos a lojas | 72 + 21 + 14 = 107 (MapGenie) | ✘ quais lojas contam é incerto |
| 30 de 34 revistas e livros | 53 / 49 / 53 | ✘ não bate |
| 5 de 7 coleções de Kenton | sem divisão por coleção nos mapas | ? |

Identifiquei 19 dos 35 requisitos de 100% relatados e 8 dos 55 troféus. Os demais não foram catalogados: preferi deixá-los de fora a inventar. Cada requisito tem no app um **contador manual** (para digitar o número que o jogo mostra) e a caixa **"Confirmei no jogo"**.

## 5. Mapa-base

Os tiles "day" do gtadb.org são uma **reconstrução feita pela comunidade antes do lançamento**. O FAQ do gtadb registra correções feitas em julho de 2026 (posição do Lake Leonida, traçado da Route 1, comprimento de Key Lento). Detalhes podem diferir do jogo em dezenas de metros. A grade de navegação usada nas rotas terrestres sai desses tiles (células de 64 m), por isso as distâncias são **aproximadas**, como a interface informa.

## 6. Próximos passos recomendados

1. **Liberar o acesso aos dados de pontos**, se você quiser a integração completa. Isso depende de permissão de acesso (veja o resumo da entrega) e de os sites permitirem esse uso.
2. **Preencher os colecionáveis prioritários** (flamingos, acrobacias, WAiNK, cartas, subaquáticos) por cadastro ou importação; o planejador de rotas já funciona com qualquer quantidade de pontos.
3. **Confirmar os requisitos** no menu Progresso > Estatísticas do jogo e marcar "Confirmei no jogo".
4. Rodar `python3 tools/build_data.py` depois de um `git pull` no gtadb.org para atualizar os marcos.
