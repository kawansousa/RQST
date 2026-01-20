import React, { useState, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { Search, Folder, FileCode } from 'lucide-react'
import { cn } from '../utils/cn'

interface QuickSearchProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (requestId: string) => void;
}

export const QuickSearch: React.FC<QuickSearchProps> = ({ isOpen, onClose, onSelect }) => {
    const { collections } = useAppStore()
    const [query, setQuery] = useState('')
    const [selectedIndex, setSelectedIndex] = useState(0)

    // Flatten all collections and requests for search
    const items = React.useMemo(() => {
        const result: Array<{ type: 'collection' | 'request'; id: string; name: string; path: string }> = []

        const traverse = (cols: any[], path: string[] = []) => {
            cols.forEach(col => {
                const currentPath = [...path, col.name]

                col.requests.forEach((req: any) => {
                    result.push({
                        type: 'request',
                        id: req.id,
                        name: req.name,
                        path: currentPath.join(' > ')
                    })
                })

                if (col.children) {
                    traverse(col.children, currentPath)
                }
            })
        }

        traverse(collections)
        return result
    }, [collections])

    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        item.path.toLowerCase().includes(query.toLowerCase())
    )

    useEffect(() => {
        setSelectedIndex(0)
    }, [query])

    useEffect(() => {
        if (!isOpen) {
            setQuery('')
            setSelectedIndex(0)
        }
    }, [isOpen])

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setSelectedIndex((prev) => Math.min(prev + 1, filteredItems.length - 1))
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSelectedIndex((prev) => Math.max(prev - 1, 0))
        } else if (e.key === 'Enter' && filteredItems[selectedIndex]) {
            e.preventDefault()
            onSelect(filteredItems[selectedIndex].id)
        } else if (e.key === 'Escape') {
            onClose()
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/60 flex items-start justify-center pt-32 z-[100]" onClick={onClose}>
            <div className="bg-gray-900 rounded-xl border border-gray-800 w-[600px] max-h-[450px] overflow-hidden flex flex-col shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] animate-in fade-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                {/* Search Input */}
                <div className="p-4 border-b border-gray-800 flex items-center gap-3 bg-gray-900/50">
                    <Search size={20} className="text-blue-500" />
                    <input
                        autoFocus
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Search requests by name or folder..."
                        className="flex-1 bg-transparent text-base text-gray-200 focus:outline-none placeholder-gray-600"
                    />
                    <div className="flex items-center gap-1">
                        <kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-[10px] text-gray-500 border border-gray-700">ESC</kbd>
                    </div>
                </div>

                {/* Results */}
                <div className="flex-1 overflow-y-auto custom-scrollbar py-2">
                    {filteredItems.length === 0 ? (
                        <div className="p-12 text-center space-y-2">
                            <Search size={32} className="mx-auto text-gray-800" />
                            <p className="text-sm text-gray-600">No requests found for "{query}"</p>
                        </div>
                    ) : (
                        filteredItems.map((item, index) => (
                            <div
                                key={item.id}
                                onClick={() => onSelect(item.id)}
                                className={cn(
                                    "px-4 py-3 cursor-pointer transition-all flex items-center gap-3 mx-2 rounded-lg",
                                    index === selectedIndex ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "hover:bg-gray-800 text-gray-400"
                                )}
                            >
                                <div className={cn(
                                    "p-2 rounded-md",
                                    index === selectedIndex ? "bg-white/20" : "bg-gray-800"
                                )}>
                                    <FileCode size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold truncate">{item.name}</span>
                                    </div>
                                    <div className={cn(
                                        "text-[10px] truncate mt-0.5 flex items-center gap-1",
                                        index === selectedIndex ? "text-blue-100" : "text-gray-600"
                                    )}>
                                        <Folder size={10} />
                                        {item.path}
                                    </div>
                                </div>
                                {index === selectedIndex && (
                                    <kbd className="px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-bold">ENTER</kbd>
                                )}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 border-t border-gray-800 flex items-center justify-between text-[10px] font-bold text-gray-600 bg-gray-950/50 uppercase tracking-widest">
                    <div className="flex gap-4">
                        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-gray-800 rounded border border-gray-700">↑↓</kbd> Navigate</span>
                        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-gray-800 rounded border border-gray-700">↵</kbd> Select</span>
                    </div>
                    <span>{filteredItems.length} results</span>
                </div>
            </div>
        </div>
    )
}
