import type { ChatUser } from '@/chat-export/chat.types'

interface PopupHeaderProps {
    chatCount: number
    owner: ChatUser | null
}

export function PopupHeader({ chatCount, owner }: PopupHeaderProps) {
    return (
        <header className="flex items-center gap-2.5 border-b px-4 py-3">
            <img alt="" className="size-7 rounded-lg" src="/icon-128.png" />
            <div className="min-w-0 flex-1">
                <h1 className="text-[15px] leading-tight font-bold">
                    DM Export for X
                </h1>
                <p className="text-muted-foreground truncate text-xs">
                    {owner
                        ? `@${owner.handle} · ${chatCount} chats`
                        : 'Your chats, saved locally'}
                </p>
            </div>
        </header>
    )
}
