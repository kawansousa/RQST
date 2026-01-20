import React, { useEffect, useState } from 'react'
import { AlertCircle, X } from 'lucide-react'
import { cn } from '../utils/cn'

interface ConfirmModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: () => void
    title: string
    message: string
    confirmText?: string
    cancelText?: string
    isDestructive?: boolean
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    isDestructive = false
}) => {
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        if (isOpen) {
            setIsVisible(true)
        } else {
            const timer = setTimeout(() => setIsVisible(false), 200)
            return () => clearTimeout(timer)
        }
        return undefined
    }, [isOpen])

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return

            if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                onClose()
            } else if (e.key === 'Enter') {
                e.preventDefault()
                e.stopPropagation()
                onConfirm()
            }
        }

        window.addEventListener('keydown', handleKeyDown, true) // Capture phase to prevent other listeners
        return () => window.removeEventListener('keydown', handleKeyDown, true)
    }, [isOpen, onClose, onConfirm])

    if (!isVisible && !isOpen) return null

    return (
        <div className={cn(
            "fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-200",
            isOpen ? "opacity-100" : "opacity-0"
        )} onClick={onClose}>
            <div
                className={cn(
                    "bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg shadow-2xl w-[400px] transform transition-all duration-200",
                    isOpen ? "scale-100 translate-y-0" : "scale-95 translate-y-4"
                )}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)]">
                    <div className="flex items-center gap-3">
                        {isDestructive && <AlertCircle className="text-red-500" size={20} />}
                        <h3 className="text-lg font-semibold text-[var(--text-main)]">{title}</h3>
                    </div>
                    <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="px-6 py-6">
                    <p className="text-[var(--text-muted)] leading-relaxed">
                        {message}
                        <br />
                        <span className="text-xs text-[var(--text-muted)]/70 mt-2 block">
                            This action cannot be undone.
                        </span>
                    </p>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-[var(--bg-item-hover)]/20 border-t border-[var(--border-color)] flex justify-end gap-3 rounded-b-lg">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-item-hover)] transition-colors border border-[var(--border-color)]"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={cn(
                            "px-4 py-2 rounded text-sm font-medium text-white transition-all shadow-lg",
                            isDestructive
                                ? "bg-red-500 hover:bg-red-600 shadow-red-500/20"
                                : "bg-blue-500 hover:bg-blue-600 shadow-blue-500/20"
                        )}
                        autoFocus
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    )
}
