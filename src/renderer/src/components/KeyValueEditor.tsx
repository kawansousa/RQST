import React from 'react'
import { Plus, Trash2 } from 'lucide-react'

interface KeyValue {
    key: string;
    value: string;
}

interface KeyValueEditorProps {
    items: KeyValue[];
    onChange: (items: KeyValue[]) => void;
}

export const KeyValueEditor: React.FC<KeyValueEditorProps> = ({ items, onChange }) => {
    const handleAdd = () => {
        onChange([...items, { key: '', value: '' }])
    }

    const handleRemove = (index: number) => {
        onChange(items.filter((_, i) => i !== index))
    }

    const handleChange = (index: number, field: 'key' | 'value', value: string) => {
        const newItems = [...items]
        newItems[index][field] = value
        onChange(newItems)
    }

    return (
        <div className="space-y-2">
            {items.map((item, index) => (
                <div key={index} className="flex gap-2">
                    <input
                        type="text"
                        value={item.key}
                        onChange={(e) => handleChange(index, 'key', e.target.value)}
                        placeholder="Key"
                        className="flex-1 bg-[var(--bg-main)] px-3 py-1.5 rounded border border-[var(--border-color)] text-xs text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                    />
                    <input
                        type="text"
                        value={item.value}
                        onChange={(e) => handleChange(index, 'value', e.target.value)}
                        placeholder="Value"
                        className="flex-1 bg-[var(--bg-main)] px-3 py-1.5 rounded border border-[var(--border-color)] text-xs text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                    />
                    <button
                        onClick={() => handleRemove(index)}
                        className="p-1.5 hover:bg-[var(--bg-item-hover)] rounded text-[var(--text-muted)] hover:text-red-400 transition-colors"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            ))}
            <button
                onClick={handleAdd}
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-blue-400 transition-colors"
            >
                <Plus size={12} /> Add Row
            </button>
        </div>
    )
}
