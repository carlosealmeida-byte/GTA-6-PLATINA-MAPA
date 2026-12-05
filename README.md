<p align="center"><img src="docs/img/banner.jpg" alt="Leonida 100% — mapa offline de GTA VI com filtros de 100%, Platina e rotas otimizadas" width="100%"></p>

<p align="center">
  <img src="https://img.shields.io/badge/GTA-VI-ff5fa2?style=for-the-badge" alt="GTA VI">
  <img src="https://img.shields.io/badge/Windows-instalador-2b0f4f?style=for-the-badge&logo=windows&logoColor=white" alt="Windows">
  <img src="https://img.shields.io/badge/funciona-offline-1d6f8f?style=for-the-badge" alt="Offline">
  <img src="https://img.shields.io/badge/licen%C3%A7a-MIT-ffb547?style=for-the-badge" alt="MIT">
</p>

<p align="center">
  <a href="https://github.com/carlosealmeida-byte/GTA-6-PLATINA-MAPA/raw/claude/vibrant-einstein-e44g9e/dist/Leonida100-Instalador.exe"><img src="https://img.shields.io/badge/%E2%AC%87%20Baixar-Instalador%20(Windows)-ff5fa2?style=for-the-badge" alt="Baixar instalador"></a>
  &nbsp;
  <a href="https://github.com/carlosealmeida-byte/GTA-6-PLATINA-MAPA/raw/claude/vibrant-einstein-e44g9e/dist/Leonida100-Pessoal-Instalador.exe"><img src="https://img.shields.io/badge/%E2%AC%87%20Baixar-Vers%C3%A3o%20pessoal%20(%C3%ADcones%20GTA)-b02c78?style=for-the-badge" alt="Baixar versão pessoal"></a>
</p>

Mapa interativo **offline** de Leonida (GTA VI), com filtros separados para **100% de conclusão** e **Platina**, progresso salvo automaticamente e um **planejador de rotas otimizadas** para coletar itens sem atravessar o mapa à toa.

<p align="center">
  <img src="docs/img/mapa.jpg" alt="Mapa com filtros por categoria, nomes das regiões e ícones agrupados" width="49%">
  <img src="docs/img/rota.jpg" alt="Rota terrestre otimizada numerada sobre o mapa" width="49%">
</p>

> Projeto de fã, sem afiliação com a Rockstar Games/Take-Two. Mapa-base e marcos: [gtadb.org](https://map.gtadb.org) e colaboradores, CC BY 4.0.

## Como abrir

**Windows, com instalador (recomendado):** baixe e execute **`dist/Leonida100-Instalador.exe`** (≈ 43 MB). Ele instala só para o seu usuário, sem pedir administrador, em `%LOCALAPPDATA%\Leonida100`, e cria atalhos na área de trabalho e no menu Iniciar. Instalar uma versão nova por cima **mantém o progresso**. Ao desinstalar, o programa pergunta antes de apagar o progresso; o padrão é mantê-lo.

**Windows, sem instalar:** baixe o repositório (Code → Download ZIP), extraia e dê dois cliques em **`Abrir Leonida 100%.bat`** ou em **`Leonida100.exe`**. O navegador abre em `http://127.0.0.1:47318`. Deixe a janela preta aberta enquanto usa o mapa. O progresso é salvo em `progresso.json`, nesta pasta, e há cópias diárias em `backups/`.

**Sem o executável:** abra `app/index.html` no navegador. Tudo funciona, mas o progresso fica só no armazenamento do navegador. Use *Dados → Exportar progresso* para fazer backup.

**Linux/macOS:** `cd launcher && go run .` (requer Go 1.24+).

Funciona sem internet: o mapa, os tiles e os dados estão todos na pasta `app/`.

## O que dá para fazer

- **Painel minimalista**: busca no topo, botões **Objetivos 100%** e **Mostrar tudo**, menu **Meus filtros** (Modo Platina, Personalizado, ocultar categorias vazias e duvidosos, agrupar ícones) e a chave **Ocultar encontrados**.
- **Grupos com atalhos** numa barra lateral, um "olho" para esconder o grupo inteiro e categorias com contador `encontrados/cadastrados`. A seta de cada categoria mostra os requisitos (100%, troféus) e a **lista numerada dos itens**, com o mesmo número do marcador no mapa.
- **Nomes de condados e bairros no mapa**, números nos marcadores ao aproximar, botões de tela cheia e "ver Leonida inteira".
- **Modo Platina** inclui o 100%, porque o troféu "A Long Road" exige 100%, com a opção de ver só o que vai além disso.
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
- **Ícones próprios no estilo dos mapas do GTA**: selos chapados com contorno preto grosso e pictograma em negrito, um por categoria (mais de 80). A forma do selo indica a família: ● colecionável, ■ atividade/serviço/veículo, ◆ roubo, ⬣ gangue. Há estados visuais de pendente, concluído (cinza com ✓ verde), duvidoso (selo laranja com "?") e selecionado (contorno dourado). Os ícones foram desenhados para este projeto, sem copiar imagens de outros sites.
- **Agrupamento de pontos próximos**: os pontos próximos viram um selo com a contagem e um anel colorido por família, e se separam conforme você aproxima o mapa. Clique no grupo para aproximar. Pode ser desligado em *Filtros*.
- **Captura rápida** (aba *Dados*): você escolhe a categoria uma vez e cada clique no mapa cadastra um ponto, com nome numerado automaticamente. Duplicatas a menos de 8 m são ignoradas, `Ctrl+Z` desfaz e `Esc` encerra.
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
Abrir Leonida 100%.bat  atalho que abre o launcher (ou o index.html, se o .exe faltar)
dist/                 instalador para Windows
installer/            script NSIS do instalador
app/                  o aplicativo (HTML/CSS/JS puro + Leaflet), abre offline
  data/catalog.js     categorias, fontes, requisitos (gerado)
  data/points.js      pontos (gerado a partir do gtadb.org)
  data/navgrid.js     grade terra/água para rotas terrestres (gerada dos tiles)
  tiles/              mapa-base do gtadb.org (CC BY 4.0), zoom 0–6
  js/route-solver.js  otimizador de rotas (TSP)
  js/icons.js         conjunto de ícones próprio (SVG)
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

## Atualizações

Ao abrir, o programa instalado verifica se há uma versão nova publicada aqui no GitHub (`dist/versao.json`) e, se houver, mostra um aviso no mapa com as novidades e o botão **Baixar atualização**. Baixe, feche a janela preta do programa e execute o instalador: ele atualiza por cima e **mantém o seu progresso** (`progresso.json`, `backups/`, `pacotes/`). O programa não baixa nem executa nada sozinho, de propósito: esse comportamento faz antivírus confundirem o programa com malware. Para não receber avisos, desligue *Dados → Atualizações → Avisar quando houver versão nova*.

**Alerta de vírus?** O instalador não tem assinatura digital paga, então o Windows pode desconfiar dele (falso positivo). Todo o código está neste repositório. Você pode conferir o arquivo no [VirusTotal](https://www.virustotal.com) e, se o Windows Defender bloquear, enviar o arquivo para análise da Microsoft em [Envio de arquivos do Microsoft Security Intelligence](https://www.microsoft.com/wdsi/filesubmission), escolhendo "Incorrectly detected as malware".

Para publicar uma versão nova: edite `VERSION` e `NOTAS.txt`, rode `tools/release.sh` (gera os dois instaladores e o `versao.json`) e faça commit e push.

## Versão pessoal com os ícones do GTA

O programa aceita um **pacote local de ícones**: `atlas.png` + `manifest.json`, no formato do conjunto de ícones do GTA VI usado no mapa do MapGenie. Com o pacote, 104 das 117 categorias passam a usar os ícones do jogo; as demais continuam com os selos próprios. Esses arquivos **não fazem parte do repositório nem do instalador público**: ficam só no seu computador.

- **Instalador pessoal:** `dist/Leonida100-Pessoal-Instalador.exe`, gerado por `tools/build_personal.sh`. Ele instala em `%LOCALAPPDATA%\Leonida100-Pessoal`, com atalhos "Leonida 100% (ícones GTA)" e porta 47319, separado da versão normal. **Na primeira vez que você abre o programa**, ele baixa os ícones do GTA para a pasta `icones\` do seu PC; o instalador em si não contém as imagens. Também dá para baixar de novo em *Dados → Ícones → Baixar ícones do GTA*. O progresso de cada versão é independente; use *Dados → Exportar/Importar* para levar o progresso de uma para a outra.
- **Sem reinstalar:** coloque `atlas.png` e `manifest.json` numa pasta `icones/` ao lado do `Leonida100.exe`, ou use *Dados → Ícones → Carregar pacote*. Também funciona na pré-visualização online, e o pacote fica salvo só no seu navegador.

## Gerar o instalador

```bash
makensis installer/leonida100.nsi   # gera dist/Leonida100-Instalador.exe
```

## Compilar o .exe

```bash
cd launcher && GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-s -w" -o ../Leonida100.exe .
```

## Licenças

- Código deste projeto: MIT.
- Tiles e marcos: gtadb.org e colaboradores, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Alteração feita: as tags do gtadb foram mapeadas para as categorias deste app.
- Leaflet: BSD-2-Clause.
- Grand Theft Auto VI e todos os nomes relacionados pertencem à Rockstar Games/Take-Two Interactive.
