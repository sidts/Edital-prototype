# Mesa de Campanha · protótipo

Protótipo navegável de uma ferramenta de apoio à fiscalização de campanhas (eventos e condomínios). A fiscal envia tudo o que recebeu de uma campanha (pastas, ZIP, links e fotos da vistoria) e recebe de volta a planilha por estande, um cartão por empresa e uma triagem em que os casos críticos vêm primeiro e os regulares podem ser confirmados em lote. Cada alerta mostra o porquê.

**A máquina confere, a fiscal decide.** Os alertas são indicações para análise, nunca prova de infração.

> Todos os dados são fictícios (pessoas, empresas, CNPJs, registros e documentos). As consultas às bases são simuladas, menos a de CNPJ no modo servidor.

O mesmo site roda de dois jeitos:

- **Estático**: sem servidor, tudo fica no navegador.
- **Com servidor** (local ou Fly.io): backend em Elixir/Phoenix, na pasta `server/`.

## Como abrir

Baixe o repositório e abra `index.html` no navegador. Também funciona com um servidor local:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

## Modo servidor

O que passa a funcionar de verdade:

- **Dados compartilhados:** decisões, pendências, consultas e histórico ficam num banco SQLite e aparecem para os outros fiscais em poucos segundos. Se dois fiscais mudam o mesmo item, vale a última mudança; o histórico guarda as duas.
- **Envio de arquivos:** avulsos, pastas e ZIP, até 100 MB por arquivo (um ZIP pode ter até 300 MB e 2.000 arquivos depois de aberto). Duplicados são achados pelo conteúdo, e o estande, pelo número no nome ou na pasta.
- **Leitura dos arquivos:** o servidor lê PDF, DOCX, TXT e, por OCR, imagens e PDFs escaneados. Tira autor, registro, montadora, CNPJ, expositor, RRT e atividade, encaixa o arquivo pelo estande citado no texto e gera os alertas das regras 1, 4, 5 e 6, cada um com o trecho de origem. São regras fixas, sem IA. As regras 2 e 3 dependem de consulta aos conselhos e ficam para a fiscal.
- **Consulta de CNPJ:** dados públicos da Receita via BrasilAPI, com cache de 24 horas, na aba Empresas.

Nos estandes com arquivos enviados, os dados lidos substituem os fictícios. Os outros continuam com os dados da demonstração.

Para experimentar, envie a pasta `exemplos/Feira de exemplo`: são 14 arquivos fictícios, com um projeto sem RRT, um RRT só de execução, uma planta escaneada, arquivos sem número no nome e cópias.

### Na sua máquina

Com Elixir 1.17 ou mais novo. Para ler PDF e imagem, instale também `poppler-utils`, `tesseract-ocr` e `tesseract-ocr-por`; a imagem Docker já traz os três.

```bash
cd server
mix setup
mix mesa.usuario ana@exemplo.org "Ana Souza"   # cria a conta e mostra a senha
mix phx.server   # http://localhost:4000
mix test
```

Com Docker, igual ao que vai para o Fly:

```bash
echo "SECRET_KEY_BASE=$(openssl rand -hex 48)" > .env
docker compose up -d --build   # http://localhost:4000
docker compose exec mesa usuario ana@exemplo.org "Ana Souza"
```

### No Fly.io

```bash
fly apps create mesa-de-campanha
fly secrets set SECRET_KEY_BASE="$(openssl rand -hex 48)"
fly deploy --ha=false
fly ssh console -C 'usuario ana@exemplo.org "Ana Souza"'
```

### Contas

`/` é a tela de login; quem já entrou vai direto para `/campanha`. Não há cadastro aberto: o comando `usuario EMAIL "NOME"` cria a conta e mostra a senha. Repetir o comando troca a senha e encerra as sessões; `usuario remover EMAIL` remove. A sessão dura 14 dias, e o histórico registra sempre o nome de quem está logado.

Banco e arquivos ficam num volume, por isso roda uma máquina só.

## O que dá para fazer

| Tela | O que tem |
|---|---|
| Entrada (`login.html`) | Login com conta desabilitado (placeholder) e entrada no modo demonstração escolhendo um perfil de fiscal |
| Visão geral | O que fazer primeiro, triagem da campanha, andamento e atividade recente |
| Estandes | Quadro de triagem (críticos, dúvidas, regulares) e modo planilha com busca, filtros, ordenação e exportação CSV |
| Painel do estande | Alertas com evidência, campos extraídos com a origem destacada no documento, checklist das 6 infrações, consultas às bases com evidência |
| Empresas | Um cartão por empresa, variações de nome, alerta da empresa decidido uma vez para todos os estandes, fiscal responsável |
| Pendências e saídas | Arquivos sem estande, regra a partir das correções, rascunho do relatório e e-mails consolidados por empresa |
| Adicionar arquivos | Upload, link de pasta, contagem de duplicados e encaixe por número do estande no nome do arquivo |
| App de vistoria | Versão de celular: escolher o estande, ver o que a documentação diz e fotografar, com fila sem internet |
| Histórico | Registro de todas as ações e consultas |

Funções acrescentadas neste repositório:

- **Sessão de demonstração:** entrada e saída, com o nome da fiscal nos registros do histórico.
- **Progresso guardado:** decisões, consultas assistidas, arquivos e histórico ficam no `localStorage` do navegador e voltam ao recarregar. O botão **Reiniciar demo** apaga tudo e volta aos dados iniciais.
- **Downloads:** planilha em CSV (abre no Excel), rascunho do relatório e e-mails em `.txt`.
- **Páginas de erro:** `404.html` para endereços inexistentes no site, tela "página não encontrada" para rotas internas desconhecidas e tela de falha com opção de recarregar ou reiniciar a demonstração.

## Estrutura

```
index.html        aplicação (rotas por # na URL)
login.html        tela de entrada
404.html          página de erro 404
css/app.css       estilos
js/sessao.js      sessão de demonstração e armazenamento local
js/app.js         dados fictícios, telas e ações
js/modo.js        diz se há servidor (o backend responde este arquivo com `true`)
js/servidor.js    sincronização, envio de arquivos e consulta de CNPJ
server/           backend Phoenix
exemplos/         pasta fictícia para testar o envio
img/favicon.svg
```

O frontend não tem dependências nem etapa de build. A única chamada externa é a fonte Inter, do Google Fonts; sem ela, o navegador usa a fonte do sistema.

## O que ainda não existe (próximas etapas)

- Perfis de acesso (hoje todas as contas podem tudo) e troca de senha pela tela.
- Leitura de logomarca, de manuscritos e de documentos fora dos formatos mais comuns.
- Integração com a API do CAU e consulta assistida a CREA e CFT.
- Importação por link de pasta.
- Envio das fotos da vistoria (ainda simulado).
- App de vistoria instalável, com sincronização de fotos.
