# Insomnia Clone

A high-performance, secure, and feature-rich API client built with Electron, React, and TypeScript.

## 🧱 Stack
- **Desktop**: Electron + Node.js
- **UI**: React + TypeScript + Vite + TailwindCSS
- **State**: Zustand + TanStack Query
- **HTTP**: Axios
- **Editor**: Monaco Editor

## 🚀 Features
- **HTTP Requests**: GET, POST, PUT, PATCH, DELETE.
- **Dynamic URL & Params**: Easy management of query parameters.
- **Custom Headers**: Add and manage request headers.
- **JSON Body**: Full Monaco Editor integration with syntax highlighting.
- **Authentication**: Bearer Token and API Key support.
- **Response View**: Formatted JSON viewer with status, time, and size stats.
- **Persistence**: Automatic local saving of collections and history.
- **Keyboard Shortcuts**: `Ctrl+Enter` to send requests.

## 🛠️ Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run in development**:
   ```bash
   npm run dev
   ```

3. **Build the application**:
   ```bash
   npm run build
   ```

4. **Package for production**:
   ```bash
   npm run package
   ```

## 📂 Architecture
- `src/main`: Electron main process and IPC handlers.
- `src/preload`: Secure bridge between main and renderer.
- `src/renderer`: React application with features, components, and stores.
- `src/shared`: Shared types and utilities.

## 🔐 Security
- Context isolation enabled.
- Node.js integration disabled in renderer.
- Secure IPC communication via preload script.
