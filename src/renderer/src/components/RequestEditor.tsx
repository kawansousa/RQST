import React, { useState, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { RequestData, Collection } from '../../../shared/types'
import Editor from '@monaco-editor/react'
import { AlignLeft, Settings, Plus, Trash2, Terminal, Check } from 'lucide-react'
import { cn } from '../utils/cn'
import { generateCurl } from '../utils/curl'
import { KeyValueEditor } from './KeyValueEditor'

interface RequestEditorProps {
    request?: RequestData;
    onSend: () => void;
    onCancel: () => void;
    isLoading: boolean;
}

export const RequestEditor: React.FC<RequestEditorProps> = ({ request, onSend, onCancel, isLoading }) => {
    const {
        updateRequest,
        activeSettingsCollectionId,
        collections,
        setActiveSettingsCollection,
        environments,
        activeEnvironmentId,
        setActiveEnvironment,
        addEnvironment,
        updateEnvironment,
        deleteEnvironment,
        systemSettings
    } = useAppStore()

    const [activeTab, setActiveTab] = useState<'params' | 'headers' | 'auth' | 'body'>('params')
    const [isEnvModalOpen, setIsEnvModalOpen] = useState(false)
    const [curlCopied, setCurlCopied] = useState(false)

    // Helper to find path to a request
    const findPathToRequest = (cols: Collection[], reqId: string, currentPath: Collection[] = []): Collection[] | null => {
        for (const col of cols) {
            if (col.requests.some(r => r.id === reqId)) return [...currentPath, col]
            if (col.children) {
                const found = findPathToRequest(col.children, reqId, [...currentPath, col])
                if (found) return found
            }
        }
        return null
    }

    const activePath = request ? findPathToRequest(collections, request.id) : null
    const activeEnv = environments.find(e => e.id === activeEnvironmentId)

    // Calculate Effective URL
    const getEffectiveUrl = () => {
        if (!request) return ''
        let baseUrl = ''
        if (activePath && !request.disableBaseUrl) {
            activePath.forEach(col => {
                if (col.baseUrl) baseUrl = col.baseUrl
            })
        }

        let fullUrl = baseUrl ? (baseUrl.endsWith('/') || request.url.startsWith('/') ? `${baseUrl}${request.url}` : `${baseUrl}/${request.url}`) : request.url

        // Simple variable replacement for preview
        const variables = [...(activeEnv?.variables || [])]
        if (activePath) {
            activePath.forEach(col => {
                if (col.variables) {
                    col.variables.forEach(v => {
                        const idx = variables.findIndex(mv => mv.key === v.key)
                        if (idx !== -1) variables[idx] = v
                        else variables.push(v)
                    })
                }
            })
        }

        variables.forEach(v => {
            const regex = new RegExp(`{{${v.key}}}`, 'g')
            fullUrl = fullUrl.replace(regex, v.value)
        })

        return fullUrl
    }

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (activeSettingsCollectionId) {
                    setActiveSettingsCollection(null)
                }
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [activeSettingsCollectionId])

    if (!request) return null

    const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        updateRequest({ ...request, url: e.target.value })
    }

    const handleMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        updateRequest({ ...request, method: e.target.value as any })
    }

    const handleBodyChange = (value: string | undefined) => {
        updateRequest({ ...request, body: value || '' })
    }

    const handleParamsChange = (params: any) => {
        updateRequest({ ...request, params })
    }

    const handleHeadersChange = (headers: any) => {
        updateRequest({ ...request, headers })
    }

    const handleAuthChange = (field: string, value: any) => {
        updateRequest({ ...request, auth: { ...request.auth, [field]: value } })
    }

    const toggleBaseUrl = () => {
        updateRequest({ ...request, disableBaseUrl: !request.disableBaseUrl })
    }

    const formatJson = () => {
        try {
            const parsed = JSON.parse(request.body)
            updateRequest({ ...request, body: JSON.stringify(parsed, null, 2) })
        } catch (e) {
            console.error('Failed to format JSON:', e)
        }
    }

    const copyAsCurl = () => {
        const activeEnv = environments.find(e => e.id === activeEnvironmentId)
        const activeCollection = collections.find(c => c.requests.some(r => r.id === request.id))
        const curl = generateCurl(request, activeCollection?.baseUrl, activeEnv?.variables || [])
        navigator.clipboard.writeText(curl)
        setCurlCopied(true)
        setTimeout(() => setCurlCopied(false), 2000)
    }

    const effectiveUrl = getEffectiveUrl()
    const hasBaseUrl = activePath?.some(col => col.baseUrl)

    return (
        <div className="flex-1 flex flex-col bg-[var(--bg-main)] min-w-0 border-r border-[var(--border-color)]">
            {/* Minimalist Header */}
            <div className="h-10 px-4 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--bg-main)]">
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span className="font-semibold">{request.name}</span>
                </div>
                <div className="flex items-center gap-3">
                    <select
                        value={activeEnvironmentId || ''}
                        onChange={(e) => setActiveEnvironment(e.target.value || null)}
                        className="bg-transparent text-[10px] font-bold uppercase text-[var(--text-muted)] focus:outline-none cursor-pointer hover:text-[var(--text-main)] max-w-[120px]"
                    >
                        <option value="">No Environment</option>
                        {environments.map(env => (
                            <option key={env.id} value={env.id} className="bg-[var(--bg-main)]">{env.name}</option>
                        ))}
                    </select>
                    {activeEnv && <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" />}
                    <button
                        onClick={() => setIsEnvModalOpen(true)}
                        className="p-1 hover:bg-[var(--bg-item-hover)] rounded text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                        title="Environment Settings"
                    >
                        <Settings size={12} />
                    </button>
                </div>
            </div >

            {/* Main Action Bar (Method + URL + Send) */}
            < div className="p-4 bg-[var(--bg-main)]" >
                <div className="flex gap-2 h-10">
                    <div className="flex border border-[var(--border-color)] rounded-md overflow-hidden bg-[var(--bg-main)] flex-1 focus-within:ring-1 focus-within:ring-blue-500/50 transition-all shadow-sm">
                        <select
                            value={request.method}
                            onChange={handleMethodChange}
                            className={cn(
                                "bg-transparent px-3 font-bold text-xs border-r border-[var(--border-color)] focus:outline-none cursor-pointer hover:bg-[var(--bg-item-hover)] transition-colors tracking-wide",
                                request.method === 'GET' ? "text-green-500" :
                                    request.method === 'POST' ? "text-yellow-500" :
                                        request.method === 'PUT' ? "text-blue-500" :
                                            request.method === 'DELETE' ? "text-red-500" : "text-purple-500"
                            )}
                        >
                            <option value="GET" className="bg-[var(--bg-main)]">GET</option>
                            <option value="POST" className="bg-[var(--bg-main)]">POST</option>
                            <option value="PUT" className="bg-[var(--bg-main)]">PUT</option>
                            <option value="DELETE" className="bg-[var(--bg-main)]">DELETE</option>
                            <option value="PATCH" className="bg-[var(--bg-main)]">PATCH</option>
                        </select>
                        <input
                            type="text"
                            value={request.url}
                            onChange={handleUrlChange}
                            placeholder="https://api.example.com/v1/resource"
                            className="flex-1 bg-transparent px-3 text-sm text-[var(--text-main)] focus:outline-none font-mono placeholder:text-[var(--text-muted)]/50"
                        />
                        {hasBaseUrl && (
                            <button
                                onClick={toggleBaseUrl}
                                className={cn(
                                    "px-2 flex items-center gap-1 text-[9px] font-bold border-l border-[var(--border-color)] transition-all",
                                    request.disableBaseUrl
                                        ? "text-[var(--text-muted)] bg-transparent hover:text-[var(--text-main)]"
                                        : "text-cyan-500 bg-cyan-500/5 hover:bg-cyan-500/10"
                                )}
                                title={request.disableBaseUrl ? "Enable Base URL" : "Disable Base URL"}
                            >
                                {request.disableBaseUrl ? "NO BASE" : "BASE"}
                            </button>
                        )}
                    </div>

                    <button
                        onClick={isLoading ? onCancel : onSend}
                        className={cn(
                            "px-6 rounded-md text-xs font-bold tracking-wide transition-all shadow-lg active:scale-[0.98]",
                            isLoading
                                ? "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
                                : "bg-blue-600 text-white hover:bg-blue-500 shadow-blue-500/20"
                        )}
                    >
                        {isLoading ? 'CANCEL' : 'SEND'}
                    </button>
                </div>

                <div className="flex items-center justify-between mt-2 px-1">
                    <div className="flex items-center gap-2 overflow-hidden max-w-[70%]">
                        <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] flex-shrink-0">Preview:</span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)] truncate select-all hover:text-[var(--text-main)] cursor-text transition-colors">
                            {effectiveUrl || '...'}
                        </span>
                    </div>
                    <button
                        onClick={copyAsCurl}
                        className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-cyan-400 hover:bg-cyan-500/10 transition-all"
                        title="Copy Request as cURL"
                    >
                        {curlCopied ? <Check size={10} /> : <Terminal size={10} />}
                        {curlCopied ? 'Copied' : 'cURL'}
                    </button>
                </div>
            </div >

            {/* Tabs */}
            {/* Minimal Tabs */}
            <div className="flex border-b border-[var(--border-color)] px-4 gap-6">
                {(['params', 'headers', 'auth', 'body'] as const).map((tab) => {
                    const count = tab === 'params' ? request.params.length : tab === 'headers' ? request.headers.length : 0
                    return (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={cn(
                                "pb-2 text-[11px] font-bold uppercase tracking-wider transition-all border-b-2",
                                activeTab === tab
                                    ? "text-[var(--text-main)] border-blue-500 translate-y-[1px]"
                                    : "text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]"
                            )}
                        >
                            {tab}
                            {count > 0 && <span className="ml-1.5 text-[9px] bg-[var(--bg-item-hover)] px-1.5 py-0.5 rounded-full text-[var(--text-muted)] group-hover:text-[var(--text-main)]">{count}</span>}
                        </button>
                    )
                })}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                {activeTab === 'params' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase">Query Parameters</h3>
                        </div>
                        <KeyValueEditor items={request.params} onChange={handleParamsChange} />
                    </div>
                )}

                {activeTab === 'headers' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase">Request Headers</h3>
                        </div>
                        <KeyValueEditor items={request.headers} onChange={handleHeadersChange} />
                    </div>
                )}

                {activeTab === 'auth' && (
                    <div className="space-y-6 max-w-2xl">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[var(--text-muted)] uppercase">Auth Type</label>
                            <select
                                value={request.auth.type}
                                onChange={(e) => handleAuthChange('type', e.target.value)}
                                className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                            >
                                <option value="none" className="bg-[var(--bg-main)]">No Authentication</option>
                                <option value="bearer" className="bg-[var(--bg-main)]">Bearer Token</option>
                                <option value="apikey" className="bg-[var(--bg-main)]">API Key</option>
                            </select>
                        </div>

                        {request.auth.type === 'bearer' && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase">Token</label>
                                <input
                                    type="text"
                                    value={request.auth.token || ''}
                                    onChange={(e) => handleAuthChange('token', e.target.value)}
                                    placeholder="Enter Bearer Token"
                                    className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500 font-mono"
                                />
                            </div>
                        )}

                        {request.auth.type === 'apikey' && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-top-1">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase">Key</label>
                                    <input
                                        type="text"
                                        value={request.auth.key || ''}
                                        onChange={(e) => handleAuthChange('key', e.target.value)}
                                        placeholder="X-API-Key"
                                        className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500 font-mono"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase">Value</label>
                                    <input
                                        type="text"
                                        value={request.auth.value || ''}
                                        onChange={(e) => handleAuthChange('value', e.target.value)}
                                        placeholder="Your API Key"
                                        className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500 font-mono"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'body' && (
                    <div className="h-full flex flex-col space-y-2">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase">JSON Body</h3>
                            <button
                                onClick={formatJson}
                                className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold bg-[var(--bg-item-hover)] hover:bg-[var(--bg-main)] text-[var(--text-muted)] hover:text-[var(--text-main)] rounded border border-[var(--border-color)] transition-all"
                            >
                                <AlignLeft size={12} />
                                FORMAT JSON
                            </button>
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <Editor
                                height="100%"
                                defaultLanguage="json"
                                theme={systemSettings.theme === 'light' ? 'vs-light' : 'vs-dark'}
                                value={request.body}
                                onChange={handleBodyChange}
                                options={{
                                    minimap: { enabled: false },
                                    fontSize: systemSettings.fontSize,
                                    fontFamily: systemSettings.fontFamily,
                                    scrollBeyondLastLine: false,
                                    automaticLayout: true,
                                    padding: { top: 10 }
                                }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Environment Manager Modal */}
            {
                isEnvModalOpen && (
                    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60]" onClick={() => setIsEnvModalOpen(false)}>
                        <div className="bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg w-[600px] max-h-[80vh] flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
                            <div className="p-4 border-b border-[var(--border-color)] flex items-center justify-between">
                                <h2 className="text-sm font-bold text-[var(--text-main)]">Manage Environments</h2>
                                <button onClick={() => setIsEnvModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]"><Trash2 size={16} /></button>
                            </div>
                            <div className="flex-1 flex overflow-hidden">
                                {/* Env List */}
                                <div className="w-48 border-r border-[var(--border-color)] p-2 space-y-1 overflow-y-auto">
                                    {environments.map(env => (
                                        <div
                                            key={env.id}
                                            onClick={() => setActiveEnvironment(env.id)}
                                            className={cn(
                                                "px-3 py-2 rounded text-xs cursor-pointer flex items-center justify-between group",
                                                activeEnvironmentId === env.id ? "bg-blue-600/20 text-blue-400" : "hover:bg-[var(--bg-item-hover)] text-[var(--text-muted)]"
                                            )}
                                        >
                                            <span className="truncate">{env.name}</span>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); deleteEnvironment(env.id) }}
                                                className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-400"
                                            >
                                                <Trash2 size={10} />
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        onClick={() => addEnvironment('New Env')}
                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-blue-500 hover:bg-blue-500/10 rounded transition-colors"
                                    >
                                        <Plus size={12} /> Add New
                                    </button>
                                </div>
                                {/* Env Variables */}
                                <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
                                    {activeEnv ? (
                                        <div className="space-y-4">
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Environment Name</label>
                                                <input
                                                    type="text"
                                                    value={activeEnv.name}
                                                    onChange={(e) => updateEnvironment({ ...activeEnv, name: e.target.value })}
                                                    className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded px-2 py-1.5 text-xs text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Variables (use with {"{{key}}"})</label>
                                                <KeyValueEditor
                                                    items={activeEnv.variables}
                                                    onChange={(vars) => updateEnvironment({ ...activeEnv, variables: vars })}
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-[var(--text-muted)] text-xs">
                                            Select an environment to edit variables
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="p-4 border-t border-[var(--border-color)] flex justify-end">
                                <button
                                    onClick={() => setIsEnvModalOpen(false)}
                                    className="px-4 py-2 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-500 transition-colors"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    )
}
