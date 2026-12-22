# Mesa de Campanha · protótipo

Protótipo navegável de uma ferramenta de apoio à fiscalização de campanhas (eventos e condomínios). A fiscal envia tudo o que recebeu de uma campanha (pastas, ZIP, links e fotos da vistoria) e recebe de volta a planilha por estande, um cartão por empresa e uma triagem em que os casos críticos vêm primeiro e os regulares podem ser confirmados em lote. Cada alerta mostra o porquê.

**A máquina confere, a fiscal decide.** Os alertas são indicações para análise, nunca prova de infração.

> Todos os dados são fictícios (pessoas, empresas, CNPJs, registros e documentos). As consultas às bases são simuladas. Não há servidor: tudo roda no navegador.

## Como abrir

**Online:** depois de publicar no GitHub Pages, o site fica em `https://<usuario>.github.io/<repositorio>/`.

**No computador:** baixe o repositório e abra `index.html` no navegador. Também funciona com um servidor local:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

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
404.html          erro 404 do GitHub Pages
css/app.css       estilos
js/sessao.js      sessão de demonstração e armazenamento local
js/app.js         dados fictícios, telas e ações
img/favicon.svg
```

Sem dependências nem etapa de build. A única chamada externa é a fonte Inter, do Google Fonts; sem ela, o navegador usa a fonte do sistema.

## Publicar no GitHub Pages

1. Em **Settings › Pages**, em *Build and deployment*, escolha **Deploy from a branch**.
2. Selecione a branch `main` e a pasta `/ (root)` e salve.
3. Em um ou dois minutos o endereço aparece no topo da mesma página.

## O que ainda não existe (próximas etapas)

- Autenticação real e perfis de acesso.
- Processamento real dos arquivos (conversão, OCR, leitura de carimbo e logomarca, remoção de duplicados).
- Integração com as bases (API do CAU, Receita) e consulta assistida a CREA e CFT.
- Banco de dados compartilhado entre fiscais e registro de auditoria no servidor.
- App de vistoria instalável, com sincronização de fotos.
