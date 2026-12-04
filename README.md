# Leonida 100% — Mapa de 100%, Platina e Rotas do GTA VI

Mapa interativo **offline** de Leonida (GTA VI), com filtros separados para **100% de conclusão** e **Platina**, acompanhamento de progresso com salvamento automático e um **planejador de rotas otimizadas** para coletar itens sem atravessar o mapa à toa.

> Projeto de fã, sem afiliação com a Rockstar Games/Take-Two. Mapa-base e marcos: [gtadb.org](https://map.gtadb.org) e colaboradores, CC BY 4.0.

## Como abrir

**Windows:** dê dois cliques em **`Leonida100.exe`**. O navegador abre em `http://127.0.0.1:47318`. Deixe a janela preta aberta enquanto usa o mapa. O progresso é salvo em `progresso.json`, nesta pasta, e há cópias diárias em `backups/`.

**Sem o executável:** abra `app/index.html` no navegador. Tudo funciona, mas o progresso fica só no armazenamento do navegador. Use *Dados → Exportar progresso* para fazer backup.

**Linux/macOS:** `cd launcher && go run .` (requer Go 1.24+).

Funciona sem internet: o mapa, os tiles e os dados estão todos na pasta `app/`.

## O que dá para fazer

- **Modos de filtro**: *Mapa completo*, *Modo 100%*, *Modo Platina* (inclui o 100%, porque o troféu "A Long Road" exige 100%, com a opção de ver só o que vai além disso) e *Personalizado*.
- **Filtros por categoria** com ícones e cores, contagens `concluídos/cadastrados`, quantos itens cada site relata e etiquetas de relevância (`100%: 100 de 125`, `🏆 troféu`, `opcional`, `contagens divergem`).
- **Busca** por nome de local ou categoria (atalho `/`).
- **Detalhes do ponto**: fonte, status de verificação, coordenadas, região, botões *Concluído* e *Estou aqui*.
- **Progresso** por requisito de 100% e por troféu, com contador manual (o número que o jogo mostra), nível de confiança e "Confirmei no jogo".
- **Rotas otimizadas** (aba *Rotas*):
  - escolha o que coletar: um requisito ("100%: flamingos"), um troféu, um grupo ou categorias específicas;
  - partida na sua última posição, num ponto clicado no mapa, ou livre;
  - final no último item ou de volta ao início;
  - deslocamento **terrestre**, que contorna a água e usa pontes, ou **aéreo**, em linha reta;
  - **meta parcial**: "visitar só 100" faz o otimizador descartar os itens mais fora de mão;
  - números da ordem no mapa, lista lateral agrupada por bairro, distância total e restante, tempo estimado e economia em relação à ordem cadastrada e ao "vizinho mais próximo";
  - **recálculo automático** quando você marca um item como coletado, partindo dali.
- **Cadastro e importação de pontos**: modo de edição (clique no mapa), botão direito no mapa, ou importação de JSON, CSV, GeoJSON e coleções do markers.gtadb.org. Arquivos colocados em `pacotes/` aparecem para importar com um clique.

## Situação dos dados — leia antes de usar

Veja [`docs/ANALISE-FONTES.md`](docs/ANALISE-FONTES.md) para a análise completa. Resumo:

- **IGN = MapGenie** (mesmo banco de dados). **gta6map.io** e **GTABase** usam o mapa-base do gtadb.org. Na prática há três fontes independentes de contagem.
- As **contagens** de 119 categorias dos três mapas foram comparadas: 59 batem, 14 divergem pouco e 25 divergem muito (por exemplo, meteoritos 304 / 125 / 156).
- **Pontos com coordenadas**: 5.629, vindos do gtadb.org (CC BY 4.0), com 10 duvidosos e 2 duplicatas marcados. **As coordenadas dos colecionáveis dos quatro sites não foram importadas**: o acesso aos dados de pontos foi bloqueado ou é ofuscado pelos próprios sites. Por isso, as categorias de colecionáveis aparecem com `0/N cadastrados` até você cadastrar ou importar os pontos.
- **Requisitos de 100% e troféus** vêm de guias da comunidade, lidos por busca e **sem verificação no jogo**. Cada um traz nível de confiança. Identifiquei 19 de 35 requisitos de 100% e 8 de 55 troféus.

## Estrutura

```
Leonida100.exe        launcher para Windows (servidor local + salvamento em arquivo)
app/                  o aplicativo (HTML/CSS/JS puro + Leaflet), abre offline
  data/catalog.js     categorias, fontes, requisitos (gerado)
  data/points.js      pontos (gerado a partir do gtadb.org)
  data/navgrid.js     grade terra/água para rotas terrestres (gerada dos tiles)
  tiles/              mapa-base do gtadb.org (CC BY 4.0), zoom 0–6
  js/route-solver.js  otimizador de rotas (TSP)
data-src/             fontes editáveis: catalog.json, requirements.json, sources.json
tools/                build_data.py, build_navgrid.py, test-route.js
launcher/             código Go do launcher
docs/                 análise das fontes e relatório de validação
pacotes/              coloque aqui .json/.csv de pontos para importar
```

## Como o otimizador de rotas funciona

1. **Distâncias**: no modo aéreo, linha reta. No modo terrestre, menor caminho (Dijkstra) numa grade de células de 64 m extraída do mapa-base: atravessar água custa 4× mais e pontes contam como terra. Acima de 350 pontos, usa linha reta com penalidade pela água atravessada.
2. **Construção**: vizinho mais próximo, testando vários inícios quando a partida é livre.
3. **Melhoria**: 2-opt e Or-opt (move blocos de 1–3 itens), depois busca local iterada (perturbações "double-bridge") dentro de um orçamento de tempo.
4. **Meta parcial**: remove trechos inteiros com a maior economia por item, para descartar aglomerados distantes, e reotimiza.

Rode os testes com `node tools/test-route.js`. Eles conferem otimalidade contra força bruta (n = 8), economia de 91% contra a ordem cadastrada e de 20% contra o vizinho mais próximo (200 pontos), visita de cada bairro uma única vez, penalidade de água na grade real de Leonida e descarte de itens fora de mão na meta "100 de 125".

## Atualizar dados

```bash
git clone --depth 1 https://github.com/rolux/gtadb.org ../rolux/gtadb.org   # uma vez
python3 tools/build_data.py ../rolux/gtadb.org   # regenera catalog.js, points.js e o relatório
python3 tools/build_navgrid.py                   # só se os tiles mudarem
```

Para corrigir categorias, contagens ou requisitos, edite `data-src/*.json` e rode `build_data.py`. O script valida as referências e falha se algo estiver inconsistente.

## Compilar o .exe

```bash
cd launcher && GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-s -w" -o ../Leonida100.exe .
```

## Licenças

- Código deste projeto: MIT.
- Tiles e marcos: gtadb.org e colaboradores, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Alteração feita: as tags do gtadb foram mapeadas para as categorias deste app.
- Leaflet: BSD-2-Clause.
- Grand Theft Auto VI e todos os nomes relacionados pertencem à Rockstar Games/Take-Two Interactive.
