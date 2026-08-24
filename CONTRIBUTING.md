# Contribuindo com o RQST

Obrigado pelo interesse! Este guia explica como preparar o ambiente, o fluxo de trabalho e o que esperamos de um PR.

## Pré-requisitos

- **Node.js 20+** e **npm 10+**
- Git
- No Windows, o [Build Tools for Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) pode ser necessário para o `electron-builder`.

## Preparando o ambiente

```bash
git clone https://github.com/kawansousa/RQST.git
cd RQST
npm ci
npm run dev
```

## Scripts úteis

| Script | O que faz |
| --- | --- |
| `npm run dev` | Sobe o app com hot-reload (main, preload e renderer) |
| `npm run typecheck` | Verifica tipos dos projetos `node` e `web` |
| `npm run build` | Compila para `out/` |
| `npm run package` | Gera o instalador da plataforma atual em `dist/` |
| `npm run package:win` / `:mac` / `:linux` | Gera o instalador de uma plataforma específica |

## Fluxo de trabalho

1. Abra uma issue descrevendo o bug ou a proposta (ou comente numa existente).
2. Crie um branch a partir de `main`: `feat/nome-curto`, `fix/nome-curto`, `docs/nome-curto`.
3. Faça commits pequenos e descritivos. Sugerimos o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/):
   - `feat: adiciona suporte a GraphQL`
   - `fix: corrige substituição de variáveis no body`
   - `docs: atualiza README`
4. Garanta que `npm run typecheck` e `npm run build` passam.
5. Atualize a seção **Unreleased** do `CHANGELOG.md`.
6. Abra o PR preenchendo o template. O CI roda automaticamente.

## Padrões de código

- TypeScript estrito (`strict`, `noUnusedLocals`, `noUnusedParameters`).
- Componentes React funcionais com hooks; estado global no Zustand (`src/renderer/src/store`).
- Estilização com Tailwind e variáveis CSS de tema (`--bg-main`, `--text-main`, etc.) — não use cores fixas em componentes.
- Toda comunicação main ↔ renderer passa pelo `preload` via `contextBridge`. Nunca habilite `nodeIntegration`.
- Tipos compartilhados vivem em `src/shared/types.ts`.

## Publicando uma versão (mantenedores)

1. Atualize a versão em `package.json` e mova o conteúdo de *Unreleased* para uma nova seção no `CHANGELOG.md`.
2. Commit: `chore(release): vX.Y.Z`.
3. Tag e push:
   ```bash
   git tag vX.Y.Z
   git push origin main --tags
   ```
4. O workflow **Release** compila para Windows, macOS e Linux e publica os binários na aba *Releases*.
