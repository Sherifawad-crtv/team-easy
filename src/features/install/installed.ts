/** True when this already runs as an installed app, so there is nothing to download. */
export const isInstalled = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches
