import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { ExportStatusIcon } from '@/components/export-status-icon'
import { Menu, MenuAnchor, MenuContent, MenuItem } from '@/components/ui/menu'
import { MediaIcon, TextIcon } from '@/components/x-icons'

import { ExportNoticePopover } from './export-notice'
import { useExportChat } from './use-export-chat'
import { getButtonSlot, updateHeaderButton } from './x-chat-page'

export interface ExportMenuProps {
    anchor: HTMLButtonElement
    portalContainer: HTMLElement
}

const MENU_ITEMS = [
    { icon: MediaIcon, includeMedia: true, label: 'Export with media' },
    { icon: TextIcon, includeMedia: false, label: 'Export without media' },
]

export function ExportMenu({ anchor, portalContainer }: ExportMenuProps) {
    const [isOpen, setIsOpen] = useState(false)
    const closeMenu = useCallback(() => {
        setIsOpen(false)
    }, [])
    const { dismissNotice, exportChat, notice, status } =
        useExportChat(closeMenu)

    const anchorRef = useMemo(() => ({ current: anchor }), [anchor])
    const iconSlot = useMemo(() => getButtonSlot(anchor), [anchor])

    useEffect(() => {
        const handleClick = () => {
            setIsOpen(open => !open)
        }

        anchor.addEventListener('click', handleClick)

        return () => {
            anchor.removeEventListener('click', handleClick)
        }
    }, [anchor])

    useEffect(() => {
        updateHeaderButton(anchor, { disabled: status === 'exporting' })
    }, [anchor, status])

    useEffect(() => {
        anchor.setAttribute('aria-expanded', String(isOpen))
    }, [anchor, isOpen])

    return (
        <>
            {createPortal(<ExportStatusIcon status={status} />, iconSlot)}
            <Menu open={isOpen} onOpenChange={setIsOpen}>
                <MenuAnchor virtualRef={anchorRef} />
                <MenuContent
                    container={portalContainer}
                    onInteractOutside={event => {
                        if (
                            event.detail.originalEvent
                                .composedPath()
                                .includes(anchor)
                        ) {
                            event.preventDefault()
                        }
                    }}>
                    {MENU_ITEMS.map(({ icon: Icon, includeMedia, label }) => (
                        <MenuItem
                            key={label}
                            onClick={() => void exportChat(includeMedia)}>
                            <Icon />
                            {label}
                        </MenuItem>
                    ))}
                </MenuContent>
            </Menu>
            <ExportNoticePopover
                anchorRef={anchorRef}
                container={portalContainer}
                notice={notice}
                onDismiss={dismissNotice}
            />
        </>
    )
}
