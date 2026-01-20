import React, { useState, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { cn } from '../utils/cn'

interface TabSwitcherProps {
    isOpen: boolean
    onClose: () => void
}

export const TabSwitcher: React.FC<TabSwitcherProps> = ({ isOpen, onClose }) => {
    const { openTabs, activeTabIndex, setActiveTab, collections } = useAppStore()
    const [selectedIndex, setSelectedIndex] = useState(activeTabIndex)

    useEffect(() => {
        if (isOpen) {
            setSelectedIndex(activeTabIndex)
        }
    }, [isOpen, activeTabIndex])

    useEffect(() => {
        if (!isOpen) return

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Tab' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault()
                // Cycle through tabs
                if (e.shiftKey) {
                    setSelectedIndex((prev) => (prev - 1 + openTabs.length) % openTabs.length)
                } else {
                    setSelectedIndex((prev) => (prev + 1) % openTabs.length)
                }
            } else if (e.key === 'Escape') {
                onClose()
            } else if (e.key === 'Enter') {
                setActiveTab(selectedIndex)
                onClose()
            }
        }

        const handleKeyUp = (e: KeyboardEvent) => {
            // When Ctrl is released, switch to selected tab
            if (!e.ctrlKey && !e.metaKey) {
                setActiveTab(selectedIndex)
                onClose()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        window.addEventListener('keyup', handleKeyUp)
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            window.removeEventListener('keyup', handleKeyUp)
        }
    }, [isOpen, selectedIndex, openTabs.length, setActiveTab, onClose])

    // Helper to find request or collection name
    const getTabInfo = (tab: typeof openTabs[0]) => {
        if (tab.type === 'request') {
            const req = collections.flatMap(c => {
                const found = c.requests.find(r => r.id === tab.id)
                if (found) return [found]
                const scan = (children: any[]): any[] => children.flatMap((ch: any) => {
                    const f = ch.requests?.find((r: any) => r.id === tab.id)
                    return f ? [f] : scan(ch.children || [])
                })
                return scan(c.children || [])
            })[0]

            return {
                name: req?.name || 'Unknown',
                method: req?.method || 'GET',
                type: 'request' as const
            }
        } else {
            const col = collections.find(c => c.id === tab.collectionId)
            return {
                name: col?.name || 'Unknown',
                method: null,
                type: 'settings' as const
            }
        }
    }

    const getMethodColor = (method: string) => {
        const colors: Record<string, string> = {
            'GET': 'bg-green-500',
            'POST': 'bg-yellow-500',
            'PUT': 'bg-blue-500',
            'DELETE': 'bg-red-500',
            'PATCH': 'bg-purple-500'
        }
        return colors[method] || 'bg-gray-500'
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-150">
            <div className="bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg shadow-2xl w-[500px] max-h-[400px] overflow-hidden">
                {/* Header */}
                <div className="px-4 py-3 border-b border-[var(--border-color)] bg-[var(--bg-item-hover)]/30">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[var(--text-main)]">Switch Tab</h3>
                        <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Ctrl+Tab</span>
                    </div>
                </div>

                {/* Tab List */}
                <div className="overflow-y-auto max-h-[320px] custom-scrollbar">
                    {openTabs.map((tab, index) => {
                        const info = getTabInfo(tab)
                        const isSelected = index === selectedIndex
                        const isActive = index === activeTabIndex

                        return (
                            <div
                                key={`${tab.type}-${tab.type === 'request' ? tab.id : tab.collectionId}`}
                                onClick={() => {
                                    setActiveTab(index)
                                    onClose()
                                }}
                                className={cn(
                                    "flex items-center gap-3 px-4 py-3 cursor-pointer transition-all border-l-4",
                                    isSelected
                                        ? "bg-blue-500/20 border-l-blue-500"
                                        : isActive
                                            ? "bg-[var(--bg-item-hover)]/50 border-l-cyan-500"
                                            : "border-l-transparent hover:bg-[var(--bg-item-hover)]/30"
                                )}
                            >
                                {/* Icon/Method Badge */}
                                {info.type === 'request' ? (
                                    <div className={cn(
                                        "w-12 h-6 rounded text-[10px] font-black flex items-center justify-center text-white",
                                        getMethodColor(info.method!)
                                    )}>
                                        {info.method}
                                    </div>
                                ) : (
                                    <div className="w-12 h-6 rounded bg-cyan-500/20 text-[10px] font-black flex items-center justify-center text-cyan-400">
                                        ⚙
                                    </div>
                                )}

                                {/* Tab Name */}
                                <div className="flex-1 min-w-0">
                                    <p className={cn(
                                        "text-sm truncate",
                                        isSelected ? "text-[var(--text-main)] font-semibold" : "text-[var(--text-muted)]"
                                    )}>
                                        {info.name}
                                    </p>
                                    {info.type === 'settings' && (
                                        <p className="text-[10px] text-[var(--text-muted)] uppercase">Collection Settings</p>
                                    )}
                                </div>

                                {/* Active Indicator */}
                                {isActive && (
                                    <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                                        Active
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>

                {/* Footer */}
                <div className="px-4 py-2 border-t border-[var(--border-color)] bg-[var(--bg-item-hover)]/20">
                    <p className="text-[10px] text-[var(--text-muted)]">
                        <kbd className="px-1.5 py-0.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded text-[9px]">Tab</kbd> to cycle •
                        <kbd className="px-1.5 py-0.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded text-[9px] ml-1">Enter</kbd> to select •
                        <kbd className="px-1.5 py-0.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded text-[9px] ml-1">Esc</kbd> to cancel
                    </p>
                </div>
            </div>
        </div>
    )
}
