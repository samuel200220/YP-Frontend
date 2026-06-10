/** URL de base du backend YowPainter (sans suffixe /api). */
export const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === 'development'
        ? 'http://localhost:8080'
        : 'https://yowpainter-backend.onrender.com');
