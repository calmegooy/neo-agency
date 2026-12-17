<?php
// Salin sebagai neo-private/api/config.local.php di luar public_html.
return [
    'NEO_AGENCY_APP_URL' => 'https://neoagency.skom.id',
    'NEO_AGENCY_DB_DSN' => 'mysql:host=localhost;dbname=;charset=utf8mb4', // Isi nama lengkap setelah dbname=
    'NEO_AGENCY_DB_USER' => '',
    'NEO_AGENCY_DB_PASSWORD' => '',
    'NEO_AGENCY_ADMIN_USERNAME' => 'neoagency',
    'NEO_AGENCY_ADMIN_PASSWORD' => '', // Minimal 16 karakter unik. Kosongkan lagi setelah masuk pertama.
    'NEO_AGENCY_TURNSTILE_SITE_KEY' => '',
    'NEO_AGENCY_TURNSTILE_SECRET_KEY' => '',
    'NEO_AGENCY_RECOVERY_EMAIL' => '',
    'NEO_AGENCY_SMTP_HOST' => '',
    'NEO_AGENCY_SMTP_PORT' => '587',
    'NEO_AGENCY_SMTP_USERNAME' => '',
    'NEO_AGENCY_SMTP_PASSWORD' => '',
    'NEO_AGENCY_SMTP_FROM' => '',
];
