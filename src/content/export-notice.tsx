import type { RefObject } from 'react'

import { Popover } from 'radix-ui'
import { useEffect } from 'react'

import { cn } from '@/lib/utils'

import type { ExportNotice } from './use-export-chat'

const DONE_NOTICE_MS = 5000

const TONE_CLASSES: Record<ExportNotice['tone'], string> = {
    done: 'border-[#1d9bf0]',
    error: 'border-[#f4212e]',
    warning: 'border-[#ffad1f]',
}

export function ExportNoticePopover({
    anchorRef,
    container,
    notice,
    onDismiss,
}: {
    anchorRef: RefObject<HTMLElement>
    container: HTMLElement
    notice: ExportNotice | null
    onDismiss: () => void
}) {
    useEffect(() => {
        if (notice?.tone !== 'done') {
            return
        }

        const timer = setTimeout(onDismiss, DONE_NOTICE_MS)

        return () => {
            clearTimeout(timer)
        }
    }, [notice, onDismiss])

    return (
        <Popover.Root
            open={notice !== null}
            onOpenChange={open => {
                if (!open) {
                    onDismiss()
                }
            }}>
            <Popover.Anchor virtualRef={anchorRef} />
            <Popover.Portal container={container}>
                <Popover.Content
                    align="end"
                    className={cn(
                        'bg-background text-foreground data-[state=open]:animate-in data-[state=open]:fade-in-0 z-50 max-w-80 rounded-2xl border-l-4 px-4 py-3 font-sans text-sm leading-5',
                        'shadow-[0_0_15px_rgba(101,119,134,0.2),0_0_3px_1px_rgba(101,119,134,0.15)]',
                        'dark:shadow-[0_0_15px_rgba(255,255,255,0.2),0_0_3px_1px_rgba(255,255,255,0.15)]',
                        notice && TONE_CLASSES[notice.tone]
                    )}
                    role={notice?.tone === 'error' ? 'alert' : 'status'}
                    sideOffset={8}
                    onOpenAutoFocus={event => {
                        event.preventDefault()
                    }}>
                    {notice?.text}
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    )
}
