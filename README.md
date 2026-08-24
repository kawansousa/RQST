<div align="center">

<img src="build/icon.png" alt="RQST" width="120" />

# RQST

**Cliente de API desktop, rápido e offline-first.**
Coleções aninhadas, ambientes com variáveis, mapa visual das suas APIs e editor Monaco — sem conta, sem nuvem, seus dados ficam na sua máquina.

[![CI](https://github.com/kawansousa/RQST/actions/workflows/ci.yml/badge.svg)](https://github.com/kawansousa/RQST/actions/workflows/ci.yml)
[![Release](https://github.com/kawansousa/RQST/actions/workflows/release.yml/badge.svg)](https://github.com/kawansousa/RQST/actions/workflows/release.yml)
[![Latest release](https://img.shields.io/github/v/release/kawansousa/RQST?display_name=tag&sort=semver)](https://github.com/kawansousa/RQST/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/kawansousa/RQST/total)](https://github.com/kawansousa/RQST/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey)

[Download](#-download) · [Funcionalidades](#-funcionalidades) · [Primeiros passos](#-primeiros-passos) · [Atalhos](#%EF%B8%8F-atalhos) · [Desenvolvimento](#-desenvolvimento) · [Arquitetura](#-arquitetura) · [Contribuir](#-contribuindo)

</div>

---

## 📖 Sumário

- [Por que RQST?](#-por-que-rqst)
- [Funcionalidades](#-funcionalidades)
- [Download](#-download)
- [Primeiros passos](#-primeiros-passos)
- [Variáveis e ambientes](#-variáveis-e-ambientes)
- [Atalhos](#%EF%B8%8F-atalhos)
- [Onde os dados ficam](#-onde-os-dados-ficam)
- [Desenvolvimento](#-desenvolvimento)
- [Arquitetura](#-arquitetura)
- [Segurança](#-segurança)
- [Releases e CI/CD](#-releases-e-cicd)
- [Roadmap](#-roadmap)
- [Contribuindo](#-contribuindo)
- [Licença](#-licença)

## 💡 Por que RQST?

Ferramentas populares de API viraram produtos pesados, presos a login e sincronização em nuvem. O RQST nasceu como uma alternativa **leve, local e direta ao ponto**:

| | RQST |
| --- | --- |
| **Sem conta** | Abra e use. Nada é enviado para servidores de terceiros. |
| **Offline-first** | Tudo é salvo num único arquivo JSON na sua máquina — fácil de versionar ou fazer backup. |
| **Coleções como você pensa** | Pastas aninhadas com `baseUrl`, headers, auth e variáveis herdados pelos filhos. |
| **Mapa visual** | Veja suas coleções e requests como um diagrama navegável, com anotações e links. |
| **Editor de verdade** | Body JSON no Monaco Editor (o mesmo do VS Code), com highlight e formatação. |
| **Multiplataforma** | Instaladores nativos para Windows, macOS e Linux, gerados a cada release. |

## ✨ Funcionalidades

### Requisições
- Métodos `GET`, `POST`, `PUT`, `PATCH` e `DELETE`
- Query params e headers em editor chave/valor
- Body JSON com **Monaco Editor** (highlight, auto-indentação, validação)
- Autenticação **Bearer Token** e **API Key** (por request ou herdada da coleção)
- Cancelamento da request em andamento e timeout de 30 s
- Exportar como **cURL** com um clique

### Resposta
- Status, tempo de resposta e tamanho do payload
- JSON formatado com highlight
- Headers da resposta
- Copiar corpo da resposta para a área de transferência

### Organização
- **Coleções aninhadas** (pastas dentro de pastas) com configurações herdadas: `baseUrl`, headers padrão, auth padrão e variáveis
- **Ambientes** (dev, staging, prod…) com variáveis `{{chave}}`
- Copiar, colar, duplicar, renomear e mover requests/coleções entre pastas
- Histórico automático de requisições
- **Busca rápida global** (`Ctrl+K`) e filtro na sidebar (`Ctrl+F`)

### Workspace
- **Abas** de requests e de configurações de coleção
- Layouts **single**, **split horizontal**, **split vertical** e **grid** para comparar respostas lado a lado
- **Alternador de abas** estilo Alt+Tab (`Ctrl+Tab`)
- Sidebar recolhível (`Ctrl+B`)

### Mapa visual
- Canvas com **pan e zoom** mostrando coleções e requests como nós
- **Anotações** de texto com cor, tamanho e largura ajustáveis
- **Links** entre anotações e nós (top/bottom/left/right)
- Executar requests direto do mapa, com status inline
- Arranjo automático e **desfazer**

### Personalização
- Temas **Dark**, **Midnight** e **Light**
- Fonte e tamanho da fonte configuráveis
- Larguras da sidebar e do painel de resposta persistidas

## 📦 Download

Baixe o instalador da sua plataforma na página de [**Releases**](https://github.com/kawansousa/RQST/releases/latest):

| Plataforma | Arquivo | Observações |
| --- | --- | --- |
| **Windows 10/11** | `RQST-x.y.z-win-x64.exe` (instalador NSIS) ou versão *portable* | O SmartScreen pode avisar por o binário não ser assinado — clique em **Mais informações → Executar assim mesmo**. |
| **macOS 12+** | `RQST-x.y.z-mac-arm64.dmg` (Apple Silicon) ou `RQST-x.y.z-mac-x64.dmg` (Intel) | O app não é notarizado. Na primeira abertura, clique com o botão direito → **Abrir**, ou rode `xattr -cr /Applications/RQST.app`. |
| **Linux** | `RQST-x.y.z-linux-x86_64.AppImage` ou `RQST-x.y.z-linux-amd64.deb` | AppImage: `chmod +x RQST-*.AppImage && ./RQST-*.AppImage`. Deb: `sudo apt install ./RQST-*.deb`. |

> Os binários são gerados automaticamente pelo workflow [Release](.github/workflows/release.yml) a partir de uma tag `vX.Y.Z`, então cada arquivo corresponde exatamente ao código daquela tag.

## 🚀 Primeiros passos

1. **Crie uma coleção** — botão `+` na sidebar (ou `Ctrl+N` para uma request na coleção selecionada).
2. **Configure a coleção** — clique no ícone de engrenagem e defina o `baseUrl` (ex.: `https://api.exemplo.com`), headers padrão e autenticação. Tudo é herdado pelas requests e subcoleções.
3. **Crie uma request** — escolha o método, digite a rota (`/users/{{userId}}`), adicione params/headers/body.
4. **Envie** com `Ctrl+Enter` e veja status, tempo, tamanho e o JSON formatado no painel de resposta.
5. **Crie um ambiente** — no seletor de ambientes, adicione `dev`/`prod` com variáveis diferentes e alterne entre eles sem editar as requests.
6. **Abra o mapa visual** para enxergar a estrutura da API, anotar e executar requests direto do diagrama.

## 🔧 Variáveis e ambientes

Use `{{nome}}` em qualquer lugar: URL, `baseUrl`, params, headers, body e campos de auth.

```
GET {{baseUrl}}/users/{{userId}}
Authorization: Bearer {{token}}
```

**Ordem de resolução** (o último vence):

1. Variáveis do **ambiente ativo**
2. Variáveis da **coleção raiz**
3. Variáveis de cada **subcoleção** no caminho até a request (a mais próxima da request tem prioridade)

O `baseUrl` segue a mesma regra: vale o da coleção mais próxima. Uma request pode ignorar o `baseUrl` herdado marcando **Disable base URL** (útil quando a URL já é absoluta e começa com `http`).

## ⌨️ Atalhos

| Atalho | Ação |
| --- | --- |
| `Ctrl` + `Enter` | Enviar request |
| `Ctrl` + `N` | Nova request |
| `Ctrl` + `K` | Busca rápida (requests e coleções) |
| `Ctrl` + `F` | Filtrar sidebar |
| `Ctrl` + `B` | Mostrar / ocultar sidebar |
| `Ctrl` + `Tab` | Alternar entre abas abertas |
| `Ctrl` + `C` / `Ctrl` + `V` | Copiar / colar (duplicar) item selecionado na sidebar |
| `F2` | Renomear item selecionado |
| `Delete` | Excluir item selecionado (com confirmação) |
| `Esc` | Fechar modais e busca |

> No macOS, `Ctrl` pode ser substituído por `⌘`.

## 💾 Onde os dados ficam

Tudo (coleções, histórico, ambientes, anotações e preferências) é gravado num único arquivo JSON legível:

| SO | Caminho |
| --- | --- |
| Windows | `%APPDATA%\RQST\insomnia-data.json` |
| macOS | `~/Library/Application Support/RQST/insomnia-data.json` |
| Linux | `~/.config/RQST/insomnia-data.json` |

Para fazer backup ou migrar de máquina, basta copiar esse arquivo. Em modo de desenvolvimento (`npm run dev`) a pasta é `rqst` em vez de `RQST`.

## 🧑‍💻 Desenvolvimento

### Requisitos

- **Node.js 20+** e **npm 10+**
- Git

### Rodando localmente

```bash
git clone https://github.com/kawansousa/RQST.git
cd RQST
npm ci
npm run dev
```

### Scripts

| Script | Descrição |
| --- | --- |
| `npm run dev` | App em modo desenvolvimento com hot-reload (main, preload e renderer) |
| `npm run typecheck` | Verificação de tipos (`tsconfig.node.json` + `tsconfig.web.json`) |
| `npm run build` | Compila para `out/` |
| `npm run preview` | Abre o build de `out/` sem empacotar |
| `npm run package` | Build + instalador da plataforma atual em `dist/` |
| `npm run package:win` · `package:mac` · `package:linux` | Instalador de uma plataforma específica |

### Stack

| Camada | Tecnologia |
| --- | --- |
| Desktop | [Electron 33](https://www.electronjs.org/) · [electron-vite](https://electron-vite.org/) · [electron-builder](https://www.electron.build/) |
| UI | [React 18](https://react.dev/) · [TypeScript 5](https://www.typescriptlang.org/) · [Tailwind CSS](https://tailwindcss.com/) · [lucide-react](https://lucide.dev/) |
| Estado | [Zustand](https://zustand-demo.pmnd.rs/) · [TanStack Query](https://tanstack.com/query) |
| HTTP | [Axios](https://axios-http.com/) |
| Editor | [Monaco Editor](https://microsoft.github.io/monaco-editor/) |

## 🏗 Arquitetura

```
src/
├── main/                 # Processo principal do Electron
│   ├── index.ts          #   criação da janela, ciclo de vida do app
│   └── ipc.ts            #   handlers IPC: save-data / load-data (persistência em disco)
├── preload/
│   └── index.ts          # Ponte segura (contextBridge) → window.api
├── renderer/             # Aplicação React
│   └── src/
│       ├── App.tsx       #   layout raiz, atalhos globais, modais
│       ├── components/   #   Sidebar, RequestEditor, ResponsePanel, VisualMap, ...
│       ├── store/        #   useAppStore (Zustand): coleções, abas, ambientes, settings
│       ├── services/     #   httpService (execução de requests com Axios)
│       └── utils/        #   generateCurl, cn
└── shared/
    └── types.ts          # Tipos compartilhados entre main, preload e renderer
```

### Fluxo de uma requisição

```mermaid
sequenceDiagram
    participant UI as RequestEditor (React)
    participant Store as useAppStore (Zustand)
    participant HTTP as httpService (Axios)
    participant Preload as window.api (preload)
    participant Main as Main process (IPC)
    participant FS as insomnia-data.json

    UI->>Store: request + ambiente ativo + caminho de coleções
    Store-->>UI: variáveis e baseUrl mesclados
    UI->>HTTP: executeRequest(request, baseUrl, variables)
    HTTP-->>UI: { status, data, headers, time, size }
    UI->>Store: addToHistory / updateRequest
    Store->>Preload: api.saveData(appData)
    Preload->>Main: ipcRenderer.invoke('save-data')
    Main->>FS: writeFileSync
```

### Decisões de design

- **Renderer não toca o Node.** `contextIsolation` ligado e `nodeIntegration` desligado. Só o que é exposto explicitamente em `preload/index.ts` chega ao React.
- **Um único arquivo de estado.** O store Zustand é a fonte da verdade; qualquer mutação chama `saveAppData()`, que serializa tudo e grava via IPC. Simples de inspecionar, versionar e migrar.
- **Coleções como árvore.** `Collection.children` permite aninhamento arbitrário; a resolução de variáveis/baseUrl percorre o caminho da raiz até a request.
- **HTTP no renderer.** As requests são feitas com Axios no processo de renderização (o Electron não impõe CORS aqui), o que simplifica cancelamento e feedback de progresso.

## 🔐 Segurança

- `contextIsolation: true` e `nodeIntegration: false` no renderer
- Superfície IPC mínima: apenas `save-data` e `load-data`
- Links externos abrem no navegador do sistema (`setWindowOpenHandler` nega novas janelas)
- Nenhuma telemetria, analytics ou chamada a serviços do RQST — o único tráfego de rede é o das suas próprias requests
- Tokens e chaves ficam em texto no arquivo local de dados; trate esse arquivo como sensível

Encontrou uma vulnerabilidade? Abra uma [issue](https://github.com/kawansousa/RQST/issues/new?labels=security) ou entre em contato pelo perfil do mantenedor.

## 🚢 Releases e CI/CD

| Workflow | Quando roda | O que faz |
| --- | --- | --- |
| [**CI**](.github/workflows/ci.yml) | Push e PR em `main` | `npm ci` → `typecheck` → `build`. Em push, também empacota para Windows, macOS e Linux e guarda os artefatos por 7 dias. |
| [**Release**](.github/workflows/release.yml) | Push de tag `vX.Y.Z` | Compila nas três plataformas, extrai as notas da versão do `CHANGELOG.md` e publica uma GitHub Release com todos os instaladores. |

Para publicar uma versão:

```bash
# 1. bump de versão + CHANGELOG
npm version 1.1.0 --no-git-tag-version
#    mova "Unreleased" para "## [1.1.0] - AAAA-MM-DD" no CHANGELOG.md
git commit -am "chore(release): v1.1.0"

# 2. tag e push — o workflow Release faz o resto
git tag v1.1.0
git push origin main --tags
```

Tags com sufixo (ex.: `v1.1.0-beta.1`) são publicadas como *pre-release*. Dependências são mantidas atualizadas pelo [Dependabot](.github/dependabot.yml).

## 🗺 Roadmap

- [ ] Importar/exportar coleções (JSON do RQST, cURL, Postman, Insomnia, OpenAPI)
- [ ] Body `form-data`, `x-www-form-urlencoded`, raw text e binário
- [ ] Suporte a GraphQL e WebSocket
- [ ] Scripts pré/pós-request e testes de resposta
- [ ] Assinatura de código (Windows e macOS) e auto-update
- [ ] Sincronização opcional via Git

Tem uma ideia? [Abra uma feature request](https://github.com/kawansousa/RQST/issues/new?template=feature_request.md).

## 🤝 Contribuindo

Contribuições são muito bem-vindas! Leia o [CONTRIBUTING.md](CONTRIBUTING.md) para preparar o ambiente, entender os padrões de código e o fluxo de PR. Mudanças ficam registradas no [CHANGELOG.md](CHANGELOG.md).

## 📄 Licença

Distribuído sob a licença [MIT](LICENSE). © 2026 Kawan Sousa dos Santos.
