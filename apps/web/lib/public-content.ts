export const operationalCapabilities = [
  {
    "number": "01",
    "title": "Jaringan dan cara berobat",
    "description": "Tanyakan fasilitas kesehatan mana yang menjadi rekanan, kapan perlu penjaminan dan biaya apa yang mungkin tetap dibayar peserta."
  },
  {
    "number": "02",
    "title": "Anggota keluarga",
    "description": "Bahas siapa saja yang ingin diikutkan. Periksa persyaratan tanggungan dan batas manfaat sebelum menyampaikan informasi ke tim."
  },
  {
    "number": "03",
    "title": "Penjelasan untuk karyawan",
    "description": "Siapkan contoh penggunaan manfaat dan daftar pertanyaan. Bedakan manfaat yang sedang dipertimbangkan dari yang sudah tercantum dalam polis."
  }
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
    "question": "Apa yang bisa saya lakukan di Neo Agency?",
    "answer": "Anda bisa membandingkan topik manfaat, merangkum kebutuhan perusahaan dan mengirim permintaan konsultasi. Untuk membandingkan paket dan program kustom, lihat PRUCorporate Medical dan PRUWorks Medical."
  },
  {
    "question": "Apa bedanya paket terstruktur dan program kustom?",
    "answer": "Paket terstruktur memulai diskusi dari susunan manfaat yang tersedia. Program kustom memulai diskusi dari kebutuhan perusahaan. Pilihan akhir harus diperiksa pada ketentuan produk dan penawaran tertulis."
  },
  {
    "question": "Berapa jumlah peserta yang dibutuhkan?",
    "answer": "Jumlah karyawan tidak selalu sama dengan jumlah orang yang akan diasuransikan. Berikan kisaran saja untuk konsultasi. Syarat kepesertaan bergantung pada produk dan jalur pengajuan; pengisian formulir tidak menentukan kelayakan."
  },
  {
    "question": "Apa bedanya manfaat dasar dan pilihan?",
    "answer": "Pada PRUCorporate Medical dan PRUWorks Medical, rawat inap adalah manfaat dasar. Rawat jalan, persalinan, perawatan gigi dan kacamata merupakan manfaat pilihan dengan ketentuan masing-masing. Memilih topik di katalog tidak mengaktifkan manfaat."
  },
  {
    "question": "Apakah perawatan gigi dan kacamata bisa langsung ditambahkan?",
    "answer": "Belum tentu. Untuk PRUCorporate Medical pada ringkasan produk yang dirujuk, keduanya mensyaratkan pilihan as-charged serta manfaat rawat inap dan rawat jalan. Jangan menerapkan ketentuan tersebut ke program lain tanpa memeriksa dokumennya."
  },
  {
    "question": "Bagaimana jika jumlah tanggungan belum diketahui?",
    "answer": "Pilih belum tahu dan catat sebagai pertanyaan untuk rapat berikutnya. Cukup bahas perkiraan jumlah tanggungan. Tidak perlu menyerahkan nama atau riwayat kesehatan anggota keluarga."
  },
  {
    "question": "Apakah layanan nontunai berarti semua biaya ditanggung?",
    "answer": "Tidak. Periksa jaringan fasilitas, prosedur penjaminan, pengecualian dan batas biaya dalam polis. Tanyakan kepada penyedia bagaimana selisih biaya dibayarkan sebelum menggunakan layanan."
  },
  {
    "question": "Bagaimana saya memeriksa status permintaan?",
    "answer": "Simpan nomor referensi setelah formulir berhasil dikirim. Di halaman Lacak, masukkan nomor referensi dan email yang sama. Jika tidak ditemukan, periksa kembali keduanya sebelum mengirim pengajuan baru."
  },
  {
    "question": "Informasi apa yang tidak boleh dikirim?",
    "answer": "Jangan masukkan data pribadi asli, NIK, diagnosis, rekam medis, data klaim, daftar karyawan atau rincian keuangan rahasia. Cukup berikan perkiraan jumlah peserta dan prioritas manfaat."
  },
  {
    "question": "Apakah ringkasan ini menggantikan polis?",
    "answer": "Tidak. Ringkasan ini membantu menyiapkan pertanyaan untuk konsultasi. Ketentuan polis yang berlaku menentukan perlindungan. Neo Agency tidak menerima premi, menerbitkan polis atau memutuskan klaim."
  }
] as const;
