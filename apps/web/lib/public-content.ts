export const corporateSolutions = [
  {
    id: "paket-korporat",
    number: "01",
    badge: "Mulai 5 Karyawan",
    type: "Sistem Paket Terstruktur",
    title: "Sistem Paket Korporat",
    lead: "Solusi perlindungan kesehatan terpadu dengan paket terstruktur yang efisien dan proses administrasi awal yang ringkas untuk bisnis berkembang.",
    officialUrl: "https://www.prudential.co.id/id/products/korporasi/prucorporate/",
    brochureTitle: "Unduh Brosur PRUCorporate Resmi (Prudential)",
    benefits: [
      {
        title: "Perlindungan Medis Lengkap",
        description: "Penggantian biaya rawat inap dan pembedahan dengan opsi tambahan rawat jalan dan santunan harian.",
      },
      {
        title: "Proteksi Jiwa & Kecelakaan",
        description: "Santunan risiko meninggal dunia dan cacat tetap total akibat sakit maupun kecelakaan kerja.",
      },
      {
        title: "Underwriting Sederhana (GIO)",
        description: "Kemudahan proses kepesertaan awal tanpa pemeriksaan medis rumit untuk seluruh karyawan aktif.",
      },
      {
        title: "Akses Cashless Rumah Sakit",
        description: "Kemudahan berobat di jaringan rekanan nasional tanpa perlu menalangi biaya perawatan di muka.",
      },
    ],
  },
  {
    id: "kustom-terintegrasi",
    number: "02",
    badge: "Mulai 20 Karyawan",
    type: "Sistem Kustom Fleksibel",
    title: "Sistem Kustom Terintegrasi",
    lead: "Skema perlindungan menyeluruh yang dapat dikonfigurasikan sesuai hierarki jabatan, profil risiko industri, serta strategi retensi talenta perusahaan.",
    benefits: [
      {
        title: "Penjenjangan Kelas (Graded Plans)",
        description: "Plafon limit tahunan dan tipe kamar perawatan dapat disesuaikan per tingkat jabatan (Direksi, Manajer, Staf).",
      },
      {
        title: "Inner Limit vs As Charge",
        description: "Fleksibilitas memilih mekanisme penggantian biaya medis per tabel batasan atau sesuai tagihan resmi.",
      },
      {
        title: "Perluasan Modul & Tanggungan",
        description: "Opsi penambahan manfaat persalinan, gigi, kacamata, medical check-up, hingga tanggungan keluarga (1+3).",
      },
      {
        title: "Laporan Rasio Klaim Berkala",
        description: "Analisis utilisasi klaim triwulanan untuk evaluasi berkala dan pengendalian anggaran premi renewal.",
      },
    ],
  },
] as const;

export const operationalCapabilities = [
  {
    number: "01",
    title: "Jaringan RS Rekanan & E-Card Cashless",
    description: "Peserta dapat berobat di ribuan rumah sakit dan klinik rekanan (TPA) di seluruh Indonesia tanpa uang muka, cukup menunjukkan kartu fisik atau e-card digital.",
  },
  {
    number: "02",
    title: "Perlindungan Tanggungan Keluarga",
    description: "Memberikan ketenangan menyeluruh dengan opsi memperluas manfaat kesehatan ke pasangan sah dan anak (skema 1+3) dengan kelas perlindungan yang terkoordinasi.",
  },
  {
    number: "03",
    title: "Pendampingan HR & Edukasi Karyawan",
    description: "Membantu rekonsiliasi mutasi peserta baru/keluar, panduan klaim reimbursement darurat, dan penyusunan panduan manfaat yang mudah dipahami seluruh tim.",
  },
] as const;

export const consultationTopics = [
  {
    number: "01",
    title: "Memetakan kebutuhan perusahaan",
    summary: "Mulai dari jumlah karyawan, siapa yang akan diikutkan, dan manfaat kesehatan yang ingin diprioritaskan.",
    detail: "Gambaran tersebut membantu HR atau PIC menyusun pertanyaan sebelum meninjau pilihan program kesehatan kumpulan.",
  },
  {
    number: "02",
    title: "Membaca pilihan manfaat",
    summary: "Bahas rawat inap serta kemungkinan topik tambahan seperti rawat jalan, persalinan, gigi, dan kacamata.",
    detail: "Setiap topik dibaca melalui pertanyaan tentang cakupan, batas manfaat, dan ketentuan produk yang kelak dipilih perusahaan.",
  },
  {
    number: "03",
    title: "Menyiapkan tindak lanjut",
    summary: "Catat informasi yang masih perlu diperiksa, pihak yang perlu dilibatkan, dan cara menjelaskan program kepada karyawan.",
    detail: "Pembahasan awal membantu perusahaan menata langkah berikutnya tanpa menganggap semua pilihan manfaat otomatis tersedia.",
  },
] as const;

export const benefitTopics = [
  {
    number: "01",
    slug: "rawat-inap",
    title: "Rawat inap",
    body: "Tentukan pertanyaan tentang ruang perawatan, tindakan yang termasuk, batas manfaat, dan proses penggunaan layanan.",
  },
  {
    number: "02",
    slug: "rawat-jalan",
    title: "Rawat jalan",
    body: "Periksa kebutuhan konsultasi dokter, pemeriksaan, obat, dan ketentuan bila manfaat ini dipertimbangkan.",
  },
  {
    number: "03",
    slug: "persalinan",
    title: "Persalinan",
    body: "Bahas apakah kebutuhan perusahaan mencakup persalinan dan informasi apa yang perlu dipastikan untuk peserta.",
  },
  {
    number: "04",
    slug: "perawatan-gigi",
    title: "Perawatan gigi",
    body: "Susun pertanyaan tentang jenis perawatan, batas penggunaan, serta siapa yang dapat memperoleh manfaatnya.",
  },
  {
    number: "05",
    slug: "kacamata",
    title: "Kacamata",
    body: "Perjelas kebutuhan pemeriksaan mata dan pembelian kacamata, lalu cocokkan dengan ketentuan program yang tersedia.",
  },
] as const;

export const preparationItems = [
  "Perkiraan jumlah karyawan, peran penghubung perusahaan, dan apakah tanggungan perlu dibahas.",
  "Manfaat kesehatan yang paling dibutuhkan serta pertanyaan yang sering masuk ke HR.",
  "Gambaran program yang sudah ada, bila perusahaan ingin membandingkannya.",
  "Pihak yang akan meninjau keputusan dan cara informasi akan disampaikan kepada karyawan.",
] as const;

export const frequentlyAskedQuestions = [
  {
    question: "Siapa yang dapat memulai konsultasi di Neo Agency?",
    answer:
      "Pimpinan perusahaan, HR Manager, maupun PIC yang ditugaskan dapat memulai konsultasi tanpa perlu membuat akun awal. Cukup isi formulir konsultasi dengan informasi profil organisasi, perkiraan jumlah karyawan, dan fokus kebutuhan perlindungan yang ingin dibahas.",
  },
  {
    question: "Apakah perusahaan harus sudah menentukan pilihan produk asuransi sebelum berkonsultasi?",
    answer:
      "Tidak perlu. Sebagian besar mitra kami memulai dari evaluasi atas kendala polis sebelumnya atau kebutuhan awal tim. Konsultan kami akan membantu memetakan kebutuhan tim Anda terlebih dahulu sebelum menyusun komparasi antara Sistem Paket Korporat dan Sistem Kustom Terintegrasi.",
  },
  {
    question: "Informasi dan data apa saja yang perlu disiapkan oleh tim HR di awal?",
    answer:
      "Anda cukup menyiapkan estimasi jumlah karyawan aktif, rentang usia, persebaran lokasi kantor, serta prioritas manfaat utama (misalnya rawat inap, rawat jalan, atau gigi). Data medis sensitif individu karyawan tidak diperlukan dalam tahap konsultasi awal.",
  },
  {
    question: "Apa perbedaan antara Sistem Paket Korporat dan Sistem Kustom Terintegrasi?",
    answer:
      "Sistem Paket Korporat (mulai 5 karyawan) menawarkan solusi terstruktur yang praktis dan efisien dengan penerbitan Guaranteed Issue Offer (GIO) tanpa pemeriksaan medis rumit, cocok untuk UKM & startup. Sedangkan Sistem Kustom Terintegrasi (mulai 20 karyawan) memberikan fleksibilitas penuh untuk mengatur penjenjangan kelas manfaat (graded plans) per level jabatan, opsi Inner Limit vs As Charge (sesuai tagihan), serta laporan utilisasi klaim triwulanan.",
  },
  {
    question: "Manfaat kesehatan apa saja yang dapat dicakup dalam program asuransi kumpulan?",
    answer:
      "Rawat Inap & Pembedahan merupakan modul perlindungan inti. Perusahaan dapat menambahkan modul pelengkap seperti Rawat Jalan, Perawatan Gigi, Persalinan, Kacamata, hingga proteksi Jiwa Kumpulan dan Kecelakaan Kerja sesuai kapasitas anggaran organisasi.",
  },
  {
    question: "Apakah program ini mencakup perlindungan bagi keluarga atau tanggungan karyawan?",
    answer:
      "Ya. Perusahaan dapat memilih untuk memperluas cakupan perlindungan kepada pasangan sah dan anak (skema keluarga 1+3) dengan kelas kamar dan batas manfaat yang terkoordinasi secara teratur.",
  },
  {
    question: "Bagaimana sistem penjaminan dan kemudahan berobat bagi karyawan di rumah sakit?",
    answer:
      "Karyawan dan keluarganya dapat memanfaatkan fasilitas berobat tanpa uang muka (Cashless) di ribuan rumah sakit dan klinik rekanan TPA (seperti AdMedika) di seluruh Indonesia cukup dengan menunjukkan e-card digital atau kartu fisik kepesertaan. Untuk fasilitas non-rekanan atau kondisi darurat tertentu, berlaku sistem penggantian (Reimbursement).",
  },
  {
    question: "Bagaimana cara memantau perkembangan tindak lanjut konsultasi secara mandiri?",
    answer:
      "Setelah formulir dikirimkan, Anda akan menerima nomor referensi unik. Masukkan nomor referensi tersebut bersama alamat email terdaftar pada halaman Lacak. Untuk menjaga privasi data perusahaan, sistem memvalidasi akses melalui kode akses satu kali (OTP) sebelum menampilkan riwayat status telaah konsultan.",
  },
  {
    question: "Bagaimana Neo Agency menjamin kerahasiaan data internal perusahaan kami?",
    answer:
      "Kami menerapkan standar kerahasiaan yang ketat dan patuh pada UU Perlindungan Data Pribadi (UU PDP). Seluruh data demografi karyawan dan informasi finansial perusahaan hanya digunakan untuk kepentingan telaah komparasi dan tidak pernah dibagikan kepada pihak ketiga di luar proses resmi.",
  },
  {
    question: "Apakah Neo Agency yang menerbitkan polis dan memproses klaim asuransi?",
    answer:
      "Tidak. Neo Agency bertindak sebagai konsultan pendamping independen yang mendampingi perusahaan memetakan kebutuhan, menyusun komparasi opsi, dan menyiapkan edukasi manfaat bagi karyawan. Penerbitan polis resmi, pengelolaan dana premi, dan persetujuan klaim medis tetap merupakan kewenangan penuh penyedia asuransi berwenang yang dipilih perusahaan.",
  },
] as const;
