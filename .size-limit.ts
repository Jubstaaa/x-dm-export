import type { SizeLimitConfig } from 'size-limit'

import { sizeLimit } from '@jubstaa/config/size-limit'

const config: SizeLimitConfig = sizeLimit({
    'extension scripts': {
        limit: '280 kB',
        path: ['dist/**/*.js'],
    },
    'sql.js WebAssembly': {
        limit: '350 kB',
        path: ['dist/**/*.wasm'],
    },
})

export default config
