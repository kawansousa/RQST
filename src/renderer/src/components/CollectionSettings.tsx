import React, { useState, useEffect } from 'react'
import { Collection } from '../../../shared/types'
import { X, Link, Key, FileText, Globe, Info } from 'lucide-react'
import { KeyValueEditor } from './KeyValueEditor'
import { cn } from '../utils/cn'

interface CollectionSettingsProps {
    collection: Collection;
    onClose: () => void;
    onUpdate: (updates: Partial<Collection>) => void;
    isInline?: boolean;
}

export const CollectionSettings: React.FC<CollectionSettingsProps> = ({ collection, onClose, onUpdate, isInline }) => {
    const [baseUrl, setBaseUrl] = useState(collection.baseUrl || '')
    const [defaultHeaders, setDefaultHeaders] = useState(collection.defaultHeaders || [])
    const [variables, setVariables] = useState(collection.variables || [])
    const [authType, setAuthType] = useState(collection.defaultAuth?.type || 'none')
    const [authToken, setAuthToken] = useState(collection.defaultAuth?.token || '')
    const [authKey, setAuthKey] = useState(collection.defaultAuth?.key || '')
    const [authValue, setAuthValue] = useState(collection.defaultAuth?.value || '')

    const handleSave = () => {
        onUpdate({
            baseUrl: baseUrl.trim(),
            defaultHeaders,
            variables,
            defaultAuth: {
                type: authType,
                token: authToken,
                key: authKey,
                value: authValue
            }
        })
        if (!isInline) onClose()
    }

    // Auto-save on change if inline
    useEffect(() => {
        if (isInline) {
            const timer = setTimeout(() => {
                onUpdate({
                    baseUrl: baseUrl.trim(),
                    defaultHeaders,
                    variables,
                    defaultAuth: {
                        type: authType,
                        token: authToken,
                        key: authKey,
                        value: authValue
                    }
                })
            }, 500)
            return () => clearTimeout(timer)
        }
    }, [baseUrl, defaultHeaders, variables, authType, authToken, authKey, authValue])

    const content = (
        <div className={cn(
            "flex flex-col",
            isInline ? "w-full h-full" : "bg-[var(--bg-main)] rounded-xl border border-[var(--border-color)] w-[400px] max-h-[80vh] overflow-hidden shadow-2xl"
        )} onClick={(e) => e.stopPropagation()}>
            {/* Header - Only show if not inline */}
            {!isInline && (
                <div className="p-4 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--bg-item-hover)]/50">
                    <div className="flex items-center gap-2">
                        <Globe size={16} className="text-cyan-400" />
                        <h2 className="text-xs font-bold uppercase tracking-widest text-[var(--text-main)]">Folder Settings</h2>
                    </div>
                    <button onClick={onClose} className="p-1 hover:bg-[var(--bg-item-hover)] rounded text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                {/* Info Box */}
                <div className="bg-blue-500/5 border border-blue-500/10 rounded-lg p-3 flex gap-3">
                    <Info size={14} className="text-blue-400 flex-shrink-0 mt-0.5" />
                    <p className="text-[10px] text-blue-300/70 leading-relaxed">
                        Settings here apply to all requests in this folder. Subfolders can override these values.
                    </p>
                </div>

                {/* Base URL */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Link size={14} className="text-cyan-400" />
                            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Base URL</label>
                        </div>
                    </div>
                    <input
                        type="text"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        placeholder="https://api.example.com"
                        className="w-full bg-[var(--bg-main)] px-3 py-1.5 rounded border border-[var(--border-color)] text-sm text-[var(--text-main)] focus:outline-none focus:border-cyan-500 font-mono transition-all"
                    />
                    <p className="text-[9px] text-[var(--text-muted)] italic opacity-50">Example: https://api.com/v1</p>
                </div>

                {/* Folder Variables */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Globe size={14} className="text-green-400" />
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Folder Variables</label>
                    </div>
                    <div className="bg-[var(--bg-main)] rounded border border-[var(--border-color)] p-1">
                        <KeyValueEditor items={variables} onChange={setVariables} />
                    </div>
                </div>

                {/* Default Headers */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <FileText size={14} className="text-blue-400" />
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Default Headers</label>
                    </div>
                    <div className="bg-[var(--bg-main)] rounded border border-[var(--border-color)] p-1">
                        <KeyValueEditor items={defaultHeaders} onChange={setDefaultHeaders} />
                    </div>
                </div>

                {/* Default Auth */}
                <div className="space-y-3">
                    <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-1.5">
                        <Key size={14} className="text-yellow-400" />
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Authentication</label>
                    </div>

                    <div className="space-y-2">
                        <select
                            value={authType}
                            onChange={(e) => setAuthType(e.target.value as any)}
                            className="w-full bg-[var(--bg-main)] px-3 py-1.5 rounded border border-[var(--border-color)] text-xs text-[var(--text-main)] focus:outline-none focus:border-yellow-500"
                        >
                            <option value="none" className="bg-[var(--bg-main)]">No Auth</option>
                            <option value="bearer" className="bg-[var(--bg-main)]">Bearer Token</option>
                            <option value="apikey" className="bg-[var(--bg-main)]">API Key</option>
                        </select>

                        {authType === 'bearer' && (
                            <input
                                type="text"
                                value={authToken}
                                onChange={(e) => setAuthToken(e.target.value)}
                                placeholder="Token"
                                className="w-full bg-[var(--bg-main)] px-3 py-1.5 rounded border border-[var(--border-color)] text-xs text-[var(--text-main)] focus:outline-none focus:border-yellow-500 font-mono"
                            />
                        )}

                        {authType === 'apikey' && (
                            <div className="space-y-1.5">
                                <input
                                    type="text"
                                    value={authKey}
                                    onChange={(e) => setAuthKey(e.target.value)}
                                    placeholder="Header Key"
                                    className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded px-3 py-1.5 text-xs text-[var(--text-main)] focus:outline-none focus:border-yellow-500"
                                />
                                <input
                                    type="text"
                                    value={authValue}
                                    onChange={(e) => setAuthValue(e.target.value)}
                                    placeholder="Value"
                                    className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded px-3 py-1.5 text-xs text-[var(--text-main)] focus:outline-none focus:border-yellow-500"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer - Only show if not inline */}
            {!isInline && (
                <div className="p-4 border-t border-[var(--border-color)] flex justify-end gap-2 bg-[var(--bg-item-hover)]/50">
                    <button
                        onClick={onClose}
                        className="px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest bg-blue-600/10 text-blue-400 hover:bg-blue-600/20 border border-blue-600/20 transition-all"
                    >
                        Save
                    </button>
                </div>
            )}
        </div>
    )

    if (isInline) return content

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200" onClick={onClose}>
            {content}
        </div>
    )
}
