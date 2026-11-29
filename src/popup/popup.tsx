import { MessageSquareOff, RotateCw } from 'lucide-react'

import { SpinnerIcon } from '@/components/x-icons'

import type { EmptyStateConfig, PopupStatus } from './popup.types'

import { ChatPicker } from './chat-picker'
import { EmptyState } from './empty-state'
import { PopupHeader } from './popup-header'
import { useChatExporter } from './popup.hooks'

const EMPTY_STATES: Partial<Record<PopupStatus, EmptyStateConfig>> = {
    'no-database': {
        action: 'open-x',
        actionLabel: 'Open X Chat',
        icon: MessageSquareOff,
        text: 'No chats found yet. Open Chat on x.com once, wait for it to load, then try again.',
    },
    'not-on-x': {
        action: 'open-x',
        actionLabel: 'Open X Chat',
        icon: MessageSquareOff,
        text: 'Open X in this tab to see your chats.',
    },
    'reload-needed': {
        action: 'reload',
        actionLabel: 'Reload X',
        icon: RotateCw,
        text: 'Reload the X tab once so the extension can connect.',
    },
}

export function Popup() {
    const {
        chats,
        exportState,
        filteredChats,
        handleExport,
        handleOpenX,
        handleReloadTab,
        handleToggleAll,
        handleToggleChat,
        includeMedia,
        isAllSelected,
        owner,
        query,
        selectedIds,
        setIncludeMedia,
        setQuery,
        status,
    } = useChatExporter()

    const emptyState = EMPTY_STATES[status]

    return (
        <div className="flex flex-col">
            <PopupHeader chatCount={chats.length} owner={owner} />

            <main>
                {status === 'loading' && (
                    <div className="text-primary flex justify-center py-16 text-xl">
                        <SpinnerIcon />
                    </div>
                )}

                {emptyState && (
                    <EmptyState
                        config={emptyState}
                        onAction={
                            emptyState.action === 'reload'
                                ? handleReloadTab
                                : handleOpenX
                        }
                    />
                )}

                {status === 'ready' && (
                    <ChatPicker
                        exportState={exportState}
                        filteredChats={filteredChats}
                        includeMedia={includeMedia}
                        isAllSelected={isAllSelected}
                        onExport={() => void handleExport()}
                        onIncludeMediaChange={setIncludeMedia}
                        onQueryChange={setQuery}
                        onToggleAll={handleToggleAll}
                        onToggleChat={handleToggleChat}
                        ownerId={owner?.id ?? ''}
                        query={query}
                        selectedIds={selectedIds}
                    />
                )}
            </main>
        </div>
    )
}
