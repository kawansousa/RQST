import React from 'react'
import { useAppStore } from '../store/useAppStore'
import { RequestWorkspaceItem } from './RequestWorkspaceItem'
import { CollectionSettings } from './CollectionSettings'
import { cn } from '../utils/cn'
import { LayoutGrid, Maximize, Columns, Rows, X, Settings as SettingsIcon } from 'lucide-react'
import { RequestData, Collection } from '../../../shared/types'

export const RequestWorkspace: React.FC = () => {
    const {
        openTabs,
        activeTabIndex,
        layoutMode,
        setLayoutMode,
        collections,
        closeTab,
        setActiveTab,
        updateCollectionSettings
    } = useAppStore()

    // Helper to find a collection
    const findCollection = (cols: Collection[], id: string): Collection | undefined => {
        for (const c of cols) {
            if (c.id === id) return c
            if (c.children) {
                const found = findCollection(c.children, id)
                if (found) return found
            }
        }
        return undefined
    }

    // Helper to find a request
    const findRequest = (cols: Collection[], id: string): RequestData | undefined => {
        for (const c of cols) {
            const found = c.requests.find(r => r.id === id)
            if (found) return found
            if (c.children) {
                const childFound = findRequest(c.children, id)
                if (childFound) return childFound
            }
        }
        return undefined
    }

    if (openTabs.length === 0) {
        return (
            <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
                <div className="text-center">
                    <p className="text-sm font-bold">No Open Tabs</p>
                    <p className="text-xs mt-1">Select a request or collection settings from the sidebar</p>
                </div>
            </div>
        )
    }

    const activeTab = openTabs[activeTabIndex]

    // Render the active tab content
    const renderTabContent = () => {
        if (!activeTab) return null

        if (activeTab.type === 'request') {
            const request = findRequest(collections, activeTab.id)
            if (!request) return <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">Request not found</div>

            // Always render the RequestWorkspaceItem for the active request
            return <RequestWorkspaceItem requestId={activeTab.id} isActive={true} />
        } else if (activeTab.type === 'settings') {
            const collection = findCollection(collections, activeTab.collectionId)
            if (!collection) return <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">Collection not found</div>

            return (
                <div className="flex-1 flex flex-col bg-[var(--bg-main)] min-w-0">
                    <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-item-hover)]/20">
                        <div className="flex items-center gap-2">
                            <SettingsIcon size={18} className="text-cyan-400" />
                            <h2 className="text-base font-bold text-[var(--text-main)]">{collection.name}</h2>
                            <span className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Settings</span>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                        <CollectionSettings
                            collection={collection}
                            onClose={() => closeTab(activeTabIndex)}
                            onUpdate={(settings) => updateCollectionSettings(activeTab.collectionId, settings)}
                            isInline={true}
                        />
                    </div>
                </div>
            )
        }

        return null
    }

    // Get method color for request tabs
    const getMethodColor = (method: string) => {
        const colors: Record<string, string> = {
            'GET': 'text-green-500',
            'POST': 'text-yellow-500',
            'PUT': 'text-blue-500',
            'DELETE': 'text-red-500',
            'PATCH': 'text-purple-500'
        }
        return colors[method] || 'text-gray-500'
    }

    return (
        <div className="flex-1 flex flex-col min-h-0">
            {/* Tab Bar - Always visible when there are tabs */}
            <div className="h-9 border-b border-[var(--border-color)] flex items-center bg-[var(--bg-main)]">
                {/* Scrollable Tabs */}
                <div className="flex-1 flex overflow-x-auto no-scrollbar items-center px-1">
                    {openTabs.map((tab, index) => {
                        const isActive = index === activeTabIndex
                        let tabLabel = ''
                        let tabIcon: React.ReactNode = null
                        let methodColor = ''

                        if (tab.type === 'request') {
                            const req = findRequest(collections, tab.id)
                            tabLabel = req?.name || 'Unknown'
                            const method = req?.method || 'GET'
                            methodColor = getMethodColor(method)
                            tabIcon = <span className={cn("text-[10px] font-bold w-8 truncate", methodColor)}>{method}</span>
                        } else {
                            const col = findCollection(collections, tab.collectionId)
                            tabLabel = col?.name || 'Unknown'
                            tabIcon = <SettingsIcon size={12} className="text-cyan-400" />
                        }

                        return (
                            <div
                                key={`${tab.type}-${tab.type === 'request' ? tab.id : tab.collectionId}-${index}`}
                                onClick={() => setActiveTab(index)}
                                className={cn(
                                    "group flex items-center gap-2 px-3 py-1.5 mx-0.5 rounded-t-md text-xs cursor-pointer select-none transition-all relative border-t-2 border-transparent hover:bg-[var(--bg-item-hover)] min-w-[120px] max-w-[200px]",
                                    isActive ? "bg-[var(--bg-item-hover)] border-blue-500 text-[var(--text-main)] font-semibold" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                                )}
                            >
                                {tabIcon}
                                <span className="truncate flex-1">{tabLabel}</span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        closeTab(index)
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-red-500/20 hover:text-red-400 rounded transition-all"
                                    title="Close tab"
                                >
                                    <X size={10} />
                                </button>

                                {/* Active Indicator */}
                                {isActive && <div className="absolute bottom-0 left-0 right-0 h-px bg-[var(--bg-main)]" />}
                            </div>
                        )
                    })}
                </div>

                {/* Layout Controls - Only show for multi-request tabs */}
                {openTabs.filter(t => t.type === 'request').length > 1 && (
                    <div className="flex items-center px-2 space-x-1 border-l border-[var(--border-color)] bg-[var(--bg-main)] z-10 shadow-[-5px_0_10px_rgba(0,0,0,0.1)]">
                        <button onClick={() => setLayoutMode('split-horizontal')} className={cn("p-1 rounded hover:bg-[var(--bg-item-hover)] transition-colors", layoutMode === 'split-horizontal' && "text-blue-400 bg-blue-500/10")} title="Split Horizontal"><Columns size={14} /></button>
                        <button onClick={() => setLayoutMode('split-vertical')} className={cn("p-1 rounded hover:bg-[var(--bg-item-hover)] transition-colors", layoutMode === 'split-vertical' && "text-blue-400 bg-blue-500/10")} title="Split Vertical"><Rows size={14} /></button>
                        <button onClick={() => setLayoutMode('grid')} className={cn("p-1 rounded hover:bg-[var(--bg-item-hover)] transition-colors", layoutMode === 'grid' && "text-blue-400 bg-blue-500/10")} title="Grid"><LayoutGrid size={14} /></button>
                        <div className="w-px h-3 bg-[var(--border-color)] mx-1" />
                        <button onClick={() => setLayoutMode('single')} className="p-1 rounded hover:bg-[var(--bg-item-hover)] transition-colors" title="Single View"><Maximize size={14} /></button>
                    </div>
                )}
            </div>

            {/* Tab Content */}
            <div className="flex-1 flex flex-col min-h-0 relative">
                {openTabs.map((tab, index) => {
                    const isActive = index === activeTabIndex

                    if (tab.type === 'request') {
                        return (
                            <div
                                key={`req-${tab.id}`}
                                className={cn("absolute inset-0 flex flex-col bg-[var(--bg-main)]", !isActive && "hidden")}
                            >
                                <RequestWorkspaceItem requestId={tab.id} isActive={isActive} />
                            </div>
                        )
                    } else if (tab.type === 'settings') {
                        const collection = findCollection(collections, tab.collectionId)
                        if (!collection) return null

                        return (
                            <div
                                key={`settings-${tab.collectionId}`}
                                className={cn("absolute inset-0 flex flex-col bg-[var(--bg-main)]", !isActive && "hidden")}
                            >
                                <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-item-hover)]/20">
                                    <div className="flex items-center gap-2">
                                        <SettingsIcon size={18} className="text-cyan-400" />
                                        <h2 className="text-base font-bold text-[var(--text-main)]">{collection.name}</h2>
                                        <span className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Settings</span>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                                    <CollectionSettings
                                        collection={collection}
                                        onClose={() => closeTab(index)}
                                        onUpdate={(settings) => updateCollectionSettings(tab.collectionId, settings)}
                                        isInline={true}
                                    />
                                </div>
                            </div>
                        )
                    }
                    return null
                })}
            </div>
        </div>
    )
}
