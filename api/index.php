<?php

declare(strict_types=1);

// API harus selalu mengembalikan JSON murni. Error tetap dicatat oleh PHP,
// tetapi tidak dicetak sebagai HTML yang dapat merusak respons fetch.
ini_set('display_errors', '0');
ini_set('html_errors', '0');
ini_set('log_errors', '1');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
error_reporting(E_ALL);

$sessionPathOverride = getenv('NEO_AGENCY_SESSION_PATH');
$sessionPath = ($sessionPathOverride !== false && $sessionPathOverride !== '')
    ? $sessionPathOverride
    : __DIR__ . '/storage/sessions';
if (!is_dir($sessionPath)) {
    mkdir($sessionPath, 0775, true);
}
session_save_path($sessionPath);
session_name('NEOAGENCYSESSID');
session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'),
    'path' => '/',
]);
session_start();

header_remove('X-Powered-By');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');

$localConfig = is_file(__DIR__ . '/config.local.php') ? require __DIR__ . '/config.local.php' : [];

function respond(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): never
{
    respond(['ok' => false, 'message' => $message], $status);
}

/**
 * Validasi tautan yang disimpan CMS. Hanya skema aman yang diterima; "javascript:", "data:", dan URL
 * protokol-relatif ("//host") ditolak agar tidak dapat menjadi vektor XSS atau open redirect.
 */
function safe_url(string $url, bool $allowRelative = true, array $schemes = ['http', 'https']): bool
{
    if ($url === '' || strlen($url) > 2000 || preg_match('/[\x00-\x20\x7f\\\\]/', $url)) return false;
    if ($url[0] === '#') return $allowRelative;
    if ($url[0] === '/') return $allowRelative && !str_starts_with($url, '//');
    $parts = parse_url($url);
    if (!is_array($parts) || empty($parts['scheme'])) return false;
    $scheme = strtolower((string) $parts['scheme']);
    if (!in_array($scheme, $schemes, true)) return false;
    if (in_array($scheme, ['http', 'https'], true) && empty($parts['host'])) return false;
    return true;
}

function body(): array
{
    $raw = file_get_contents('php://input', false, null, 0, 1048577) ?: '';
    if (strlen($raw) > 1048576) fail('Permintaan terlalu besar.', 413);
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function env_value(string $name, ?string $fallback = null): ?string
{
    global $localConfig;
    $value = getenv($name);
    if (($value === false || $value === '') && isset($localConfig[$name])) {
        $value = (string) $localConfig[$name];
    }
    return $value === false || $value === '' ? $fallback : $value;
}

function turnstile_settings(): array
{
    $host = strtolower(explode(':', (string) ($_SERVER['HTTP_HOST'] ?? ''))[0]);
    $testing = PHP_SAPI === 'cli-server' && env_value('NEO_AGENCY_TURNSTILE_TEST') === '1'
        && in_array((string) ($_SERVER['REMOTE_ADDR'] ?? ''), ['127.0.0.1', '::1'], true)
        && in_array($host, ['127.0.0.1', 'localhost'], true);
    $site = $testing ? '1x00000000000000000000AA' : (string) env_value('NEO_AGENCY_TURNSTILE_SITE_KEY', '');
    $secret = $testing ? '1x0000000000000000000000000000000AA' : (string) env_value('NEO_AGENCY_TURNSTILE_SECRET_KEY', '');
    if (!$testing && (preg_match('/^[123]x000000/', $site) || preg_match('/^[123]x000000/', $secret))) return ['', '', false];
    return [$site, $secret, $testing];
}

function verify_turnstile(string $token, string $secret, bool $testing): bool
{
    if ($token === '' || strlen($token) > 2048 || !function_exists('curl_init')) return false;
    if ($testing && $token !== 'XXXX.DUMMY.TOKEN.XXXX') return false;
    $curl = curl_init('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query(['secret' => $secret, 'response' => $token]), CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_TIMEOUT => 8, CURLOPT_FOLLOWLOCATION => false]);
    $raw = curl_exec($curl);
    $status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    curl_close($curl);
    if (!is_string($raw) || $status !== 200) return false;
    $result = json_decode($raw, true);
    if (!is_array($result) || ($result['success'] ?? false) !== true) return false;
    $host = strtolower((string) ($result['hostname'] ?? ''));
    $isLoopback = in_array((string) ($_SERVER['REMOTE_ADDR'] ?? ''), ['127.0.0.1', '::1'], true);
    if ($isLoopback && in_array($host, ['localhost', '127.0.0.1'], true)) {
        return true;
    }
    return $testing ? in_array($host, ['localhost', '127.0.0.1', 'example.com'], true) : ($host !== '' && $host === parse_url(reset_base_url(), PHP_URL_HOST));
}

function database(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $storage = __DIR__ . '/storage';
    if (!is_dir($storage)) {
        mkdir($storage, 0775, true);
    }

    $dsn = env_value('NEO_AGENCY_DB_DSN', 'sqlite:' . $storage . '/neo-agency.sqlite');
    $user = env_value('NEO_AGENCY_DB_USER');
    $password = env_value('NEO_AGENCY_DB_PASSWORD');
    $pdo = new PDO((string) $dsn, $user ?: null, $password ?: null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    migrate($pdo);
    seed($pdo);
    return $pdo;
}

function table_columns(PDO $pdo, string $table, bool $mysql): array
{
    return $mysql
        ? array_column($pdo->query("SHOW COLUMNS FROM {$table}")->fetchAll(), 'Field')
        : array_column($pdo->query("PRAGMA table_info({$table})")->fetchAll(), 'name');
}

function migrate(PDO $pdo): void
{
    $mysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $id = $mysql ? 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $text = 'TEXT';
    $key = $mysql ? 'VARCHAR(191)' : 'TEXT';
    $short = $mysql ? 'VARCHAR(255)' : 'TEXT';
    $long = $mysql ? 'VARCHAR(1000)' : 'TEXT';
    $timestamp = $mysql ? 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' : "TEXT DEFAULT CURRENT_TIMESTAMP";
    $engine = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';

    $pdo->exec("CREATE TABLE IF NOT EXISTS admins (
        id {$id}, username {$key} NOT NULL UNIQUE, password_hash {$short} NOT NULL, created_at {$timestamp}
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS password_resets (
        token_hash VARCHAR(64) PRIMARY KEY, admin_id INT NOT NULL, expires_at INT NOT NULL, used_at INT NOT NULL DEFAULT 0
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS agents (
        id {$id}, name {$short} NOT NULL, role {$short} NOT NULL DEFAULT '', summary {$text} NOT NULL,
        photo_url {$short} NOT NULL DEFAULT '', contact {$short} NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0, status {$short} NOT NULL DEFAULT 'draft',
        created_at {$timestamp}, updated_at {$timestamp}
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS recognition (
        id {$id}, year {$short} NOT NULL, title {$short} NOT NULL, label {$short} NOT NULL DEFAULT 'Dokumentasi recognition',
        caption {$long} NOT NULL DEFAULT '', image_url {$long} NOT NULL DEFAULT '', direct_url {$long} NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0, status {$short} NOT NULL DEFAULT 'published',
        created_at {$timestamp}, updated_at {$timestamp}
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS journeys (
        id {$id}, slug {$key} NOT NULL UNIQUE, category {$short} NOT NULL, title {$short} NOT NULL,
        description {$text} NOT NULL, year_label {$short} NOT NULL, published_at {$short} NOT NULL,
        body_text {$text} NOT NULL, photos_json {$text} NOT NULL, external_url {$long} NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0, status {$short} NOT NULL DEFAULT 'draft',
        created_at {$timestamp}, updated_at {$timestamp}
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS page_sections (
        id {$id}, section_key {$key} NOT NULL UNIQUE, admin_label {$short} NOT NULL,
        page_key {$short} NOT NULL DEFAULT 'global', eyebrow {$short} NOT NULL DEFAULT '',
        title {$text} NOT NULL, body {$text} NOT NULL, image_url {$long} NOT NULL DEFAULT '',
        mobile_image_url {$long} NOT NULL DEFAULT '', image_alt {$short} NOT NULL DEFAULT '',
        image_position {$short} NOT NULL DEFAULT 'center center', overlay_strength INT NOT NULL DEFAULT 58,
        button_label {$short} NOT NULL DEFAULT '', button_url {$long} NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0, status {$short} NOT NULL DEFAULT 'published',
        updated_at {$timestamp}
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS products (
        id {$id}, audience {$short} NOT NULL, category {$short} NOT NULL, name {$short} NOT NULL,
        slug {$key} NOT NULL UNIQUE, summary {$text} NOT NULL, official_url {$text} NOT NULL,
        pdf_url {$text} NOT NULL, minimum_participants {$short} NOT NULL DEFAULT '', benefits_text {$long} NOT NULL DEFAULT '',
        image_url {$long} NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0, status {$short} NOT NULL DEFAULT 'draft',
        created_at {$timestamp}, updated_at {$timestamp}
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS activity_logs (
        id {$id}, admin_username {$short} NOT NULL, action {$short} NOT NULL,
        resource {$short} NOT NULL, resource_id INT NULL, created_at {$timestamp}
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS login_attempts (
        identifier {$key} PRIMARY KEY, attempts INT NOT NULL DEFAULT 0,
        last_attempt INT NOT NULL DEFAULT 0, blocked_until INT NOT NULL DEFAULT 0
    ){$engine}");

    $pdo->exec("CREATE TABLE IF NOT EXISTS site_settings (
        setting_key {$key} PRIMARY KEY, setting_value {$short} NOT NULL
    ){$engine}");
    $pdo->exec("CREATE TABLE IF NOT EXISTS contact_submissions (
        id {$id}, name {$short} NOT NULL, phone {$short} NOT NULL, email {$short} NOT NULL,
        interest {$short} NOT NULL, details_json {$text} NOT NULL, message {$text} NOT NULL,
        status {$short} NOT NULL DEFAULT 'new', admin_note {$text} NOT NULL, ip_hash {$short} NOT NULL DEFAULT '',
        created_at {$timestamp}, updated_at {$timestamp}
    ){$engine}");
    // Preserve existing contact records when upgrading an older database.
    $contactColumns = table_columns($pdo, 'contact_submissions', $mysql);
    if (!in_array('admin_note', $contactColumns, true)) {
        $pdo->exec($mysql
            ? "ALTER TABLE contact_submissions ADD COLUMN admin_note TEXT NULL"
            : "ALTER TABLE contact_submissions ADD COLUMN admin_note TEXT NOT NULL DEFAULT ''");
    }
    if (!in_array('ip_hash', $contactColumns, true)) {
        $pdo->exec("ALTER TABLE contact_submissions ADD COLUMN ip_hash {$short} NOT NULL DEFAULT ''");
    }
    // Database lama menyimpan status maintenance pada satu baris.
    if (!$mysql) {
        $settingColumns = array_column($pdo->query('PRAGMA table_info(site_settings)')->fetchAll(), 'name');
        $legacySettings = in_array('maintenance_enabled', $settingColumns, true);
        if (!in_array('setting_key', $settingColumns, true)) {
            $pdo->exec('ALTER TABLE site_settings ADD COLUMN setting_key TEXT');
        }
        if (!in_array('setting_value', $settingColumns, true)) {
            $pdo->exec('ALTER TABLE site_settings ADD COLUMN setting_value TEXT');
        }
        if ($legacySettings) {
            $hasWebsiteSetting = (int) $pdo->query("SELECT COUNT(*) FROM site_settings WHERE setting_key = 'website_enabled'")->fetchColumn();
            if ($hasWebsiteSetting === 0) {
                $wasInMaintenance = (int) $pdo->query('SELECT COALESCE(MAX(maintenance_enabled), 0) FROM site_settings')->fetchColumn();
                $enabledValue = $wasInMaintenance === 1 ? '0' : '1';
                $firstId = $pdo->query('SELECT MIN(id) FROM site_settings')->fetchColumn();
                if ($firstId !== false && $firstId !== null) {
                    $stmt = $pdo->prepare("UPDATE site_settings SET setting_key = 'website_enabled', setting_value = ? WHERE id = ?");
                    $stmt->execute([$enabledValue, $firstId]);
                } else {
                    $stmt = $pdo->prepare("INSERT INTO site_settings (id, maintenance_enabled, maintenance_message, setting_key, setting_value) VALUES (1, 0, '', 'website_enabled', ?)");
                    $stmt->execute([$enabledValue]);
                }
            }
        }
    }
    $pdo->exec($mysql
        ? "INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES ('website_enabled', '1')"
        : "INSERT OR IGNORE INTO site_settings (setting_key, setting_value) VALUES ('website_enabled', '1')");

    // Database lama tetap dapat dipakai tanpa menghapus konten yang sudah ada.
    $recognitionColumns = table_columns($pdo, 'recognition', $mysql);
    foreach (['caption', 'image_url', 'direct_url'] as $column) {
        if (!in_array($column, $recognitionColumns, true)) {
            try {
                $definition = $long . ' NOT NULL DEFAULT \'\'';
                $pdo->exec("ALTER TABLE recognition ADD COLUMN {$column} {$definition}");
            } catch (PDOException $error) {
                // Kolom sudah tersedia.
            }
        }
    }
    $existingSectionColumns = table_columns($pdo, 'page_sections', $mysql);
    $sectionColumns = [
        'page_key' => $short . " NOT NULL DEFAULT 'global'",
        'eyebrow' => $short . " NOT NULL DEFAULT ''",
        'image_url' => $long . " NOT NULL DEFAULT ''",
        'mobile_image_url' => $long . " NOT NULL DEFAULT ''",
        'image_alt' => $short . " NOT NULL DEFAULT ''",
        'image_position' => $short . " NOT NULL DEFAULT 'center center'",
        'overlay_strength' => "INT NOT NULL DEFAULT 58",
        'button_label' => $short . " NOT NULL DEFAULT ''",
        'button_url' => $long . " NOT NULL DEFAULT ''",
        'sort_order' => "INT NOT NULL DEFAULT 0",
    ];
    foreach ($sectionColumns as $column => $definition) {
        if (!in_array($column, $existingSectionColumns, true)) {
            try {
                $pdo->exec("ALTER TABLE page_sections ADD COLUMN {$column} {$definition}");
            } catch (PDOException $error) {
                // Kolom sudah tersedia.
            }
        }
    }
    $productColumns = table_columns($pdo, 'products', $mysql);
    if (!in_array('benefits_text', $productColumns, true)) {
        try {
            $pdo->exec("ALTER TABLE products ADD COLUMN benefits_text {$long} NOT NULL DEFAULT ''");
        } catch (PDOException $error) {
            // Kolom sudah tersedia.
        }
    }
    if (!in_array('image_url', $productColumns, true)) {
        try {
            $pdo->exec("ALTER TABLE products ADD COLUMN image_url {$long} NOT NULL DEFAULT ''");
        } catch (PDOException $error) {
            // Kolom sudah tersedia.
        }
    }
}

function seed(PDO $pdo): void
{
    $mysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $engine = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
    $username = env_value('NEO_AGENCY_ADMIN_USERNAME');
    $password = env_value('NEO_AGENCY_ADMIN_PASSWORD');
    if ($username && $password && strlen($password) >= 12) {
        $existing = $pdo->prepare('SELECT id, password_hash FROM admins WHERE username = ? LIMIT 1');
        $existing->execute([$username]);
        $configuredAdmin = $existing->fetch();
        if (!$configuredAdmin) {
            $stmt = $pdo->prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)');
            $stmt->execute([$username, password_hash((string) $password, PASSWORD_DEFAULT)]);
        }
    }

    $pdo->exec("CREATE TABLE IF NOT EXISTS content_migrations (name VARCHAR(100) PRIMARY KEY){$engine}");
    if ($pdo->query("SELECT 1 FROM content_migrations WHERE name = 'catalog'")->fetchColumn()) return;
    $catalog = json_decode(file_get_contents(__DIR__ . '/../src/data/catalog.json'), true, 512, JSON_THROW_ON_ERROR);
    $pdo->beginTransaction();
    try {
        foreach (['page_sections', 'products', 'recognition', 'journeys'] as $table) {
            foreach ($catalog[$table] as $item) {
                if ($table === 'journeys') {
                    $item['year_label'] = $item['year'];
                    $item['published_at'] = $item['publishedAt'];
                    $item['body_text'] = implode("\n\n", $item['body']);
                    $item['photos_json'] = json_encode($item['photos'], JSON_THROW_ON_ERROR);
                    $item['external_url'] = $item['externalUrl'];
                    unset($item['year'], $item['publishedAt'], $item['body'], $item['photos'], $item['externalUrl']);
                }
                $columns = implode(', ', array_keys($item));
                $values = implode(', ', array_fill(0, count($item), '?'));
                $pdo->prepare("INSERT INTO {$table} ({$columns}) VALUES ({$values})")->execute(array_values($item));
            }
        }
        $pdo->exec("INSERT INTO content_migrations (name) VALUES ('catalog')");
        $pdo->commit();
    } catch (Throwable $error) {
        $pdo->rollBack();
        throw $error;
    }
}

function destroy_admin_session(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', (bool) $params['secure'], (bool) $params['httponly']);
    }
    session_destroy();
}

function authenticated(): bool
{
    if (!isset($_SESSION['admin_id'], $_SESSION['admin_username'], $_SESSION['login_at'], $_SESSION['last_activity'])) {
        return false;
    }
    $now = time();
    if ($now - (int) $_SESSION['last_activity'] > 1800 || $now - (int) $_SESSION['login_at'] > 28800) {
        destroy_admin_session();
        return false;
    }
    $stmt = database()->prepare('SELECT password_hash FROM admins WHERE id = ? LIMIT 1');
    $stmt->execute([(int) $_SESSION['admin_id']]);
    $passwordHash = $stmt->fetchColumn();
    if (!is_string($passwordHash) || !isset($_SESSION['password_version']) || !hash_equals($_SESSION['password_version'], hash('sha256', $passwordHash))) {
        destroy_admin_session();
        return false;
    }
    $_SESSION['last_activity'] = $now;
    return true;
}

function login_identifier(string $username): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    return hash('sha256', strtolower(trim($username)) . '|' . $ip);
}

function login_is_blocked(PDO $pdo, string $identifier): bool
{
    $stmt = $pdo->prepare('SELECT blocked_until FROM login_attempts WHERE identifier = ? LIMIT 1');
    $stmt->execute([$identifier]);
    return (int) ($stmt->fetchColumn() ?: 0) > time();
}

function register_login_failure(PDO $pdo, string $identifier): void
{
    $stmt = $pdo->prepare('SELECT attempts, last_attempt FROM login_attempts WHERE identifier = ? LIMIT 1');
    $stmt->execute([$identifier]);
    $row = $stmt->fetch();
    $now = time();
    $attempts = $row && $now - (int) $row['last_attempt'] < 900 ? (int) $row['attempts'] + 1 : 1;
    $blockedUntil = $attempts >= 5 ? $now + 900 : 0;

    if ($row) {
        $update = $pdo->prepare('UPDATE login_attempts SET attempts = ?, last_attempt = ?, blocked_until = ? WHERE identifier = ?');
        $update->execute([$attempts, $now, $blockedUntil, $identifier]);
    } else {
        $insert = $pdo->prepare('INSERT INTO login_attempts (identifier, attempts, last_attempt, blocked_until) VALUES (?, ?, ?, ?)');
        $insert->execute([$identifier, $attempts, $now, $blockedUntil]);
    }
}

function clear_login_failures(PDO $pdo, string $identifier): void
{
    $stmt = $pdo->prepare('DELETE FROM login_attempts WHERE identifier = ?');
    $stmt->execute([$identifier]);
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(24));
    }
    return (string) $_SESSION['csrf'];
}

function require_auth(bool $mutating = false): void
{
    if (!authenticated()) {
        fail('Sesi admin telah berakhir. Silakan masuk kembali.', 401);
    }
    if ($mutating) {
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!hash_equals(csrf_token(), $token)) {
            fail('Token keamanan tidak valid. Muat ulang halaman admin.', 419);
        }
    }
}

// Older installations retain the original channel records. Never expose or edit them.
function contact_safe_section(array $item): bool
{
    return ($item['page_key'] !== 'contact' && !str_starts_with($item['section_key'], 'contact_'))
        || in_array($item['section_key'], ['contact_hero', 'contact_intro', 'contact_form'], true);
}

function contact_safe_copy(string $text): string
{
    $text = strtr($text, [
        'Informasi kantor' => 'Hubungi kami',
        'Neo Agency · Semarang' => 'Neo Agency',
        'Berdiri dan bertumbuh dari Semarang' => 'Awal perjalanan agensi',
        'True Agency Semarang' => 'True Agency',
    ]);
    return trim(preg_replace([
        '~Mitra kami, True Agency, merupakan Kantor Pemasaran Mandiri [^.]+ di Semarang\.\s*~i',
        '~(?:https?://)?(?:www\.)?instagram\.com/\S*|\bInstagram\b:?|(?<!\w)@[\w.]+~i',
    ], '', $text));
}

function contact_safe_record(array $item): array
{
    unset($item['contact']);
    foreach (['eyebrow', 'title', 'body', 'button_label', 'image_alt', 'caption', 'label', 'summary', 'description', 'body_text'] as $field) {
        if (isset($item[$field])) $item[$field] = contact_safe_copy($item[$field]);
    }
    foreach (['button_url', 'direct_url', 'external_url', 'official_url', 'pdf_url'] as $field) {
        if (preg_match('~^(?:tel:|mailto:|https?://(?:www\.)?(?:wa\.me|(?:api\.)?whatsapp\.com|instagram\.com|maps\.|google\.com/maps))~i', $item[$field] ?? '')) {
            $item[$field] = $field === 'button_url' ? '/kontak' : '';
        }
    }
    return $item;
}

function rows(PDO $pdo, string $resource, bool $publicOnly = false): array
{
    $allowed = ['agents', 'products', 'recognition', 'journeys', 'page_sections'];
    if (!in_array($resource, $allowed, true)) {
        fail('Resource tidak dikenali.', 404);
    }
    $where = $publicOnly && $resource !== 'page_sections' ? " WHERE status = 'published'" : '';
    $order = $resource === 'page_sections'
        ? ' ORDER BY page_key ASC, sort_order ASC, id ASC'
        : ($resource === 'products'
            ? ' ORDER BY audience ASC, sort_order ASC, id ASC'
            : ($resource === 'journeys'
                ? ' ORDER BY published_at DESC, sort_order ASC, id ASC'
                : ' ORDER BY sort_order ASC, id ASC'));
    $items = $pdo->query("SELECT * FROM {$resource}{$where}{$order}")->fetchAll();
    $items = array_map('contact_safe_record', $items);
    if ($resource === 'page_sections') {
        $items = array_values(array_filter($items, 'contact_safe_section'));
        return array_map(static function (array $item) use ($publicOnly): array {
            if ($item['section_key'] === 'global_brand' && $item['title'] === 'Semarang') $item['title'] = 'Neo Agency';
            if ($publicOnly && $item['status'] !== 'published') {
                foreach (['eyebrow', 'title', 'body', 'image_url', 'mobile_image_url', 'image_alt', 'image_position', 'button_label', 'button_url'] as $field) {
                    $item[$field] = '';
                }
            }
            return $item;
        }, $items);
    }
    if ($resource !== 'journeys') {
        return $items;
    }
    return array_map(static function (array $item): array {
        $photos = json_decode((string) ($item['photos_json'] ?? '[]'), true);
        $paragraphs = preg_split('/\R\s*\R/', trim((string) ($item['body_text'] ?? ''))) ?: [];
        return [
            'id' => (int) $item['id'],
            'slug' => (string) $item['slug'],
            'category' => (string) $item['category'],
            'title' => (string) $item['title'],
            'description' => (string) $item['description'],
            'year' => (string) $item['year_label'],
            'publishedAt' => (string) $item['published_at'],
            'photos' => is_array($photos) ? $photos : [],
            'body' => array_values(array_filter(array_map('trim', $paragraphs))),
            'externalUrl' => (string) $item['external_url'],
            'sort_order' => (int) $item['sort_order'],
            'status' => (string) $item['status'],
            'updated_at' => (string) ($item['updated_at'] ?? ''),
        ];
    }, $items);
}

function website_enabled(PDO $pdo): bool
{
    return $pdo->query("SELECT setting_value FROM site_settings WHERE setting_key = 'website_enabled'")->fetchColumn() !== '0';
}

function contact_rows(PDO $pdo): array
{
    $items = $pdo->query('SELECT * FROM contact_submissions ORDER BY created_at DESC, id DESC')->fetchAll();
    return array_map(static function (array $item): array {
        $item['id'] = (int) $item['id'];
        $details = json_decode((string) $item['details_json'], true);
        $item['details'] = is_array($details) ? $details : [];
        unset($item['details_json']);
        return $item;
    }, $items);
}

function dashboard(PDO $pdo): array
{
    return [
        'publishedAgents' => (int) $pdo->query("SELECT COUNT(*) FROM agents WHERE status = 'published'")->fetchColumn(),
        'draftAgents' => (int) $pdo->query("SELECT COUNT(*) FROM agents WHERE status = 'draft'")->fetchColumn(),
        'publishedProducts' => (int) $pdo->query("SELECT COUNT(*) FROM products WHERE status = 'published'")->fetchColumn(),
        'draftProducts' => (int) $pdo->query("SELECT COUNT(*) FROM products WHERE status = 'draft'")->fetchColumn(),
        'recognitionCount' => (int) $pdo->query("SELECT COUNT(*) FROM recognition WHERE status = 'published'")->fetchColumn(),
        'journeyCount' => (int) $pdo->query("SELECT COUNT(*) FROM journeys WHERE status = 'published'")->fetchColumn(),
        'editableSections' => count(array_filter($pdo->query('SELECT section_key, page_key FROM page_sections')->fetchAll(), 'contact_safe_section')),
        'newContacts' => (int) $pdo->query("SELECT COUNT(*) FROM contact_submissions WHERE status = 'new'")->fetchColumn(),
        'totalContacts' => (int) $pdo->query('SELECT COUNT(*) FROM contact_submissions')->fetchColumn(),
    ];
}

function admin_payload(PDO $pdo): array
{
    return [
        'ok' => true,
        'authenticated' => true,
        'username' => $_SESSION['admin_username'],
        'csrf' => csrf_token(),
        'dashboard' => dashboard($pdo),
        'agents' => rows($pdo, 'agents'),
        'products' => rows($pdo, 'products'),
        'recognition' => rows($pdo, 'recognition'),
        'journeys' => rows($pdo, 'journeys'),
        'sections' => rows($pdo, 'page_sections'),
        'contacts' => contact_rows($pdo),
        'websiteEnabled' => website_enabled($pdo),
    ];
}

function clean_status(mixed $value): string
{
    $status = (string) $value;
    return in_array($status, ['draft', 'published', 'hidden'], true) ? $status : 'draft';
}

function log_action(PDO $pdo, string $action, string $resource, ?int $id): void
{
    $stmt = $pdo->prepare('INSERT INTO activity_logs (admin_username, action, resource, resource_id) VALUES (?, ?, ?, ?)');
    $stmt->execute([$_SESSION['admin_username'], $action, $resource, $id]);
}

$pdo = database();
$action = (string) ($_GET['action'] ?? 'session');
if (str_starts_with($action, 'benefit_') || str_starts_with($action, 'resource_') || str_starts_with($action, 'workspace_') || str_starts_with($action, 'brief_')) {
    require_once __DIR__ . '/workspace.php';
    try {
        if (str_starts_with($action, 'benefit_')) {
            require_once __DIR__ . '/questions.php';
            benefit_questions($pdo, $action);
        }
        if (str_starts_with($action, 'resource_')) require __DIR__ . '/resources.php';
        workspace_dispatch($pdo, $action);
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        if ($error instanceof PDOException && $error->getCode() === '23000') {
            fail('Data sudah terdaftar. Periksa kembali isian Anda.', 409);
        }
        error_log('Workspace: ' . get_class($error) . ' at line ' . $error->getLine());
        fail('Permintaan belum dapat diproses. Coba kembali.', 500);
    }
}

if ($action === 'site_status') {
    respond(['ok' => true, 'enabled' => website_enabled($pdo)]);
}

if ($action === 'contact_submit') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Metode tidak diizinkan.', 405);
    if (!website_enabled($pdo)) fail('Situs sedang dalam pemeliharaan.', 503);
    $data = body();
    if (!empty($data['website'])) respond(['ok' => true, 'message' => 'Permintaan diterima.']);
    $name = trim((string) ($data['name'] ?? ''));
    $phone = trim((string) ($data['phone'] ?? ''));
    $email = trim((string) ($data['email'] ?? ''));
    $interest = trim((string) ($data['interest'] ?? ''));
    $message = trim((string) ($data['message'] ?? ''));
    if ($name === '' || $phone === '' || $interest === '' || $message === '' || empty($data['consent'])) {
        fail('Lengkapi nama, WhatsApp, ketertarikan, pesan, dan persetujuan penggunaan data.');
    }
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Alamat email tidak valid.');
    if (strlen($name) > 255 || strlen($phone) > 255 || strlen($email) > 255 || strlen($interest) > 255 || strlen($message) > 5000) fail('Isian terlalu panjang.');
    if (preg_match('/[\r\n]/', $name . $phone . $email . $interest)) fail('Isian tidak valid.');
    // Batasi laju pengiriman per IP (maks. 5 permintaan per 15 menit) agar formulir tidak disalahgunakan untuk spam.
    $contactIpKey = hash('sha256', 'contact-ip|' . (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
    if (login_is_blocked($pdo, $contactIpKey)) fail('Terlalu banyak permintaan. Coba lagi beberapa menit lagi.', 429);
    register_login_failure($pdo, $contactIpKey);
    // Hanya simpan kunci detail yang dikenal, berupa teks pendek, agar data tidak dapat dibengkakkan.
    $allowedDetailKeys = ['individualProduct', 'position', 'company', 'officePhone', 'extension', 'companyAddress', 'city', 'postalCode', 'employeeCount', 'age', 'social'];
    $details = [];
    if (is_array($data['details'] ?? null)) {
        foreach ($allowedDetailKeys as $detailKey) {
            $value = $data['details'][$detailKey] ?? null;
            if (is_string($value) || is_int($value)) $details[$detailKey] = mb_substr(trim((string) $value), 0, 500);
        }
    }
    $stmt = $pdo->prepare('INSERT INTO contact_submissions
        (name, phone, email, interest, details_json, message, status, admin_note, ip_hash)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$name, $phone, $email, $interest,
        json_encode($details, JSON_UNESCAPED_UNICODE), $message, 'new', '', substr($contactIpKey, 0, 32)]);
    respond(['ok' => true, 'message' => 'Permintaan Anda sudah terkirim.']);
}

if ($action === 'public') {
    if (!website_enabled($pdo)) fail('Situs sedang dalam pemeliharaan.', 503);
    $resource = (string) ($_GET['resource'] ?? '');
    respond(['ok' => true, 'items' => rows($pdo, $resource, true)]);
}

function recovery_emails(): array
{
    $raw = env_value('NEO_AGENCY_RECOVERY_EMAIL', '');
    $list = is_array($raw) ? $raw : preg_split('/[\s,;]+/', (string) $raw, -1, PREG_SPLIT_NO_EMPTY);
    $valid = [];
    foreach ($list as $email) {
        $email = trim((string) $email);
        if (filter_var($email, FILTER_VALIDATE_EMAIL) !== false) {
            $valid[] = $email;
        }
    }
    return array_values(array_unique($valid));
}

function reset_delivery_ready(): bool
{
    $recipients = recovery_emails();
    $username = (string) env_value('NEO_AGENCY_RECOVERY_USERNAME', env_value('NEO_AGENCY_ADMIN_USERNAME', ''));
    $smtpHost = (string) env_value('NEO_AGENCY_SMTP_HOST', '');
    $smtpUser = (string) env_value('NEO_AGENCY_SMTP_USERNAME', '');
    $smtpPass = (string) env_value('NEO_AGENCY_SMTP_PASSWORD', '');
    $from = (string) env_value('NEO_AGENCY_SMTP_FROM', '');
    return !empty($recipients) && $username !== '' && $smtpHost !== '' && $smtpUser !== '' && $smtpPass !== '' && filter_var($from, FILTER_VALIDATE_EMAIL) !== false && is_file(__DIR__ . '/vendor/autoload.php');
}

function send_reset_email($recipients, string $link): bool
{
    require_once __DIR__ . '/vendor/autoload.php';
    if (!is_array($recipients)) {
        $recipients = [$recipients];
    }
    try {
        $mailer = new \PHPMailer\PHPMailer\PHPMailer(true);
        $mailer->isSMTP();
        $mailer->Host = (string) env_value('NEO_AGENCY_SMTP_HOST', '');
        $mailer->SMTPAuth = true;
        $mailer->Username = (string) env_value('NEO_AGENCY_SMTP_USERNAME', '');
        $mailer->Password = (string) env_value('NEO_AGENCY_SMTP_PASSWORD', '');
        $mailer->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mailer->Port = (int) env_value('NEO_AGENCY_SMTP_PORT', '587');
        if ($mailer->Port === 465) $mailer->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
        $mailer->Timeout = 8;
        $mailer->CharSet = 'UTF-8';
        $mailer->setFrom((string) env_value('NEO_AGENCY_SMTP_FROM', ''), 'Neo Agency');
        foreach ($recipients as $recipient) {
            $mailer->addAddress($recipient);
        }
        $mailer->Subject = 'Pemulihan password admin Neo Agency';
        $mailer->Body = "Halo Tim Neo Agency,\n\nAnda menerima email ini karena ada permintaan reset password admin untuk website Neo Agency.\n\nBuka tautan berikut dalam 30 menit untuk membuat password baru:\n" . $link . "\n\nTautan ini hanya dapat digunakan satu kali. Jika Anda tidak merasa meminta reset password, silakan abaikan email ini.\n\nSalam,\nNeo Agency";
        $mailer->send();
        return true;
    } catch (\Throwable $error) {
        error_log('Neo Agency: pengiriman email pemulihan gagal: ' . $error->getMessage());
        return false;
    }
}

function reset_base_url(): string
{
    $testLocal = PHP_SAPI === 'cli-server' && env_value('NEO_AGENCY_TURNSTILE_TEST') === '1'
        && in_array((string) ($_SERVER['REMOTE_ADDR'] ?? ''), ['127.0.0.1', '::1'], true)
        && in_array(strtolower(explode(':', (string) ($_SERVER['HTTP_HOST'] ?? ''))[0]), ['127.0.0.1', 'localhost'], true);
    if ($testLocal) {
        $base = (string) env_value('NEO_AGENCY_LOCAL_APP_URL', 'http://127.0.0.1:5194');
        return preg_match('~^http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}$~', $base) ? $base : 'http://127.0.0.1:5194';
    }
    return rtrim((string) env_value('NEO_AGENCY_APP_URL', ''), '/');
}

if ($action === 'forgot_password') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Metode tidak diizinkan.', 405);
    if (!reset_delivery_ready()) fail('Layanan pemulihan belum tersedia. Hubungi pengelola website.', 503);
    $data = body();
    $identifier = trim((string) ($data['identifier'] ?? ''));
    if (strlen($identifier) > 255) fail('Permintaan tidak dapat diproses.', 400);
    $ipKey = hash('sha256', 'reset-ip|' . (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
    $accountKey = hash('sha256', 'reset-account|' . strtolower($identifier));
    if (login_is_blocked($pdo, $ipKey) || login_is_blocked($pdo, $accountKey)) fail('Terlalu banyak permintaan. Coba lagi beberapa menit lagi.', 429);
    register_login_failure($pdo, $ipKey);
    register_login_failure($pdo, $accountKey);
    [$site, $secret, $testing] = turnstile_settings();
    if ($site === '' || $secret === '' || !verify_turnstile((string) ($data['turnstileToken'] ?? ''), $secret, $testing)) fail('Verifikasi keamanan gagal atau kedaluwarsa. Silakan coba lagi.', 403);
    $start = microtime(true);
    $recipients = recovery_emails();
    $username = (string) env_value('NEO_AGENCY_RECOVERY_USERNAME', env_value('NEO_AGENCY_ADMIN_USERNAME', ''));
    $stmt = $pdo->prepare('SELECT id, username FROM admins WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $admin = $stmt->fetch();
    $identifierMatched = false;
    if (strcasecmp($identifier, $username) === 0) {
        $identifierMatched = true;
    } else {
        foreach ($recipients as $email) {
            if (strcasecmp($identifier, $email) === 0) {
                $identifierMatched = true;
                break;
            }
        }
    }
    if ($admin && $identifierMatched) {
        $token = bin2hex(random_bytes(32));
        $hash = hash('sha256', $token);
        $pdo->prepare('DELETE FROM password_resets WHERE admin_id = ? OR expires_at < ?')->execute([(int) $admin['id'], time()]);
        $pdo->prepare('INSERT INTO password_resets (token_hash, admin_id, expires_at) VALUES (?, ?, ?)')->execute([$hash, (int) $admin['id'], time() + 1800]);
        if (!send_reset_email($recipients, reset_base_url() . '/admin#reset=' . $token)) {
            $pdo->prepare('DELETE FROM password_resets WHERE token_hash = ?')->execute([$hash]);
        }
    }
    $remaining = 1500000 - (int) ((microtime(true) - $start) * 1000000);
    if ($remaining > 0) usleep($remaining);
    respond(['ok' => true, 'message' => 'Jika akun terdaftar, petunjuk pemulihan akan dikirim ke email yang terhubung.']);
}

if ($action === 'reset_password') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Metode tidak diizinkan.', 405);
    $data = body();
    $token = (string) ($data['token'] ?? '');
    $password = (string) ($data['password'] ?? '');
    $ipKey = hash('sha256', 'reset-submit|' . (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
    if (login_is_blocked($pdo, $ipKey)) fail('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.', 429);
    if (!preg_match('/\A[a-f0-9]{64}\z/', $token) || strlen($password) < 12 || strlen($password) > 72) fail('Tautan atau password tidak valid. Password harus 12–72 byte.', 400);
    $pdo->beginTransaction();
    try {
        $hash = hash('sha256', $token);
        $stmt = $pdo->prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ? AND used_at = 0 AND expires_at > ?');
        $now = time();
        $stmt->execute([$now, $hash, $now]);
        if ($stmt->rowCount() !== 1) { $pdo->rollBack(); register_login_failure($pdo, $ipKey); fail('Tautan tidak valid, sudah dipakai, atau kedaluwarsa.', 400); }
        $stmt = $pdo->prepare('SELECT admin_id FROM password_resets WHERE token_hash = ?');
        $stmt->execute([$hash]);
        $adminId = (int) $stmt->fetchColumn();
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        if (!is_string($passwordHash)) throw new RuntimeException('Password hash failed');
        $stmt = $pdo->prepare('UPDATE admins SET password_hash = ? WHERE id = ?');
        $stmt->execute([$passwordHash, $adminId]);
        if ($stmt->rowCount() !== 1) throw new RuntimeException('Admin not found');
        $pdo->prepare('DELETE FROM password_resets WHERE admin_id = ?')->execute([$adminId]);
        $pdo->commit();
    } catch (\Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        fail('Password belum dapat diperbarui. Silakan coba lagi.', 500);
    }
    clear_login_failures($pdo, $ipKey);
    respond(['ok' => true, 'message' => 'Password berhasil diperbarui. Silakan masuk kembali.']);
}

if ($action === 'turnstile_config') {
    [$site, $secret, $testing] = turnstile_settings();
    if ($site === '' || $secret === '') fail('Verifikasi keamanan belum dikonfigurasi. Hubungi pengelola website.', 503);
    respond(['ok' => true, 'siteKey' => $site, 'testMode' => $testing]);
}

if ($action === 'login') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        fail('Metode tidak diizinkan.', 405);
    }
    $data = body();
    $username = trim((string) ($data['username'] ?? ''));
    $password = (string) ($data['password'] ?? '');
    $identifier = login_identifier($username);
    if (login_is_blocked($pdo, $identifier)) {
        usleep(500000);
        fail('Login belum dapat diproses. Tunggu beberapa menit lalu coba lagi.', 429);
    }
    [$site, $secret, $testing] = turnstile_settings();
    if ($site === '' || $secret === '') fail('Verifikasi keamanan belum dikonfigurasi. Hubungi pengelola website.', 503);
    if (!verify_turnstile((string) ($data['turnstileToken'] ?? ''), $secret, $testing)) fail('Verifikasi keamanan gagal atau kedaluwarsa. Silakan coba lagi.', 403);
    $stmt = $pdo->prepare('SELECT * FROM admins WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $admin = $stmt->fetch();
    if (!$admin || !password_verify($password, $admin['password_hash'])) {
        register_login_failure($pdo, $identifier);
        usleep(350000);
        fail('Username atau password tidak sesuai.', 401);
    }
    clear_login_failures($pdo, $identifier);
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int) $admin['id'];
    $_SESSION['admin_username'] = (string) $admin['username'];
    $_SESSION['password_version'] = hash('sha256', (string) $admin['password_hash']);
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
    $_SESSION['login_at'] = time();
    $_SESSION['last_activity'] = time();
    respond(admin_payload($pdo));
}

if ($action === 'logout') {
    require_auth(true);
    destroy_admin_session();
    respond(['ok' => true]);
}

if ($action === 'session') {
    if (!authenticated()) {
        respond(['ok' => true, 'authenticated' => false]);
    }
    respond(admin_payload($pdo));
}

if ($action === 'site_toggle') {
    require_auth(true);
    $enabled = !empty(body()['enabled']);
    $stmt = $pdo->prepare("UPDATE site_settings SET setting_value = ? WHERE setting_key = 'website_enabled'");
    $stmt->execute([$enabled ? '1' : '0']);
    log_action($pdo, $enabled ? 'enable' : 'maintenance', 'site_settings', null);
    respond(admin_payload($pdo));
}

if ($action === 'contact_update') {
    require_auth(true);
    $data = body();
    $id = (int) ($data['id'] ?? 0);
    $status = (string) ($data['status'] ?? 'new');
    $note = trim((string) ($data['admin_note'] ?? ''));
    if ($id <= 0 || !in_array($status, ['new', 'in_progress', 'done'], true) || strlen($note) > 5000) fail('Data pesan tidak valid.');
    $stmt = $pdo->prepare('UPDATE contact_submissions SET status = ?, admin_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    $stmt->execute([$status, $note, $id]);
    log_action($pdo, 'update', 'contact_submissions', $id);
    respond(admin_payload($pdo));
}

if ($action === 'contact_delete') {
    require_auth(true);
    $id = (int) (body()['id'] ?? 0);
    if ($id <= 0) fail('Pesan tidak ditemukan.');
    $stmt = $pdo->prepare('DELETE FROM contact_submissions WHERE id = ?');
    $stmt->execute([$id]);
    log_action($pdo, 'delete', 'contact_submissions', $id);
    respond(admin_payload($pdo));
}

if ($action === 'save') {
    require_auth(true);
    $data = body();
    $resource = (string) ($data['resource'] ?? '');
    $record = is_array($data['record'] ?? null) ? $data['record'] : [];
    $id = isset($record['id']) ? (int) $record['id'] : 0;
    $isCreating = $id <= 0;

    if ($resource === 'agents') {
        $name = trim((string) ($record['name'] ?? ''));
        $summary = trim((string) ($record['summary'] ?? ''));
        $photoUrl = trim((string) ($record['photo_url'] ?? ''));
        $status = clean_status($record['status'] ?? 'draft');
        if ($name === '' || $summary === '') {
            fail('Nama dan pengenalan singkat wajib diisi.');
        }
        if ($status === 'published' && $photoUrl === '') {
            fail('Foto agen wajib diunggah sebelum profil ditayangkan.');
        }
        $role = trim((string) ($record['role'] ?? ''));
        $contact = trim((string) ($record['contact'] ?? ''));
        $requestedOrder = max(1, (int) ($record['sort_order'] ?? 1));
        $agentCount = (int) $pdo->query('SELECT COUNT(*) FROM agents')->fetchColumn();

        try {
            $pdo->beginTransaction();
            if ($id > 0) {
                $currentStmt = $pdo->prepare('SELECT sort_order FROM agents WHERE id = ? LIMIT 1');
                $currentStmt->execute([$id]);
                $currentOrderValue = $currentStmt->fetchColumn();
                if ($currentOrderValue === false) {
                    $pdo->rollBack();
                    fail('Profil agen tidak ditemukan.', 404);
                }
                $currentOrder = max(1, (int) $currentOrderValue);
                $targetOrder = min($requestedOrder, max(1, $agentCount));

                if ($targetOrder !== $currentOrder) {
                    $occupiedStmt = $pdo->prepare('SELECT id FROM agents WHERE sort_order = ? AND id <> ? ORDER BY id ASC LIMIT 1');
                    $occupiedStmt->execute([$targetOrder, $id]);
                    $occupiedId = $occupiedStmt->fetchColumn();
                    if ($occupiedId !== false) {
                        $swapStmt = $pdo->prepare('UPDATE agents SET sort_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
                        $swapStmt->execute([$currentOrder, (int) $occupiedId]);
                    }
                }

                $stmt = $pdo->prepare('UPDATE agents SET name=?, role=?, summary=?, photo_url=?, contact=?, sort_order=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?');
                $stmt->execute([$name, $role, $summary, $photoUrl, $contact, $targetOrder, $status, $id]);
            } else {
                $targetOrder = min($requestedOrder, $agentCount + 1);
                $shiftStmt = $pdo->prepare('UPDATE agents SET sort_order = sort_order + 1, updated_at = CURRENT_TIMESTAMP WHERE sort_order >= ?');
                $shiftStmt->execute([$targetOrder]);
                $stmt = $pdo->prepare('INSERT INTO agents (name, role, summary, photo_url, contact, sort_order, status) VALUES (?, ?, ?, ?, ?, ?, ?)');
                $stmt->execute([$name, $role, $summary, $photoUrl, $contact, $targetOrder, $status]);
                $id = (int) $pdo->lastInsertId();
            }
            $pdo->commit();
        } catch (Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            fail('Urutan agen gagal diperbarui. Silakan coba kembali.', 500);
        }
    } elseif ($resource === 'products') {
        if ($id > 0) {
            $existing = $pdo->prepare('SELECT COUNT(*) FROM products WHERE id = ?');
            $existing->execute([$id]);
            if ((int) $existing->fetchColumn() === 0) {
                fail('Produk tidak ditemukan.', 404);
            }
        }
        $audience = trim((string) ($record['audience'] ?? ''));
        $category = trim((string) ($record['category'] ?? ''));
        $name = trim((string) ($record['name'] ?? ''));
        $slug = trim((string) ($record['slug'] ?? ''));
        $summary = trim((string) ($record['summary'] ?? ''));
        $imageUrl = trim((string) ($record['image_url'] ?? ''));
        $officialUrl = trim((string) ($record['official_url'] ?? ''));
        $pdfUrl = trim((string) ($record['pdf_url'] ?? ''));
        $minimumParticipants = trim((string) ($record['minimum_participants'] ?? ''));
        $benefitsText = trim((string) ($record['benefits_text'] ?? ''));
        if (!in_array($audience, ['individual', 'group'], true)) {
            fail('Jenis produk harus Individual atau Kumpulan.');
        }
        if ($category === '' || $name === '' || $summary === '') {
            fail('Kategori, nama produk, dan ringkasan wajib diisi.');
        }
        if (!safe_url($officialUrl, false)) {
            fail('Tautan resmi produk tidak valid.');
        }
        if ($pdfUrl !== '' && !safe_url($pdfUrl)) {
            fail('Alamat PDF produk tidak valid.');
        }
        if ($slug === '') {
            $slug = strtolower((string) preg_replace('/[^a-zA-Z0-9]+/', '-', $name));
            $slug = trim($slug, '-');
        }
        $values = [$audience, $category, $name, $slug, $summary, $imageUrl, $officialUrl, $pdfUrl, $minimumParticipants, $benefitsText, max(1, (int) ($record['sort_order'] ?? 1)), clean_status($record['status'] ?? 'draft')];
        try {
            if ($id > 0) {
                $stmt = $pdo->prepare('UPDATE products SET audience=?, category=?, name=?, slug=?, summary=?, image_url=?, official_url=?, pdf_url=?, minimum_participants=?, benefits_text=?, sort_order=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?');
                $stmt->execute([...$values, $id]);
            } else {
                $stmt = $pdo->prepare('INSERT INTO products (audience, category, name, slug, summary, image_url, official_url, pdf_url, minimum_participants, benefits_text, sort_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
                $stmt->execute($values);
                $id = (int) $pdo->lastInsertId();
            }
        } catch (PDOException $error) {
            fail('Slug produk sudah digunakan. Gunakan slug yang berbeda.');
        }
    } elseif ($resource === 'recognition') {
        if ($id > 0) {
            $existing = $pdo->prepare('SELECT COUNT(*) FROM recognition WHERE id = ?');
            $existing->execute([$id]);
            if ((int) $existing->fetchColumn() === 0) {
                fail('Penghargaan tidak ditemukan.', 404);
            }
        }
        $year = trim((string) ($record['year'] ?? ''));
        $title = trim((string) ($record['title'] ?? ''));
        if (!preg_match('/^[0-9]{4}$/', $year) || $title === '') {
            fail('Tahun harus empat angka dan judul penghargaan wajib diisi.');
        }
        $label = trim((string) ($record['label'] ?? 'Penghargaan'));
        $caption = trim((string) ($record['caption'] ?? ''));
        $imageUrl = trim((string) ($record['image_url'] ?? ''));
        $directUrl = trim((string) ($record['direct_url'] ?? ''));
        if ($imageUrl !== '' && !safe_url($imageUrl)) {
            fail('Alamat gambar penghargaan tidak valid.');
        }
        if ($directUrl !== '' && !safe_url($directUrl)) {
            fail('Direct link penghargaan tidak valid.');
        }
        $values = [$year, $title, $label, $caption, $imageUrl, $directUrl, max(1, (int) ($record['sort_order'] ?? 1)), clean_status($record['status'] ?? 'published')];
        if ($id > 0) {
            $stmt = $pdo->prepare('UPDATE recognition SET year=?, title=?, label=?, caption=?, image_url=?, direct_url=?, sort_order=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?');
            $stmt->execute([...$values, $id]);
        } else {
            $stmt = $pdo->prepare('INSERT INTO recognition (year, title, label, caption, image_url, direct_url, sort_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute($values);
            $id = (int) $pdo->lastInsertId();
        }
    } elseif ($resource === 'journeys') {
        if ($id > 0) {
            $existing = $pdo->prepare('SELECT COUNT(*) FROM journeys WHERE id = ?');
            $existing->execute([$id]);
            if ((int) $existing->fetchColumn() === 0) {
                fail('Koleksi perjalanan tidak ditemukan.', 404);
            }
        }
        $title = trim((string) ($record['title'] ?? ''));
        $slug = strtolower(trim((string) ($record['slug'] ?? '')));
        if ($slug === '') {
            $slug = trim((string) preg_replace('/[^a-zA-Z0-9]+/', '-', $title), '-');
        }
        $slug = trim((string) preg_replace('/[^a-z0-9-]+/', '-', $slug), '-');
        $category = trim((string) ($record['category'] ?? ''));
        $description = trim((string) ($record['description'] ?? ''));
        $yearLabel = trim((string) ($record['year'] ?? ''));
        $publishedAt = trim((string) ($record['publishedAt'] ?? ''));
        $externalUrl = trim((string) ($record['externalUrl'] ?? ''));
        $status = clean_status($record['status'] ?? 'draft');
        if ($title === '' || $slug === '' || $category === '' || $description === '' || $yearLabel === '') {
            fail('Judul, slug, kategori, tahun, dan ringkasan koleksi wajib diisi.');
        }
        $date = DateTime::createFromFormat('Y-m-d', $publishedAt);
        if (!$date || $date->format('Y-m-d') !== $publishedAt) {
            fail('Tanggal publikasi tidak valid.');
        }
        if ($externalUrl !== '' && !safe_url($externalUrl)) {
            fail('Tautan eksternal koleksi tidak valid.');
        }
        $bodyItems = is_array($record['body'] ?? null) ? $record['body'] : [];
        $paragraphs = [];
        foreach ($bodyItems as $paragraph) {
            $clean = trim((string) $paragraph);
            if ($clean !== '') {
                $paragraphs[] = $clean;
            }
        }
        if ($paragraphs === []) {
            fail('Isi halaman detail minimal memiliki satu paragraf.');
        }
        $photoItems = is_array($record['photos'] ?? null) ? array_slice($record['photos'], 0, 20) : [];
        $photos = [];
        foreach ($photoItems as $photo) {
            if (!is_array($photo)) {
                continue;
            }
            $src = trim((string) ($photo['src'] ?? ''));
            $alt = trim((string) ($photo['alt'] ?? ''));
            if ($src === '') {
                continue;
            }
            if (!safe_url($src)) {
                fail('Salah satu alamat gambar koleksi tidak valid.');
            }
            $photos[] = ['src' => $src, 'alt' => $alt !== '' ? $alt : $title];
        }
        if ($status === 'published' && $photos === []) {
            fail('Minimal satu foto wajib tersedia sebelum koleksi ditayangkan.');
        }
        $values = [
            $slug, $category, $title, $description, $yearLabel, $publishedAt,
            implode("\n\n", $paragraphs),
            json_encode($photos, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            $externalUrl, max(1, (int) ($record['sort_order'] ?? 1)), $status,
        ];
        try {
            if ($id > 0) {
                $stmt = $pdo->prepare('UPDATE journeys SET slug=?, category=?, title=?, description=?, year_label=?, published_at=?, body_text=?, photos_json=?, external_url=?, sort_order=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?');
                $stmt->execute([...$values, $id]);
            } else {
                $stmt = $pdo->prepare('INSERT INTO journeys (slug, category, title, description, year_label, published_at, body_text, photos_json, external_url, sort_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
                $stmt->execute($values);
                $id = (int) $pdo->lastInsertId();
            }
        } catch (PDOException $error) {
            fail('Slug koleksi sudah digunakan. Gunakan slug yang berbeda.');
        }
    } elseif ($resource === 'page_sections') {
        if ($id <= 0) {
            fail('Bagian halaman tidak valid.');
        }
        $existing = $pdo->prepare('SELECT section_key, page_key FROM page_sections WHERE id = ?');
        $existing->execute([$id]);
        if (!($section = $existing->fetch()) || !contact_safe_section($section)) {
            fail('Bagian halaman tidak ditemukan.', 404);
        }
        $title = trim((string) ($record['title'] ?? ''));
        $content = trim((string) ($record['body'] ?? ''));
        $eyebrow = trim((string) ($record['eyebrow'] ?? ''));
        $imageUrl = trim((string) ($record['image_url'] ?? ''));
        $mobileImageUrl = trim((string) ($record['mobile_image_url'] ?? ''));
        $imageAlt = trim((string) ($record['image_alt'] ?? ''));
        $imagePosition = trim((string) ($record['image_position'] ?? 'center center'));
        $overlayStrength = max(0, min(85, (int) ($record['overlay_strength'] ?? 58)));
        $buttonLabel = trim((string) ($record['button_label'] ?? ''));
        $buttonUrl = trim((string) ($record['button_url'] ?? ''));
        if ($imageUrl !== '' && !safe_url($imageUrl)) {
            fail('Alamat gambar tidak valid.');
        }
        if ($mobileImageUrl !== '' && !safe_url($mobileImageUrl)) {
            fail('Alamat gambar mobile tidak valid.');
        }
        $allowedPositions = ['left center', 'center center', 'right center', 'center top', 'center bottom'];
        if (!in_array($imagePosition, $allowedPositions, true)) {
            $imagePosition = 'center center';
        }
        if ($buttonUrl !== '' && !safe_url($buttonUrl, true, ['http', 'https', 'mailto', 'tel'])) {
            fail('Alamat tombol tidak valid.');
        }
        $stmt = $pdo->prepare('UPDATE page_sections SET eyebrow=?, title=?, body=?, image_url=?, mobile_image_url=?, image_alt=?, image_position=?, overlay_strength=?, button_label=?, button_url=?, sort_order=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?');
        $stmt->execute([$eyebrow, $title, $content, $imageUrl, $mobileImageUrl, $imageAlt, $imagePosition, $overlayStrength, $buttonLabel, $buttonUrl, max(0, (int) ($record['sort_order'] ?? 0)), clean_status($record['status'] ?? 'published'), $id]);
    } else {
        fail('Resource tidak dikenali.', 404);
    }
    log_action($pdo, $isCreating ? 'create' : 'save', $resource, $id ?: null);
    respond(admin_payload($pdo));
}

if ($action === 'delete') {
    require_auth(true);
    $data = body();
    $resource = (string) ($data['resource'] ?? '');
    $id = (int) ($data['id'] ?? 0);
    if (!in_array($resource, ['agents', 'products', 'recognition', 'journeys'], true) || $id <= 0) {
        fail('Permintaan penghapusan tidak valid.');
    }
    $existsStmt = $pdo->prepare("SELECT COUNT(*) FROM {$resource} WHERE id = ?");
    $existsStmt->execute([$id]);
    if ((int) $existsStmt->fetchColumn() === 0) {
        fail('Data yang akan dihapus tidak ditemukan.', 404);
    }
    if ($resource === 'agents') {
        $orderStmt = $pdo->prepare('SELECT sort_order FROM agents WHERE id = ? LIMIT 1');
        $orderStmt->execute([$id]);
        $deletedOrder = $orderStmt->fetchColumn();
        $pdo->beginTransaction();
        $stmt = $pdo->prepare('DELETE FROM agents WHERE id = ?');
        $stmt->execute([$id]);
        if ($deletedOrder !== false) {
            $compactStmt = $pdo->prepare('UPDATE agents SET sort_order = sort_order - 1, updated_at = CURRENT_TIMESTAMP WHERE sort_order > ?');
            $compactStmt->execute([(int) $deletedOrder]);
        }
        $pdo->commit();
    } elseif ($resource === 'recognition') {
        $orderStmt = $pdo->prepare('SELECT sort_order FROM recognition WHERE id = ?');
        $orderStmt->execute([$id]);
        $deletedOrder = (int) $orderStmt->fetchColumn();
        $stmt = $pdo->prepare('DELETE FROM recognition WHERE id = ?');
        $stmt->execute([$id]);
        $compactStmt = $pdo->prepare('UPDATE recognition SET sort_order = sort_order - 1, updated_at = CURRENT_TIMESTAMP WHERE sort_order > ?');
        $compactStmt->execute([$deletedOrder]);
    } elseif ($resource === 'journeys') {
        $orderStmt = $pdo->prepare('SELECT sort_order FROM journeys WHERE id = ?');
        $orderStmt->execute([$id]);
        $deletedOrder = (int) $orderStmt->fetchColumn();
        $stmt = $pdo->prepare('DELETE FROM journeys WHERE id = ?');
        $stmt->execute([$id]);
        $compactStmt = $pdo->prepare('UPDATE journeys SET sort_order = sort_order - 1, updated_at = CURRENT_TIMESTAMP WHERE sort_order > ?');
        $compactStmt->execute([$deletedOrder]);
    } else {
        $orderStmt = $pdo->prepare('SELECT audience, sort_order FROM products WHERE id = ?');
        $orderStmt->execute([$id]);
        $deletedProduct = $orderStmt->fetch();
        $stmt = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $stmt->execute([$id]);
        $compactStmt = $pdo->prepare('UPDATE products SET sort_order = sort_order - 1, updated_at = CURRENT_TIMESTAMP WHERE audience = ? AND sort_order > ?');
        $compactStmt->execute([$deletedProduct['audience'], (int) $deletedProduct['sort_order']]);
    }
    log_action($pdo, 'delete', $resource, $id);
    respond(admin_payload($pdo));
}

if ($action === 'upload') {
    require_auth(true);
    if (!isset($_FILES['image']) || !is_uploaded_file($_FILES['image']['tmp_name'])) {
        fail('Pilih gambar yang akan diunggah.');
    }
    $file = $_FILES['image'];
    if ((int) $file['size'] > 5 * 1024 * 1024) {
        fail('Ukuran gambar maksimal 5 MB.');
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($extensions[$mime])) {
        fail('Format gambar harus JPG, PNG, atau WebP.');
    }
    $dimensions = getimagesize($file['tmp_name']);
    if (!$dimensions || (int) $dimensions[0] < 900 || (int) $dimensions[1] < 600) {
        fail('Resolusi gambar terlalu kecil. Gunakan minimal 900 × 600 piksel agar hasil tetap tajam.');
    }
    $uploadDir = defined('NEO_UPLOAD_DIRECTORY') ? NEO_UPLOAD_DIRECTORY : __DIR__ . '/uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0775, true);
    }
    $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
    if (!move_uploaded_file($file['tmp_name'], $uploadDir . '/' . $filename)) {
        fail('Gambar gagal disimpan.', 500);
    }
    log_action($pdo, 'upload', 'media', null);
    respond(['ok' => true, 'url' => '/api/uploads/' . $filename, 'width' => (int) $dimensions[0], 'height' => (int) $dimensions[1]]);
}

fail('Endpoint tidak ditemukan.', 404);
