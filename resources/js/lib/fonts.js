const families = {
    textbook: 'Klee+One:wght@400;600&family=Lexend:wght@400;500;600;700',
    rounded: 'Nunito:wght@400;600;700;800&family=Zen+Maru+Gothic:wght@400;500;700',
    traditional: 'Yuji+Syuku',
    admin: 'Inter:wght@400;500;600;700;800',
    display: 'Outfit:wght@400;500;600;700;800;900',
};

export function loadFontPreset(key) {
    if (!Object.hasOwn(families, key) || document.getElementById('font-' + key)) return;
    const link = document.createElement('link');
    link.id = 'font-' + key;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + families[key] + '&display=swap';
    link.onerror = () => link.remove();
    document.head.appendChild(link);
}

export function loadPageFonts() {
    loadFontPreset(document.documentElement.dataset.fontPreset);
    const path = window.location.pathname;
    if (/^\/(admin|superadmin)(\/|$)/.test(path) || path.includes('presentasi')) loadFontPreset('admin');
    if (/\/(exams|ujian)(\/|$)/.test(path)) loadFontPreset('display');
}
