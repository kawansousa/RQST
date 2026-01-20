import React, { useMemo, useState, useRef, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { Collection, RequestData } from '../../../shared/types'
import { Folder, X, Network, ZoomIn, ZoomOut, RotateCcw, Plus, FolderPlus, FilePlus, Type, Trash2, Unlink, Play, Loader2, CheckCircle2, AlertCircle, Edit3, Eye, Maximize2, Grid3x3, Sparkles, Copy } from 'lucide-react'
import { cn } from '../utils/cn'
import { executeRequest } from '../services/httpService'

export const VisualMap: React.FC = () => {
    const {
        collections,
        annotations,
        setVisualMapOpen,
        setActiveRequest,
        moveRequest,
        moveCollection,
        updateVisualPosition,
        addCollection,
        addRequest,
        addAnnotation,
        updateAnnotation,
        deleteAnnotation,
        environments,
        activeEnvironmentId,
        restoreAppData,
        duplicateRequest,
        duplicateCollection
    } = useAppStore()

    // View Mode State
    const [viewMode, setViewMode] = useState<'edit' | 'view'>('edit')
    const [isFullscreen, setIsFullscreen] = useState(false)

    // Pan and Zoom State
    const [scale, setScale] = useState(0.8)
    const [offset, setOffset] = useState({ x: 200, y: 100 })
    const [isPanning, setIsPanning] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)

    // Annotation State
    const [isAddingAnnotation, setIsAddingAnnotation] = useState(false)
    const [editingAnnotationId, setEditingAnnotationId] = useState<string | null>(null)
    const [resizingAnnotationId, setResizingAnnotationId] = useState<string | null>(null)

    // Selection State
    const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set())
    const [pendingLinkSourceId, setPendingLinkSourceId] = useState<string | null>(null)
    const [pendingLinkSide, setPendingLinkSide] = useState<'top' | 'bottom' | 'left' | 'right' | null>(null)
    const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
    const [executingRequestId, setExecutingRequestId] = useState<string | null>(null)
    const [flowResults, setFlowResults] = useState<Record<string, 'success' | 'error' | 'loading'>>({})

    // History for Ctrl+Z
    const [history, setHistory] = useState<any[]>([])
    const [historyIndex, setHistoryIndex] = useState(-1)

    const pushToHistory = () => {
        const currentState = {
            collections: JSON.parse(JSON.stringify(collections)),
            annotations: JSON.parse(JSON.stringify(annotations))
        }
        setHistory(prev => [...prev.slice(0, historyIndex + 1), currentState].slice(-50))
        setHistoryIndex(prev => prev + 1)
    }

    // Clipboard for Copy/Paste
    const [clipboard, setClipboard] = useState<{ type: 'collection' | 'request', data: any }[]>([])

    // Fluid Dragging State
    const [activeDrag, setActiveDrag] = useState<{
        id: string;
        type: 'request' | 'collection' | 'annotation';
        startX: number;
        startY: number;
        initialNodeX: number;
        initialNodeY: number;
    } | null>(null)

    const [dropTargetId, setDropTargetId] = useState<string | null>(null)

    // Flatten the tree for visualization
    const nodes = useMemo(() => {
        const result: any[] = []
        let yOffset = 0
        const xStep = 180
        const yStep = 70

        const traverse = (cols: Collection[], depth: number, parentId: string | null = null) => {
            cols.forEach((col) => {
                const colNode = {
                    id: col.id,
                    name: col.name,
                    type: 'collection',
                    depth,
                    x: col.visualPosition?.x ?? (depth * xStep + 100),
                    y: col.visualPosition?.y ?? (yOffset * yStep + 100),
                    parentId
                }
                result.push(colNode)
                if (!col.visualPosition) yOffset++

                col.requests.forEach((req) => {
                    result.push({
                        id: req.id,
                        name: req.name,
                        method: req.method,
                        type: 'request',
                        depth: depth + 1,
                        x: req.visualPosition?.x ?? ((depth + 1) * xStep + 100),
                        y: req.visualPosition?.y ?? (yOffset * yStep + 100),
                        parentId: col.id
                    })
                    if (!req.visualPosition) yOffset++
                })

                if (col.children && col.children.length > 0) {
                    traverse(col.children, depth + 1, col.id)
                }
            })
        }

        traverse(collections, 0)

        // Add annotations to nodes for rendering
        annotations.forEach(ann => {
            result.push({
                ...ann,
                type: 'annotation',
                name: ann.text
            })
        })

        return result
    }, [collections, annotations])

    // Auto-organize nodes with better spacing
    const autoOrganize = () => {
        pushToHistory()
        let yOffset = 0
        const xStep = 180
        const yStep = 70

        const organizeTree = (cols: Collection[], depth: number) => {
            cols.forEach((col) => {
                updateVisualPosition(col.id, 'collection', {
                    x: depth * xStep + 100,
                    y: yOffset * yStep + 100
                })
                yOffset++

                col.requests.forEach((req) => {
                    updateVisualPosition(req.id, 'request', {
                        x: (depth + 1) * xStep + 100,
                        y: yOffset * yStep + 100
                    })
                    yOffset++
                })

                if (col.children && col.children.length > 0) {
                    organizeTree(col.children, depth + 1)
                }
            })
        }

        organizeTree(collections, 0)
        setTimeout(centerView, 100)
    }

    // Centering Logic
    const centerView = () => {
        if (nodes.length === 0) return

        const minX = Math.min(...nodes.map(n => n.x))
        const maxX = Math.max(...nodes.map(n => n.x))
        const minY = Math.min(...nodes.map(n => n.y))
        const maxY = Math.max(...nodes.map(n => n.y))

        const centerX = (minX + maxX) / 2
        const centerY = (minY + maxY) / 2

        const rect = containerRef.current?.getBoundingClientRect()
        if (rect) {
            setOffset({
                x: (rect.width / 2) - (centerX * scale),
                y: (rect.height / 2) - (centerY * scale)
            })
        }
    }

    useEffect(() => {
        // Initial centering only once on mount
        setTimeout(centerView, 100)
    }, [])

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setPendingLinkSourceId(null)
                setPendingLinkSide(null)
                setSelectedNodeIds(new Set())
                setEditingAnnotationId(null)
                setActiveDrag(null)
                setIsPanning(false)
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault()
                if (historyIndex >= 0) {
                    const prevState = history[historyIndex]
                    restoreAppData(prevState)
                    setHistoryIndex(prev => prev - 1)
                }
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'a' && viewMode === 'view') {
                e.preventDefault()
                setSelectedNodeIds(new Set(nodes.filter(n => n.type === 'request').map(n => n.id)))
            } else if (e.key === 'Delete' && selectedNodeIds.size > 0 && viewMode === 'edit') {
                selectedNodeIds.forEach(id => {
                    const node = nodes.find(n => n.id === id)
                    if (node?.type === 'annotation') {
                        deleteAnnotation(id)
                    }
                })
                setSelectedNodeIds(new Set())
            } else if (e.key === '+' || e.key === '=') {
                setScale(prev => Math.min(3, prev + 0.1))
            } else if (e.key === '-') {
                setScale(prev => Math.max(0.2, prev - 0.1))
            } else if (e.key === 'Home') {
                centerView()
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
                if (selectedNodeIds.size > 0) {
                    const copiedItems: any[] = []
                    selectedNodeIds.forEach(id => {
                        const col = findCollectionById(collections, id)
                        if (col) {
                            copiedItems.push({ type: 'collection', data: col })
                        } else {
                            const req = findRequestById(collections, id)
                            if (req) {
                                copiedItems.push({ type: 'request', data: req })
                            }
                        }
                    })
                    setClipboard(copiedItems)
                }
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
                if (clipboard.length > 0) {
                    pushToHistory()
                    // *Self-Correction*: implementing complex logic inside the render body is bad.
                    // Let's call a helper function `handlePaste`.
                    handlePaste()
                }
            } else if (e.key === '0' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault()
                setScale(1)
                centerView()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [historyIndex, history, viewMode, selectedNodeIds, nodes, clipboard])

    // Helpers for Clipboard
    const findCollectionById = (cols: Collection[], id: string): Collection | undefined => {
        for (const col of cols) {
            if (col.id === id) return col
            const found = findCollectionById(col.children || [], id)
            if (found) return found
        }
        return undefined
    }

    const findRequestById = (cols: Collection[], id: string): RequestData | undefined => {
        for (const col of cols) {
            const req = col.requests.find(r => r.id === id)
            if (req) return req
            const found = findRequestById(col.children || [], id)
            if (found) return found
        }
        return undefined
    }

    const handlePaste = () => {
        clipboard.forEach((item) => {
            if (item.type === 'request') {
                // Clone Request using store action for deep copy
                // Note: requires original to exist
                duplicateRequest(item.data.id)
            } else if (item.type === 'collection') {
                // Clone Collection using store action
                duplicateCollection(item.data.id)
            }
        })
        setSelectedNodeIds(new Set())
    }

    const handleDuplicateNode = (id: string, type: 'collection' | 'request') => {
        if (type === 'request') {
            duplicateRequest(id)
        } else if (type === 'collection') {
            duplicateCollection(id)
        }
    }

    // Mouse Event Handlers for Pan and Fluid Drag
    const handleMouseDown = (e: React.MouseEvent, nodeId?: string, nodeType?: 'request' | 'collection' | 'annotation', initialX?: number, initialY?: number) => {
        if (e.button !== 0) return

        if (pendingLinkSourceId && nodeId && nodeId !== pendingLinkSourceId) {
            pushToHistory()
            updateAnnotation(pendingLinkSourceId, { parentId: nodeId, linkSide: pendingLinkSide })
            setPendingLinkSourceId(null)
            setPendingLinkSide(null)
            return
        }

        if (nodeId && nodeType && initialX !== undefined && initialY !== undefined) {
            // Support Shift+Click or Alt+Click for multi-selection
            if ((e.shiftKey || e.altKey) && (viewMode === 'view' || viewMode === 'edit')) {
                setSelectedNodeIds(prev => {
                    const next = new Set(prev)
                    if (next.has(nodeId)) next.delete(nodeId)
                    else next.add(nodeId)
                    return next
                })
                return
            }

            // If clicking a non-selected node, clear selection unless dragging multiple
            if (!selectedNodeIds.has(nodeId)) {
                if (viewMode === 'edit' || viewMode === 'view') {
                    setSelectedNodeIds(new Set([nodeId]))
                }
            }

            // Start dragging a node (only in edit mode)
            if (viewMode === 'edit') {
                pushToHistory()
                setActiveDrag({
                    id: nodeId,
                    type: nodeType,
                    startX: e.clientX,
                    startY: e.clientY,
                    initialNodeX: initialX,
                    initialNodeY: initialY
                })
            }
        } else if ((e.target as HTMLElement).classList.contains('map-background')) {
            // Start panning
            setIsPanning(true)
            if (!e.shiftKey && viewMode === 'view') setSelectedNodeIds(new Set())
            setPendingLinkSourceId(null)
            setPendingLinkSide(null)
        }
    }

    const handleMouseMove = (e: React.MouseEvent) => {
        const rect = containerRef.current?.getBoundingClientRect()
        if (rect) {
            const x = (e.clientX - rect.left - offset.x) / scale
            const y = (e.clientY - rect.top - offset.y) / scale
            setMousePos({ x, y })
        }

        if (isPanning) {
            setOffset(prev => ({
                x: prev.x + e.movementX,
                y: prev.y + e.movementY
            }))
        } else if (resizingAnnotationId) {
            const annotation = annotations.find(a => a.id === resizingAnnotationId)
            if (annotation) {
                const rect = containerRef.current?.getBoundingClientRect()
                if (rect) {
                    const mouseX = (e.clientX - rect.left - offset.x) / scale
                    const newWidth = Math.max(50, mouseX - annotation.x)
                    updateAnnotation(resizingAnnotationId, { width: newWidth })
                }
            }
        } else if (activeDrag && viewMode === 'edit') {
            const dx = (e.clientX - activeDrag.startX) / scale
            const dy = (e.clientY - activeDrag.startY) / scale

            // If dragging multiple nodes
            if (selectedNodeIds.size > 1 && selectedNodeIds.has(activeDrag.id)) {
                const moveDx = e.movementX / scale
                const moveDy = e.movementY / scale
                selectedNodeIds.forEach(id => {
                    const node = nodes.find(n => n.id === id)
                    if (node) {
                        const newX = node.x + moveDx
                        const newY = node.y + moveDy
                        updateVisualPosition(id, node.type as any, {
                            x: newX,
                            y: newY
                        })
                    }
                })
            } else {
                const newX = activeDrag.initialNodeX + dx
                const newY = activeDrag.initialNodeY + dy
                updateVisualPosition(activeDrag.id, activeDrag.type, { x: newX, y: newY })

                // Move linked annotations (follow behavior)
                const moveDx = e.movementX / scale
                const moveDy = e.movementY / scale
                nodes.filter(n => n.type === 'annotation' && n.parentId === activeDrag.id).forEach(ann => {
                    const newAnnX = ann.x + moveDx
                    const newAnnY = ann.y + moveDy
                    updateVisualPosition(ann.id, 'annotation', {
                        x: newAnnX,
                        y: newAnnY
                    })
                })

                // Check for drop targets
                const target = nodes.find(n =>
                    (n.type === 'collection' || (activeDrag.type === 'annotation' && n.type === 'request')) &&
                    n.id !== activeDrag.id &&
                    newX > n.x - 20 && newX < n.x + 200 &&
                    newY > n.y - 20 && newY < n.y + 70
                )
                setDropTargetId(target?.id || null)
            }
        }
    }

    const handleMouseUp = () => {
        if (activeDrag && activeDrag.type === 'annotation' && dropTargetId) {
            updateAnnotation(activeDrag.id, { parentId: dropTargetId })
        } else if (activeDrag && dropTargetId) {
            if (activeDrag.type === 'request') {
                moveRequest(activeDrag.id, dropTargetId)
            } else if (activeDrag.type === 'collection') {
                moveCollection(activeDrag.id, dropTargetId)
            }
        }
        setIsPanning(false)
        setActiveDrag(null)
        setDropTargetId(null)
        setResizingAnnotationId(null)
    }

    // Zoom logic
    const handleWheel = (e: React.WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            const delta = e.deltaY > 0 ? 0.9 : 1.1
            const newScale = Math.min(Math.max(scale * delta, 0.1), 5)
            setScale(newScale)
        } else {
            setOffset(prev => ({
                x: prev.x - e.deltaX,
                y: prev.y - e.deltaY
            }))
        }
    }

    const handleAddCollection = () => {
        const name = prompt('Folder Name:')
        if (name) addCollection(name)
    }

    const handleAddRequest = (collectionId?: string) => {
        const targetColId = collectionId || (collections.length > 0 ? collections[0].id : null)
        if (targetColId) {
            const name = prompt('Request Name:')
            if (name) addRequest(targetColId, name)
        } else {
            alert('Create a folder first!')
        }
    }

    const handleMapClick = (e: React.MouseEvent) => {
        if (isAddingAnnotation && viewMode === 'edit') {
            const rect = containerRef.current?.getBoundingClientRect()
            if (rect) {
                const x = (e.clientX - rect.left - offset.x) / scale
                const y = (e.clientY - rect.top - offset.y) / scale
                addAnnotation({
                    text: 'New Annotation',
                    x,
                    y,
                    fontSize: 12,
                    color: '#888888',
                    width: 200
                })
                setIsAddingAnnotation(false)
            }
        }
    }

    const runFlow = async () => {
        const selectedNodes = nodes.filter(n => selectedNodeIds.has(n.id))
        if (selectedNodes.length === 0) return

        const getAllRequests = (nodeOrId: any): any[] => {
            // Handle both node objects and IDs
            const nodeId = typeof nodeOrId === 'string' ? nodeOrId : nodeOrId.id
            const nodeType = typeof nodeOrId === 'string' ? nodes.find(n => n.id === nodeId)?.type : nodeOrId.type

            if (nodeType === 'request') {
                const reqNode = nodes.find(n => n.id === nodeId)
                return reqNode ? [reqNode] : []
            }

            if (nodeType === 'collection') {
                // Find the collection in the nested structure
                const findCol = (cols: Collection[]): Collection | undefined => {
                    for (const c of cols) {
                        if (c.id === nodeId) return c
                        if (c.children) {
                            const found = findCol(c.children)
                            if (found) return found
                        }
                    }
                    return undefined
                }

                const col = findCol(collections)
                if (!col) return []

                // Get direct requests
                let reqs: any[] = col.requests.map(r => ({ ...r, type: 'request' }))

                // Recursively get requests from child collections
                if (col.children && col.children.length > 0) {
                    col.children.forEach(child => {
                        reqs = [...reqs, ...getAllRequests(child.id)]
                    })
                }

                return reqs
            }

            return []
        }

        const allRequests: any[] = []
        selectedNodes.forEach(node => {
            allRequests.push(...getAllRequests(node))
        })

        if (allRequests.length === 0) return

        setFlowResults({})
        for (const reqNode of allRequests) {
            setExecutingRequestId(reqNode.id)
            setFlowResults(prev => ({ ...prev, [reqNode.id]: 'loading' }))

            try {
                const findReq = (cols: Collection[]): RequestData | undefined => {
                    for (const c of cols) {
                        const r = c.requests.find(r => r.id === reqNode.id)
                        if (r) return r
                        if (c.children) {
                            const found = findReq(c.children)
                            if (found) return found
                        }
                    }
                    return undefined
                }
                const requestData = findReq(collections)
                if (requestData) {
                    const activeEnv = environments.find(e => e.id === activeEnvironmentId)
                    await executeRequest(requestData, undefined, undefined, activeEnv?.variables || [])
                    setFlowResults(prev => ({ ...prev, [reqNode.id]: 'success' }))
                }
            } catch (err) {
                setFlowResults(prev => ({ ...prev, [reqNode.id]: 'error' }))
            }
            await new Promise(resolve => setTimeout(resolve, 500))
        }
        setExecutingRequestId(null)
    }

    const countAllRequests = (nodeId: string): number => {
        const node = nodes.find(n => n.id === nodeId)
        if (!node) return 0
        if (node.type === 'request') return 1
        if (node.type === 'collection') {
            const col = collections.find(c => c.id === nodeId)
            if (!col) return 0
            const ownReqs = col.requests.length
            const childrenReqs = (col.children || []).reduce((acc, child) => acc + countAllRequests(child.id), 0)
            return ownReqs + childrenReqs
        }
        return 0
    }

    // Helper to calculate active execution path and color
    const { activePathIds, activeExecutionColor } = useMemo(() => {
        if (!executingRequestId) return { activePathIds: new Set<string>(), activeExecutionColor: '#22c55e' }

        const pathIds = new Set<string>()
        let currentId: string | undefined | null = executingRequestId
        const activeNode = nodes.find(n => n.id === executingRequestId)

        // Build path backwards from executing node
        while (currentId) {
            pathIds.add(currentId)
            const node = nodes.find(n => n.id === currentId)
            currentId = node?.parentId
        }

        const methodColors: Record<string, string> = {
            GET: '#4ade80',
            POST: '#facc15',
            PUT: '#60a5fa',
            DELETE: '#f87171',
            PATCH: '#c084fc',
            default: '#a78bfa'
        }

        const color = activeNode?.type === 'request'
            ? (methodColors[activeNode.method] || methodColors.default)
            : '#22c55e'

        return { activePathIds: pathIds, activeExecutionColor: color }
    }, [executingRequestId, nodes])

    return (
        <div className={cn(
            "absolute inset-0 bg-[#0a0e14] z-40 flex flex-col border-l border-[#1a1f2e]/50 transition-all duration-300 shadow-[-10px_0_30px_rgba(0,0,0,0.5)]",
            isFullscreen && "fixed inset-0 z-50"
        )}>
            {/* Toolbar */}
            <div className="h-10 border-b border-[#1a1f2e] bg-[#0d1117] flex items-center justify-between px-3 z-30">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Network size={16} className="text-blue-400" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">Visual Workspace</span>
                    </div>

                    {/* Mode Toggle */}
                    <div className="flex items-center gap-1 bg-[#161b22] border border-[#30363d] rounded p-0.5">
                        <button
                            onClick={() => setViewMode('edit')}
                            className={cn(
                                "px-2 py-0.5 rounded text-[9px] font-bold uppercase transition-all flex items-center gap-1",
                                viewMode === 'edit' ? "bg-blue-500 text-white shadow-lg shadow-blue-500/50" : "text-gray-400 hover:text-white"
                            )}
                        >
                            <Edit3 size={10} />
                            Edit
                        </button>
                        <button
                            onClick={() => setViewMode('view')}
                            className={cn(
                                "px-2 py-0.5 rounded text-[9px] font-bold uppercase transition-all flex items-center gap-1",
                                viewMode === 'view' ? "bg-green-500 text-white shadow-lg shadow-green-500/50" : "text-gray-400 hover:text-white"
                            )}
                        >
                            <Eye size={10} />
                            View
                        </button>
                    </div>
                </div>

                {/* Tools */}
                <div className="flex items-center gap-3">
                    {/* Zoom Controls */}
                    <div className="flex items-center gap-1 bg-[#161b22] border border-[#30363d] rounded px-2 py-0.5">
                        <button
                            onClick={() => setScale(s => Math.max(s - 0.1, 0.1))}
                            className="p-0.5 hover:bg-[#21262d] rounded text-gray-400 hover:text-white transition-all"
                            title="Zoom Out">
                            <ZoomOut size={11} />
                        </button>
                        <span className="text-[9px] font-bold text-white min-w-[35px] text-center">{Math.round(scale * 100)}%</span>
                        <button
                            onClick={() => setScale(s => Math.min(s + 0.1, 5))}
                            className="p-0.5 hover:bg-[#21262d] rounded text-gray-400 hover:text-white transition-all"
                            title="Zoom In">
                            <ZoomIn size={11} />
                        </button>
                        <div className="w-px h-3 bg-[#30363d] mx-0.5" />
                        <button
                            onClick={() => { setScale(0.8); centerView() }}
                            className="p-0.5 hover:bg-[#21262d] rounded text-gray-400 hover:text-white transition-all"
                            title="Reset View">
                            <RotateCcw size={11} />
                        </button>
                    </div>

                    {viewMode === 'edit' && (
                        <>
                            {/* Creation Controls */}
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={handleAddCollection}
                                    className="flex items-center gap-1 px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded text-[9px] font-bold uppercase hover:bg-blue-500/20 transition-all"
                                >
                                    <FolderPlus size={11} />
                                    Folder
                                </button>
                                <button
                                    onClick={() => handleAddRequest()}
                                    className="flex items-center gap-1 px-2 py-0.5 bg-purple-500/10 text-purple-400 border border-purple-500/30 rounded text-[9px] font-bold uppercase hover:bg-purple-500/20 transition-all"
                                >
                                    <FilePlus size={11} />
                                    Request
                                </button>
                                <button
                                    onClick={() => setIsAddingAnnotation(!isAddingAnnotation)}
                                    className={cn(
                                        "flex items-center gap-1 px-2 py-0.5 border rounded text-[9px] font-bold uppercase transition-all",
                                        isAddingAnnotation ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/40" : "bg-gray-500/10 text-gray-400 border-gray-500/30 hover:bg-gray-500/20"
                                    )}
                                >
                                    <Type size={11} />
                                    Note
                                </button>
                            </div>

                            <div className="w-px h-5 bg-[#30363d]" />

                            {/* Auto-organize */}
                            <button
                                onClick={autoOrganize}
                                className="flex items-center gap-1 px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 rounded text-[9px] font-bold uppercase hover:bg-indigo-500/20 transition-all"
                                title="Auto-organize nodes"
                            >
                                <Grid3x3 size={11} />
                                Organize
                            </button>
                        </>
                    )}

                    {viewMode === 'view' && selectedNodeIds.size > 0 && nodes.some(n => (n.type === 'request' || n.type === 'collection') && selectedNodeIds.has(n.id)) && (
                        <>
                            <div className="w-px h-5 bg-[#30363d]" />
                            <button
                                onClick={runFlow}
                                disabled={!!executingRequestId}
                                className="flex items-center gap-1.5 px-3 py-1 bg-green-500/20 text-green-400 border border-green-500/40 rounded text-[9px] font-bold uppercase hover:bg-green-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-green-500/20"
                            >
                                {executingRequestId ? <Loader2 size={11} className="animate-spin" /> : <Play size={11} />}
                                Run Flow ({
                                    Array.from(selectedNodeIds).reduce((acc, id) => {
                                        return acc + countAllRequests(id)
                                    }, 0)
                                })
                            </button>
                            {Object.keys(flowResults).length > 0 && !executingRequestId && (
                                <button
                                    onClick={() => setFlowResults({})}
                                    className="flex items-center gap-1.5 px-3 py-1 bg-gray-500/10 text-gray-400 border border-gray-500/30 rounded text-[9px] font-bold uppercase hover:bg-gray-500/20 transition-all transition-all"
                                    title="Clear all results"
                                >
                                    <RotateCcw size={11} />
                                    Clear
                                </button>
                            )}
                        </>
                    )}

                    <div className="w-px h-5 bg-[#30363d]" />

                    <button
                        onClick={() => setIsFullscreen(!isFullscreen)}
                        className="p-1 hover:bg-[#21262d] rounded text-gray-400 hover:text-white transition-all"
                        title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                    >
                        <Maximize2 size={13} />
                    </button>

                    <button
                        onClick={() => setVisualMapOpen(false)}
                        className="p-1 hover:bg-red-500/20 rounded text-gray-400 hover:text-red-400 transition-all"
                    >
                        <X size={14} />
                    </button>
                </div>
            </div>

            {/* Map Canvas */}
            <div
                ref={containerRef}
                className="flex-1 overflow-hidden relative select-none"
                onMouseDown={(e) => handleMouseDown(e)}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onWheel={handleWheel}
                onClick={handleMapClick}
                style={{ userSelect: 'none' }}
            >
                <div
                    className="absolute inset-0 map-background"
                    style={{
                        transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                        transformOrigin: '0 0',
                        cursor: isPanning ? 'grabbing' : isAddingAnnotation ? 'crosshair' : 'grab',
                        userSelect: 'none'
                    }}
                >
                    {/* Dotted Grid Background */}
                    <div
                        className="absolute pointer-events-none"
                        style={{
                            backgroundImage: `radial-gradient(#30363d 1px, transparent 1px)`,
                            backgroundSize: '20px 20px',
                            width: '10000px',
                            height: '10000px',
                            left: '-5000px',
                            top: '-5000px',
                            opacity: 0.5
                        }}
                    />

                    {/* Render Connections */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" style={{ left: 0, top: 0 }}>
                        <defs>
                            {/* Futuristic Arrow Markers */}
                            <marker
                                id="arrowhead"
                                markerWidth="10"
                                markerHeight="10"
                                refX="8"
                                refY="5"
                                orient="auto"
                            >
                                <path d="M0,0 L0,10 L10,5 z" fill="rgba(100,200,255,0.6)" />
                            </marker>
                            <marker
                                id="arrowhead-active"
                                markerWidth="12"
                                markerHeight="12"
                                refX="10"
                                refY="6"
                                orient="auto"
                            >
                                <path d="M0,0 L0,12 L12,6 z" fill="currentColor" className="animate-pulse" />
                            </marker>

                            {/* Neon Glow Filters */}
                            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                                <feMerge>
                                    <feMergeNode in="coloredBlur" />
                                    <feMergeNode in="coloredBlur" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>
                            <filter id="neon-glow" x="-100%" y="-100%" width="300%" height="300%">
                                <feGaussianBlur stdDeviation="4" result="blur1" />
                                <feGaussianBlur stdDeviation="8" result="blur2" />
                                <feMerge>
                                    <feMergeNode in="blur2" />
                                    <feMergeNode in="blur1" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>

                            {/* Gradient for connections */}
                            <linearGradient id="connection-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="rgba(59, 130, 246, 0.3)" />
                                <stop offset="50%" stopColor="rgba(139, 92, 246, 0.5)" />
                                <stop offset="100%" stopColor="rgba(59, 130, 246, 0.3)" />
                            </linearGradient>
                        </defs>
                        {nodes.map(node => {
                            if (node.parentId) {
                                const parent = nodes.find(n => n.id === node.parentId)
                                if (parent) {
                                    const isAnnotation = node.type === 'annotation'
                                    const w = node.width || 200
                                    const h = 40

                                    // Connect from END of parent to START of child
                                    let startX = parent.x + 160
                                    let startY = parent.y + 20

                                    if (isAnnotation) {
                                        startX = node.x + w / 2
                                        startY = node.y + h / 2

                                        if (node.linkSide === 'top') {
                                            startX = node.x + w / 2; startY = node.y
                                        } else if (node.linkSide === 'bottom') {
                                            startX = node.x + w / 2; startY = node.y + h
                                        } else if (node.linkSide === 'left') {
                                            startX = node.x; startY = node.y + h / 2
                                        } else if (node.linkSide === 'right') {
                                            startX = node.x + w; startY = node.y + h / 2
                                        }
                                    }

                                    const endX = isAnnotation ? parent.x + 80 : node.x
                                    const endY = isAnnotation ? parent.y + 20 : node.y + 20
                                    // Calculate if this connection is part of the active execution path
                                    // A connection is (Parent -> Child). It should light up if Child is in the path.
                                    const isExecuting = activePathIds.has(node.id)

                                    const path = `M ${startX} ${startY} C ${startX + 25} ${startY}, ${endX - 25} ${endY}, ${endX} ${endY}`

                                    return (
                                        <g key={`connection-${node.id}`}>
                                            {/* Hover Area for Deletion */}
                                            {viewMode === 'edit' && (
                                                <path
                                                    d={path}
                                                    fill="none"
                                                    stroke="transparent"
                                                    strokeWidth="20"
                                                    className="cursor-pointer pointer-events-auto"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        if (isAnnotation) {
                                                            pushToHistory()
                                                            updateAnnotation(node.id, { parentId: null, linkSide: null })
                                                        }
                                                    }}
                                                />
                                            )}
                                            {/* Main Connection Line */}
                                            <path
                                                d={path}
                                                fill="none"
                                                stroke={isAnnotation ? "#eab308" : isExecuting ? activeExecutionColor : "rgba(34, 211, 238, 0.4)"}
                                                strokeWidth={isExecuting ? "2" : "1"}
                                                strokeDasharray={isExecuting ? "6 3" : "3 3"}
                                                className={isExecuting ? "animate-[dash_0.8s_linear_infinite]" : ""}
                                                style={{
                                                    transition: 'stroke 0.3s ease, stroke-width 0.3s ease'
                                                }}
                                            />
                                            {isAnnotation && viewMode === 'edit' && (
                                                <g>
                                                    <circle
                                                        cx={(startX + endX) / 2}
                                                        cy={(startY + endY) / 2}
                                                        r="6"
                                                        fill="#0a0e14"
                                                        stroke="#eab308"
                                                        strokeWidth="2"
                                                        className="cursor-pointer hover:fill-red-500/20 pointer-events-auto transition-all"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            pushToHistory()
                                                            updateAnnotation(node.id, { parentId: null, linkSide: null })
                                                        }}>
                                                    </circle>
                                                    <text
                                                        x={(startX + endX) / 2}
                                                        y={(startY + endY) / 2}
                                                        textAnchor="middle"
                                                        dominantBaseline="central"
                                                        fill="#eab308"
                                                        fontSize="9"
                                                        fontWeight="bold"
                                                        className="pointer-events-none"
                                                    >
                                                        ×
                                                    </text>
                                                </g>
                                            )}
                                            {isExecuting && (
                                                <>
                                                    <circle
                                                        cx={(startX + endX) / 2}
                                                        cy={(startY + endY) / 2}
                                                        r="8"
                                                        fill="#22c55e"
                                                        opacity="0.3"
                                                        className="animate-ping"
                                                    />
                                                    <circle
                                                        cx={(startX + endX) / 2}
                                                        cy={(startY + endY) / 2}
                                                        r="5"
                                                        fill="#22c55e"
                                                    />
                                                </>
                                            )}
                                        </g>
                                    )
                                }
                            }
                            return null
                        })}
                    </svg>

                    {/* Render Nodes & Annotations */}
                    {nodes.map(node => {
                        const isSelected = selectedNodeIds.has(node.id)
                        const isExecuting = executingRequestId === node.id
                        const result = flowResults[node.id]

                        if (node.type === 'annotation') {
                            return (
                                <div
                                    key={node.id}
                                    onMouseDown={(e) => viewMode === 'edit' && handleMouseDown(e, node.id, 'annotation', node.x, node.y)}
                                    style={{
                                        left: node.x,
                                        top: node.y,
                                        width: node.width ? `${node.width}px` : 'auto',
                                        fontSize: `${node.fontSize || 12}px`,
                                        color: node.color || '#888888',
                                        userSelect: editingAnnotationId === node.id ? 'text' : 'none'
                                    }}
                                    className={cn(
                                        "absolute p-2 rounded cursor-text pointer-events-auto group min-w-[50px] border transition-all",
                                        isSelected ? "border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-500/20" : "border-transparent hover:border-yellow-500/30",
                                        editingAnnotationId === node.id ? "ring-1 ring-blue-500 bg-[#161b22]" : "hover:bg-[#161b22]/50",
                                        dropTargetId === node.id && "border-yellow-500 bg-yellow-500/10",
                                        viewMode === 'view' && "cursor-default"
                                    )}
                                    onDoubleClick={(e) => {
                                        if (viewMode === 'edit') {
                                            e.stopPropagation()
                                            setEditingAnnotationId(node.id)
                                        }
                                    }}
                                >
                                    {editingAnnotationId === node.id ? (
                                        <textarea
                                            autoFocus
                                            value={node.text}
                                            onChange={(e) => {
                                                updateAnnotation(node.id, { text: e.target.value })
                                                // Auto-resize
                                                e.target.style.height = 'auto'
                                                e.target.style.height = e.target.scrollHeight + 'px'
                                            }}
                                            onBlur={() => setEditingAnnotationId(null)}
                                            onKeyDown={(e) => {
                                                // Allow Ctrl+Z to work within textarea (browser default)
                                                if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                                                    e.stopPropagation()
                                                }
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault()
                                                    setEditingAnnotationId(null)
                                                }
                                                if (e.key === 'Escape') {
                                                    setEditingAnnotationId(null)
                                                }
                                            }}
                                            className="w-full bg-transparent border-none outline-none resize-none text-inherit overflow-hidden"
                                            style={{
                                                userSelect: 'text',
                                                minHeight: '2em'
                                            }}
                                            ref={(el) => {
                                                if (el) {
                                                    el.style.height = 'auto'
                                                    el.style.height = el.scrollHeight + 'px'
                                                }
                                            }}
                                        />
                                    ) : (
                                        <div className="relative min-h-[1.5em]">
                                            <div className="whitespace-pre-wrap break-words leading-tight"
                                                dangerouslySetInnerHTML={{
                                                    __html: node.text
                                                        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                                        .replace(/\*(.*?)\*/g, '<em>$1</em>')
                                                        .replace(/__(.*?)__/g, '<u>$1</u>')
                                                }}
                                            />

                                            {viewMode === 'edit' && (
                                                <>
                                                    {/* Link Buttons (+) */}
                                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setPendingLinkSourceId(node.id); setPendingLinkSide('top') }}
                                                            className="w-4 h-4 bg-yellow-500 text-black rounded-full flex items-center justify-center hover:scale-125 transition-transform shadow-lg border border-[#0a0e14]"
                                                            title="Link from top"
                                                        >
                                                            <Plus size={10} strokeWidth={4} />
                                                        </button>
                                                    </div>
                                                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setPendingLinkSourceId(node.id); setPendingLinkSide('bottom') }}
                                                            className="w-4 h-4 bg-yellow-500 text-black rounded-full flex items-center justify-center hover:scale-125 transition-transform shadow-lg border border-[#0a0e14]"
                                                            title="Link from bottom"
                                                        >
                                                            <Plus size={10} strokeWidth={4} />
                                                        </button>
                                                    </div>
                                                    <div className="absolute -left-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setPendingLinkSourceId(node.id); setPendingLinkSide('left') }}
                                                            className="w-4 h-4 bg-yellow-500 text-black rounded-full flex items-center justify-center hover:scale-125 transition-transform shadow-lg border border-[#0a0e14]"
                                                            title="Link from left"
                                                        >
                                                            <Plus size={10} strokeWidth={4} />
                                                        </button>
                                                    </div>
                                                    <div className="absolute -right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setPendingLinkSourceId(node.id); setPendingLinkSide('right') }}
                                                            className="w-4 h-4 bg-yellow-500 text-black rounded-full flex items-center justify-center hover:scale-125 transition-transform shadow-lg border border-[#0a0e14]"
                                                            title="Link from right"
                                                        >
                                                            <Plus size={10} strokeWidth={4} />
                                                        </button>
                                                    </div>

                                                    {/* Annotation Actions */}
                                                    <div className="absolute -top-7 right-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-[#161b22] border border-[#30363d] rounded p-0.5 shadow-lg z-20">
                                                        {node.parentId ? (
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); updateAnnotation(node.id, { parentId: null }) }}
                                                                className="p-0.5 hover:bg-gray-500/20 rounded text-gray-400"
                                                                title="Unlink from node"
                                                            >
                                                                <Unlink size={10} />
                                                            </button>
                                                        ) : (
                                                            <div className="text-[7px] text-yellow-500 px-1 uppercase font-bold">Drag to Link</div>
                                                        )}
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); deleteAnnotation(node.id) }}
                                                            className="p-0.5 hover:bg-red-500/20 rounded text-red-400"
                                                            title="Delete"
                                                        >
                                                            <Trash2 size={10} />
                                                        </button>
                                                    </div>

                                                    {/* Resize Handle */}
                                                    <div
                                                        className="absolute -right-1 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-500/30 rounded-full transition-colors"
                                                        onMouseDown={(e) => {
                                                            e.stopPropagation()
                                                            setResizingAnnotationId(node.id)
                                                        }}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                        }

                        return (
                            <div
                                key={node.id}
                                onMouseDown={(e) => handleMouseDown(e, node.id, node.type as any, node.x, node.y)}
                                onDoubleClick={() => {
                                    if (!activeDrag && node.type === 'request') {
                                        setActiveRequest(node.id)
                                    }
                                }}
                                onClick={(e) => {
                                    if (viewMode === 'view' && e.shiftKey) {
                                        e.stopPropagation()
                                        setSelectedNodeIds(prev => {
                                            const next = new Set(prev)
                                            if (next.has(node.id)) next.delete(node.id)
                                            else next.add(node.id)
                                            return next
                                        })
                                    }
                                }}
                                className={cn(
                                    "absolute w-[160px] p-3 rounded-lg border transition-all cursor-pointer group z-10 pointer-events-auto",
                                    node.type === 'collection'
                                        ? "bg-[#161b22] border-[#30363d] hover:border-blue-500/50"
                                        : "bg-[#161b22] border-[#30363d] hover:border-blue-500/50",
                                    isSelected && "ring-1 ring-blue-500 border-blue-500 z-20",
                                    dropTargetId === node.id && (node.type === 'collection' || (activeDrag?.type === 'annotation')) && "border-blue-500 bg-blue-500/20",
                                    activeDrag?.id === node.id && "z-50 opacity-50",
                                    isExecuting && "ring-1 ring-blue-500/50 z-30"
                                )}
                                style={{
                                    left: node.x,
                                    top: node.y,
                                    userSelect: 'none',
                                    boxShadow: isExecuting ? `0 0 20px ${activeExecutionColor}44` : undefined,
                                    borderColor: isExecuting ? activeExecutionColor : undefined
                                }}
                            >
                                {/* Status Indicator for Flow */}
                                {result && (
                                    <div className="absolute -top-2 -right-2 z-30">
                                        {result === 'loading' && <Loader2 size={14} className="text-cyan-400 animate-spin bg-[#161b22] rounded-full p-0.5" />}
                                        {result === 'success' && <CheckCircle2 size={14} className="text-green-400 bg-[#161b22] rounded-full p-0.5" />}
                                        {result === 'error' && <AlertCircle size={14} className="text-red-400 bg-[#161b22] rounded-full p-0.5" />}
                                    </div>
                                )}

                                <div className="flex items-center gap-2">
                                    {node.type === 'collection' ? (
                                        <div className="p-1.5 bg-cyan-500/20 rounded-md">
                                            <Folder size={14} className="text-cyan-400" />
                                        </div>
                                    ) : (
                                        <div className={cn(
                                            "text-[9px] font-bold px-1.5 py-0.5 rounded",
                                            node.method === 'GET' ? "bg-green-500/20 text-green-400" :
                                                node.method === 'POST' ? "bg-yellow-500/20 text-yellow-400" :
                                                    node.method === 'PUT' ? "bg-blue-500/20 text-blue-400" :
                                                        node.method === 'DELETE' ? "bg-red-500/20 text-red-400" :
                                                            "bg-purple-500/20 text-purple-400"
                                        )}>
                                            {node.method}
                                        </div>
                                    )}
                                    <span className="text-[12px] font-medium text-white truncate flex-1">{node.name}</span>
                                </div>

                                <div className="mt-1.5 flex items-center justify-between">
                                    <div className="text-[9px] text-gray-500 font-medium uppercase tracking-wide">
                                        {node.type}
                                    </div>
                                    {viewMode === 'edit' && (
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {node.type === 'collection' && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleAddRequest(node.id) }}
                                                    className="p-0.5 hover:bg-blue-500/20 rounded text-blue-400 transition-all"
                                                    title="Add Request"
                                                >
                                                    <Plus size={10} />
                                                </button>
                                            )}
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDuplicateNode(node.id, node.type as 'collection' | 'request') }}
                                                className="p-0.5 hover:bg-gray-500/20 rounded text-gray-400 hover:text-white transition-all"
                                                title="Duplicate"
                                            >
                                                <Copy size={10} />
                                            </button>
                                            <Sparkles size={8} className="text-gray-600" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}

                    {/* Link Tool Line */}
                    {pendingLinkSourceId && (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-50">
                            {(() => {
                                const source = nodes.find(n => n.id === pendingLinkSourceId)
                                if (!source) return null

                                const w = source.width || 200
                                const h = 40

                                let x1 = source.x + w / 2
                                let y1 = source.y + h / 2

                                if (pendingLinkSide === 'top') {
                                    x1 = source.x + w / 2; y1 = source.y
                                } else if (pendingLinkSide === 'bottom') {
                                    x1 = source.x + w / 2; y1 = source.y + h
                                } else if (pendingLinkSide === 'left') {
                                    x1 = source.x; y1 = source.y + h / 2
                                } else if (pendingLinkSide === 'right') {
                                    x1 = source.x + w; y1 = source.y + h / 2
                                }

                                return (
                                    <line
                                        x1={x1}
                                        y1={y1}
                                        x2={mousePos.x}
                                        y2={mousePos.y}
                                        stroke="#eab308"
                                        strokeWidth="3"
                                        strokeDasharray="8 8"
                                        className="animate-pulse"
                                    />
                                )
                            })()}
                        </svg>
                    )}
                </div>

                {/* Mini-map */}
                <div className="absolute bottom-3 right-3 w-36 h-28 bg-[#0d1117]/95 border border-[#30363d] rounded-lg overflow-hidden backdrop-blur-sm shadow-xl">
                    <div className="text-[7px] font-bold text-gray-500 uppercase p-1 border-b border-[#30363d] flex items-center gap-1">
                        <Grid3x3 size={8} />
                        Mini Map
                    </div>
                    <div className="relative w-full h-full p-2">
                        {nodes.map(node => {
                            const miniX = (node.x / 60)
                            const miniY = (node.y / 60)
                            return (
                                <div
                                    key={`mini-${node.id}`}
                                    className={cn(
                                        "absolute w-1 h-1 rounded-full transition-all",
                                        node.type === 'collection' ? "bg-blue-400" :
                                            node.type === 'request' ? "bg-purple-400" :
                                                "bg-yellow-400",
                                        selectedNodeIds.has(node.id) && "ring-1 ring-white scale-150"
                                    )}
                                    style={{
                                        left: `${miniX}px`,
                                        top: `${miniY}px`
                                    }}
                                />
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* Footer / Legend */}
            <div className="p-2 border-t border-[#1a1f2e] bg-[#0d1117] flex items-center justify-between z-20">
                <div className="flex gap-4">
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-sm bg-blue-500/50 border border-blue-400 shadow-sm shadow-blue-400/30" />
                        <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wide">Folder</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-sm bg-purple-500/50 border border-purple-400 shadow-sm shadow-purple-400/30" />
                        <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wide">Request</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Type size={10} className="text-yellow-400" />
                        <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wide">Note</span>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-[8px] text-gray-500 font-mono">
                        <span className="text-blue-400">{Math.round(scale * 100)}%</span>
                        <span className="mx-1 text-gray-600">•</span>
                        {nodes.length} nodes
                    </div>
                    <div className="text-[8px] text-gray-500 font-semibold italic uppercase tracking-tight">
                        {viewMode === 'edit' ? 'Drag • Double-click • Ctrl+C/V' : 'Shift/Alt+Click • Run Flow'}
                    </div>
                </div>
            </div>

            {/* Minimap */}
            <div className="absolute bottom-14 right-3 w-32 h-20 bg-[#0d1117]/90 border border-[#30363d] rounded-lg overflow-hidden backdrop-blur-sm shadow-xl z-30">
                <div className="absolute inset-0 opacity-50">
                    {nodes.slice(0, 50).map(node => {
                        const miniX = (node.x / 30) + 16
                        const miniY = (node.y / 30) + 10
                        return (
                            <div
                                key={`mini-${node.id}`}
                                className={cn(
                                    "absolute w-1 h-0.5 rounded-[1px]",
                                    node.type === 'collection' ? "bg-blue-400" :
                                        node.type === 'request' ? "bg-purple-400" : "bg-yellow-400"
                                )}
                                style={{ left: `${Math.min(120, Math.max(4, miniX))}px`, top: `${Math.min(70, Math.max(4, miniY))}px` }}
                            />
                        )
                    })}
                </div>
                <div
                    className="absolute border border-cyan-400/50 bg-cyan-400/10 rounded-[2px]"
                    style={{
                        width: '20px',
                        height: '12px',
                        left: `${Math.max(0, Math.min(110, 60 - offset.x / 50))}px`,
                        top: `${Math.max(0, Math.min(55, 35 - offset.y / 50))}px`
                    }}
                />
            </div>

            {/* CSS for animated dashed lines */}
            <style>{`
                @keyframes dash {
                    to {
                        stroke-dashoffset: -18;
                    }
                }
            `}</style>
        </div>
    )
}