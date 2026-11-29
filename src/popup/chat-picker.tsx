import { Search } from 'lucide-react'

import type { ChatSummary } from '@/chat-export/chat.types'

import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'

import type { ExportState } from './popup.types'

import { ChatRow } from './chat-row'
import { ExportFooter } from './export-footer'

interface ChatPickerProps {
    exportState: ExportState
    filteredChats: ChatSummary[]
    includeMedia: boolean
    isAllSelected: boolean
    onExport: () => void
    onIncludeMediaChange: (value: boolean) => void
    onQueryChange: (value: string) => void
    onToggleAll: () => void
    onToggleChat: (chatId: string) => void
    ownerId: string
    query: string
    selectedIds: ReadonlySet<string>
}

export function ChatPicker({
    exportState,
    filteredChats,
    includeMedia,
    isAllSelected,
    onExport,
    onIncludeMediaChange,
    onQueryChange,
    onToggleAll,
    onToggleChat,
    ownerId,
    query,
    selectedIds,
}: ChatPickerProps) {
    return (
        <>
            <div className="space-y-2 px-4 pt-3 pb-2">
                <div className="relative">
                    <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                    <Input
                        aria-label="Search chats"
                        className="bg-secondary focus-visible:border-primary focus-visible:bg-background h-10 rounded-full border-transparent pl-10"
                        onChange={event => {
                            onQueryChange(event.target.value)
                        }}
                        placeholder="Search chats"
                        value={query}
                    />
                </div>
                <div className="text-muted-foreground flex items-center justify-between px-1 text-[13px]">
                    <span>
                        {selectedIds.size
                            ? `${selectedIds.size} selected`
                            : `${filteredChats.length} chats`}
                    </span>
                    <label className="flex cursor-pointer items-center gap-2">
                        Select all
                        <Checkbox
                            checked={isAllSelected}
                            onCheckedChange={onToggleAll}
                        />
                    </label>
                </div>
            </div>

            <ScrollArea className="h-[340px] border-y">
                {filteredChats.map(chat => (
                    <ChatRow
                        chat={chat}
                        isSelected={selectedIds.has(chat.id)}
                        key={chat.id}
                        onToggle={onToggleChat}
                        ownerId={ownerId}
                    />
                ))}
                {!filteredChats.length && (
                    <p className="text-muted-foreground py-10 text-center text-sm">
                        No chats match “{query}”.
                    </p>
                )}
            </ScrollArea>

            <ExportFooter
                exportState={exportState}
                includeMedia={includeMedia}
                onExport={onExport}
                onIncludeMediaChange={onIncludeMediaChange}
                selectedCount={selectedIds.size}
            />
        </>
    )
}
