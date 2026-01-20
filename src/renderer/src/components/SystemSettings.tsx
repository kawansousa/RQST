import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { Settings, Type, Palette, Monitor, X, Keyboard } from 'lucide-react'
import { cn } from '../utils/cn'

export const SystemSettings: React.FC = () => {
    const { systemSettings, updateSystemSettings, setSystemSettingsOpen } = useAppStore()
    const [activeTab, setActiveTab] = useState<'appearance' | 'shortcuts'>('appearance')

    const fontFamilies = [
        { name: 'Inter', value: 'Inter, sans-serif' },
        { name: 'Roboto', value: 'Roboto, sans-serif' },
        { name: 'JetBrains Mono', value: 'JetBrains Mono, monospace' },
        { name: 'System UI', value: 'system-ui, sans-serif' }
    ]

    const themes = [
        { id: 'dark', name: 'Dark Slate', color: 'bg-gray-900' },
        { id: 'midnight', name: 'Midnight Blue', color: 'bg-black' },
        { id: 'light', name: 'Clean Light', color: 'bg-white' }
    ]

    const shortcuts = [
        {
            category: 'Navegação', items: [
                { keys: ['Ctrl', 'K'], description: 'Busca rápida' },
                { keys: ['Ctrl', 'B'], description: 'Mostrar/Ocultar sidebar' },
                { keys: ['Ctrl', 'Tab'], description: 'Alternar entre abas' },
            ]
        },
        {
            category: 'Requests', items: [
                { keys: ['Ctrl', 'N'], description: 'Nova request' },
                { keys: ['Ctrl', 'Enter'], description: 'Enviar request' },
            ]
        },
        {
            category: 'Edição', items: [
                { keys: ['Ctrl', 'C'], description: 'Copiar item selecionado' },
                { keys: ['Ctrl', 'V'], description: 'Colar (duplicar) item' },
                { keys: ['Delete'], description: 'Deletar item selecionado' },
                { keys: ['F2'], description: 'Renomear item' },
            ]
        },
    ]

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl shadow-2xl w-[700px] max-h-[80vh] flex flex-col animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-5 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--bg-item-hover)]/20">
                    <div className="flex items-center gap-3">
                        <Settings size={20} className="text-blue-500" />
                        <h2 className="text-base font-bold text-[var(--text-main)]">Configurações</h2>
                    </div>
                    <button
                        onClick={() => setSystemSettingsOpen(false)}
                        className="p-2 hover:bg-[var(--bg-item-hover)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="px-5 pt-4 flex gap-2 border-b border-[var(--border-color)]">
                    <button
                        onClick={() => setActiveTab('appearance')}
                        className={cn(
                            "px-4 py-2 text-sm font-medium transition-all border-b-2",
                            activeTab === 'appearance'
                                ? "border-blue-500 text-blue-400"
                                : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]"
                        )}
                    >
                        <div className="flex items-center gap-2">
                            <Palette size={14} />
                            Aparência
                        </div>
                    </button>
                    <button
                        onClick={() => setActiveTab('shortcuts')}
                        className={cn(
                            "px-4 py-2 text-sm font-medium transition-all border-b-2",
                            activeTab === 'shortcuts'
                                ? "border-blue-500 text-blue-400"
                                : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]"
                        )}
                    >
                        <div className="flex items-center gap-2">
                            <Keyboard size={14} />
                            Atalhos
                        </div>
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                    {activeTab === 'appearance' ? (
                        <div className="space-y-8 max-w-xl mx-auto">
                            {/* Appearance Section */}
                            <section className="space-y-4">
                                <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-2">
                                    <Palette size={14} className="text-purple-400" />
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Tema</h3>
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                    {themes.map((t) => (
                                        <button
                                            key={t.id}
                                            onClick={() => updateSystemSettings({ theme: t.id as any })}
                                            className={cn(
                                                "p-3 rounded-lg border transition-all text-left space-y-2",
                                                systemSettings.theme === t.id
                                                    ? "border-blue-500 bg-blue-500/5 ring-2 ring-blue-500/20"
                                                    : "border-[var(--border-color)] bg-[var(--bg-item-hover)]/30 hover:border-gray-600"
                                            )}
                                        >
                                            <div className={cn("w-full h-8 rounded border border-white/5", t.color)} />
                                            <span className="text-xs font-medium block text-center text-[var(--text-main)]">{t.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </section>

                            {/* Typography Section */}
                            <section className="space-y-4">
                                <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-2">
                                    <Type size={14} className="text-cyan-400" />
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Tipografia</h3>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-[var(--text-muted)]">Fonte</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {fontFamilies.map((f) => (
                                                <button
                                                    key={f.value}
                                                    onClick={() => updateSystemSettings({ fontFamily: f.value })}
                                                    className={cn(
                                                        "px-3 py-2 rounded-lg border text-xs transition-all text-left",
                                                        systemSettings.fontFamily === f.value
                                                            ? "border-cyan-500 bg-cyan-500/5 text-cyan-400"
                                                            : "border-[var(--border-color)] bg-[var(--bg-item-hover)]/30 text-[var(--text-muted)] hover:border-gray-600"
                                                    )}
                                                    style={{ fontFamily: f.value }}
                                                >
                                                    {f.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-semibold text-[var(--text-muted)]">Tamanho da Fonte</label>
                                            <span className="text-xs font-mono text-blue-400">{systemSettings.fontSize}px</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="12"
                                            max="18"
                                            step="1"
                                            value={systemSettings.fontSize}
                                            onChange={(e) => updateSystemSettings({ fontSize: parseInt(e.target.value) })}
                                            className="w-full h-2 bg-[var(--bg-item-hover)] rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Layout Section */}
                            <section className="space-y-4">
                                <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-2">
                                    <Monitor size={14} className="text-green-400" />
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Layout</h3>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-[var(--text-muted)]">Largura Sidebar</label>
                                        <input
                                            type="number"
                                            value={systemSettings.sidebarWidth}
                                            onChange={(e) => updateSystemSettings({ sidebarWidth: parseInt(e.target.value) })}
                                            className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-[var(--text-muted)]">Largura Response</label>
                                        <input
                                            type="number"
                                            value={systemSettings.responsePanelWidth}
                                            onChange={(e) => updateSystemSettings({ responsePanelWidth: parseInt(e.target.value) })}
                                            className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        />
                                    </div>
                                </div>
                            </section>
                        </div>
                    ) : (
                        <div className="space-y-6 max-w-2xl mx-auto">
                            <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-4">
                                <p className="text-sm text-blue-400">
                                    <strong>💡 Dica:</strong> Use estes atalhos para trabalhar mais rápido!
                                </p>
                            </div>

                            {shortcuts.map((section, idx) => (
                                <section key={idx} className="space-y-3">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] pb-2">
                                        {section.category}
                                    </h3>
                                    <div className="space-y-2">
                                        {section.items.map((shortcut, i) => (
                                            <div key={i} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-[var(--bg-item-hover)]/50 transition-colors">
                                                <span className="text-sm text-[var(--text-main)]">{shortcut.description}</span>
                                                <div className="flex items-center gap-1">
                                                    {shortcut.keys.map((key, k) => (
                                                        <React.Fragment key={k}>
                                                            <kbd className="px-2 py-1 text-xs font-mono bg-[var(--bg-main)] border border-[var(--border-color)] rounded shadow-sm text-[var(--text-main)]">
                                                                {key}
                                                            </kbd>
                                                            {k < shortcut.keys.length - 1 && (
                                                                <span className="text-[var(--text-muted)] text-xs">+</span>
                                                            )}
                                                        </React.Fragment>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-item-hover)]/10 flex justify-center">
                    <p className="text-xs text-[var(--text-muted)]">
                        ✨ Configurações salvas automaticamente
                    </p>
                </div>
            </div>
        </div>
    )
}
