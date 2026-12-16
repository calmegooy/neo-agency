export function publicCopy(text: string) {
  return text
    .replace(/\bKantor Pemasaran Mandiri Prudential Agency\b/gi, 'Kantor Pemasaran Mandiri Asuransi')
    .replace(/\bPrudential Agency\b/gi, 'Agensi Asuransi')
    .replace(/\bPrudential Office,\s*Agency Graha Padma\b/gi, 'Kantor mitra, Graha Padma')
    .replace(/\bPrudential MDRT Committee\b/gi, 'Komite MDRT')
    .replace(/\bPrudential atau Prudential Syariah\b/gi, 'penyedia asuransi atau asuransi syariah')
    .replace(/\bPrudential Indonesia\b/gi, 'perusahaan asuransi di Indonesia')
    .replace(/\bhalaman produk resmi Prudential\b/gi, 'halaman resmi penyedia asuransi')
    .replace(/\bperjalanan agency\b/gi, 'perjalanan agensi')
    .replace(/\bPrudential\b/gi, 'Asuransi')
    .replace(/\bPRU(?=\p{Lu}|\p{N})/gu, 'Asuransi ')
    .replace(/\bPRU\b(?!@)/g, 'Asuransi')
}
