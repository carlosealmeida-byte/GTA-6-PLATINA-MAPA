# Relatório de validação dos dados

Gerado por `tools/build_data.py` em 2026-12-04.

## 1. Integridade

- Erros: **0**
- Avisos: **0**

## 2. Pontos importados do gtadb.org (CC BY 4.0)

- Pontos com coordenadas aceitos: **5629**
- confirmados pela fonte: 5616
- nome não confirmado: 1
- duvidosos (podem não existir): 10
- duplicatas marcadas pela fonte: 2
- possíveis duplicatas (aviso, mantidas): 8
- prédios sem nome no jogo (local confirmado): 3239
- descartados sem coordenada: 94
- descartados fora do mapa: 0

Pontos por categoria (após mapeamento das tags `#` do gtadb):

| categoria | pontos |
|---|---|
| gtadb_landmark | 5391 |
| bus_stop | 34 |
| gas_station | 23 |
| train_station | 23 |
| clothing | 21 |
| convenience | 18 |
| hair | 11 |
| bar | 10 |
| marina | 10 |
| airport | 10 |
| waink_sculpture | 7 |
| fence | 7 |
| ammunation | 7 |
| footwear | 7 |
| mod_shop | 6 |
| electronics | 6 |
| waink_curiosity | 5 |
| safehouse | 4 |
| waink_landmark | 4 |
| police | 4 |
| tattoo | 4 |
| hospital | 3 |
| liquor | 3 |
| nightclub | 2 |
| pay_n_spray | 2 |
| fast_food | 2 |
| gym | 2 |
| car_wash | 1 |
| golf | 1 |
| bank | 1 |

### Locais duvidosos (10)

- L609 ?, Mariana County
- L767 ?, Key Lento
- L1048 ?, Allied Crystal, Ambrosia
- L1093 ?, Tequesta, Vice City
- L1144 ?, Ocean Beach, Vice Beach
- L1478 ?, Ocean Beach, Vice Beach
- L1500 Catalan Bay, Vice-Dale County
- L1624 ?, Mariana County
- L2853 ?, Balsero, Vice City
- L2855 ?, Salton, Vice City

### Duplicatas marcadas pela fonte (2)

- L435 ?, Ocean Beach, Vice Beach -> gtadb marcou como duplicata de L1142
- L5221 ?, Kelly County -> gtadb suspeita de duplicata

### Possíveis duplicatas (mesmo nome e categoria a < 25 m) (8)

- gtadb:L1039 'Wonder Whale?, Route 1, Key Lento' ~ gtadb:L332 'Wonder Whale, Key Lento' (18 m)
- gtadb:L2212 'Vice City Oceanarium, Catalan Key' ~ gtadb:L2220 'Vice City Oceanarium, Catalan Key' (22 m)
- gtadb:L2716 'Prison Building, Hamlet' ~ gtadb:L2718 'Prison Building, Hamlet' (17 m)
- gtadb:L2717 'Prison Building, Hamlet' ~ gtadb:L2720 'Prison Building, Hamlet' (15 m)
- gtadb:L2718 'Prison Building, Hamlet' ~ gtadb:L2719 'Prison Building, Hamlet' (14 m)
- gtadb:L2719 'Prison Building, Hamlet' ~ gtadb:L2720 'Prison Building, Hamlet' (14 m)
- gtadb:L3281 'Conch King, La Perle, Vice City' ~ gtadb:L409 'Conch King, La Perle, Vice City' (19 m)
- gtadb:L4805 'Strip Mall, Southwind' ~ gtadb:L5236 'Strip Mall, Southwind' (24 m)

### Nome não confirmado (amostra) (1)

- L3803 Prédio sem nome, Liberty State?

### Sem coordenada (amostra) (94)

- L100 ?, SW 4th St, Vice Beach
- L415 ?, La Perle, Vice City
- L488 ?, Stockyard, Vice City
- L534 Fairyland Forest, Leonida
- L595 ?, Leonida
- L600 ?, Rockridge, Vice City
- L620 ?, Watson Bay
- L638 ?, Leonida
- L643 ?, Waning Sands
- L784 ?, Watson Bay
- L785 ?, Watson Bay
- L799 ?, Vice Beach
- L816 ?, Leonida
- L834 Fountain of Youth, Leonida
- L889 Ancient Labyrinth, Leonida
- L891 Shooting Death Memorial, Leonida
- L904 ?, Mariana County
- L936 ?, Leonida
- L937 ?, Vice City
- L938 ?, Vice City
- L979 ?, Mariana County
- L981 La Cascara Motel, Port Gellhorn
- L985 Abandoned Research Outpost, Leonida
- L986 Pet Cemetery, Leonida
- L987 Monument of Leonida, Leonida
- L988 Kraken Sculpture, Leonida
- L989 Singing Road, Leonida
- L991 Clinic, Port Gellhorn
- L993 St. Joseph Marina, St. Joseph, Leonida
- L994 Sundown Beach, Sundown, Leonida
- L995 Construction Site, Redhill
- L997 Survival Compound, Leonida
- L998 Trolley Car Reefs, Leonida
- L999 Underwater Ruins, Leonida
- L1001 Whale Graveyard, Leonida
- L1008 Animal Hospital of Key Lento, Key Lento
- L1026 Cabin, Mariana County
- L1028 ?, Mount Kalaga National Park
- L1032 ?, Key Lento
- L1033 ?, Key Lento
- … e mais 54

## 3. Comparação de contagens entre os mapas

Contagens públicas por categoria lidas em 2026-12-04. IGN = MapGenie (mesmo banco).

| grupo | categoria | MapGenie/IGN | gta6map.io | GTABase | situação |
|---|---|---|---|---|---|
| Colecionáveis | Meteoritos | 304 | 125 | 156 | divergencia-grave |
| Colecionáveis | Flamingos de cocaína | 125 | 101 | 113 | divergencia-grave |
| Colecionáveis | Descobertas subaquáticas | 33 | 33 | 33 | consistente |
| Colecionáveis | Revistas, livros e quadrinhos | 53 | 49 | 53 | divergencia-leve |
| Colecionáveis | Revistas de estilo (Jason/Lucia/Tatuagem) | 45 | — | 45 | consistente |
| Colecionáveis | Trocas de livros | 7 | 7 | 7 | consistente |
| Colecionáveis | Playlists únicas (cartazes) | 7 | 7 | 7 | consistente |
| Colecionáveis | Murais 1010 (foto) | 5 | 5 | 5 | consistente |
| Colecionáveis | Relógios de luxo | 34 | 34 | 37 | divergencia-leve |
| Colecionáveis | Armas únicas | 98 | 103 | 122 | divergencia-grave |
| Colecionáveis | Roupas únicas | 13 | — | 21 | divergencia-grave |
| Colecionáveis | Pacotes escondidos | — | 1 | 205 | divergencia-grave |
| Colecionáveis | Mensagens na garrafa | — | — | 6 | fonte-unica |
| Colecionáveis | Caixas de saque (aleatório) | — | — | 754 | fonte-unica |
| Colecionáveis | Contêineres SCOOP | — | — | 217 | fonte-unica |
| Colecionáveis | Easter eggs | — | — | 170 | fonte-unica |
| Tesouros de Kenton | Tesouros de Kenton | 45 | 41 | 54 | divergencia-grave |
| Tesouros de Kenton | Dobrões de ouro (detector) | 99 | — | — | fonte-unica |
| Tesouros de Kenton | Naufrágios | 8 | — | 8 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Los Santos Corkers | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Vice City Flamingos | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Liberty City Swingers | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Vice City Narcos | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Los Santos Panic | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Liberty City Penetrators | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Vice City Manatees | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Los Santos Pounders | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Liberty City Wrath | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Vice City Club de Fútbol | 30 | 30 | 30 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: B.A.M. Backyard Wrestling | 12 | 12 | 12 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: America's Next Top Hooker | 24 | 24 | 24 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Jack of Hearts | 36 | 36 | 36 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Delights | 18 | 18 | 18 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Nine1Nine | 36 | 36 | 36 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Right Wing: America's Hero | 36 | 36 | 36 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: Ed Comics Universe | 36 | 36 | 36 | consistente |
| Cartas colecionáveis (18 coleções) | Cartas: The Legends of Ratface | 36 | 36 | 36 | consistente |
| Escaneamentos WAiNK | WAiNK: marcos | 31 | 30 | 31 | divergencia-leve |
| Escaneamentos WAiNK | WAiNK: curiosidades | 35 | 36 | 36 | divergencia-leve |
| Escaneamentos WAiNK | WAiNK: esculturas | 23 | 23 | 23 | consistente |
| Escaneamentos WAiNK | WAiNK: outdoors Peewee | 4 | 4 | 4 | consistente |
| Escaneamentos WAiNK | WAiNK: pichações No Flusher | 15 | 15 | 17 | divergencia-leve |
| Arte de rua AHOL | Arte de rua AHOL (Geographies of Trash) | 112 | 93 | 113 | divergencia-grave |
| Acrobacias | Saltos acrobáticos | 130 | 130 | 130 | consistente |
| Acrobacias | Voos sob pontes | 202 | 202 | 202 | consistente |
| Acrobacias | Voos de faca (entre prédios) | 40 | 40 | 40 | consistente |
| Acrobacias | Saltos BASE | 25 | 25 | 25 | consistente |
| Atividades | Pontos de meditação | 11 | 10 | 11 | divergencia-leve |
| Atividades | Pontos de pesca | 35 | 35 | 36 | divergencia-leve |
| Atividades | Pontos de caça | — | — | 32 | fonte-unica |
| Atividades | Estandes de tiro | 15 | 15 | 15 | consistente |
| Atividades | Fliperamas | 31 | 31 | 31 | consistente |
| Atividades | Cestas de basquete | 100 | 100 | 100 | consistente |
| Atividades | Mesas de sinuca | 17 | 17 | 17 | consistente |
| Atividades | Golfe | 2 | 6 | 3 | divergencia-grave |
| Atividades | Minigolfe | 3 | — | 3 | consistente |
| Atividades | Academias | 9 | 9 | 9 | consistente |
| Atividades | Encontros de carros | — | — | 6 | fonte-unica |
| Atividades | Eventos aleatórios | — | 105 | 560 | divergencia-grave |
| Atividades | Complexos de gangue | — | 2 | 2 | consistente |
| Corridas | Corridas (todas as séries) | 41 | 53 | 41 | divergencia-grave |
| Corridas | Desafios de corrida | 13 | — | 13 | consistente |
| Corridas | Corridas de drone (Top Fun) | 42 | 42 | 42 | consistente |
| Roubos | Bancos | 14 | 14 | — | consistente |
| Roubos | Bancos grandes (cofres) | 8 | 8 | — | consistente |
| Roubos | Empréstimos Payday | 7 | 7 | 7 | consistente |
| Roubos | Smash 'n' Grab (joalherias e penhores) | 35 | 35 | 35 | consistente |
| Roubos | Lojas de conveniência | 72 | 72 | 73 | divergencia-leve |
| Roubos | Fast food | 21 | 33 | 35 | divergencia-grave |
| Roubos | Lojas de bebidas | 14 | 14 | 14 | consistente |
| Roubos | Cofres | 40 | 59 | 312 | divergencia-grave |
| Roubos | Caixas eletrônicos rebocáveis | 127 | — | 127 | consistente |
| Roubos | Laboratórios Kitty Litter | 20 | — | 20 | consistente |
| Roubos | Receptadores (fences) | — | 13 | 14 | divergencia-leve |
| Roubos | Contatos | 10 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: Kingfishers | 3 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: Kolt & Associates | 5 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: M7 | 2 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: La Polilla Negra | 2 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: Final Chapter | 4 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: San4San | 5 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: PTT Youngin$ | 3 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: The Guardia Brothers | 3 | — | — | fonte-unica |
| Operações ilegais (por gangue) | Op. ilegal: Criminosos (diversos) | 13 | — | — | fonte-unica |
| Veículos e transporte | Veículos de destaque | 85 | 169 | 262 | divergencia-grave |
| Veículos e transporte | Carros para Wyman (intocáveis) | 15 | 15 | 15 | consistente |
| Veículos e transporte | Lista de desejos do Randy | 9 | 9 | — | consistente |
| Veículos e transporte | Veículos para Moses | 7 | 7 | — | consistente |
| Veículos e transporte | Pay 'n' Spray | 19 | 19 | 19 | consistente |
| Veículos e transporte | Oficinas de modificação | 14 | 14 | 14 | consistente |
| Veículos e transporte | Postos de gasolina | 57 | 57 | 57 | consistente |
| Veículos e transporte | Lava-rápidos | 6 | 6 | 6 | consistente |
| Veículos e transporte | Carregadores elétricos | 126 | 100 | 126 | divergencia-grave |
| Veículos e transporte | Garagens | 21 | 18 | 21 | divergencia-leve |
| Veículos e transporte | Pontos de ônibus | 287 | 278 | 287 | divergencia-leve |
| Veículos e transporte | Estações de trem/metrô | 25 | 31 | 29 | divergencia-grave |
| Veículos e transporte | Terminais de balsa | 2 | 2 | 2 | consistente |
| Veículos e transporte | Aluguel de veículos | 3 | 3 | 7 | divergencia-grave |
| Veículos e transporte | Helipontos | — | 56 | 53 | divergencia-leve |
| Veículos e transporte | Marinas | — | 11 | 18 | divergencia-grave |
| Veículos e transporte | Aeroportos e pistas | — | — | 10 | fonte-unica |
| Lojas, serviços e locais | Esconderijos (safehouses) | — | 5 | 5 | consistente |
| Lojas, serviços e locais | Ammu-Nation | 24 | 24 | 24 | consistente |
| Lojas, serviços e locais | Caixas eletrônicos | 223 | 334 | 227 | divergencia-grave |
| Lojas, serviços e locais | Boates | 5 | 6 | 5 | divergencia-grave |
| Lojas, serviços e locais | Lojas de roupa | 67 | 67 | 69 | divergencia-leve |
| Lojas, serviços e locais | Calçados | 17 | 17 | 17 | consistente |
| Lojas, serviços e locais | Cabeleireiros e beleza | 18 | 18 | 18 | consistente |
| Lojas, serviços e locais | Estúdios de tatuagem | 11 | 11 | 11 | consistente |
| Lojas, serviços e locais | Eletrônicos | 15 | 17 | 18 | divergencia-grave |
| Lojas, serviços e locais | Cafés e lanchonetes | 89 | 105 | 115 | divergencia-grave |
| Lojas, serviços e locais | Bares | 122 | 141 | 142 | divergencia-leve |
| Lojas, serviços e locais | Comida de rua | 119 | 158 | 165 | divergencia-grave |
| Lojas, serviços e locais | Delegacias | — | 5 | 20 | divergencia-grave |
| Lojas, serviços e locais | Hospitais | — | 6 | 8 | divergencia-grave |
| Lojas, serviços e locais | Bombeiros | — | 4 | 17 | divergencia-grave |
| Lojas, serviços e locais | Coletáveis de arma/colete/paraquedas | — | — | 90 | fonte-unica |
| Marcos geográficos (gtadb) | Marcos e prédios (gtadb.org) | — | — | — | sem-dados |

Resumo: consistente: 59, divergencia-grave: 25, fonte-unica: 19, divergencia-leve: 14, sem-dados: 1

## 4. Requisitos de 100% e troféus

Nenhum requisito foi verificado dentro do jogo. Confiança atribuída:

- [100%] Concluir a história principal · confiança **media**
- [100%] Concluir 100 tarefas opcionais — meta 100 · confiança **baixa** · Os guias não detalham quais tarefas contam.
- [100%] Operações de gangue — meta 39 de 39 · confiança **baixa** · Os guias dizem 39/39; os três mapas listam 40 operações ilegais. Diferença de 1 não explicada.
- [100%] Golpes em bancos — meta 22 de 22 · confiança **media** · 22 bate com os três mapas (14 + 8 grandes).
- [100%] Golpes de empréstimo Payday — meta 7 de 7 · confiança **media**
- [100%] Smash 'n' Grabs — meta 34 de 35 · confiança **media**
- [100%] Assaltos a lojas (stick-ups) — meta 50 de 91 · confiança **baixa** · Total 91 não bate com a soma das lojas nos mapas (MapGenie 107). Quais lojas contam é hipótese.
- [100%] Cofres de banco — meta 8 de 8 · confiança **baixa** · Vínculo cofre = banco grande é hipótese (8 = 8).
- [100%] Vendas a receptadores ($100k narcóticos, $100k joias, $250k notas marcadas, $200k veículos) · confiança **baixa**
- [100%] Acrobacias (saltos, pontes, voos de faca, BASE) — meta 300 de 397 · confiança **media** · 130 + 202 + 40 + 25 = 397 nos três mapas.
- [100%] Coleções de cartas completas — meta 15 de 18 · confiança **media**
- [100%] Coleções de Kenton — meta 5 de 7 · confiança **baixa** · Os mapas não indicam a qual das 7 coleções cada tesouro pertence; o progresso aqui é contado por pontos, não por coleção.
- [100%] Escaneamentos WAiNK — meta 100 de 108 · confiança **media** · 108 = MapGenie e gta6map; GTABase soma 111.
- [100%] Descobertas subaquáticas — meta 33 de 33 · confiança **media**
- [100%] Revistas e livros — meta 30 de 34 · confiança **baixa** · 34 não bate com os mapas (53 / 49 / 53). Quais itens contam é incerto.
- [100%] Flamingos de cocaína destruídos — meta 100 de 125 · confiança **media** · 125 bate com o MapGenie; gta6map (101) e GTABase (113) ainda estão incompletos.
- [100%] Animais estudados (binóculos) — meta 100 de 255 · confiança **media**
- [100%] Veículos escaneados no WAiNK — meta 200 de 277 · confiança **baixa**
- [100%] Baralhos-alvo do Bret — meta 15 de 15 · confiança **baixa** · Alguns guias incluem, outros não.
- [Troféu] Vice Got a Price! — Obter todos os outros troféus. · confiança **media**
- [Troféu] A Long Road — Atingir 100% de conclusão. · confiança **media** · Por isso a Platina exige tudo o que o 100% exige.
- [Troféu] Positive Mental Attitude — Meditar em todos os pontos de Leonida. · confiança **baixa** · Um guia descreve como perdível no Capítulo 1 (meditação na varanda da Lucia). As fontes divergem.
- [Troféu] Cunning Stunts — Concluir 250 acrobacias. · confiança **baixa** · Outro guia cita 'Stunt Junkie: 25 saltos únicos'. Já coberto pelo requisito de 300 do 100%.
- [Troféu] Maximum Withdrawal — Roubar 5 cofres de banco e escapar. · confiança **baixa** · Já coberto pelos 8 cofres do 100%.
- [Troféu] Pest Control — Roubar uma operação ilegal de cada gangue. · confiança **baixa** · 'Criminosos (diversos)' não é uma gangue; ficou de fora.
- [Troféu] Don't Touch My Deck — Completar 3 coleções de cartas. · confiança **media**
- [Troféu] Whip It Good — Descobrir 100 veículos. · confiança **baixa**

- Requisitos de 100% identificados: 19 de 35 relatados.
- Troféus identificados: 8 de 55.
