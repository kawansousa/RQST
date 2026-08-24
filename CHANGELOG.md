# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [1.0.0] - 2026-08-23

Primeira versão pública do RQST. 🎉

### Adicionado
- Requisições HTTP `GET`, `POST`, `PUT`, `PATCH` e `DELETE` com query params, headers e body JSON (Monaco Editor).
- Autenticação por **Bearer Token** e **API Key** (por request ou herdada da coleção).
- **Coleções aninhadas** com `baseUrl`, headers padrão, auth padrão e variáveis próprias.
- **Ambientes** (environments) com variáveis `{{chave}}` substituídas em URL, headers, params, body e auth.
- **Mapa visual** (Visual Map): canvas com pan/zoom, anotações, links entre nós, execução de requests direto do mapa e undo.
- **Abas** de trabalho com layouts *single*, *split horizontal*, *split vertical* e *grid*.
- **Busca rápida** (`Ctrl+K`), **alternador de abas** (`Ctrl+Tab`) e filtro na sidebar (`Ctrl+F`).
- Copiar/colar/duplicar/renomear/mover requests e coleções via atalhos.
- Exportar request como **cURL** com um clique.
- Painel de resposta com status, tempo, tamanho, headers e JSON formatado.
- Histórico de requisições e **persistência automática** em disco (JSON local, sem conta, sem nuvem).
- Três temas (**Dark**, **Midnight**, **Light**), fonte e tamanho configuráveis.
- Pipeline de CI (typecheck + build) e Release automatizado para Windows, macOS e Linux.

### Corrigido
- Caminho do script de preload no build de produção (`index.mjs`), que impedia a ponte IPC de carregar no app empacotado.

[Unreleased]: https://github.com/kawansousa/RQST/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/kawansousa/RQST/releases/tag/v1.0.0
