<?php
declare(strict_types=1);

function benefit_questions(PDO $db, string $action): never
{
    workspace_schema($db);
    $user = ws_user($db);
    if (!$user) fail('Silakan masuk kembali.', 401);
    $admin = $user['role'] === 'admin';
    if (!$admin && ($user['role'] !== 'employee' || !$user['organization_id'])) fail('Akses ditolak.', 403);
    if (!$admin && !website_enabled($db)) fail('Situs sedang dalam pemeliharaan.', 503);
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $pk = $mysql ? 'INTEGER AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $engine = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
    $db->exec("CREATE TABLE IF NOT EXISTS benefit_questions (
        id $pk, member_id INTEGER NOT NULL, organization_id INTEGER NOT NULL,
        topic VARCHAR(100) NOT NULL DEFAULT '', subject VARCHAR(160) NOT NULL DEFAULT '',
        question TEXT NOT NULL, answer TEXT NULL, created_at DATETIME NOT NULL, answered_at DATETIME NULL,
        FOREIGN KEY(member_id) REFERENCES members(id), FOREIGN KEY(organization_id) REFERENCES organizations(id))$engine");
    workspace_ensure_columns($db, 'benefit_questions', [
        'topic' => "VARCHAR(100) NOT NULL DEFAULT ''",
        'subject' => "VARCHAR(160) NOT NULL DEFAULT ''",
    ], $mysql);
    if ($action === 'benefit_questions') {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') fail('Gunakan GET.', 405);
        $sql = 'SELECT q.id,q.topic,q.subject,q.question,q.answer,q.created_at,q.answered_at,o.name AS organization
                FROM benefit_questions q JOIN organizations o ON q.organization_id=o.id';
        $items = ws_query($db, $sql . ($admin ? '' : ' WHERE q.member_id=? AND q.organization_id=?') .
            ' ORDER BY CASE WHEN q.answer IS NULL THEN 0 ELSE 1 END, q.id DESC',
            $admin ? [] : [$user['id'], $user['organization_id']])->fetchAll();
        respond(['ok'=>true, 'items'=>$items]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Gunakan POST.', 405);
    if (!hash_equals(csrf_token(), $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) fail('Muat ulang halaman.', 419);
    $input = body();
    $now = gmdate('Y-m-d H:i:s');
    if (!$admin && $action === 'benefit_ask') {
        $topic = ws_text($input, 'topic', 100);
        $subject = ws_text($input, 'subject', 160);
        $question = ws_text($input, 'question', 800, true);
        ws_query($db, 'INSERT INTO benefit_questions(member_id,organization_id,topic,subject,question,created_at) VALUES(?,?,?,?,?,?)',
            [$user['id'], $user['organization_id'], $topic, $subject, $question, $now]);
    } elseif ($admin && $action === 'benefit_answer') {
        $id = ws_id($input, 'id');
        $answer = ws_text($input, 'answer', 2000, true);
        $result = ws_query($db, 'UPDATE benefit_questions SET answer=?,answered_at=? WHERE id=? AND answer IS NULL', [$answer,$now,$id]);
        if (!$result->rowCount()) fail('Pertanyaan sudah dijawab atau tidak ditemukan. Muat ulang daftar.', 409);
        log_action($db, $action, 'benefit_questions', $id);
    } else fail('Akses ditolak.', 403);
    respond(['ok'=>true]);
}
