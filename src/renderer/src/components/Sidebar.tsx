import React, { useState, useMemo, useRef, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
    Plus,
    Search,
    FolderPlus,
    ChevronRight,
    ChevronDown,
    Trash2,
    Edit2,
    Settings,
    Layers, // Minimalist Collection Icon
    Network,
    ArrowUpRight,
    Copy,
    Zap,
    MoreHorizontal
} from 'lucide-react'
import { Collection } from '../../../shared/types'
import { cn } from '../utils/cn'

interface SidebarProps {
    onDelete: (type: 'request' | 'collection', id: string, name: string) => void
}

export const Sidebar: React.FC<SidebarProps> = ({ onDelete }) => {
    const {
        collections,
        activeRequestId,
        activeSettingsCollectionId,
        sidebarSelection,
        setSidebarSelection,
        setActiveRequest,
        setActiveSettingsCollection,
        addCollection,
        addRequest,
        deleteRequest,
        deleteCollection,
        renameCollection,
        renameRequest,
        toggleCollectionExpand,
        setSystemSettingsOpen,
        isSystemSettingsOpen,
        isVisualMapOpen,
        setVisualMapOpen,
        moveRequest,
        moveCollection,
        duplicateRequest,
        duplicateCollection
    } = useAppStore()

    const [searchQuery, setSearchQuery] = useState('')
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editValue, setEditValue] = useState('')
    const [draggedItem, setDraggedItem] = useState<{ id: string, type: 'request' | 'collection' } | null>(null)
    const [dropTargetId, setDropTargetId] = useState<string | null>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)

    // Context Menu State
    const [contextMenu, setContextMenu] = useState<{
        x: number,
        y: number,
        type: 'collection' | 'request',
        id: string,
        name?: string
    } | null>(null)

    // Close Context Menu on click elsewhere
    useEffect(() => {
        const handleClick = () => setContextMenu(null)
        window.addEventListener('click', handleClick)
        return () => window.removeEventListener('click', handleClick)
    }, [])

    // Keyboard shortcuts (Local to Sidebar)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                e.preventDefault()
                searchInputRef.current?.focus()
            }
            if (e.key === 'Escape') {
                setContextMenu(null)
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])

    // Search Filtering Logic
    const filteredCollections = useMemo(() => {
        if (!searchQuery.trim()) return collections

        const query = searchQuery.toLowerCase()

        const filterTree = (cols: Collection[]): Collection[] => {
            return cols.map(col => {
                const isNameMatch = col.name.toLowerCase().includes(query)
                if (isNameMatch) return { ...col, isExpanded: true }

                const filteredRequests = col.requests.filter(r => r.name.toLowerCase().includes(query))
                const filteredChildren = col.children ? filterTree(col.children) : []

                const hasMatches = filteredRequests.length > 0 || filteredChildren.length > 0

                if (hasMatches) {
                    return {
                        ...col,
                        requests: filteredRequests,
                        children: filteredChildren,
                        isExpanded: true
                    }
                }
                return null
            }).filter(Boolean) as Collection[]
        }
        return filterTree(collections)
    }, [collections, searchQuery])

    const handleAddRootCollection = () => {
        addCollection('New Collection')
    }

    const handleStartRename = (id: string, currentName: string) => {
        setEditingId(id)
        setEditValue(currentName)
    }

    const handleRenameSubmit = (id: string, isCollection: boolean) => {
        if (editValue.trim()) {
            if (isCollection) renameCollection(id, editValue)
            else renameRequest(id, editValue)
        }
        setEditingId(null)
    }

    const handleContextMenu = (e: React.MouseEvent, id: string, type: 'collection' | 'request', name?: string) => {
        e.preventDefault()
        e.stopPropagation()
        setContextMenu({ x: e.clientX, y: e.clientY, type, id, name })
    }

    // Drag and Drop handlers
    const onDragStart = (e: React.DragEvent, id: string, type: 'request' | 'collection') => {
        setDraggedItem({ id, type })
        e.dataTransfer.setData('application/json', JSON.stringify({ id, type }))
        e.dataTransfer.effectAllowed = 'move'
    }

    const onDragEnd = () => {
        setDraggedItem(null)
        setDropTargetId(null)
    }

    const onDragOver = (e: React.DragEvent, targetId: string) => {
        e.preventDefault()
        e.stopPropagation()
        if (draggedItem && draggedItem.id !== targetId) {
            setDropTargetId(targetId)
        }
    }

    const onDragLeave = (e: React.DragEvent) => {
        e.stopPropagation()
        // Only reset if leaving the sidebar entirely
        const relatedTarget = e.relatedTarget as HTMLElement
        if (!relatedTarget || !e.currentTarget.contains(relatedTarget)) {
            // Don't reset here, let the new onDragOver set the new target
        }
    }

    const onDrop = (e: React.DragEvent, targetId: string | null) => {
        e.preventDefault()
        e.stopPropagation()
        if (!draggedItem) return

        if (draggedItem.type === 'request') {
            if (targetId && targetId !== 'root') moveRequest(draggedItem.id, targetId)
        } else {
            if (draggedItem.id !== targetId) {
                moveCollection(draggedItem.id, targetId === 'root' ? null : targetId)
            }
        }

        setDraggedItem(null)
        setDropTargetId(null)
    }

    // Stylish Method Badge
    const getMethodBadge = (method: string) => {
        const colors: Record<string, string> = {
            'GET': 'text-emerald-400 bg-emerald-500/15',
            'POST': 'text-amber-400 bg-amber-500/15',
            'PUT': 'text-blue-400 bg-blue-500/15',
            'DELETE': 'text-red-400 bg-red-500/15',
            'PATCH': 'text-purple-400 bg-purple-500/15',
            'OPTIONS': 'text-gray-400 bg-gray-500/15',
            'HEAD': 'text-cyan-400 bg-cyan-500/15',
        }
        const colorClass = colors[method] || 'text-gray-400 bg-gray-500/15'
        return (
            <span className={cn("text-[8px] font-black px-1.5 py-0.5 rounded w-12 text-center inline-block", colorClass)}>
                {method}
            </span>
        )
    }

    const renderCollection = (collection: Collection, depth = 0) => {
        // Use sidebarSelection for highlighting
        const isSelected = sidebarSelection?.type === 'collection' && sidebarSelection.id === collection.id
        const isEditing = editingId === collection.id
        const isDropTarget = dropTargetId === collection.id

        return (
            <div
                key={collection.id}
                className="select-none"
                onDragOver={(e) => onDragOver(e, collection.id)}
                onDragLeave={onDragLeave}
                onDrop={(e) => onDrop(e, collection.id)}
            >
                <div
                    draggable
                    onDragStart={(e) => onDragStart(e, collection.id, 'collection')}
                    onDragEnd={onDragEnd}
                    onContextMenu={(e) => handleContextMenu(e, collection.id, 'collection', collection.name)}
                    className={cn(
                        "group flex items-center gap-2 px-3 py-2 cursor-pointer transition-all duration-200 rounded-lg mx-1 relative",
                        isSelected ? "bg-blue-600/10 text-blue-400" : "hover:bg-[var(--bg-item-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)]",
                        isDropTarget && "bg-blue-500/20 ring-1 ring-blue-500/50 scale-[1.02] shadow-lg shadow-blue-500/10"
                    )}
                    style={{ paddingLeft: `${depth * 12 + 12}px` }}
                    onClick={(e) => {
                        e.stopPropagation()
                        setSidebarSelection({ type: 'collection', id: collection.id })
                        toggleCollectionExpand(collection.id)
                    }}
                >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                        <button
                            onClick={(e) => { e.stopPropagation(); toggleCollectionExpand(collection.id) }}
                            className="hover:bg-[var(--bg-main)] rounded p-0.5 transition-colors"
                        >
                            {collection.isExpanded ? <ChevronDown size={14} className="opacity-70" /> : <ChevronRight size={14} className="opacity-70" />}
                        </button>
                        <Layers size={14} className={cn(isSelected ? "text-blue-400" : "text-[var(--text-muted)]")} />
                        {isEditing ? (
                            <input
                                autoFocus
                                className="bg-[var(--bg-main)] border border-[var(--border-color)] text-xs px-1 rounded outline-none w-full"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={() => handleRenameSubmit(collection.id, true)}
                                onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(collection.id, true)}
                                onClick={(e) => e.stopPropagation()}
                            />
                        ) : (
                            <span className="text-[13px] font-semibold truncate tracking-tight">{collection.name}</span>
                        )}
                    </div>

                    {/* Collection Actions: Settings & Menu */}
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                            className="p-1 hover:bg-[var(--bg-main)] rounded text-[var(--text-muted)] hover:text-cyan-400 transition-all"
                            onClick={(e) => {
                                e.stopPropagation()
                                setActiveSettingsCollection(collection.id)
                            }}
                            title="Collection Settings"
                        >
                            <Settings size={13} />
                        </button>
                        <button
                            className="p-1 hover:bg-[var(--bg-main)] rounded text-[var(--text-muted)] transition-all"
                            onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect()
                                handleContextMenu(e, collection.id, 'collection', collection.name)
                                setContextMenu({ x: rect.left, y: rect.bottom + 5, type: 'collection', id: collection.id, name: collection.name })
                            }}
                        >
                            <MoreHorizontal size={14} />
                        </button>
                    </div>
                </div>

                {collection.isExpanded && (
                    <div className="mt-0.5">
                        {collection.children?.map(child => renderCollection(child, depth + 1))}
                        {collection.requests.map(request => {
                            // Check sidebarSelection for highlighting. Fallback to activeRequestId if no sidebarSelection (for initial load)
                            const isReqSelected = (sidebarSelection?.type === 'request' && sidebarSelection.id === request.id) || (!sidebarSelection && activeRequestId === request.id)
                            const isReqEditing = editingId === request.id
                            return (
                                <div
                                    key={request.id}
                                    draggable
                                    onDragStart={(e) => onDragStart(e, request.id, 'request')}
                                    onContextMenu={(e) => handleContextMenu(e, request.id, 'request', request.name)}
                                    className={cn(
                                        "group flex items-center gap-2 px-3 py-2 cursor-pointer transition-all duration-200 rounded-lg mx-1 my-0.5 relative",
                                        isReqSelected ? "bg-[var(--bg-item-hover)] text-[var(--text-main)] shadow-sm" : "hover:bg-[var(--bg-item-hover)]/50 text-[var(--text-muted)]"
                                    )}
                                    style={{ paddingLeft: `${(depth + 1) * 12 + 28}px` }}
                                    onClick={(e) => {
                                        const shouldReplace = e.shiftKey
                                        setActiveRequest(request.id, !shouldReplace)
                                    }}
                                >
                                    <div className="flex items-center gap-2.5 flex-1 min-w-0"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            // Always add as new tab (keepOthers=true) unless Shift is held to replace current tab
                                            const shouldReplace = e.shiftKey
                                            setActiveRequest(request.id, !shouldReplace)
                                        }}
                                    >
                                        {getMethodBadge(request.method)}
                                        {isReqEditing ? (
                                            <input
                                                autoFocus
                                                className="bg-[var(--bg-main)] border border-[var(--border-color)] text-xs px-1 rounded outline-none w-full"
                                                value={editValue}
                                                onChange={(e) => setEditValue(e.target.value)}
                                                onBlur={() => handleRenameSubmit(request.id, false)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(request.id, false)}
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                        ) : (
                                            <span className={cn("text-[13px] font-medium truncate", isReqSelected && "font-semibold")}>{request.name}</span>
                                        )}
                                    </div>

                                    {/* Three Dots Button for Request */}
                                    <button
                                        className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-[var(--bg-main)] rounded text-[var(--text-muted)] transition-all"
                                        onClick={(e) => {
                                            const rect = e.currentTarget.getBoundingClientRect()
                                            handleContextMenu(e, request.id, 'request', request.name)
                                            setContextMenu({ x: rect.left, y: rect.bottom + 5, type: 'request', id: request.id, name: request.name })
                                        }}
                                    >
                                        <MoreHorizontal size={12} />
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div
            className="h-full flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-color)]"
            onDragOver={(e) => onDragOver(e, 'root')}
            onDrop={(e) => onDrop(e, 'root')}
            onDragLeave={() => setDropTargetId(null)}
        >
            {/* Header */}
            <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-[var(--text-main)] rounded-lg flex items-center justify-center shadow-lg shadow-white/5">
                            <Zap size={18} className="text-[var(--bg-main)] fill-current" />
                        </div>
                        <h1 className="text-lg font-black tracking-tighter text-[var(--text-main)]">RQST</h1>
                    </div>
                    <button
                        onClick={handleAddRootCollection}
                        className="p-1.5 hover:bg-[var(--bg-item-hover)] rounded-lg text-[var(--text-muted)] hover:text-blue-400 transition-all border border-transparent hover:border-[var(--border-color)] shadow-sm"
                        title="New Collection"
                    >
                        <FolderPlus size={16} />
                    </button>
                </div>

                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)] group-focus-within:text-blue-500 transition-colors" size={14} />
                    <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search... (Ctrl+F)"
                        className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg py-1.5 pl-9 pr-4 text-xs text-[var(--text-main)] focus:outline-none focus:border-blue-500/50 focus:bg-[var(--bg-item-hover)] transition-all placeholder:text-[var(--text-faint)]"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="px-4 flex gap-1 mb-2">
                <button
                    onClick={() => setVisualMapOpen(false)}
                    className={cn(
                        "flex-1 py-1.5 rounded-md text-[9px] font-bold uppercase tracking-wider transition-all",
                        !isVisualMapOpen ? "bg-[var(--bg-item-hover)] text-blue-400 border border-[var(--border-color)] shadow-sm" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-item-hover)]/50"
                    )}
                >
                    List
                </button>
                <button
                    onClick={() => setVisualMapOpen(true)}
                    className={cn(
                        "flex-1 py-1.5 rounded-md text-[9px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5",
                        isVisualMapOpen ? "bg-[var(--bg-item-hover)] text-purple-400 border border-[var(--border-color)] shadow-sm" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-item-hover)]/50"
                    )}
                >
                    <Network size={11} />
                    Visual
                </button>
            </div>

            {/* Collections Tree */}
            <div className="flex-1 overflow-y-auto custom-scrollbar py-2 relative">
                {/* Root Drop Zone Indicator */}
                {draggedItem && draggedItem.type === 'collection' && dropTargetId === 'root' && (
                    <div className="absolute inset-x-2 top-0 h-8 bg-blue-500/10 border border-dashed border-blue-500/50 rounded-lg flex items-center justify-center gap-2 text-[10px] font-bold text-blue-400 animate-pulse z-10 pointer-events-none">
                        <ArrowUpRight size={12} />
                        MOVE TO ROOT
                    </div>
                )}

                {filteredCollections.map(col => renderCollection(col))}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-sidebar)]">
                <div className="flex items-center justify-between gap-2">
                    <button
                        onClick={() => setSystemSettingsOpen(true)}
                        className={cn(
                            "flex-1 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                            isSystemSettingsOpen ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" : "text-[var(--text-muted)] hover:bg-[var(--bg-item-hover)] hover:text-[var(--text-main)]"
                        )}
                    >
                        <Settings size={14} />
                        <span>Settings</span>
                    </button>
                    <div className="flex items-center gap-1.5 px-2 py-1.5 bg-[var(--bg-main)] rounded-md border border-[var(--border-color)]">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)] animate-pulse" />
                        <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase">Live</span>
                    </div>
                </div>
            </div>

            {/* Context Menu Overlay */}
            {contextMenu && (
                <div
                    className="fixed z-50 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg shadow-2xl py-1 w-48 animate-in fade-in zoom-in-95 duration-100"
                    style={{ top: Math.min(contextMenu.y, window.innerHeight - 250), left: Math.min(contextMenu.x, window.innerWidth - 200) }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="px-3 py-2 border-b border-[var(--border-color)] mb-1">
                        <p className="text-[10px] font-bold uppercase text-[var(--text-muted)] truncate">{contextMenu.name || 'Actions'}</p>
                    </div>

                    {contextMenu.type === 'collection' ? (
                        <>
                            <button onClick={() => { addRequest(contextMenu.id, 'New Request'); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] flex items-center gap-2 transition-colors">
                                <Plus size={12} /> New Request
                            </button>
                            <button onClick={() => { addCollection('New Folder', contextMenu.id); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] flex items-center gap-2 transition-colors">
                                <FolderPlus size={12} /> New Folder
                            </button>
                            <div className="h-px bg-[var(--border-color)] my-1" />
                            <button onClick={() => { setActiveSettingsCollection(contextMenu.id); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] flex items-center gap-2 transition-colors">
                                <Settings size={12} /> Settings
                            </button>
                            <button onClick={(e) => { e.preventDefault(); handleStartRename(contextMenu.id, contextMenu.name || ''); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] flex items-center gap-2 transition-colors">
                                <Edit2 size={12} /> Rename
                            </button>
                            <button onClick={() => { duplicateCollection(contextMenu.id); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] flex items-center gap-2 transition-colors">
                                <Copy size={12} /> Duplicate
                            </button>
                            <div className="h-px bg-[var(--border-color)] my-1" />
                            <button onClick={() => { deleteCollection(contextMenu.id); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors">
                                <Trash2 size={12} /> Delete
                            </button>
                        </>
                    ) : (
                        <>
                            <button onClick={(e) => { e.preventDefault(); handleStartRename(contextMenu.id, contextMenu.name || ''); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] flex items-center gap-2 transition-colors">
                                <Edit2 size={12} /> Rename
                            </button>
                            <button onClick={() => { duplicateRequest(contextMenu.id); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] flex items-center gap-2 transition-colors">
                                <Copy size={12} /> Duplicate
                            </button>
                            <div className="h-px bg-[var(--border-color)] my-1" />
                            <button onClick={() => { deleteRequest(contextMenu.id); setContextMenu(null) }} className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors">
                                <Trash2 size={12} /> Delete
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    )
}
