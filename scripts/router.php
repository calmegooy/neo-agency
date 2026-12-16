<?php
declare(strict_types=1);
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path === '/api/index.php') {
    require dirname(__DIR__) . '/api/index.php';
    return;
}
if (preg_match('~^/api/uploads/[a-f0-9]+\.(jpg|jpeg|png|webp)$~iD', (string) $path)) return false;
http_response_code(404);
