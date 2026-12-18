export function quizRequestError(error, fallback) {
    if (!error.response) return 'Koneksi terputus. Coba lagi.';
    switch (error.response.status) {
        case 401:
        case 419: return 'Sesi login berakhir. Masuk kembali.';
        case 403: return 'Kuis ini tidak dapat diakses.';
        case 409: return 'Sesi berakhir. Mulai ulang kuis.';
        case 429: return 'Terlalu banyak percobaan. Tunggu sebentar.';
        default: return fallback;
    }
}
