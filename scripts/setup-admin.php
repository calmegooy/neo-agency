<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
if (getenv('NEO_AGENCY_DB_DSN') || is_file(__DIR__.'/../api/config.local.php')) {
    fwrite(STDERR, 'Gunakan hanya untuk SQLite lokal tanpa konfigurasi eksternal.'); exit(1);
}
$dbFile = __DIR__.'/../api/storage/neo-agency.sqlite';
if (!is_file($dbFile)) { fwrite(STDERR, "Buka beranda lokal dahulu.\n"); exit(1); }
$db = new PDO('sqlite:'.$dbFile);
if ($db->query('SELECT COUNT(*) FROM admins')->fetchColumn()) {
    fwrite(STDERR, "Admin sudah ada. Tidak ada akun yang diubah.\n"); exit(1);
}
$login = getenv('NEO_AGENCY_ADMIN_USERNAME');
$password = getenv('NEO_AGENCY_ADMIN_PASSWORD');
if (!$login || !$password || strlen($password) < 12) exit(1);
$db->prepare('INSERT INTO admins(username,password_hash) VALUES(?,?)')->execute([$login,password_hash($password,PASSWORD_DEFAULT)]);
echo "Admin lokal berhasil dibuat.\n";
