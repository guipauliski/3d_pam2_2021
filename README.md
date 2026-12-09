# Plataforma de Estudos – Oficial de Justiça TJSP (Edital 01/2026 – VUNESP)

Aplicação web pessoal, **mobile-first** e instalável no celular (PWA), para a preparação para o concurso de **Oficial de Justiça do TJSP**, com prova em **14/03/2027**.
Tudo fica salvo **no próprio aparelho**: não há servidor nem login.

## O que tem

| Tela | Para que serve |
|---|---|
| **Início** | Contagem regressiva, "Hoje eu estudo" (as 3 sessões do dia, com campo para o link da videoaula), sequência de dias, progresso por bloco e matéria e alerta quando um bloco eliminatório fica abaixo de 50% nos simulados |
| **Cronograma** | 104 dias (30/11/2026 → 13/03/2027), 2 h por dia em blocos de 40 min. Você pode marcar sessões e dias como feitos, adiar com remanejamento automático, editar tópicos e anotar |
| **Lei seca** | Todos os artigos cobrados no Anexo VIII, agrupados por tópico, com link para a fonte oficial, campo para colar o texto oficial, status (não lido / lido / revisado / dominado), anotações e "Criar flashcard" |
| **Questões** | Banco de questões no estilo VUNESP, com modos por matéria, tópico, artigo, aleatório, "só as que errei" e "não respondidas". Antes de responder, a tela mostra só o enunciado. Depois, mostra conceito, raciocínio e **cada alternativa com o dispositivo legal e o comentário** |
| **Simulados** | Completo (15/40/3/7/5, cronômetro de 5 h ou de 3h30 + 1h30 para a discursiva) e minissimulados. Resultado com nota de 0 a 10, acertos por bloco, habilitado ou eliminado e gráfico de evolução |
| **Discursiva** | 10 temas, editor com contador de linhas e palavras, cronômetro, autoavaliação pelos 8 critérios do edital, nota estimada de 0 a 40 (meta ≥ 24) e checklist das causas de nota zero |
| **Revisão** | Flashcards com repetição espaçada (SM-2), caderno de erros automático e todas as anotações |
| **Atualidades** | Registro de notícias (data, tema, resumo, fonte, tags), com flashcard opcional |
| **Trilha de domínio** | Nota de 0 a 100 por tópico do edital (teoria no cronograma, lei seca e acerto nas questões), nível de cada tópico e os 5 próximos passos, com link direto para a tela certa. Funciona sem internet e sem IA |
| **Tutor IA** (opcional) | Conversa com um tutor (Claude) que cita a lei, explica questões ("por que a C está errada?") e gera questões estilo VUNESP a partir do texto oficial que você colou. Também exporta seu material em Markdown para o [DeepTutor](docs/DEEPTUTOR.md) |
| **Configurações** | Tema claro, escuro ou do sistema, backup (exportar e restaurar), importação de questões e flashcards (JSON ou CSV) e nova geração do cronograma |

## Como rodar

Requer Node.js 20 ou superior.

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes (cronograma, nota/eliminação, SM-2, importação, trilha, tutor)
npm run build      # gera a versão final em dist/
npm run preview    # serve a versão final localmente
```

Para testar no celular na mesma rede Wi-Fi: `npm run dev -- --host` e abra o endereço "Network" que aparecer.

## Como publicar de graça

O build é estático (pasta `dist/`) e usa caminhos relativos e rotas com `#`, então funciona em qualquer hospedagem.

- **GitHub Pages:** já existe o workflow `.github/workflows/deploy-pages.yml`. No GitHub, vá em *Settings → Pages → Source: GitHub Actions* e faça push na branch `main`. O endereço fica `https://<usuario>.github.io/<repositorio>/`.
- **Netlify:** arraste a pasta `dist/` em app.netlify.com/drop, ou conecte o repositório com build `npm run build` e pasta `dist`.
- **Vercel:** importe o repositório. O preset "Vite" já vem com `npm run build` e `dist`.

### Instalar no celular

Abra o endereço publicado no Chrome (Android) e use o menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial"). No iPhone, use o Safari: Compartilhar → **Adicionar à Tela de Início**. Depois de aberto uma vez, o app funciona offline.

## Tutor IA (opcional)

Sem chave, a plataforma funciona como antes. Para ligar o tutor:

1. Crie uma chave da API em platform.claude.com. O uso é cobrado na conta da API, à parte da assinatura do Claude.
2. No app, vá em *Mais → Configurações → Tutor IA*, cole a chave e toque em *Salvar e testar*.

A chave fica só no aparelho (`localStorage`), **não** entra no backup e é enviada apenas para a API da Anthropic, direto do navegador, porque não há servidor. Por isso, não ative o tutor em aparelho compartilhado. Depois de ativado, o tutor aparece em *Mais → Tutor IA*, depois de responder cada questão e em cada tópico da *Lei seca*, onde também há o botão **Gerar questões com IA**. As questões geradas vão para o banco com a origem "gerada por IA – conferir com a lei seca".

Para usar o DeepTutor (tutor de código aberto que roda no computador), veja [docs/DEEPTUTOR.md](docs/DEEPTUTOR.md).

## Backup (importante)

Os dados ficam no IndexedDB do navegador do aparelho. **Faça backup toda semana**:
*Mais → Configurações → Exportar backup*. O arquivo `backup-oj-tjsp-AAAA-MM-DD.json` guarda tudo (cronograma, marcações, links, textos de lei colados, respostas, simulados, discursivas, flashcards, notícias e anotações).
Para trocar de celular: exporte no antigo, envie o arquivo para você mesmo (Drive, e-mail ou WhatsApp) e use *Restaurar backup* no novo.
Limpar os dados do navegador apaga o progresso.

## Importar questões

Use *Configurações → Importar questões*. Você pode escolher um arquivo `.json` ou `.csv`, ou colar o JSON direto no campo de texto. Questões com o mesmo `id` são substituídas, então dá para corrigir uma questão reimportando.

### Formato JSON (lista)

```json
[
  {
    "id": "cpc-252-001",
    "bloco": "II",
    "materia": "processo_civil",
    "topico": "cpc-13",
    "dispositivos": ["cpc:252"],
    "enunciado": "Nos termos do CPC, ...",
    "alternativas": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
    "gabarito": "B",
    "explicacao_conceito": "O que o instituto é...",
    "explicacao_raciocinio": "Como chegar na resposta / a pegadinha...",
    "fundamento_por_alternativa": {
      "A": { "texto_legal": "CPC, art. 252: \"...\"", "comentario": "Errada porque..." },
      "B": { "texto_legal": "...", "comentario": "Correta porque..." },
      "C": { "texto_legal": "...", "comentario": "..." },
      "D": { "texto_legal": "...", "comentario": "..." },
      "E": { "texto_legal": "...", "comentario": "..." }
    },
    "dificuldade": "media",
    "origem": "autoral estilo VUNESP"
  }
]
```

- `materia` (obrigatório) deve ser um destes ids: `portugues`, `penal`, `processo_penal`, `processo_civil`, `constitucional`, `administrativo`, `civil`, `leg_especial`, `nscgj`, `atualidades`, `matematica`, `raciocinio`, `informatica`. O `bloco` é definido automaticamente pela matéria.
- `topico` (opcional) é um id de tópico de `src/data/edital.json`. Em Configurações, o botão "Lista de matérias/tópicos" baixa todos.
- `dispositivos` (opcional) segue o formato `lei:artigo`, por exemplo `cpc:252`, `cpp:362`, `cp:327`, `cf:5`, `cc:71`, `nscgj:1050`, `cp:311-A`. Ele alimenta o modo "Por artigo".
- `origem`: use `"autoral estilo VUNESP"` para questões criadas por IA ou por você, e `"VUNESP real – 2023/TJSP"` só para questões reais de prova.
- Também é aceito `{ "questoes": [ ... ] }`.

### Formato CSV

Separador `;` (ou `,`), com cabeçalho na primeira linha e textos entre aspas quando houver `;`. Colunas:
`id;bloco;materia;topico;dispositivos;enunciado;A;B;C;D;E;gabarito;explicacao_conceito;explicacao_raciocinio;A_texto_legal;A_comentario;…;E_texto_legal;E_comentario;dificuldade;origem`
Em `dispositivos`, separe vários valores com `|`. Baixe o modelo em *Configurações → Modelo CSV*.

### Pedindo questões ao Claude

> "Gere 10 questões de múltipla escolha (A–E) no estilo VUNESP sobre CPC arts. 249 a 259 (citação por oficial, hora certa, edital), no formato JSON abaixo, com fundamento legal literal e comentário para cada alternativa. Marque `origem` como `autoral estilo VUNESP`. Use como base SOMENTE este texto oficial: [cole o texto da aba Lei seca]."

Depois, confira cada fundamento com o texto oficial antes de confiar na questão.

### Flashcards

JSON `[{ "frente": "...", "verso": "...", "materia": "processo_civil" }]` ou CSV com as colunas `frente;verso` (`materia` é opcional).

## Decisões técnicas

- **React + Vite + TypeScript + Tailwind:** a stack sugerida. É leve, rápida no celular e simples de manter.
- **Zustand + IndexedDB (`idb-keyval`):** estado global que se salva sozinho. O IndexedDB aguenta muito mais que o localStorage, o que importa porque os textos de lei colados ocupam espaço. Se o IndexedDB falhar, o app usa o localStorage.
- **HashRouter (rotas com `#`):** funciona no GitHub Pages e em qualquer hospedagem estática sem configurar redirecionamentos.
- **vite-plugin-pwa:** gera o manifest e o service worker, o que permite instalar o app e usá-lo offline. As atualizações são automáticas.
- **Sem bibliotecas de gráfico:** o gráfico de notas é SVG puro, para manter o app leve.
- **Lógica pura separada da interface** (`src/lib/`): cronograma, correção, SM-2 e importação ficam isolados e testados com Vitest.

## Regras implementadas

**Cronograma** (`src/lib/cronograma.ts`)
- De segunda a sábado: S1 (40 min) teoria ou videoaula do Bloco II · S2 (40 min) lei seca + questões do mesmo tópico · S3 (40 min) Português (3 de cada 5 dias) ou Bloco III (2 de cada 5).
- Bloco II: rodízio ponderado por `pesoEstudo` (CPC 10, CPP 7, NSCGJ 7, Penal 5, Civil 4, Constitucional 4, Administrativo 2, Leg. especial 2). Todos os tópicos aparecem uma vez. Os dias que sobram fazem uma 2ª passada só pelos tópicos marcados como `prioridade` (citação, intimação, penhora, avaliação, prisão, busca, mandados e o Cap. VII das NSCGJ).
- Domingo: revisão semanal (flashcards + caderno de erros, releitura da lei seca da semana, discursiva ou minissimulado em semanas alternadas).
- Sábado a cada 15 dias: simulado completo (o primeiro é em 12/12/2026).
- Últimos 14 dias (28/02 a 13/03): só revisão por matéria, minissimulados, discursiva às quartas e simulados completos aos domingos, no horário da prova. 13/03 é véspera, com revisão leve.
- **Adiar:** o conteúdo do dia e de todos os dias de estudo seguintes anda uma posição. Revisões, simulados e reta final não se movem. O último conteúdo antes da reta final, normalmente da 2ª passada, é descartado, e o app avisa qual foi.

**Simulado** (`src/lib/simulado.ts`)
- Nota de 0 a 10, com todas as questões de mesmo peso.
- Eliminado se a nota for < 5, ou se tiver < 50% em Português (8 de 15), ou < 50% em Específicos (20 de 40). Questão em branco conta como erro.

**SM-2** (`src/lib/sm2.ts`)
- Botões Errei (1), Difícil (3), Bom (4) e Fácil (5). Os intervalos são 1 dia, 6 dias e depois intervalo × EF. O EF nunca fica abaixo de 1,3.

## Sobre o conteúdo

- `src/data/edital.json` traz todo o conteúdo programático do Anexo VIII: blocos, matérias, tópicos e faixas de artigos (`"1-12"`, `"311-A"`, `"196, inciso XX"`). É fácil de editar, e as faixas são expandidas em artigos automaticamente.
- **Nenhum texto de lei vem pronto.** Cada lei tem o link para a fonte oficial (Planalto, ALESP, CNJ e o portal do TJSP para as NSCGJ). Você cola o texto oficial em cada artigo.
- Os artigos com letra dentro das faixas do edital que foram incluídos são CP 313-A, 313-B e 319-A e CPP 289-A. Outros podem ser adicionados na própria tela da lei ("Anotações do tópico → Adicionar dispositivo") depois de conferidos no texto oficial.
- As **15 questões de exemplo** servem só para demonstrar o funcionamento. Estão marcadas como "exemplo – conferir com a lei seca" e podem ser ocultadas em Configurações.
- Os roteiros da discursiva são autorais. Confira cada ponto no texto oficial.

## Estrutura

```
src/
  data/        edital.json · questoes-exemplo.json · discursiva.json
  lib/         cronograma · simulado · sm2 · importacao · edital · datas · progresso · types
  store/       store.ts (estado + persistência + backup)
  components/  Layout · ui · SessaoItem · QuestaoCard
  pages/       Painel · Cronograma · DiaDetalhe · LeiSeca · LeiDetalhe · Questoes ·
               Simulados · SimuladoExecucao · SimuladoResultado · Discursiva ·
               Revisao · Atualidades · Config · Mais
tests/         cronograma · simulado · sm2 · importacao
```
