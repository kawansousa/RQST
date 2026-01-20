import { create } from 'zustand'
import { Collection, RequestData, SystemSettings, Annotation } from '../../../shared/types'

export interface Environment {
    id: string;
    name: string;
    variables: Array<{ key: string; value: string }>;
}

export interface AppData {
    collections: Collection[];
    history: RequestData[];
    environments: Environment[];
    activeEnvironmentId: string | null;
    systemSettings: SystemSettings;
    annotations: Annotation[];
}

// New type for workspace tabs
export type WorkspaceTab =
    | { type: 'request'; id: string }
    | { type: 'settings'; collectionId: string }

interface AppState extends AppData {
    activeRequestId: string | null;
    sidebarSelection: { type: 'request' | 'collection'; id: string } | null;
    clipboard: { type: 'request' | 'collection'; id: string } | null;
    openTabs: WorkspaceTab[]; // Replaces openRequestIds
    activeTabIndex: number; // Track which tab is active
    layoutMode: 'single' | 'split-horizontal' | 'split-vertical' | 'grid';
    activeSettingsCollectionId: string | null; // Deprecated, will use openTabs instead
    isSidebarCollapsed: boolean;
    isSystemSettingsOpen: boolean;
    isVisualMapOpen: boolean;

    // Actions
    setActiveRequest: (id: string | null, keepOthers?: boolean) => void;
    openSettingsTab: (collectionId: string) => void;
    closeTab: (index: number) => void;
    setActiveTab: (index: number) => void;
    closeRequest: (id: string) => void; // Legacy, for compatibility
    setLayoutMode: (mode: 'single' | 'split-horizontal' | 'split-vertical' | 'grid') => void;
    setActiveSettingsCollection: (id: string | null) => void; // Legacy
    setSidebarCollapsed: (collapsed: boolean) => void;
    setSystemSettingsOpen: (open: boolean) => void;
    setVisualMapOpen: (open: boolean) => void;
    updateSystemSettings: (settings: Partial<SystemSettings>) => void;
    setCollections: (collections: Collection[]) => void;
    addCollection: (name: string, parentId?: string | null) => string;
    addRequest: (collectionId: string, name: string) => string;
    duplicateRequest: (id: string) => void;
    duplicateCollection: (id: string) => void;
    updateRequest: (request: RequestData) => void;
    deleteRequest: (id: string) => void;
    deleteCollection: (id: string) => void;
    renameCollection: (id: string, name: string) => void;
    renameRequest: (id: string, name: string) => void;
    toggleCollectionExpand: (id: string, forceExpand?: boolean) => void;
    updateCollectionSettings: (id: string, settings: Partial<Collection>) => void;
    moveRequest: (requestId: string, toCollectionId: string) => void;
    moveCollection: (collectionId: string, toCollectionId: string | null) => void;
    updateVisualPosition: (id: string, type: 'request' | 'collection' | 'annotation', position: { x: number; y: number }) => void;
    addAnnotation: (annotation: Omit<Annotation, 'id'>) => void;
    updateAnnotation: (id: string, annotation: Partial<Annotation>) => void;
    deleteAnnotation: (id: string) => void;
    addToHistory: (request: RequestData) => void;
    addEnvironment: (name: string) => void;
    updateEnvironment: (env: Environment) => void;
    deleteEnvironment: (id: string) => void;
    setActiveEnvironment: (id: string | null) => void;
    restoreAppData: (data: Partial<AppData>) => void;
    loadAppData: () => Promise<void>;
    setSidebarSelection: (selection: { type: 'request' | 'collection'; id: string } | null) => void;
    copyToClipboard: (type: 'request' | 'collection', id: string) => void;
    pasteFromClipboard: () => void;
    saveAppData: () => Promise<void>;
}

const DEFAULT_SETTINGS: SystemSettings = {
    fontSize: 14,
    fontFamily: 'JetBrains Mono, monospace',
    theme: 'dark',
    sidebarWidth: 260,
    responsePanelWidth: 400
}

export const useAppStore = create<AppState>((set, get) => ({
    collections: [],
    history: [],
    environments: [],
    activeEnvironmentId: null,
    systemSettings: DEFAULT_SETTINGS,
    activeRequestId: null,
    sidebarSelection: null,
    clipboard: null,
    openTabs: [],
    activeTabIndex: 0,
    layoutMode: 'single',
    activeSettingsCollectionId: null,
    isSidebarCollapsed: false,
    isSystemSettingsOpen: false,
    isVisualMapOpen: false,
    annotations: [],

    setSidebarSelection: (selection) => set({ sidebarSelection: selection }),

    setActiveRequest: (id, keepOthers = false) => set((state) => {
        if (!id) return { activeRequestId: null, isSystemSettingsOpen: false, isVisualMapOpen: false }

        const newTab: WorkspaceTab = { type: 'request', id }
        let newOpenTabs = state.openTabs
        let newActiveIndex = 0

        if (keepOthers) {
            // Check if this request is already open
            const existingIndex = newOpenTabs.findIndex(t => t.type === 'request' && t.id === id)
            if (existingIndex !== -1) {
                newActiveIndex = existingIndex
            } else {
                newOpenTabs = [...newOpenTabs, newTab]
                newActiveIndex = newOpenTabs.length - 1
            }
        } else {
            newOpenTabs = [newTab]
            newActiveIndex = 0
        }

        return {
            activeRequestId: id,
            sidebarSelection: { type: 'request', id },
            openTabs: newOpenTabs,
            activeTabIndex: newActiveIndex,
            activeSettingsCollectionId: null,
            isSystemSettingsOpen: false,
            isVisualMapOpen: false
        }
    }),

    openSettingsTab: (collectionId) => set((state) => {
        const newTab: WorkspaceTab = { type: 'settings', collectionId }

        // Check if this collection settings is already open
        const existingIndex = state.openTabs.findIndex(t => t.type === 'settings' && t.collectionId === collectionId)
        if (existingIndex !== -1) {
            return {
                activeTabIndex: existingIndex,
                activeRequestId: null,
                activeSettingsCollectionId: collectionId
            }
        }

        // Add new settings tab
        const newOpenTabs = [...state.openTabs, newTab]
        return {
            openTabs: newOpenTabs,
            activeTabIndex: newOpenTabs.length - 1,
            activeRequestId: null,
            activeSettingsCollectionId: collectionId,
            isSystemSettingsOpen: false,
            isVisualMapOpen: false
        }
    }),

    closeTab: (index) => set((state) => {
        const newOpenTabs = state.openTabs.filter((_, i) => i !== index)
        let newActiveIndex = state.activeTabIndex

        // Adjust active index if we closed the active tab or a tab before it
        if (index === state.activeTabIndex) {
            newActiveIndex = Math.min(index, newOpenTabs.length - 1)
        } else if (index < state.activeTabIndex) {
            newActiveIndex = state.activeTabIndex - 1
        }

        // Get the new active tab
        const newActiveTab = newOpenTabs[newActiveIndex]
        const newActiveRequestId = newActiveTab?.type === 'request' ? newActiveTab.id : null
        const newActiveSettingsId = newActiveTab?.type === 'settings' ? newActiveTab.collectionId : null

        return {
            openTabs: newOpenTabs,
            activeTabIndex: Math.max(0, newActiveIndex),
            activeRequestId: newActiveRequestId,
            activeSettingsCollectionId: newActiveSettingsId
        }
    }),

    setActiveTab: (index) => set((state) => {
        const tab = state.openTabs[index]
        if (!tab) return {}

        return {
            activeTabIndex: index,
            activeRequestId: tab.type === 'request' ? tab.id : null,
            activeSettingsCollectionId: tab.type === 'settings' ? tab.collectionId : null
        }
    }),

    closeRequest: (id) => set((state) => {
        // Find the tab index for this request
        const tabIndex = state.openTabs.findIndex(t => t.type === 'request' && t.id === id)
        if (tabIndex === -1) return {}

        // Use closeTab logic
        const newOpenTabs = state.openTabs.filter((_, i) => i !== tabIndex)
        let newActiveIndex = state.activeTabIndex

        if (tabIndex === state.activeTabIndex) {
            newActiveIndex = Math.min(tabIndex, newOpenTabs.length - 1)
        } else if (tabIndex < state.activeTabIndex) {
            newActiveIndex = state.activeTabIndex - 1
        }

        const newActiveTab = newOpenTabs[newActiveIndex]
        const newActiveRequestId = newActiveTab?.type === 'request' ? newActiveTab.id : null
        const newActiveSettingsId = newActiveTab?.type === 'settings' ? newActiveTab.collectionId : null

        return {
            openTabs: newOpenTabs,
            activeTabIndex: Math.max(0, newActiveIndex),
            activeRequestId: newActiveRequestId,
            activeSettingsCollectionId: newActiveSettingsId
        }
    }),

    setLayoutMode: (mode) => set({ layoutMode: mode }),

    setActiveSettingsCollection: (id) => {
        if (id) {
            get().openSettingsTab(id)
        } else {
            // Close any settings tabs
            const state = get()
            const settingsTabIndex = state.openTabs.findIndex(t => t.type === 'settings')
            if (settingsTabIndex !== -1) {
                get().closeTab(settingsTabIndex)
            } else {
                set({ activeSettingsCollectionId: null })
            }
        }
    },

    setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),
    setSystemSettingsOpen: (open) => set({ isSystemSettingsOpen: open, activeRequestId: open ? null : get().activeRequestId, activeSettingsCollectionId: open ? null : get().activeSettingsCollectionId, isVisualMapOpen: false }),
    setVisualMapOpen: (open) => set({ isVisualMapOpen: open, activeRequestId: open ? null : get().activeRequestId, activeSettingsCollectionId: open ? null : get().activeSettingsCollectionId, isSystemSettingsOpen: false }),

    updateSystemSettings: (settings) => {
        set((state) => ({ systemSettings: { ...state.systemSettings, ...settings } }))
        get().saveAppData()
    },

    setCollections: (collections) => set({ collections }),

    addCollection: (name, parentId) => {
        const newCollection: Collection = {
            id: Math.random().toString(36).substr(2, 9),
            name,
            requests: [],
            children: [],
            isExpanded: true,
            variables: []
        }

        if (!parentId) {
            set((state) => ({ collections: [...state.collections, newCollection] }))
        } else {
            const addToTree = (collections: Collection[]): Collection[] => {
                return collections.map(c => {
                    if (c.id === parentId) {
                        return { ...c, children: [...(c.children || []), newCollection], isExpanded: true }
                    }
                    if (c.children) return { ...c, children: addToTree(c.children) }
                    return c
                })
            }
            set((state) => ({ collections: addToTree(state.collections) }))
        }
        get().saveAppData()
        return newCollection.id
    },

    addRequest: (collectionId, name) => {
        const newRequest: RequestData = {
            id: Math.random().toString(36).substr(2, 9),
            name,
            method: 'GET',
            url: '',
            headers: [],
            params: [],
            body: '',
            auth: { type: 'none' }
        }

        const addToTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                if (c.id === collectionId) {
                    return { ...c, requests: [...c.requests, newRequest], isExpanded: true }
                }
                if (c.children) return { ...c, children: addToTree(c.children) }
                return c
            })
        }

        set((state) => ({ collections: addToTree(state.collections) }))
        get().saveAppData()
        return newRequest.id
    },

    duplicateRequest: (id) => {
        const duplicateInTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                const reqToDup = c.requests.find(r => r.id === id)
                if (reqToDup) {
                    const newReq = { ...JSON.parse(JSON.stringify(reqToDup)), id: Math.random().toString(36).substr(2, 9), name: `${reqToDup.name} (Copy)` }
                    // Offset visual position slightly if it exists
                    if (newReq.visualPosition) {
                        newReq.visualPosition.x += 20
                        newReq.visualPosition.y += 20
                    }
                    return { ...c, requests: [...c.requests, newReq] }
                }
                if (c.children) return { ...c, children: duplicateInTree(c.children) }
                return c
            })
        }
        set((state) => ({ collections: duplicateInTree(state.collections) }))
        get().saveAppData()
    },

    duplicateCollection: (id) => {
        const regenerateIds = (col: Collection): Collection => {
            const newCol = { ...col, id: Math.random().toString(36).substr(2, 9) }
            newCol.requests = newCol.requests.map(r => {
                const newReq = { ...r, id: Math.random().toString(36).substr(2, 9) }
                if (newReq.visualPosition) {
                    newReq.visualPosition.x += 20
                    newReq.visualPosition.y += 20
                }
                return newReq
            })
            if (newCol.children) {
                newCol.children = newCol.children.map(child => regenerateIds(child))
            }
            if (newCol.visualPosition) {
                newCol.visualPosition.x += 20
                newCol.visualPosition.y += 20
            }
            return newCol
        }

        const duplicateInTree = (collections: Collection[]): Collection[] => {
            const rootCol = collections.find(c => c.id === id)
            if (rootCol) {
                const newCol = regenerateIds(JSON.parse(JSON.stringify(rootCol)))
                newCol.name = `${newCol.name} (Copy)`
                return [...collections, newCol]
            }

            return collections.map(c => {
                if (c.children) {
                    const childToDup = c.children.find(child => child.id === id)
                    if (childToDup) {
                        const newCol = regenerateIds(JSON.parse(JSON.stringify(childToDup)))
                        newCol.name = `${newCol.name} (Copy)`
                        return { ...c, children: [...c.children, newCol] }
                    }
                    return { ...c, children: duplicateInTree(c.children) }
                }
                return c
            })
        }
        set((state) => ({ collections: duplicateInTree(state.collections) }))
        get().saveAppData()
    },

    updateRequest: (request) => {
        const updateInTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => ({
                ...c,
                requests: c.requests.map(r => r.id === request.id ? request : r),
                children: c.children ? updateInTree(c.children) : undefined
            }))
        }
        set((state) => ({ collections: updateInTree(state.collections) }))
        get().saveAppData()
    },

    deleteRequest: (id) => {
        const deleteFromTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => ({
                ...c,
                requests: c.requests.filter(r => r.id !== id),
                children: c.children ? deleteFromTree(c.children) : undefined
            }))
        }
        set((state) => {
            // Also close the tab if it's open
            const newOpenTabs = state.openTabs.filter(t => !(t.type === 'request' && t.id === id))
            let newActiveIndex = state.activeTabIndex

            if (state.openTabs.length !== newOpenTabs.length) {
                if (newActiveIndex >= newOpenTabs.length) {
                    newActiveIndex = Math.max(0, newOpenTabs.length - 1)
                }
            }

            const newActiveTab = newOpenTabs[newActiveIndex]
            const newActiveRequestId = newActiveTab?.type === 'request' ? newActiveTab.id : null
            const newActiveSettingsId = newActiveTab?.type === 'settings' ? newActiveTab.collectionId : null

            return {
                collections: deleteFromTree(state.collections),
                openTabs: newOpenTabs,
                activeTabIndex: newActiveIndex,
                activeRequestId: newActiveRequestId,
                activeSettingsCollectionId: newActiveSettingsId
            }
        })
        get().saveAppData()
    },

    deleteCollection: (id) => {
        const getAllRequestIdsInCollection = (col: Collection): string[] => {
            let ids = col.requests.map(r => r.id)
            if (col.children) {
                col.children.forEach(child => {
                    ids = [...ids, ...getAllRequestIdsInCollection(child)]
                })
            }
            return ids
        }

        const findCollection = (cols: Collection[], targetId: string): Collection | undefined => {
            for (const c of cols) {
                if (c.id === targetId) return c
                if (c.children) {
                    const found = findCollection(c.children, targetId)
                    if (found) return found
                }
            }
            return undefined
        }

        const targetCollection = findCollection(get().collections, id)
        const requestIdsToDelete = targetCollection ? getAllRequestIdsInCollection(targetCollection) : []

        const deleteFromTree = (collections: Collection[]): Collection[] => {
            return collections
                .filter(c => c.id !== id)
                .map(c => ({
                    ...c,
                    children: c.children ? deleteFromTree(c.children) : undefined
                }))
        }

        set((state) => {
            // Filter out tabs: settings for this collection, OR requests inside this collection
            const newOpenTabs = state.openTabs.filter(t => {
                if (t.type === 'settings' && t.collectionId === id) return false
                if (t.type === 'request' && requestIdsToDelete.includes(t.id)) return false
                return true
            })

            let newActiveIndex = state.activeTabIndex
            if (state.openTabs.length !== newOpenTabs.length) {
                if (newActiveIndex >= newOpenTabs.length) {
                    newActiveIndex = Math.max(0, newOpenTabs.length - 1)
                }
            }

            const newActiveTab = newOpenTabs[newActiveIndex]
            const newActiveRequestId = newActiveTab?.type === 'request' ? newActiveTab.id : null
            const newActiveSettingsId = newActiveTab?.type === 'settings' ? newActiveTab.collectionId : null

            return {
                collections: deleteFromTree(state.collections),
                openTabs: newOpenTabs,
                activeTabIndex: newActiveIndex,
                activeRequestId: newActiveRequestId,
                activeSettingsCollectionId: newActiveSettingsId
            }
        })
        get().saveAppData()
    },

    renameCollection: (id, newName) => {
        const renameInTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                if (c.id === id) return { ...c, name: newName }
                if (c.children) return { ...c, children: renameInTree(c.children) }
                return c
            })
        }
        set((state) => ({ collections: renameInTree(state.collections) }))
        get().saveAppData()
    },

    renameRequest: (id, newName) => {
        const renameInTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => ({
                ...c,
                requests: c.requests.map(r => r.id === id ? { ...r, name: newName } : r),
                children: c.children ? renameInTree(c.children) : undefined
            }))
        }
        set((state) => ({ collections: renameInTree(state.collections) }))
        get().saveAppData()
    },

    toggleCollectionExpand: (id, forceExpand) => {
        const toggleInTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                if (c.id === id) return { ...c, isExpanded: forceExpand !== undefined ? forceExpand : !c.isExpanded }
                if (c.children) return { ...c, children: toggleInTree(c.children) }
                return c
            })
        }
        set((state) => ({ collections: toggleInTree(state.collections) }))
        get().saveAppData()
    },

    updateCollectionSettings: (id, settings) => {
        const updateInTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                if (c.id === id) return { ...c, ...settings }
                if (c.children) return { ...c, children: updateInTree(c.children) }
                return c
            })
        }
        set((state) => ({ collections: updateInTree(state.collections) }))
        get().saveAppData()
    },

    moveRequest: (requestId, toCollectionId) => {
        let movedRequest: RequestData | null = null

        const removeFromTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                const req = c.requests.find(r => r.id === requestId)
                if (req) movedRequest = req
                return {
                    ...c,
                    requests: c.requests.filter(r => r.id !== requestId),
                    children: c.children ? removeFromTree(c.children) : undefined
                }
            })
        }

        const addToTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                if (c.id === toCollectionId && movedRequest) {
                    return { ...c, requests: [...c.requests, movedRequest] }
                }
                if (c.children) return { ...c, children: addToTree(c.children) }
                return c
            })
        }

        const newCollections = removeFromTree(get().collections)
        if (movedRequest) {
            set({ collections: addToTree(newCollections) })
            get().saveAppData()
        }
    },

    moveCollection: (collectionId, toCollectionId) => {
        let movedCollection: Collection | null = null

        const removeFromTree = (collections: Collection[]): Collection[] => {
            const filtered = collections.filter(c => {
                if (c.id === collectionId) {
                    movedCollection = c
                    return false
                }
                return true
            })
            return filtered.map(c => ({
                ...c,
                children: c.children ? removeFromTree(c.children) : undefined
            }))
        }

        const addToTree = (collections: Collection[]): Collection[] => {
            if (toCollectionId === null && movedCollection) {
                return [...collections, movedCollection]
            }
            return collections.map(c => {
                if (c.id === toCollectionId && movedCollection) {
                    return { ...c, children: [...(c.children || []), movedCollection], isExpanded: true }
                }
                if (c.children) return { ...c, children: addToTree(c.children) }
                return c
            })
        }

        const newCollections = removeFromTree(get().collections)
        if (movedCollection) {
            set({ collections: addToTree(newCollections) })
            get().saveAppData()
        }
    },

    updateVisualPosition: (id, type, position) => {
        if (type === 'annotation') {
            set((state) => ({
                annotations: state.annotations.map(a => a.id === id ? { ...a, ...position } : a)
            }))
            get().saveAppData()
            return
        }

        const updateInTree = (collections: Collection[]): Collection[] => {
            return collections.map(c => {
                if (type === 'collection' && c.id === id) {
                    return { ...c, visualPosition: position }
                }
                return {
                    ...c,
                    requests: c.requests.map(r => {
                        if (type === 'request' && r.id === id) {
                            return { ...r, visualPosition: position }
                        }
                        return r
                    }),
                    children: c.children ? updateInTree(c.children) : undefined
                }
            })
        }
        set((state) => ({ collections: updateInTree(state.collections) }))
        get().saveAppData()
    },

    addAnnotation: (annotation) => {
        const newAnnotation: Annotation = {
            ...annotation,
            id: Math.random().toString(36).substr(2, 9)
        }
        set((state) => ({ annotations: [...state.annotations, newAnnotation] }))
        get().saveAppData()
    },

    updateAnnotation: (id, annotation) => {
        set((state) => ({
            annotations: state.annotations.map(a => a.id === id ? { ...a, ...annotation } : a)
        }))
        get().saveAppData()
    },

    deleteAnnotation: (id) => {
        set((state) => ({
            annotations: state.annotations.filter(a => a.id !== id)
        }))
        get().saveAppData()
    },

    addToHistory: (request) => {
        set((state) => ({
            history: [request, ...state.history.filter(r => r.id !== request.id)].slice(0, 50)
        }))
        get().saveAppData()
    },

    addEnvironment: (name) => {
        const newEnv: Environment = {
            id: Math.random().toString(36).substr(2, 9),
            name,
            variables: []
        }
        set((state) => ({ environments: [...state.environments, newEnv] }))
        get().saveAppData()
    },

    updateEnvironment: (env) => {
        set((state) => ({
            environments: state.environments.map(e => e.id === env.id ? env : e)
        }))
        get().saveAppData()
    },

    deleteEnvironment: (id) => {
        set((state) => ({
            environments: state.environments.filter(e => e.id !== id),
            activeEnvironmentId: state.activeEnvironmentId === id ? null : state.activeEnvironmentId
        }))
        get().saveAppData()
    },

    setActiveEnvironment: (id) => set({ activeEnvironmentId: id }),

    restoreAppData: (data) => {
        set((state) => ({
            ...state,
            ...data
        }))
        get().saveAppData()
    },

    loadAppData: async () => {
        try {
            if (!window.api) return
            const data = await window.api.loadData()
            if (data) {
                set({
                    collections: data.collections || [],
                    history: data.history || [],
                    environments: data.environments || [],
                    activeEnvironmentId: data.activeEnvironmentId || null,
                    systemSettings: data.systemSettings || DEFAULT_SETTINGS,
                    annotations: data.annotations || []
                })
            }
        } catch (e) {
            console.error('Failed to load data:', e)
        }
    },

    copyToClipboard: (type, id) => {
        set({ clipboard: { type, id } })
    },

    pasteFromClipboard: () => {
        const { clipboard } = get()
        if (!clipboard) return

        if (clipboard.type === 'request') {
            get().duplicateRequest(clipboard.id)
        } else {
            get().duplicateCollection(clipboard.id)
        }
    },

    saveAppData: async () => {
        const { collections, history, environments, activeEnvironmentId, systemSettings, annotations } = get()
        try {
            if (window.api) {
                await window.api.saveData({ collections, history, environments, activeEnvironmentId, systemSettings, annotations })
            }
        } catch (e) {
            console.error('Failed to save data:', e)
        }
    }
}))
