# Usar o DeepTutor junto com a plataforma

O [DeepTutor](https://github.com/HKUDS/DeepTutor) (HKUDS, licença Apache 2.0) é um tutor de IA de código aberto. Ele roda no seu computador, com um servidor Python e uma interface web. Ele não substitui a plataforma: use a plataforma para o cronograma, a lei seca, as questões e os simulados, e o DeepTutor para conversar com o seu próprio material.

> Os comandos abaixo seguem o README do DeepTutor em dezembro de 2026. Se algo tiver mudado, vale o que estiver no README oficial.

## 1. Instalar o DeepTutor (no computador)

Você precisa de **uma** destas opções:

- **Docker:** `docker run -p 3782:3782 ghcr.io/hkuds/deeptutor:latest` e abra `http://localhost:3782`.
- **Python 3.11+ (pip):**
  ```bash
  pip install -U "deeptutor[full]"
  deeptutor init
  deeptutor start
  ```

Na primeira abertura, vá em *Settings* e configure o modelo de IA:

- **Uma chave de API** (por exemplo, a mesma chave da Claude que você usa no Tutor IA da plataforma), ou
- **Um modelo local e gratuito**, rodando no próprio computador (LM Studio, llama.cpp ou vLLM). Fica mais lento e erra mais em direito.

## 2. Levar o seu material para o DeepTutor

1. Na plataforma, abra **Mais → Tutor IA → Usar com o DeepTutor** e toque em **Material em um arquivo (.md)** ou **Um arquivo por matéria**.
2. O material inclui:
   - `00-perfil-do-aluno.md`: o concurso, os blocos, os tópicos em que você está mais fraco (da Trilha de domínio) e como você quer ser ajudado.
   - Um arquivo por matéria, com os tópicos e artigos do edital, **os textos oficiais que você colou na Lei seca**, suas anotações e o caderno de erros.
3. No DeepTutor, crie uma **base de conhecimento** (por exemplo, "OJ TJSP") e envie os arquivos.
4. Para conferir a letra da lei, envie também os PDFs oficiais (CPC, CPP, CP, NSCGJ etc.) baixados das fontes indicadas na Lei seca.

Quanto mais artigos você colar na Lei seca, melhor o DeepTutor responde, porque ele cita o trecho de onde tirou a resposta.

## 3. O que pedir

- Modo **Chat** ou **Solve**: "Explique a citação com hora certa com base nos meus arquivos e cite o artigo."
- Modo **Quiz**: "Crie 5 questões estilo VUNESP sobre o tópico que está pior no meu perfil."
- Modo **Mastery Path**: use o `00-perfil-do-aluno.md` como ponto de partida.

As questões geradas no DeepTutor podem entrar na plataforma: peça a ele a saída no formato JSON do README e importe em **Configurações → Importar questões**.

## 4. Atualizar

Exporte o material de novo a cada uma ou duas semanas (o caderno de erros e o domínio mudam) e substitua os arquivos na base de conhecimento.

## Privacidade

O material exportado tem só os seus dados de estudo: anotações, textos de lei e respostas. Ele vai para onde você enviar. No DeepTutor com um modelo local, nada sai do seu computador. Com uma chave de API, o conteúdo vai para o provedor do modelo.
