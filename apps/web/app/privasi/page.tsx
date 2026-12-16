import Link from "next/link";
import { PublicPageShell } from "@/components/PublicPageShell";
import styles from "./privasi.module.css";

export const metadata = { title: "Privasi simulasi konsultasi | Neo Agency" };

const sections = [
  ["Apa yang dicatat?", "Saat Anda mengirim formulir, server menyimpan kontak pemohon, nama perusahaan bila diisi, layanan, subjek, ringkasan kebutuhan dan pesan. Sistem menambahkan nomor referensi, waktu pengajuan, status dan riwayat perubahan. Informasi ini digunakan untuk simulasi peninjauan dan pelacakan, bukan untuk mengajukan polis."],
  ["Apa yang harus dihindari?", "Gunakan nama dan kontak fiktif, misalnya hrd@example.invalid. Jangan masukkan NIK, nama karyawan, diagnosis, riwayat klaim, dokumen medis atau angka keuangan rahasia. Untuk jumlah peserta dan keluarga, gunakan perkiraan kelompok, bukan daftar individu."],
  ["Siapa yang bisa melihatnya?", "Pengelola demo yang mengakses penyimpanan server dapat membaca isi pengajuan. Orang yang mengetahui nomor referensi dan email yang cocok bisa melihat status dan waktu perubahannya. Kombinasi itu bukan verifikasi kepemilikan email. Jangan membagikan keduanya atau memakai data asli."],
  ["Berapa lama dan bagaimana menghapusnya?", "Menutup browser tidak menghapus pengajuan di server. Penghapusan otomatis belum diterapkan. Jika Anda salah memasukkan data, hentikan pengisian dan hubungi pengelola melalui kanal undangan demo. Sebutkan hanya nomor referensi dan minta penghapusan, termasuk pemeriksaan salinan cadangan. Jangan kirim ulang isi sensitif."],
];

export default function PrivacyPage() {
  return (
    <PublicPageShell>
      <article className={styles.notice}>
        <p className="neo-eyebrow">PRIVASI · DEMO AKADEMIK</p>
        <h1>Gunakan data fiktif saja.</h1>
        <p>Simulasi ini membantu HR berlatih menyusun kebutuhan program kesehatan. Anda dapat membaca katalog tanpa mengirim formulir.</p>
        <nav aria-label="Pilihan setelah membaca privasi">
          <Link href="/layanan">Lihat layanan</Link><Link href="/kontak">Buka formulir</Link>
        </nav>
        {sections.map(([heading, text]) => (
          <section key={heading}><h2>{heading}</h2><p>{text}</p></section>
        ))}
      </article>
    </PublicPageShell>
  );
}
