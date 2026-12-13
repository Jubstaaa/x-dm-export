import { createRoot, type Root } from 'react-dom/client'

import styles from './content.css?inline'
import { ExportMenu } from './export-menu'
import { isDarkPage } from './x-chat-page'

let overlay: null | { container: HTMLDivElement; root: Root } = null
let mountCount = 0

export function mountExportMenu(anchor: HTMLButtonElement): void {
    overlay ??= createOverlay()
    mountCount += 1
    overlay.container.className = isDarkPage() ? 'dark' : ''
    overlay.root.render(
        <ExportMenu
            key={mountCount}
            anchor={anchor}
            portalContainer={overlay.container}
        />
    )
}

function createOverlay() {
    registerPropertyRules()
    const host = document.createElement('x-dm-export')
    const shadow = host.attachShadow({ mode: 'open' })
    const style = document.createElement('style')

    style.textContent = styles
    const container = document.createElement('div')

    shadow.append(style, container)
    document.body.append(host)

    return { container, root: createRoot(container) }
}

function registerPropertyRules(): void {
    const rules = styles.match(/@property[^{]+\{[^}]*\}/g)

    if (!rules) {
        return
    }

    const style = document.createElement('style')

    style.textContent = rules.join('\n')
    document.head.append(style)
}
