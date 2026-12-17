<?php
declare(strict_types=1);

require_once __DIR__.'/workspace.php';

function resource_schema(PDO $db): void
{
    workspace_schema($db);
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $pk = $mysql ? 'INTEGER AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $engine = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
    $db->exec("CREATE TABLE IF NOT EXISTS portal_resources (
        id $pk, kind VARCHAR(12) NOT NULL, category VARCHAR(120) NOT NULL, title VARCHAR(300) NOT NULL,
        summary TEXT NOT NULL, highlights TEXT NOT NULL, audience VARCHAR(12) NOT NULL, status VARCHAR(12) NOT NULL)$engine");
    $db->exec("CREATE TABLE IF NOT EXISTS program_organizations (
        resource_id INTEGER NOT NULL, organization_id INTEGER NOT NULL, PRIMARY KEY(resource_id,organization_id),
        FOREIGN KEY(resource_id) REFERENCES portal_resources(id), FOREIGN KEY(organization_id) REFERENCES organizations(id))$engine");
}

function resource_save(PDO $db, array $input): never
{
    $id = array_key_exists('id', $input) ? ws_id($input, 'id') : null;
    $kind = $input['kind'] ?? '';
    $status = $input['status'] ?? '';
    if (!in_array($kind,['program','faq'],true) || !in_array($status, ['draft','published','archived'], true)) fail('Jenis atau status tidak valid.');
    $audience = $kind === 'program' ? ($input['audience'] ?? '') : 'both';
    $orgs = $kind === 'program' ? ($input['organization_ids'] ?? []) : [];
    if (!in_array($audience, ['hr','both'], true)) fail('Pilih audiens program.');
    if (!is_array($orgs) || !array_is_list($orgs) || ($kind === 'program' && !$orgs && $status === 'published')) fail('Pilih organisasi sebelum menerbitkan program.');
    $targets = [];
    foreach ($orgs as $org) {
        if (!is_int($org) || !ws_query($db,'SELECT id FROM organizations WHERE id=?',[$org])->fetchColumn()) fail('Organisasi tidak ditemukan.');
        $targets[$org] = true;
    }
    $values = [ws_text($input,'category',120,true), ws_text($input,'title',300,true), ws_text($input,'summary',8000,true),
        $kind === 'program' ? ws_text($input,'highlights',4000) : '', $audience, $status, $kind];
    if ($id && !ws_query($db,'SELECT id FROM portal_resources WHERE id=? AND kind=?',[$id,$kind])->fetchColumn()) fail('Materi tidak ditemukan.',404);
    $db->beginTransaction();
    if ($id) {
        ws_query($db,'UPDATE portal_resources SET category=?,title=?,summary=?,highlights=?,audience=?,status=? WHERE kind=? AND id=?',[...$values,$id]);
        ws_query($db,'DELETE FROM program_organizations WHERE resource_id=?',[$id]);
    } else {
        ws_query($db,'INSERT INTO portal_resources (category,title,summary,highlights,audience,status,kind) VALUES (?,?,?,?,?,?,?)',$values);
        $id = (int)$db->lastInsertId();
    }
    foreach ($targets as $org => $_) ws_query($db,'INSERT INTO program_organizations (resource_id,organization_id) VALUES (?,?)',[$id,$org]);
    log_action($db,$status,$kind,$id);
    $db->commit();
    respond(['ok'=>true,'id'=>$id]);
}

function resource_dispatch(PDO $db, string $action): never
{
    resource_schema($db);
    if ($action === 'resource_faq') {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') fail('Gunakan GET.',405);
        if (!website_enabled($db)) fail('Situs sedang dalam pemeliharaan.',503);
        $items = $db->query("SELECT category,title,summary FROM portal_resources WHERE kind='faq' AND status='published' ORDER BY id DESC")->fetchAll();
        respond(['ok'=>true,'items'=>$items]);
    }
    $user = ws_user($db);
    if (!$user) fail('Sesi berakhir. Silakan masuk kembali.',401);
    $method = $_SERVER['REQUEST_METHOD'];
    if ($action === 'resource_save') {
        if ($method !== 'POST') fail('Gunakan POST.',405);
        if ($user['role'] !== 'admin') fail('Akses ditolak.',403);
        require_auth(true);
        resource_save($db,body());
    }
    if ($action !== 'resource_list') fail('Endpoint tidak ditemukan.',404);
    if ($method !== 'GET') fail('Gunakan GET.',405);
    if ($user['role'] === 'admin') {
        $targets = [];
        foreach ($db->query('SELECT * FROM program_organizations') as $row) $targets[$row['resource_id']][] = (int)$row['organization_id'];
        $items = $db->query('SELECT * FROM portal_resources ORDER BY id DESC')->fetchAll();
        foreach ($items as &$item) $item['organization_ids'] = $targets[$item['id']] ?? [];
    } elseif (in_array($user['role'],['hr','employee'],true)) {
        $items = ws_query($db,"SELECT r.* FROM portal_resources r JOIN program_organizations p ON p.resource_id=r.id
            WHERE r.kind='program' AND r.status='published' AND p.organization_id=? AND r.audience IN ('both',?) ORDER BY r.id DESC",
            [$user['organization_id'], $user['role'] === 'hr' ? 'hr' : 'both'])->fetchAll();
    } else fail('Akses ditolak.',403);
    respond(['ok'=>true,'items'=>$items]);
}

if (isset($pdo,$action) && str_starts_with($action,'resource_')) {
    try {
        resource_dispatch($pdo,$action);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        error_log('Resources: '.get_class($e).' at line '.$e->getLine());
        fail('Materi belum dapat diproses. Coba lagi.',500);
    }
}