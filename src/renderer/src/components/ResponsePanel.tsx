import React, { useState } from 'react'
import { RequestResult } from '../services/httpService'
import Editor from '@monaco-editor/react'
import { Copy, Check, Clock, Database, Globe, AlertCircle } from 'lucide-react'
import { cn } from '../utils/cn'
import { useAppStore } from '../store/useAppStore'

interface ResponsePanelProps {
    result: RequestResult | null;
    isLoading: boolean;
    elapsedTime: number;
}

export const ResponsePanel: React.FC<ResponsePanelProps> = ({ result, isLoading, elapsedTime }) => {
    const { systemSettings } = useAppStore()
    const [copied, setCopied] = useState(false)
    const [activeTab, setActiveTab] = useState<'body' | 'headers'>('body')

    const copyToClipboard = () => {
        if (result?.data) {
            navigator.clipboard.writeText(JSON.stringify(result.data, null, 2))
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        }
    }

    const formatTime = (ms: number) => {
        if (ms < 1000) return `${ms}ms`
        return `${(ms / 1000).toFixed(2)}s`
    }

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    if (isLoading) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-[var(--bg-main)] text-[var(--text-muted)] space-y-4">
                <div className="relative">
                    <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Globe size={16} className="text-blue-500 animate-pulse" />
                    </div>
                </div>
                <div className="text-center">
                    <p className="text-sm font-bold tracking-widest uppercase text-blue-400">Sending Request</p>
                    <p className="text-xs font-mono mt-1">{formatTime(elapsedTime)}</p>
                </div>
            </div>
        )
    }

    if (!result) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-[var(--bg-main)] text-[var(--text-muted)]">
                <div className="text-center space-y-2 opacity-30">
                    <Database size={48} className="mx-auto" />
                    <p className="text-sm font-medium uppercase tracking-widest">No Response Yet</p>
                </div>
            </div>
        )
    }

    const isError = result.status >= 400

    return (
        <div className="flex-1 flex flex-col bg-[var(--bg-main)] min-w-0">
            {/* Status Bar */}
            <div className="px-4 py-2 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--bg-item-hover)]/10">
                <div className="flex items-center gap-4">
                    <div className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold shadow-lg",
                        isError ? "bg-red-500/10 text-red-500 border border-red-500/20" : "bg-green-500/10 text-green-500 border border-green-500/20"
                    )}>
                        {isError ? <AlertCircle size={14} /> : <Check size={14} />}
                        {result.status} {result.statusText}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                        <Clock size={14} />
                        {formatTime(result.time)}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                        <Database size={14} />
                        {formatSize(result.size)}
                    </div>
                </div>
                <button
                    onClick={copyToClipboard}
                    className="p-2 hover:bg-[var(--bg-item-hover)] rounded text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
                    title="Copy Response Body"
                >
                    {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[var(--border-color)] px-4">
                <button
                    onClick={() => setActiveTab('body')}
                    className={cn(
                        "px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all border-b-2 -mb-px",
                        activeTab === 'body' ? "text-blue-400 border-blue-500" : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]"
                    )}
                >
                    Body
                </button>
                <button
                    onClick={() => setActiveTab('headers')}
                    className={cn(
                        "px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all border-b-2 -mb-px",
                        activeTab === 'headers' ? "text-blue-400 border-blue-500" : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]"
                    )}
                >
                    Headers <span className="ml-1 text-[10px] opacity-50">({Object.keys(result.headers).length})</span>
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden relative">
                {activeTab === 'body' ? (
                    <Editor
                        height="100%"
                        defaultLanguage="json"
                        theme={systemSettings.theme === 'light' ? 'vs-light' : 'vs-dark'}
                        value={typeof result.data === 'string' ? result.data : JSON.stringify(result.data, null, 2)}
                        options={{
                            readOnly: true,
                            minimap: { enabled: false },
                            fontSize: systemSettings.fontSize,
                            fontFamily: systemSettings.fontFamily,
                            scrollBeyondLastLine: false,
                            automaticLayout: true,
                            padding: { top: 10 }
                        }}
                    />
                ) : (
                    <div className="h-full overflow-y-auto p-4 custom-scrollbar">
                        <div className="space-y-1">
                            {Object.entries(result.headers).map(([key, value]) => (
                                <div key={key} className="flex border-b border-[var(--border-color)]/50 py-2 group hover:bg-[var(--bg-item-hover)]/30 px-2 rounded transition-colors">
                                    <span className="w-1/3 text-xs font-bold text-[var(--text-muted)] truncate pr-4">{key}</span>
                                    <span className="flex-1 text-xs text-[var(--text-main)] break-all font-mono">{value as string}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
