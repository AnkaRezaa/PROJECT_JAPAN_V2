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
        include: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react-dom/client', 'scheduler', 'use-sync-external-store/shim', 'react-is', 'prop-types', 'tiny-segmenter'],
    },
};
