import React, { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAppStore } from './store/useAppStore'
import { Sidebar } from './components/Sidebar'
import { SplashScreen } from './components/SplashScreen'
import { QuickSearch } from './components/QuickSearch'
import { SystemSettings } from './components/SystemSettings'
import { VisualMap } from './components/VisualMap'
import { TabSwitcher } from './components/TabSwitcher'
import { ConfirmModal } from './components/ConfirmModal'
import { RequestData, Collection } from '../../shared/types'
import { cn } from './utils/cn'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { RequestWorkspace } from './components/RequestWorkspace'

const queryClient = new QueryClient()

const AppContent: React.FC = () => {
    const {
        collections,
        isSystemSettingsOpen,
        isVisualMapOpen,
        systemSettings,
        loadAppData,
        isSidebarCollapsed,
        setSidebarCollapsed,
        toggleCollectionExpand,
        setActiveRequest, // Used in QuickSearch
        updateSystemSettings
    } = useAppStore()

    const [isAppLoading, setIsAppLoading] = useState(true)
    const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false)
    const [isTabSwitcherOpen, setIsTabSwitcherOpen] = useState(false)
    const [isResizingSidebar, setIsResizingSidebar] = useState(false)

    // Delete Confirmation State
    const [deleteConfirm, setDeleteConfirm] = useState<{
        isOpen: boolean;
        type: 'request' | 'collection';
        id: string;
        name: string;
    } | null>(null)

    const {
        activeRequestId,
        activeSettingsCollectionId,
        activeTabIndex,
        openTabs,
        activeEnvironmentId,
        deleteRequest,
        deleteCollection
    } = useAppStore()

    // Handle Delete Trigger (from UI or Shortcut)
    const handleConfirmDelete = (type: 'request' | 'collection', id: string, name: string) => {
        setDeleteConfirm({ isOpen: true, type, id, name })
    }

    // Execute Delete
    const executeDelete = () => {
        if (!deleteConfirm) return

        if (deleteConfirm.type === 'request') {
            deleteRequest(deleteConfirm.id)
        } else {
            deleteCollection(deleteConfirm.id)
        }
        setDeleteConfirm(null)
    }

    // Helper to find request name
    const findRequestName = (cols: Collection[], id: string): string => {
        for (const c of cols) {
            const r = c.requests.find(req => req.id === id)
            if (r) return r.name
            if (c.children) {
                const found = findRequestName(c.children, id)
                if (found) return found
            }
        }
        return 'Request'
    }

    // Helper to find collection name
    const findCollectionName = (cols: Collection[], id: string): string => {
        for (const c of cols) {
            if (c.id === id) return c.name
            if (c.children) {
                const found = findCollectionName(c.children, id)
                if (found) return found
            }
        }
        return 'Collection'
    }

    useEffect(() => {
        loadAppData().then(() => {
            if (useAppStore.getState().collections.length === 0) {
                const defaultRequest: RequestData = {
                    id: '1',
                    name: 'New Request',
                    method: 'GET',
                    url: 'https://jsonplaceholder.typicode.com/todos/1',
                    headers: [],
                    params: [],
                    body: '',
                    auth: { type: 'none' }
                }
                const defaultCollection: Collection = {
                    id: 'c1',
                    name: 'My Collection',
                    requests: [defaultRequest],
                    children: [],
                    isExpanded: true,
                    variables: []
                }
                useAppStore.getState().setCollections([defaultCollection])
                useAppStore.getState().setActiveRequest('1')
            }
            setTimeout(() => setIsAppLoading(false), 2000)
        })
    }, [])

    // Apply global styles (Theme and Fonts)
    useEffect(() => {
        const root = document.documentElement

        // Apply Fonts via CSS Variables
        root.style.setProperty('--font-size-base', `${systemSettings.fontSize}px`)
        root.style.setProperty('--font-main', systemSettings.fontFamily)

        // Theme handling
        const themes = ['dark', 'light', 'midnight']
        themes.forEach(t => root.classList.remove(`theme-${t}`))
        root.classList.add(`theme-${systemSettings.theme}`)

        // Ensure body background matches theme (fallback for some cases)
        if (systemSettings.theme === 'midnight') document.body.style.backgroundColor = '#000000'
        else if (systemSettings.theme === 'light') document.body.style.backgroundColor = '#ffffff'
        else document.body.style.backgroundColor = '#09090b' // Match Pro Dark
    }, [systemSettings.fontSize, systemSettings.fontFamily, systemSettings.theme])

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Tab Switcher (Ctrl+Tab)
            if ((e.ctrlKey || e.metaKey) && e.key === 'Tab') {
                e.preventDefault()
                setIsTabSwitcherOpen(true)
                return
            }
            // Quick Search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault()
                setIsQuickSearchOpen(true)
            }
            // Toggle Sidebar
            if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
                e.preventDefault()
                setSidebarCollapsed(!isSidebarCollapsed)
            }

            // Copy (Ctrl+C) - Copy selected sidebar item
            if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
                const selection = useAppStore.getState().sidebarSelection
                if (selection) {
                    e.preventDefault()
                    useAppStore.getState().copyToClipboard(selection.type, selection.id)
                }
                return
            }

            // Paste (Ctrl+V) - Duplicate copied item
            if ((e.ctrlKey || e.metaKey) && e.key === 'v' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
                const clipboard = useAppStore.getState().clipboard
                if (clipboard) {
                    e.preventDefault()
                    useAppStore.getState().pasteFromClipboard()
                }
                return
            }

            // Delete Shortcut (Delete key) if not editing text
            if (e.key === 'Delete' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
                // Priority: Sidebar Selection -> Active Tab
                const selection = useAppStore.getState().sidebarSelection
                if (selection) {
                    if (selection.type === 'request') {
                        const name = findRequestName(collections, selection.id)
                        handleConfirmDelete('request', selection.id, name)
                    } else {
                        const name = findCollectionName(collections, selection.id)
                        handleConfirmDelete('collection', selection.id, name)
                    }
                    return
                }

                // If no sidebar selection, check active tab
                const activeTab = openTabs[activeTabIndex]
                if (activeTab) {
                    if (activeTab.type === 'request') {
                        const name = findRequestName(collections, activeTab.id)
                        handleConfirmDelete('request', activeTab.id, name)
                    } else {
                        const name = findCollectionName(collections, activeTab.collectionId)
                        handleConfirmDelete('collection', activeTab.collectionId, name)
                    }
                }
                return
            }
            // New Request (Ctrl+N)
            if ((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.code === 'KeyN')) {
                e.preventDefault()

                // Helper to find target collection
                const getTargetCollectionId = () => {
                    const { activeSettingsCollectionId, activeRequestId, collections } = useAppStore.getState()

                    // 1. If a folder is selected (settings open), use that folder
                    if (activeSettingsCollectionId) return activeSettingsCollectionId

                    // 2. If we have an active request, find its parent collection
                    if (activeRequestId) {
                        const findParentCollection = (cols: Collection[]): string | null => {
                            for (const col of cols) {
                                if (col.requests.find(r => r.id === activeRequestId)) return col.id
                                if (col.children) {
                                    const found = findParentCollection(col.children)
                                    if (found) return found
                                }
                            }
                            return null
                        }
                        const parentId = findParentCollection(collections)
                        if (parentId) return parentId
                    }

                    // 3. Default to first collection
                    if (collections.length > 0) return collections[0].id
                    return null
                }

                const targetId = getTargetCollectionId()
                const { addRequest, addCollection } = useAppStore.getState()
                if (targetId) {
                    addRequest(targetId, 'New Request')
                } else {
                    addCollection('New Collection')
                }
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isQuickSearchOpen, isSidebarCollapsed])

    // Resizing logic (Sidebar only)
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isResizingSidebar) {
                const newWidth = Math.max(180, Math.min(500, e.clientX))
                updateSystemSettings({ sidebarWidth: newWidth })
            }
        }
        const handleMouseUp = () => {
            setIsResizingSidebar(false)
        }
        if (isResizingSidebar) {
            document.addEventListener('mousemove', handleMouseMove)
            document.addEventListener('mouseup', handleMouseUp)
        }
        return () => {
            document.removeEventListener('mousemove', handleMouseMove)
            document.removeEventListener('mouseup', handleMouseUp)
        }
    }, [isResizingSidebar])

    const handleQuickSearchSelect = (requestId: string) => {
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

        const path = findPathToRequest(collections, requestId)
        if (path) {
            path.forEach(col => toggleCollectionExpand(col.id, true))
        }

        setActiveRequest(requestId) // Default to replacing view
        setIsQuickSearchOpen(false)
    }

    if (isAppLoading) {
        return <SplashScreen />
    }

    return (
        <>
            <div className={cn(
                "flex h-screen w-screen overflow-hidden antialiased transition-colors duration-300",
                systemSettings.theme === 'midnight' ? "bg-black text-blue-50" :
                    systemSettings.theme === 'light' ? "bg-white text-gray-900" : "bg-gray-950 text-gray-100"
            )}>
                {/* Sidebar */}
                {!isSidebarCollapsed && (
                    <div style={{ width: `${systemSettings.sidebarWidth}px` }} className="flex-shrink-0 relative">
                        <Sidebar onDelete={handleConfirmDelete} />
                        <div
                            onMouseDown={() => setIsResizingSidebar(true)}
                            className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-500/50 transition-colors z-30"
                        />
                    </div>
                )}

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col min-w-0 relative">
                    {/* Sidebar Toggle Button */}
                    <button
                        onClick={() => setSidebarCollapsed(!isSidebarCollapsed)}
                        className={cn(
                            "absolute bottom-4 left-4 z-40 p-2 bg-gray-900 hover:bg-gray-800 rounded-full border border-gray-800 text-gray-400 hover:text-gray-300 transition-all shadow-xl",
                            isSidebarCollapsed ? "translate-x-0" : ""
                        )}
                        title={isSidebarCollapsed ? 'Show Sidebar (Ctrl+B)' : 'Hide Sidebar (Ctrl+B)'}
                    >
                        {isSidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                    </button>

                    {isVisualMapOpen ? (
                        <VisualMap />
                    ) : (
                        <RequestWorkspace />
                    )}
                </div>
            </div>

            {/* Modals - Rendered as overlays */}
            {isSystemSettingsOpen && <SystemSettings />}

            <QuickSearch
                isOpen={isQuickSearchOpen}
                onClose={() => setIsQuickSearchOpen(false)}
                onSelect={handleQuickSearchSelect}
            />
            <TabSwitcher
                isOpen={isTabSwitcherOpen}
                onClose={() => setIsTabSwitcherOpen(false)}
            />
            <ConfirmModal
                isOpen={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                onConfirm={executeDelete}
                title={`Delete ${deleteConfirm?.type === 'request' ? 'Request' : 'Collection'}`}
                message={`Are you sure you want to delete "${deleteConfirm?.name}"?`}
                confirmText="Delete"
                isDestructive={true}
            />
        </>
    )
}

const App: React.FC = () => {
    return (
        <QueryClientProvider client={queryClient}>
            <AppContent />
        </QueryClientProvider>
    )
}

export default App
