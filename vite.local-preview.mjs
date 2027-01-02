import config from './vite.config.js';
export default {
    ...config,
    server: {
        ...config.server,
        watch: { ignored: ['**/vendor/**', '**/storage/**', '**/public/**', '**/tests/**', '**/database/**', '**/bootstrap/**', '**/app/**'] },
        preTransformRequests: false,
    },
    optimizeDeps: {
        noDiscovery: true,
        include: ['@inertiajs/react', '@headlessui/react', '@emotion/react', '@emotion/styled', '@mui/material', '@mui/icons-material/Email', '@mui/icons-material/Lock', '@mui/icons-material/Visibility', '@mui/icons-material/VisibilityOff', 'framer-motion', 'gsap', 'axios', '@sentry/react', 'laravel-vite-plugin/inertia-helpers', 'react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react-dom/client', 'scheduler', 'use-sync-external-store/shim', 'react-is', 'prop-types', 'tiny-segmenter'],
    },
};

