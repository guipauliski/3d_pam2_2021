# Plataforma de Estudos – Oficial de Justiça TJSP (Edital 01/2026 – VUNESP)

Aplicação web pessoal, **mobile-first** e instalável no celular (PWA), para a preparação para o concurso de **Oficial de Justiça do TJSP**, com prova em **14/03/2027**.
Tudo fica salvo **no próprio aparelho**: não há servidor nem login.

## O que tem

| Tela | Para que serve |
|---|---|
| **Início** | Contagem regressiva, alerta fixo sobre alterações legislativas até março, "Hoje eu estudo" (sessões do dia e fase atual), meta semanal de discursivas, progresso do checklist VUNESP, campeões de incidência, card da CJ (cadastro de reserva, 8 discursivas corrigidas), progresso por bloco e matéria e alerta quando um bloco eliminatório fica abaixo de 50% nos simulados |
| **Cronograma** | Por fases, de 05/12/2026 a 13/03/2027 (datas editáveis): núcleo do mandado, resto do Bloco II por incidência, simulados e revisão, e discursiva 2x por semana. 2 h por dia. Você pode marcar sessões e dias como feitos, adiar com remanejamento automático, editar tópicos e anotar |
| **Lei seca** | Todos os artigos cobrados no Anexo VIII, agrupados por tópico, com mapa de calor da incidência 2023/2024, selos "Caiu em 2023 / 2024 / nos dois", filtro "só artigos que já caíram", link para a fonte oficial, texto de cada artigo já incluído (com exemplo prático), campo para anotações, status (não lido / lido / revisado / dominado), anotações e "Criar flashcard" |
| **Questões** | Banco de questões no estilo VUNESP, com modos por matéria, tópico, artigo, aleatório, "só as que errei" e "não respondidas", com filtros por tipo (lei seca, caso, conceito) e armadilha, e acerto por tipo e por armadilha. Antes de responder, a tela mostra só o enunciado. Depois, mostra conceito, raciocínio e **cada alternativa com o dispositivo legal e o comentário** |
| **Simulados** | Completo (15/40/3/7/5; Bloco II montado por faixa e incidência; cronômetro de 5 h com aviso em 3h20 para a discursiva) e minissimulados. Resultado com nota de 0 a 10, acertos por bloco e por matéria, critérios de desempate, habilitado ou eliminado e gráfico de evolução |
| **Discursiva** | 13 temas (os de cumprimento de mandado primeiro), linhas e valor por questão configuráveis, meta de 2 respostas por semana, editor com contador de linhas e palavras, cronômetro, autoavaliação pelos 8 critérios do edital, nota estimada (meta: 60% do valor) e checklist das causas de nota zero |
| **Revisão** | Flashcards com repetição espaçada (SM-2), caderno de erros automático e todas as anotações |
| **Conteúdo obrigatório** | Artigos do Bloco II classificados em Obrigatório / Alta / Média / Baixa chance de cair em 2026, com o texto da lei embutido, status de estudo e filtro por matéria (veja “Fonte dos dados de incidência”) |
| **Checklist VUNESP** | Revisão marcada item a item: prazos, frações, idades e listas fechadas de cada faixa; pares de institutos vizinhos; temas fixos das Q71–Q73; NSCGJ sobre mandados; Estatuto SP; EPD; Lei 11.608/2003 |
| **Atualidades** | Registro de notícias (data, tema, resumo, veículo, link, tags), filtro por mês e por tag, destaque do EPD (prioridade alta), flashcard opcional |
| **Configurações** | Tema claro, escuro ou do sistema, backup (exportar e restaurar), importação de questões e flashcards (JSON ou CSV) e nova geração do cronograma |

## Como rodar

Requer Node.js 20 ou superior.

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes (cronograma, nota/eliminação, SM-2, importação)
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
    "origem": "autoral estilo VUNESP",
    "tipo": "lei_seca",
    "armadilha": "prazo"
  }
]
```

- `materia` (obrigatório) deve ser um destes ids: `portugues`, `penal`, `processo_penal`, `processo_civil`, `constitucional`, `administrativo`, `civil`, `leg_especial`, `nscgj`, `atualidades`, `matematica`, `raciocinio`, `informatica`. O `bloco` é definido automaticamente pela matéria.
- `topico` (opcional) é um id de tópico de `src/data/edital.json`. Em Configurações, o botão "Lista de matérias/tópicos" baixa todos.
- `dispositivos` (opcional) segue o formato `lei:artigo`, por exemplo `cpc:252`, `cpp:362`, `cp:327`, `cf:5`, `cc:71`, `nscgj:1050`, `cp:311-A`. Ele alimenta o modo "Por artigo".
- `origem`: use `"autoral estilo VUNESP"` para questões criadas por IA ou por você, e `"VUNESP real – 2023/TJSP"` só para questões reais de prova.
- `tipo` (opcional): `lei_seca`, `caso` ou `conceito`. O perfil da prova (2023/2024) é 57% lei seca, 41% caso e 3% conceito; jurisprudência caiu uma vez só.
- `armadilha` (opcional): `prazo`, `fracao`, `idade`, `lista_fechada`, `instituto_vizinho`, `troca_titular` ou `outra`. A aba Questões mostra o acerto por tipo e por armadilha. A armadilha só aparece depois da resposta.
- Também é aceito `{ "questoes": [ ... ] }`.

### Formato CSV

Separador `;` (ou `,`), com cabeçalho na primeira linha e textos entre aspas quando houver `;`. Colunas:
`id;bloco;materia;topico;dispositivos;enunciado;A;B;C;D;E;gabarito;explicacao_conceito;explicacao_raciocinio;A_texto_legal;A_comentario;…;E_texto_legal;E_comentario;dificuldade;origem;tipo;armadilha`
Em `dispositivos`, separe vários valores com `|`. Baixe o modelo em *Configurações → Modelo CSV*.

### Pedindo questões ao Claude

> "Gere 10 questões de múltipla escolha (A–E) no estilo VUNESP sobre CPC arts. 249 a 259 (citação por oficial, hora certa, edital), no formato JSON abaixo, com fundamento legal literal e comentário para cada alternativa, preenchendo `tipo` e `armadilha`. Marque `origem` como `autoral estilo VUNESP`. Nunca invente texto de lei. Use como base SOMENTE este texto oficial: [cole o texto da aba Lei seca]."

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

**Cronograma por fases** (`src/lib/cronograma.ts`; datas editáveis em *Cronograma → Fases*)
- **Núcleo do mandado (05/12 a 20/12/2026):** CPC 149–155, 238–275, 830–846, 870–875; CPP 218–225, 240–250, 283–303, 351–372; Res. CNJ 354; LEF; NSCGJ Cap. VII (994 a 1.091-A).
- **Resto do Bloco II (21/12/2026 a 31/01/2027):** rodízio ponderado pelas questões projetadas para 2026 e pela incidência 2023/2024 (dentro da matéria, primeiro as faixas que mais caíram). Constitucional e Administrativo abrem a fase e voltam em revisões frequentes. Todos os tópicos aparecem ao menos uma vez.
- **Simulados e revisão (01/02 a 13/03/2027):** simulado completo todo domingo, no horário da prova. Nos outros dias, revisão por matéria com as faixas de maior incidência e minissimulado. 13/03 é véspera.
- **Discursiva (05/12 a 07/03):** 2 respostas por semana, na quarta e no domingo, com cronômetro.
- **Dia de estudo (2 h):** dois tópicos do Bloco II (40 min cada, lei seca + teoria + questões), Português (20 min) e Conhecimentos Gerais (20 min). Português entra em todo dia de estudo, porque menos de 8 de 15 elimina. Na quarta com discursiva, os 40 min finais são da resposta.
- Domingo nas fases 1 e 2: revisão semanal. Sábado a cada 15 dias: simulado completo (o primeiro é em 12/12/2026).
- **Regerar sem perder progresso:** ao mudar as fases (ou ao migrar da versão 1), dias concluídos ou com alguma sessão feita ficam exatamente como estavam. Anotações e links de vídeo passam para o dia novo da mesma data. Tópicos já estudados vão para o fim da fila.
- **Adiar:** o conteúdo do dia e de todos os dias de estudo seguintes anda uma posição. Revisões e simulados não se movem. O último conteúdo de estudo é descartado, e o app avisa qual foi.

**Simulado** (`src/lib/simulado.ts`)
- Nota de 0 a 10, com todas as questões de mesmo peso.
- Eliminado se a nota for < 5, ou se tiver < 50% em Português (8 de 15), ou < 50% em Específicos (20 de 40). Questão em branco conta como erro.
- **Bloco II com 40 questões:** Penal 6, Processo Penal 6, Processo Civil 6, Constitucional 5, Administrativo 5, Civil 6, Legislação Especial + NSCGJ 6. A distribuição é configurável na tela de simulados. Dentro da matéria, uma questão por faixa antes de repetir faixa, em ordem crescente de artigo. Legislação Especial fecha o bloco na ordem LEF → CNJ 354 (art. 8º) → taxa judiciária → NSCGJ. Se faltar questão numa matéria, o app completa com sobras das outras.
- **Tempo:** cronômetro de 5 h no total, com sugestão de 3h20 para a objetiva e 1h20 para a discursiva (o cronômetro avisa a hora de passar). Os três tempos são configuráveis.
- **Resultado:** mostra os critérios de desempate (acertos no Bloco II e em Português) e o acerto por matéria do Bloco II.

**Dados salvos e migração** (`src/lib/dados.ts`)
- Versão 2. Dados da versão 1, no IndexedDB ou num backup antigo, são migrados ao abrir o app ou ao restaurar o backup. A migração cria as fases, o checklist VUNESP e as configurações de simulado e discursiva, e regera o cronograma a partir de 05/12/2026 sem apagar dias feitos. Nada do resto é alterado.

**SM-2** (`src/lib/sm2.ts`)
- Botões Errei (1), Difícil (3), Bom (4) e Fácil (5). Os intervalos são 1 dia, 6 dias e depois intervalo × EF. O EF nunca fica abaixo de 1,3.

## Fonte dos dados de incidência

Raio-X do Edital, Aprovação Tribunais, 24/11/2026 (Raio-X do Edital – Oficial de Justiça TJSP 2026).

- Os dados ficam em `src/data/edital.json`:
  - `incidenciaMaterias`: questões observadas em 2023 e 2024 e projeção 2026.
  - `faixasBlocoII`: cada faixa do Anexo VIII com `incidencia: { "2023": n, "2024": n, "dispositivosCobrados": [...] }`.
- No Raio-X, as NSCGJ contam dentro de Legislação Especial.
- **Observado nas duas provas:** Penal 9, Processo Penal 9 e as demais matérias 8 cada.
- **Projeção 2026 (40 questões):** Penal ≈ 6, Processo Penal ≈ 6, demais ≈ 5 a 6.
- **Campeões de incidência:** Estatuto dos Servidores de SP (11), NSCGJ (9), CF arts. 1º a 16 (7). O EPD caiu 2 vezes por ano em Atualidades.
- **Onde aparece no app:**
  - Selos "Caiu em 2023", "Caiu em 2024" e "Caiu nos dois" nos artigos da lei seca.
  - Filtro "só artigos que já caíram".
  - Mapa de calor por faixa: 1–2, 3–4 e 5+ questões.
  - Card de campeões no painel.
  - Pesos do cronograma e montagem dos simulados.
- **Lacunas do Raio-X:**
  - Quando ele cita um tema sem artigo (por exemplo, "lesões recíprocas" ou "carga única"), isso vai em `observacao` e não gera selo.
  - Em Improbidade, os arts. 9º a 11 e 13 aparecem sem separação por ano: o selo diz "Caiu em 2023/2024".
  - A faixa CPC 77–112 não consta do Raio-X e foi registrada com zero questões.
- Se sair um Raio-X novo, edite só esses dois blocos do `edital.json`. Os testes (`tests/incidencia.test.ts`) conferem se as somas por matéria batem.

### Como a chance de cair é calculada (Conteúdo obrigatório)

1. Cada matéria do Raio-X tem a projeção de questões para 2026.
2. A fatia de uma faixa é a sua participação nas questões de 2023 e 2024 da matéria, suavizada com +0,5 questão por faixa (faixa que nunca caiu não fica com chance zero).
3. Chance de a faixa ter ao menos 1 questão em 2026 = 1 − (1 − fatia)^(questões projetadas). Faixa com ≥ 70% → Obrigatório; 55–69% → Alta; 35–54% → Média; < 35% → Baixa.
4. O artigo parte do nível da faixa: caiu em 2023 e 2024 → sempre Obrigatório; caiu em um ano → sobe um nível; está no checklist VUNESP → fica no nível da faixa; nunca caiu → desce um nível.

É uma estimativa estatística a partir de duas provas, não uma garantia. O código está em `src/lib/prioridade.ts`.

## Sobre o conteúdo

- `src/data/edital.json` traz todo o conteúdo programático do Anexo VIII: blocos, matérias, tópicos e faixas de artigos (`"1-12"`, `"311-A"`, `"196, inciso XX"`). É fácil de editar, e as faixas são expandidas em artigos automaticamente.
- **O texto dos artigos já vem incluído** (`src/data/textos-lei.json`, carregado sob demanda): é o mesmo texto da aba Lei Seca do app, com rubricas, incisos, parágrafos e exemplos práticos, gerado por `python3 scripts/gerar-textos-lei.py <leiseca.json>`. Todos os artigos do edital têm texto (o teste `tests/textos.test.ts` confere). Cada lei mantém o link para a fonte oficial (Planalto, ALESP, CNJ e portal do TJSP) para conferir alterações recentes. O campo do artigo virou espaço para as suas anotações.
- Os artigos com letra dentro das faixas do edital que foram incluídos são CP 313-A, 313-B e 319-A e CPP 28-A e 289-A. Outros podem ser adicionados na própria tela da lei ("Anotações do tópico → Adicionar dispositivo") depois de conferidos no texto oficial.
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
