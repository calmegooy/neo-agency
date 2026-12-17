<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
$base = dirname(__DIR__, 2) . '/neo-private/api';
$host = strtolower(explode(':', (string) ($_SERVER['HTTP_HOST'] ?? ''))[0]);
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
try {
    if (PHP_VERSION_ID < 80200 || $host !== 'neoagency.skom.id' || !$https) throw new RuntimeException('host');
    foreach (['pdo_mysql','mbstring','curl','fileinfo','openssl','gd'] as $extension) {
        if (!extension_loaded($extension)) throw new RuntimeException('extension: '.$extension);
    }
    if (!is_file($base.'/config.local.php')) throw new RuntimeException('configuration');
    $settings = require $base.'/config.local.php';
    foreach (['DB_DSN','DB_USER','DB_PASSWORD','TURNSTILE_SITE_KEY','TURNSTILE_SECRET_KEY'] as $name) {
        if (empty($settings['NEO_AGENCY_'.$name])) throw new RuntimeException('missing: '.$name);
    }
    if (!str_starts_with($settings['NEO_AGENCY_DB_DSN'],'mysql:') || $settings['NEO_AGENCY_APP_URL'] !== 'https://neoagency.skom.id') throw new RuntimeException('settings');
    $initial = $settings['NEO_AGENCY_ADMIN_PASSWORD'] ?? '';
    if ($initial !== '' && strlen($initial) < 16) throw new RuntimeException('admin setup');
    define('NEO_UPLOAD_DIRECTORY', __DIR__.'/uploads');
    require $base.'/index.php';
} catch (Throwable $error) {
    error_log('Neo Agency: '.get_class($error).' '.($error::class === RuntimeException::class ? $error->getMessage() : $error->getCode()));
    http_response_code(503);
    echo json_encode(['ok'=>false,'message'=>'Layanan belum tersedia. Periksa konfigurasi hosting.']);
}
