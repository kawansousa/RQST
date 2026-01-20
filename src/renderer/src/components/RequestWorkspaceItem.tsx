import React, { useState, useRef, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useAppStore } from '../store/useAppStore'
import { RequestEditor } from './RequestEditor'
import { ResponsePanel } from './ResponsePanel'
import { executeRequest, RequestResult } from '../services/httpService'
import { RequestData, Collection } from '../../../shared/types'
import { X } from 'lucide-react'
import { cn } from '../utils/cn'

interface RequestWorkspaceItemProps {
    requestId: string;
    isActive: boolean;
}

export const RequestWorkspaceItem: React.FC<RequestWorkspaceItemProps> = ({ requestId, isActive }) => {
    const {
        collections,
        environments,
        activeEnvironmentId,
        systemSettings,
        updateSystemSettings,
        addToHistory,
        setActiveRequest,
        closeRequest
    } = useAppStore()

    const [result, setResult] = useState<RequestResult | null>(null)
    const [elapsedTime, setElapsedTime] = useState(0)
    const [isResizingResponse, setIsResizingResponse] = useState(false)

    const abortControllerRef = useRef<AbortController | null>(null)
    const timerRef = useRef<NodeJS.Timeout | null>(null)
    const startTimeRef = useRef<number>(0)

    // Helper helpers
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

    const findRequest = (cols: Collection[], reqId: string): RequestData | undefined => {
        for (const col of cols) {
            const found = col.requests.find(r => r.id === reqId)
            if (found) return found
            if (col.children) {
                const childFound = findRequest(col.children, reqId)
                if (childFound) return childFound
            }
        }
        return undefined
    }

    const request = findRequest(collections, requestId)
    const activePath = findPathToRequest(collections, requestId)
    const activeEnv = environments.find((e: any) => e.id === activeEnvironmentId)

    const mutation = useMutation({
        mutationFn: (req: RequestData) => {
            abortControllerRef.current = new AbortController()
            startTimeRef.current = Date.now()
            setElapsedTime(0)

            timerRef.current = setInterval(() => {
                setElapsedTime(Date.now() - startTimeRef.current)
            }, 10)

            let mergedVariables = [...(activeEnv?.variables || [])]
            let mergedBaseUrl = ''

            if (activePath) {
                activePath.forEach(col => {
                    if (col.variables) {
                        col.variables.forEach(v => {
                            const idx = mergedVariables.findIndex(mv => mv.key === v.key)
                            if (idx !== -1) mergedVariables[idx] = v
                            else mergedVariables.push(v)
                        })
                    }
                    if (col.baseUrl && !req.disableBaseUrl) {
                        mergedBaseUrl = col.baseUrl
                    }
                })
            }

            return executeRequest(
                req,
                abortControllerRef.current?.signal || undefined,
                mergedBaseUrl,
                mergedVariables
            )
        },
        onSuccess: (data) => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
            setResult(data as RequestResult)
            if (request) addToHistory(request)
        },
        onError: () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
        },
        onSettled: () => {
            abortControllerRef.current = null
        }
    })

    const handleSend = () => {
        if (request) {
            setResult(null)
            mutation.mutate(request)
        }
    }

    const handleCancel = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort()
            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
        }
    }

    // Resizing
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isResizingResponse) {
                // Determine width based on container? For now global
                const newWidth = Math.max(200, Math.min(800, window.innerWidth - e.clientX))
                updateSystemSettings({ responsePanelWidth: newWidth })
            }
        }
        const handleMouseUp = () => setIsResizingResponse(false)
        if (isResizingResponse) {
            document.addEventListener('mousemove', handleMouseMove)
            document.addEventListener('mouseup', handleMouseUp)
        }
        return () => {
            document.removeEventListener('mousemove', handleMouseMove)
            document.removeEventListener('mouseup', handleMouseUp)
        }
    }, [isResizingResponse])

    if (!request) return null

    return (
        <div
            className={cn(
                "flex-1 flex flex-row min-h-0 border-[var(--border-color)] bg-[var(--bg-main)]",
                isActive ? "ring-1 ring-inset ring-blue-500/20" : "opacity-90"
            )}
            onClick={() => setActiveRequest(requestId, true)}
        >
            {/* Header / Toolbar overlay for multi-view controls could go here */}
            <div className="flex-1 flex flex-col min-w-0 relative">
                {/* Close Button overlay */}
                <button
                    onClick={(e) => { e.stopPropagation(); closeRequest(requestId) }}
                    className="absolute top-2 right-2 z-10 p-1 bg-[var(--bg-main)] text-[var(--text-muted)] hover:text-red-500 rounded shadow-sm border border-[var(--border-color)] opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <X size={12} />
                </button>

                <RequestEditor
                    request={request}
                    onSend={handleSend}
                    onCancel={handleCancel}
                    isLoading={mutation.isPending}
                />
            </div>

            <div style={{ width: `${systemSettings.responsePanelWidth}px` }} className="flex-shrink-0 relative flex flex-col min-w-[200px] border-l border-[var(--border-color)]">
                <div
                    onMouseDown={(e) => { e.stopPropagation(); setIsResizingResponse(true) }}
                    className="absolute top-0 left-0 w-1 h-full cursor-col-resize hover:bg-blue-500/50 transition-colors z-30"
                />
                <ResponsePanel
                    result={result}
                    isLoading={mutation.isPending}
                    elapsedTime={elapsedTime}
                />
            </div>
        </div>
    )
}
