const phone = import.meta.env.VITE_CONTACT_PHONE || ''
export const contact = {
  phoneDisplay: phone,
  phoneHref: `tel:${phone}`,
  email: import.meta.env.VITE_CONTACT_EMAIL || '',
  instagram: '@truepartnersm7',
  instagramHref: 'https://www.instagram.com/truepartnersm7/',
  addressLines: [
    'Kantor mitra, Graha Padma',
    'Jl. Boulevard Graha Padma, Blok B5 No. 7',
    'Komplek Graha Padma, Tambakharjo',
    'Semarang Barat 50146, Jawa Tengah',
  ],
  mapHref: 'https://maps.app.goo.gl/GKo4SqqDA9zCNjh96',
}

export const foundations = [
  {
    number: '01',
    label: 'Pengembangan manusia',
    title: 'Belajar, bertumbuh, lalu memimpin',
    text: 'Pelatihan, pendampingan, dan pengalaman lapangan menjadi bagian dari proses setiap tenaga pemasar di Neo Agency.',
  },
  {
    number: '02',
    label: 'Lingkungan profesional',
    title: 'Lingkungan kerja yang saling menguatkan',
    text: 'Bekerja secara serius tetap berjalan berdampingan dengan ruang untuk bertanya, berdiskusi, dan berkembang bersama.',
  },
  {
    number: '03',
    label: 'Berorientasi pada nasabah',
    title: 'Mendengar sebelum memberi arahan',
    text: 'Setiap percakapan dimulai dari kebutuhan nasabah, lalu diteruskan dengan informasi yang jelas dan pelayanan yang bertanggung jawab.',
  },
  {
    number: '04',
    label: 'Pertumbuhan berkelanjutan',
    title: 'Pertumbuhan yang dibangun lewat proses',
    text: 'Konsistensi, pengembangan manusia, dan cara kerja yang dapat diteruskan menjadi dasar pertumbuhan jangka panjang.',
  },
]

export const audiences = [
  {
    number: '01',
    title: 'Perusahaan & organisasi',
    text: 'Informasi awal mengenai perlindungan kumpulan bagi karyawan melalui Asuransi Works.',
    href: '/produk-kumpulan',
  },
  {
    number: '02',
    title: 'Individu & keluarga',
    text: 'Jalur konsultasi untuk memahami pilihan perlindungan sesuai kebutuhan pribadi dan keluarga.',
    href: '/produk-individu',
  },
  {
    number: '03',
    title: 'Calon tenaga pemasar',
    text: 'Mengenal New Business Opportunity, sistem pendampingan, dan peluang bertumbuh bersama Neo Agency.',
    href: '/karier-nbo',
  },
]

export const vision = 'Menyebarluaskan arti pentingnya asuransi bagi masyarakat Indonesia, serta melayani dengan kejujuran dan niat mulia.'

export const missions = [
  ['01', 'Membantu nasabah'],
  ['02', 'Membantu orang yang kami rekrut'],
  ['03', 'Membantu diri sendiri'],
] as const

export const principles = [
  ['Integrity', 'Bekerja dengan tanggung jawab dan menjaga kepercayaan.'],
  ['Growth', 'Terus belajar, berkembang, dan meningkatkan kualitas.'],
  ['Collaboration', 'Membangun kekuatan melalui kerja sama.'],
  ['Service', 'Memberikan perhatian pada kebutuhan nasabah dan mitra.'],
  ['Innovation', 'Terbuka terhadap teknologi dan cara kerja yang lebih baik.'],
] as const

export const recognition = [
  ['2015', 'Elite Star Club Leader'],
  ['2016', 'Top Agency Manager dan Platinum Star Club Leader'],
  ['2019', 'Star Club Leader'],
  ['2021', 'Star Club Leader'],
  ['2022', 'Star Club Leader'],
  ['2023', 'Star Club Leader'],
  ['2025', 'Star Club Leader dan Achievers'],
  ['2026', 'MDRT Experience Qualifier'],
] as const
