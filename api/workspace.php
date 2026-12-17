<?php
declare(strict_types=1);

function workspace_ensure_columns(PDO $db, string $table, array $columns, bool $mysql): void
{
    $existing = $mysql
        ? array_column($db->query("SHOW COLUMNS FROM {$table}")->fetchAll(), 'Field')
        : array_column($db->query("PRAGMA table_info({$table})")->fetchAll(), 'name');
    foreach ($columns as $name => $definition) {
        if (!in_array($name, $existing, true)) {
            try {
                $db->exec("ALTER TABLE {$table} ADD COLUMN {$name} {$definition}");
            } catch (PDOException $e) {
                // Kolom sudah tersedia.
            }
        }
    }
}

function workspace_schema(PDO $db): void
{
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $pk = $mysql ? 'INTEGER AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $engine = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
    $db->exec("CREATE TABLE IF NOT EXISTS organizations (
        id $pk, name VARCHAR(150) NOT NULL UNIQUE, benefits TEXT NOT NULL, guide TEXT NOT NULL,
        org_code VARCHAR(12) NOT NULL DEFAULT '', contact_name VARCHAR(150) NOT NULL DEFAULT '',
        employee_estimate VARCHAR(60) NOT NULL DEFAULT '',
        business_email VARCHAR(150) NOT NULL DEFAULT '', contact_phone VARCHAR(25) NOT NULL DEFAULT '')$engine");
    workspace_ensure_columns($db, 'organizations', [
        'org_code' => "VARCHAR(12) NOT NULL DEFAULT ''",
        'contact_name' => "VARCHAR(150) NOT NULL DEFAULT ''",
        'employee_estimate' => "VARCHAR(60) NOT NULL DEFAULT ''",
        'business_email' => "VARCHAR(150) NOT NULL DEFAULT ''",
        'contact_phone' => "VARCHAR(25) NOT NULL DEFAULT ''",
    ], $mysql);
    $db->exec("CREATE TABLE IF NOT EXISTS organization_checks (
        organization_id INTEGER PRIMARY KEY, verification VARCHAR(20) NOT NULL,
        FOREIGN KEY(organization_id) REFERENCES organizations(id))$engine");
    $db->exec("CREATE TABLE IF NOT EXISTS members (
        id $pk, name VARCHAR(150) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, role VARCHAR(20) NOT NULL,
        organization_id INTEGER NULL, password_hash VARCHAR(255) NOT NULL, active INTEGER NOT NULL DEFAULT 1,
        revision INTEGER NOT NULL DEFAULT 1, FOREIGN KEY(organization_id) REFERENCES organizations(id))$engine");
    $db->exec("CREATE TABLE IF NOT EXISTS member_profiles (
        member_id INTEGER PRIMARY KEY, job_title VARCHAR(120) NOT NULL,
        FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE)$engine");
    $db->exec("CREATE TABLE IF NOT EXISTS consultations (
        id $pk, ref VARCHAR(32) NOT NULL UNIQUE, request_hash CHAR(64) NOT NULL UNIQUE,
        payload_hash CHAR(64) NOT NULL, token_hash CHAR(64) NOT NULL,
        company VARCHAR(150) NOT NULL, name VARCHAR(150) NOT NULL, email VARCHAR(150) NOT NULL, phone VARCHAR(25) NOT NULL,
        product VARCHAR(32) NOT NULL, team_size VARCHAR(80) NOT NULL, dependents VARCHAR(80) NOT NULL,
        timing VARCHAR(80) NOT NULL, benefits TEXT NOT NULL, message TEXT NOT NULL, consent_at DATETIME NOT NULL,
        status VARCHAR(20) NOT NULL, outcome VARCHAR(8) NOT NULL DEFAULT '', summary TEXT NOT NULL, assigned_to INTEGER NULL, organization_id INTEGER NULL,
        version INTEGER NOT NULL DEFAULT 1, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL,
        FOREIGN KEY(organization_id) REFERENCES organizations(id), FOREIGN KEY(assigned_to) REFERENCES members(id))$engine");
    workspace_ensure_columns($db, 'consultations', [
        'version' => 'INTEGER NOT NULL DEFAULT 1',
        'outcome' => "VARCHAR(8) NOT NULL DEFAULT ''",
    ], $mysql);
    $db->exec("CREATE TABLE IF NOT EXISTS consultation_history (
        id $pk, consultation_id INTEGER NOT NULL, status VARCHAR(20) NOT NULL, note TEXT NOT NULL,
        visibility VARCHAR(12) NOT NULL DEFAULT 'internal', actor VARCHAR(64) NOT NULL, changed_at DATETIME NOT NULL,
        FOREIGN KEY(consultation_id) REFERENCES consultations(id))$engine");
    workspace_ensure_columns($db, 'consultation_history', [
        'visibility' => "VARCHAR(12) NOT NULL DEFAULT 'internal'",
    ], $mysql);
    $db->exec("CREATE TABLE IF NOT EXISTS consultation_shares (
        consultation_id INTEGER PRIMARY KEY, organization_id INTEGER NOT NULL, note TEXT NOT NULL,
        status VARCHAR(16) NOT NULL DEFAULT 'active', approved_by VARCHAR(150) NOT NULL DEFAULT '',
        approved_at DATETIME NULL, revoked_by VARCHAR(150) NOT NULL DEFAULT '', revoked_at DATETIME NULL,
        FOREIGN KEY(consultation_id) REFERENCES consultations(id), FOREIGN KEY(organization_id) REFERENCES organizations(id))$engine");
    workspace_ensure_columns($db, 'consultation_shares', [
        'status' => "VARCHAR(16) NOT NULL DEFAULT 'active'",
        'approved_by' => "VARCHAR(150) NOT NULL DEFAULT ''",
        'approved_at' => 'DATETIME NULL',
        'revoked_by' => "VARCHAR(150) NOT NULL DEFAULT ''",
        'revoked_at' => 'DATETIME NULL',
    ], $mysql);
    $db->exec("CREATE TABLE IF NOT EXISTS consultation_reviews (
        consultation_id INTEGER PRIMARY KEY, duplicate_of INTEGER NOT NULL, review_flag VARCHAR(16) NOT NULL, note TEXT NOT NULL,
        FOREIGN KEY(consultation_id) REFERENCES consultations(id), FOREIGN KEY(duplicate_of) REFERENCES consultations(id))$engine");
}

function ws_query(PDO $db, string $sql, array $args = []): PDOStatement
{
    $stmt = $db->prepare($sql);
    $stmt->execute($args);
    return $stmt;
}

function ws_text(array $input, string $key, int $max, bool $required = false): string
{
    $value = $input[$key] ?? '';
    if (!is_string($value) || mb_strlen($value) > $max || ($required && trim($value) === '')) fail('Periksa isian: '.$key.'.');
    return trim($value);
}

function ws_id(array $input, string $key, bool $nullable = false): ?int
{
    if ($nullable && array_key_exists($key,$input) && $input[$key] === null) return null;
    $id = filter_var($input[$key] ?? null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
    if (!$id || is_bool($input[$key])) fail('Pilihan tidak valid: '.$key.'.');
    return $id;
}

function ws_email(array $input): string
{
    $email = strtolower(ws_text($input,'email',150,true));
    if (!filter_var($email,FILTER_VALIDATE_EMAIL)) fail('Periksa alamat email.');
    return $email;
}

function ws_user(PDO $db): ?array
{
    if (authenticated()) return [
        'id' => (int)$_SESSION['admin_id'],
        'name' => $_SESSION['admin_username'],
        'email' => '',
        'position' => 'Lead Operations & CMS',
        'role' => 'admin',
        'organization_id' => null,
    ];
    if (!isset($_SESSION['member'])) return null;
    $user = ws_query($db,"SELECT m.id,m.name,m.email,m.role,m.organization_id,COALESCE(p.job_title,'') AS position
        FROM members m
        LEFT JOIN member_profiles p ON p.member_id=m.id
        LEFT JOIN organization_checks v ON v.organization_id=m.organization_id
        WHERE m.id=? AND m.active=1 AND m.revision=? AND (m.organization_id IS NULL OR COALESCE(v.verification,'unverified')<>'suspended')",
        [$_SESSION['member'],$_SESSION['revision']])->fetch();
    if (!$user || time()-$_SESSION['last_activity']>1800 || time()-$_SESSION['login_at']>28800) {
        $_SESSION=[];
        return null;
    }
    $_SESSION['last_activity']=time();
    return $user;
}

function ws_audit_log(PDO $db, string $actor, string $action, string $resource, ?int $id): void
{
    $stmt = $db->prepare('INSERT INTO activity_logs (admin_username, action, resource, resource_id) VALUES (?, ?, ?, ?)');
    $stmt->execute([mb_substr($actor, 0, 250), mb_substr($action, 0, 250), mb_substr($resource, 0, 250), $id]);
}

function ws_session(?array $user): never
{
    respond(['ok'=>true,'user'=>$user,'csrf'=>$user ? csrf_token() : '']);
}

function ws_limit(PDO $db, string $purpose): string
{
    $id=login_identifier('workspace:'.$purpose);
    if (login_is_blocked($db,$id)) fail('Terlalu banyak percobaan. Coba lagi dalam 15 menit.',429);
    return $id;
}

function ws_login(PDO $db,array $data): never
{
    $email=ws_email($data);
    $limit=ws_limit($db,'login:'.$email);
    $member=ws_query($db,"SELECT m.id,m.revision,m.password_hash
        FROM members m LEFT JOIN organization_checks v ON v.organization_id=m.organization_id
        WHERE m.email=? AND m.active=1 AND (m.organization_id IS NULL OR COALESCE(v.verification,'unverified')<>'suspended')",[$email])->fetch();
    $password=$data['password'] ?? '';
    if (!$member || !is_string($password) || !password_verify($password,$member['password_hash'])) {
        register_login_failure($db,$limit);
        usleep(350000);
        fail('Email atau kata sandi tidak sesuai, atau akses tidak aktif.',401);
    }
    clear_login_failures($db,$limit);
    session_regenerate_id(true);
    $_SESSION=['member'=>$member['id'],'revision'=>$member['revision'],'login_at'=>time(),'last_activity'=>time()];
    ws_session(ws_user($db));
}

function ws_history(PDO $db, int $id, string $status, string $note, string $actor, string $time, string $visibility = 'internal'): void
{
    ws_query($db,'INSERT INTO consultation_history (consultation_id,status,note,visibility,actor,changed_at) VALUES (?,?,?,?,?,?)',[$id,$status,$note,$visibility,$actor,$time]);
}

function ws_normalize_message(string $text): string
{
    $collapsed = preg_replace('/\s+/u', ' ', mb_strtolower(trim($text)));
    return is_string($collapsed) ? $collapsed : '';
}

function ws_create(PDO $db,array $input,?array $user): never
{
    if (($input['consent']??null)!==true) fail('Persetujuan diperlukan.');
    $key=ws_text($input,'key',128,true);
    if (!preg_match('/^[a-zA-Z0-9_-]{24,128}$/D',$key)) fail('Kunci pengajuan tidak valid.');
    $product=ws_text($input,'product',32,true);
    if (!in_array($product,['prucorporate','pruworks'],true)) fail('Pilih program yang tersedia.');
    $benefits=$input['benefits']??[];
    $allowed=['rawat-inap','rawat-jalan','gigi','persalinan','kacamata'];
    if (!is_array($benefits) || !array_is_list($benefits) || count($benefits)>5) fail('Periksa pilihan manfaat.');
    foreach ($benefits as $item) if (!in_array($item,$allowed,true)) fail('Manfaat tidak dikenal.');
    $organization=($user['role']??'')==='hr' ? $user['organization_id'] : null;
    $values=[ws_text($input,'company',150,true),ws_text($input,'name',150,true),ws_email($input),ws_text($input,'phone',25),
        $product,ws_text($input,'size',80),ws_text($input,'dependents',80),ws_text($input,'timing',80),
        json_encode(array_values(array_unique($benefits)),JSON_THROW_ON_ERROR),ws_text($input,'message',1500),$organization];
    $request=hash('sha256',$key);
    $digest=hash('sha256',json_encode($values,JSON_THROW_ON_ERROR));
    $old=ws_query($db,'SELECT ref,payload_hash FROM consultations WHERE request_hash=?',[$request])->fetch();
    if ($old && !hash_equals($old['payload_hash'],$digest)) fail('Isi berubah. Buat pengajuan baru.',409);
    $ref=$old['ref']??('NA-'.gmdate('Ymd').'-'.strtoupper(bin2hex(random_bytes(5))));
    // The browser generates a fresh random key. Retries recover the same code without storing it in plaintext.
    $token=strtoupper(substr(hash_hmac('sha256',$ref,$key),0,24));
    if (!$old) {
        $limit=ws_limit($db,'submit');
        $emailLimit=ws_limit($db,'submit:'.$values[2]);
        $normMsg=ws_normalize_message($values[9]);
        if ($normMsg !== '') {
            $since=gmdate('Y-m-d H:i:s',time()-86400);
            $channelClause=$organization?"first_event.actor LIKE 'hr:%'":"first_event.actor='public'";
            $recent=ws_query($db,"SELECT c.message FROM consultations c
                LEFT JOIN (SELECT consultation_id,MIN(id) AS event_id FROM consultation_history GROUP BY consultation_id) initial ON initial.consultation_id=c.id
                LEFT JOIN consultation_history first_event ON first_event.id=initial.event_id
                WHERE c.created_at>=? AND c.email=? AND LOWER(TRIM(c.company))=LOWER(TRIM(?)) AND c.product=? AND $channelClause",
                [$since,$values[2],$values[0],$product])->fetchAll();
            foreach ($recent as $row) {
                if (ws_normalize_message((string)$row['message'])===$normMsg) {
                    fail('Pengajuan serupa sudah tercatat dalam 24 jam terakhir. Periksa nomor referensi Anda atau ubah rincian jika ini kebutuhan berbeda.',409);
                }
            }
        }
        register_login_failure($db,$limit);
        register_login_failure($db,$emailLimit);
        $now=gmdate('Y-m-d H:i:s');
        $db->beginTransaction();
        ws_query($db,"INSERT INTO consultations(company,name,email,phone,product,team_size,dependents,timing,benefits,message,organization_id,
            ref,request_hash,payload_hash,token_hash,consent_at,created_at,updated_at,status,summary,version)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new','',1)",[...$values,$ref,$request,$digest,hash('sha256',$token),$now,$now,$now]);
        $id=(int)$db->lastInsertId();
        $original=ws_query($db,'SELECT id FROM consultations WHERE id<? AND email=? AND LOWER(company)=LOWER(?) AND product=? ORDER BY id LIMIT 1',
            [$id,$values[2],$values[0],$product])->fetchColumn();
        if ($original) ws_query($db,"INSERT INTO consultation_reviews(consultation_id,duplicate_of,review_flag,note) VALUES (?,?,'possible','')",[$id,$original]);
        ws_history($db,$id,'new','',$organization ? 'hr:'.$user['id'] : 'public',$now);
        $db->commit();
    }
    respond(['ok'=>true,'ref'=>$ref,'token'=>$token]);
}

function ws_track(PDO $db,array $input): never
{
    $limit=ws_limit($db,'track');
    $row=ws_query($db,'SELECT id,ref,status,summary FROM consultations WHERE ref=? AND token_hash=?',
        [strtoupper(ws_text($input,'ref',64,true)),hash('sha256',strtoupper(ws_text($input,'token',128,true)))])->fetch();
    if (!$row) {
        register_login_failure($db,$limit);
        fail('Nomor referensi atau kode pelacakan tidak cocok.',404);
    }
    $history=ws_query($db,'SELECT status,changed_at AS `at` FROM consultation_history WHERE consultation_id=? ORDER BY id',[$row['id']])->fetchAll();
    unset($row['id']);
    respond(['ok'=>true,...$row,'history'=>$history]);
}

// Only the original HR submission or an explicit active verified grant conveys access.
// A legacy organization_id alone is not proof of consent to share.
function ws_case_source(PDO $db): string
{
    $actor=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql' ? "CONCAT('hr:',m.id)" : "'hr:' || m.id";
    return " FROM consultations c
        LEFT JOIN (SELECT consultation_id,MIN(id) AS event_id FROM consultation_history GROUP BY consultation_id) initial ON initial.consultation_id=c.id
        LEFT JOIN consultation_history first_event ON first_event.id=initial.event_id
        LEFT JOIN members m ON m.role='hr' AND first_event.actor=$actor
        LEFT JOIN consultation_shares s ON s.consultation_id=c.id AND s.organization_id=c.organization_id AND s.status='active'
        LEFT JOIN organization_checks v ON v.organization_id=s.organization_id";
}

function ws_data(PDO $db,array $user): never
{
    $role=$user['role'];
    $admin=$role==='admin';
    $org=$user['organization_id'];
    $organizations=$users=$orgMembers=$cases=[];
    if ($admin || $org) $organizations=ws_query($db,"SELECT o.id,o.name,o.benefits,o.guide,o.org_code,o.contact_name,o.employee_estimate,o.business_email,o.contact_phone,COALESCE(v.verification,'unverified') AS verification
        FROM organizations o LEFT JOIN organization_checks v ON v.organization_id=o.id".($admin?'':' WHERE o.id=?').' ORDER BY o.name',$admin?[]:[$org])->fetchAll();
    if ($admin) $users=ws_query($db,'SELECT m.id,m.name,m.email,m.role,m.organization_id,m.active,p.job_title AS `position` FROM members m LEFT JOIN member_profiles p ON p.member_id=m.id ORDER BY m.name,m.id')->fetchAll();
    if ($role==='hr' && $org && (($organizations[0]['verification']??'')==='verified')) {
        $orgMembers=ws_query($db,"SELECT m.id,m.name,m.email,m.role,m.active,COALESCE(p.job_title,'') AS `position`
            FROM members m LEFT JOIN member_profiles p ON p.member_id=m.id
            WHERE m.organization_id=? ORDER BY CASE WHEN m.role='hr' THEN 0 ELSE 1 END, m.name, m.id",[$org])->fetchAll();
    }
    if (in_array($role,['admin','consultant','hr'],true)) {
        [$where,$args]=match($role){
            'admin'=>['',[]], 'consultant'=>[' WHERE c.assigned_to=?',[$user['id']]],
            'hr'=>[" WHERE m.organization_id=? OR (first_event.actor='public' AND s.organization_id=? AND v.verification='verified')",[$org,$org]]
        };
        $baseSource=ws_case_source($db);
        $caseSource=$baseSource.' LEFT JOIN members pic ON pic.id=c.assigned_to'.($admin?' LEFT JOIN consultation_reviews r ON r.consultation_id=c.id LEFT JOIN consultation_shares sa ON sa.consultation_id=c.id':'');
        $extra=$admin?", c.outcome, CASE WHEN first_event.actor LIKE 'hr:%' THEN 'hr' ELSE 'public' END AS origin,
            r.duplicate_of, COALESCE(r.review_flag,'none') AS review_flag, r.note AS review_note,
            s.note AS share_note, CASE WHEN s.organization_id IS NULL THEN 0 ELSE 1 END AS shared,
            s.approved_by AS share_approved_by, s.approved_at AS share_approved_at,
            sa.revoked_by AS share_revoked_by, sa.revoked_at AS share_revoked_at":'';
        $cases=ws_query($db,"SELECT c.id,c.ref,c.company,c.name,c.email,c.phone,c.product,c.team_size AS size,c.dependents,c.timing,
            c.benefits,c.message,c.status,c.summary,c.assigned_to,pic.name AS assigned_name,COALESCE(m.organization_id,c.organization_id) AS organization_id,
            c.version,c.created_at,c.updated_at $extra".$caseSource.$where.' ORDER BY c.updated_at DESC,c.id DESC',$args)->fetchAll();
        $note=$role==='hr'?"CASE WHEN h.visibility='shared' THEN h.note ELSE '' END AS note, CASE WHEN h.visibility='shared' THEN 'shared' ELSE 'internal' END AS visibility":'h.note, h.visibility';
        $events=ws_query($db,"SELECT h.consultation_id,h.status,h.changed_at AS `at`,$note".$baseSource.
            ' JOIN consultation_history h ON h.consultation_id=c.id'.$where.' ORDER BY h.id',$args);
        $history=[];
        foreach ($events as $event) {
            $id=$event['consultation_id']; unset($event['consultation_id']); $history[$id][]=$event;
        }
        foreach ($cases as &$case) {
            $case['history']=$history[$case['id']]??[];
            $case['benefits']=json_decode($case['benefits'],true);
        }
        unset($case);
    }
    $done=count(array_filter($cases,fn($c)=>in_array($c['status'],['done','closed'],true)));
    respond(['ok'=>true,'organizations'=>$organizations,'users'=>$users,'org_members'=>$orgMembers,'cases'=>$cases,
        'reports'=>['total'=>count($cases),'open'=>count($cases)-$done,'done'=>$done]]);
}

function ws_audit(PDO $db): never
{
    $logs = ws_query($db,'SELECT id,admin_username,action,resource,resource_id,created_at FROM activity_logs ORDER BY id DESC LIMIT 120')->fetchAll();
    foreach ($logs as &$log) {
        $log['id'] = (int)$log['id'];
        $log['resource_id'] = $log['resource_id'] !== null ? (int)$log['resource_id'] : null;
    }
    unset($log);
    respond(['ok'=>true,'logs'=>$logs]);
}

function ws_organization_exists(PDO $db,?int $id): void
{
    if ($id && !ws_query($db,'SELECT id FROM organizations WHERE id=?',[$id])->fetchColumn()) fail('Perusahaan tidak ditemukan.',404);
}

function ws_admin(PDO $db,string $action,array $data): never
{
    $mysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    if ($action==='workspace_seed_demo') {
        require_once __DIR__.'/resources.php';
        resource_schema($db);
        $qPk = $mysql ? 'INTEGER AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
        $qEngine = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
        $db->exec("CREATE TABLE IF NOT EXISTS benefit_questions (
            id $qPk, member_id INTEGER NOT NULL, organization_id INTEGER NOT NULL,
            topic VARCHAR(100) NOT NULL DEFAULT '', subject VARCHAR(160) NOT NULL DEFAULT '',
            question TEXT NOT NULL, answer TEXT NULL, created_at DATETIME NOT NULL, answered_at DATETIME NULL,
            FOREIGN KEY(member_id) REFERENCES members(id), FOREIGN KEY(organization_id) REFERENCES organizations(id))$qEngine");
        workspace_ensure_columns($db, 'benefit_questions', [
            'topic' => "VARCHAR(100) NOT NULL DEFAULT ''",
            'subject' => "VARCHAR(160) NOT NULL DEFAULT ''",
        ], $mysql);
    }
    $db->beginTransaction();
    $lock=$mysql?' FOR UPDATE':'';
    $now=gmdate('Y-m-d H:i:s');
    $actorName=(string)($_SESSION['admin_username']??'admin');
    $response=['ok'=>true];
    switch ($action) {
        case 'workspace_seed_demo':
            $password=$data['password']??null;
            if (!is_string($password) || mb_strlen(trim($password))<12 || strlen($password)>72 || str_contains($password,"\0")) {
                $db->rollBack();
                fail('Gunakan kata sandi demo minimal 12 karakter (maks. 72 byte).');
            }
            $hasExisting = (int)$db->query('SELECT COUNT(*) FROM organizations')->fetchColumn() > 0
                || (int)$db->query('SELECT COUNT(*) FROM members')->fetchColumn() > 0
                || (int)$db->query('SELECT COUNT(*) FROM consultations')->fetchColumn() > 0;
            if ($hasExisting) {
                $db->rollBack();
                fail('Data operasional sudah terisi. Simulasi hanya dapat dimuat pada instalasi kosong.',409);
            }
            $hash=password_hash($password,PASSWORD_DEFAULT);
            ws_query($db,'INSERT INTO organizations(name,benefits,guide,org_code,contact_name,employee_estimate,business_email,contact_phone) VALUES(?,?,?,?,?,?,?,?)',
                ['PT Karya Sejahtera Utama',"Rawat inap cashless kamar kelas 1\nRawat jalan dokter umum & spesialis\nPerawatan gigi dasar & persalinan (syarat & ketentuan polis)","Gunakan kartu kepesertaan aktif di RS rekanan jaringan resmi.\nSimpan kuitansi asli & resume medis bila menggunakan skema reimbursement.\nHubungi HR perusahaan atau ajukan pertanyaan melalui portal karyawan.",'KSU','Nadia Putri (HR & People Operations Manager)','62 karyawan','hr@neoagency.test','021-50881200']);
            $org1=(int)$db->lastInsertId();
            ws_query($db,'INSERT INTO organizations(name,benefits,guide,org_code,contact_name,employee_estimate,business_email,contact_phone) VALUES(?,?,?,?,?,?,?,?)',
                ['PT Nusantara Logistik Terpadu',"Perlindungan paket rawat inap korporasi\nSantunan kecelakaan kerja dan jiwa kumpulan","Koordinasikan pembaruan data peserta baru melalui tim People Operations sebelum tanggal 25 tiap bulan.",'NLT','Hendra Wijaya (People Operations Lead)','45 karyawan','people@nusantaralogistik.test','021-50889900']);
            $org2=(int)$db->lastInsertId();
            ws_query($db,"REPLACE INTO organization_checks(organization_id,verification) VALUES (?,'verified')",(array)$org1);
            ws_query($db,"REPLACE INTO organization_checks(organization_id,verification) VALUES (?,'verified')",(array)$org2);
            ws_query($db,'INSERT INTO members(name,email,password_hash,role,organization_id) VALUES(?,?,?,?,?)',
                ['Raka Pratama','konsultan@neoagency.test',$hash,'consultant',null]);
            $consultantId=(int)$db->lastInsertId();
            ws_query($db,'INSERT INTO member_profiles(member_id,job_title) VALUES(?,?)',[$consultantId,'Senior Corporate Benefits Consultant']);
            ws_query($db,'INSERT INTO members(name,email,password_hash,role,organization_id) VALUES(?,?,?,?,?)',
                ['Nadia Putri','hr@neoagency.test',$hash,'hr',$org1]);
            $hrId=(int)$db->lastInsertId();
            ws_query($db,'INSERT INTO member_profiles(member_id,job_title) VALUES(?,?)',[$hrId,'HR & People Operations Manager']);
            ws_query($db,'INSERT INTO members(name,email,password_hash,role,organization_id) VALUES(?,?,?,?,?)',
                ['Dimas Prakoso','karyawan@neoagency.test',$hash,'employee',$org1]);
            $empId=(int)$db->lastInsertId();
            ws_query($db,'INSERT INTO member_profiles(member_id,job_title) VALUES(?,?)',[$empId,'Senior Product Engineer']);

            $ts=fn(int $secondsOffset)=>gmdate('Y-m-d H:i:s',time()+$secondsOffset);
            $seedCase=function(array $cfg) use ($db): int {
                $key='seed-demo-'.bin2hex(random_bytes(16));
                $ref='NA-'.$cfg['date_tag'].'-'.strtoupper(bin2hex(random_bytes(4)));
                $token=strtoupper(substr(hash_hmac('sha256',$ref,$key),0,24));
                $values=[$cfg['company'],$cfg['name'],$cfg['email'],$cfg['phone'],$cfg['product'],$cfg['size'],$cfg['dependents'],$cfg['timing'],json_encode($cfg['benefits']),$cfg['message'],$cfg['org_id']];
                ws_query($db,'INSERT INTO consultations(company,name,email,phone,product,team_size,dependents,timing,benefits,message,organization_id,ref,request_hash,payload_hash,token_hash,consent_at,created_at,updated_at,status,outcome,summary,assigned_to,version)
                    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)',
                    [...$values,$ref,hash('sha256',$key),hash('sha256',json_encode($values)),hash('sha256',$token),$cfg['created_at'],$cfg['created_at'],$cfg['updated_at'],$cfg['status'],$cfg['outcome'],$cfg['summary'],$cfg['assigned_to']]);
                return (int)$db->lastInsertId();
            };

            $c1=$seedCase([
                'date_tag'=>gmdate('Ymd',time()-85*86400),'company'=>'PT Karya Sejahtera Utama','name'=>'Nadia Putri','email'=>'hr@neoagency.test','phone'=>'081288001122',
                'product'=>'prucorporate','size'=>'18 karyawan','dependents'=>'Karyawan & keluarga inti','timing'=>'1–3 bulan (perpanjangan)',
                'benefits'=>['rawat-inap','rawat-jalan'],'message'=>'Evaluasi paket kesehatan tahunan untuk 18 karyawan kantor pusat.',
                'org_id'=>$org1,'created_at'=>$ts(-85*86400),'updated_at'=>$ts(-80*86400),'status'=>'done','outcome'=>'won',
                'summary'=>'Paket PRUCorporate Medical dengan rawat inap dan rawat jalan as-charged telah disepakati untuk implementasi tim pusat.',
                'assigned_to'=>$consultantId,
            ]);
            ws_history($db,$c1,'new','','public',$ts(-85*86400));
            ws_history($db,$c1,'review','Cek kesesuaian minimum 5 peserta & opsi rawat jalan.','admin:'.$_SESSION['admin_id'],$ts(-85*86400+14400));
            ws_history($db,$c1,'done','Finalisasi proposal manfaat disetujui HR.','consultant:'.$consultantId,$ts(-80*86400),'shared');
            ws_query($db,"REPLACE INTO consultation_shares(consultation_id,organization_id,note,status,approved_by,approved_at,revoked_by,revoked_at) VALUES (?,?,?,'active',?,?,'',NULL)",
                [$c1,$org1,'Email domain HR perusahaan telah diverifikasi.',$actorName,$ts(-84*86400)]);

            $c2=$seedCase([
                'date_tag'=>gmdate('Ymd',time()-38*86400),'company'=>'PT Nusantara Logistik Terpadu','name'=>'Hendra Wijaya','email'=>'hendra@nusantaralogistik.test','phone'=>'081377665544',
                'product'=>'pruworks','size'=>'45 karyawan','dependents'=>'Karyawan inti','timing'=>'Kuartal berikutnya',
                'benefits'=>['rawat-inap','rawat-jalan','gigi'],'message'=>'Permintaan pembanding skema kustom lintas divisi operasional dan staf.',
                'org_id'=>$org2,'created_at'=>$ts(-38*86400),'updated_at'=>$ts(-34*86400),'status'=>'done','outcome'=>'lost',
                'summary'=>'Perusahaan menunda pembaruan hingga peninjauan anggaran kuartal berikutnya.',
                'assigned_to'=>$consultantId,
            ]);
            ws_history($db,$c2,'new','','public',$ts(-38*86400));
            ws_history($db,$c2,'review','Telaah struktur divisi lapangan dan staf.','admin:'.$_SESSION['admin_id'],$ts(-38*86400+21600));
            ws_history($db,$c2,'done','Klien menunda keputusan anggaran.','consultant:'.$consultantId,$ts(-34*86400));

            $c3=$seedCase([
                'date_tag'=>gmdate('Ymd',time()-11*86400),'company'=>'PT Karya Sejahtera Utama','name'=>'Nadia Putri','email'=>'hr@neoagency.test','phone'=>'081288001122',
                'product'=>'pruworks','size'=>'62 karyawan','dependents'=>'Karyawan & keluarga inti','timing'=>'Dalam 30 hari',
                'benefits'=>['rawat-inap','rawat-jalan','gigi','kacamata'],'message'=>'Penambahan cabang teknologi dan kebutuhan skema kustom per level jabatan.',
                'org_id'=>$org1,'created_at'=>$ts(-11*86400),'updated_at'=>$ts(-2*86400),'status'=>'consulting','outcome'=>'',
                'summary'=>'Sedang memfinalisasi perbandingan 2 opsi kelas kamar untuk cabang baru.',
                'assigned_to'=>$consultantId,
            ]);
            ws_history($db,$c3,'new','','hr:'.$hrId,$ts(-11*86400));
            ws_history($db,$c3,'review','Validasi kelengkapan demografi peserta.','admin:'.$_SESSION['admin_id'],$ts(-11*86400+10800));
            ws_history($db,$c3,'consulting','Jadwal pemaparan opsi plan dengan HR dijadwalkan minggu ini.','consultant:'.$consultantId,$ts(-2*86400),'shared');

            $c4=$seedCase([
                'date_tag'=>gmdate('Ymd',time()-30*3600),'company'=>'PT Sinar Medika Indonesia','name'=>'Clara Sari','email'=>'clara@sinarmedika.test','phone'=>'081199887766',
                'product'=>'prucorporate','size'=>'12 karyawan','dependents'=>'Karyawan inti','timing'=>'Dalam 30 hari',
                'benefits'=>['rawat-inap','persalinan'],'message'=>'Kebutuhan proteksi awal tim klinik pratama dan staf administrasi.',
                'org_id'=>null,'created_at'=>$ts(-30*3600),'updated_at'=>$ts(-30*3600),'status'=>'new','outcome'=>'',
                'summary'=>'',
                'assigned_to'=>null,
            ]);
            ws_history($db,$c4,'new','','public',$ts(-30*3600));

            ws_query($db,'INSERT INTO portal_resources(kind,category,title,summary,highlights,audience,status) VALUES(?,?,?,?,?,?,?)',
                ['program','Prosedur Cashless & RS Rekanan','Panduan Alur Berobat Cashless Jaringan Rumah Sakit','Alur praktis bagi karyawan saat melakukan registrasi rawat inap atau rawat jalan di RS rekanan tanpa pembayaran di muka.',"Siapkan e-card / nomor kepesertaan dan KTP di loket pendaftaran RS rekanan\nPastikan jenis layanan sesuai hak kelas kamar pada ringkasan program\nSimpan surat pengantar dokter untuk koordinasi lebih cepat",'both','published']);
            $prog1=(int)$db->lastInsertId();
            ws_query($db,'INSERT INTO portal_resources(kind,category,title,summary,highlights,audience,status) VALUES(?,?,?,?,?,?,?)',
                ['program','Tata Kelola Kepesertaan HR','Checklist Pemutakhiran Data Karyawan Baru & Resign','Standar persiapan administrasi bulanan HR sebelum batas pemotongan periode aktif kepesertaan.',"Kumpulkan nama, tanggal lahir agregat, dan kelas plan tanpa data rekam medis\nLaporkan penambahan atau penonaktifan sebelum tanggal 25 setiap bulan",'hr','published']);
            $prog2=(int)$db->lastInsertId();
            ws_query($db,'INSERT INTO program_organizations(resource_id,organization_id) VALUES (?,?)',[$prog1,$org1]);
            ws_query($db,'INSERT INTO program_organizations(resource_id,organization_id) VALUES (?,?)',[$prog2,$org1]);
            ws_query($db,'INSERT INTO portal_resources(kind,category,title,summary,highlights,audience,status) VALUES(?,?,?,?,?,?,?)',
                ['faq','Konsultasi Perusahaan','Apakah perusahaan wajib memiliki akun untuk konsultasi awal?','Tidak. Pengunjung atau HR dapat langsung mengajukan kebutuhan melalui halaman Konsultasi tanpa login dan akan menerima nomor referensi serta kode rahasia untuk pelacakan.','','both','published']);
            ws_query($db,'INSERT INTO portal_resources(kind,category,title,summary,highlights,audience,status) VALUES(?,?,?,?,?,?,?)',
                ['faq','Skema Produk Kumpulan','Apa perbedaan utama PRUCorporate Medical dan PRUWorks Medical?','PRUCorporate Medical memakai sistem paket praktis mulai 5 karyawan, sedangkan PRUWorks Medical dirancang mulai 20 karyawan untuk fleksibilitas struktur manfaat lintas jenjang jabatan.','','both','published']);

            ws_query($db,'INSERT INTO benefit_questions(member_id,organization_id,topic,subject,question,answer,created_at,answered_at) VALUES(?,?,?,?,?,?,?,?)',
                [$empId,$org1,'Prosedur Cashless & RS Rekanan','Penambahan tanggungan pasangan','Apakah HR bisa membantu menjadwalkan konsultasi penambahan pasangan untuk periode berikutnya?','Ya, silakan koordinasikan dengan tim HR PT Karya Sejahtera Utama agar didaftarkan pada periode pemutakhiran data peserta bulan berjalan.',$ts(-6*86400),$ts(-5*86400)]);
            ws_query($db,'INSERT INTO benefit_questions(member_id,organization_id,topic,subject,question,answer,created_at,answered_at) VALUES(?,?,?,?,?,?,?,?)',
                [$empId,$org1,'Prosedur Reimbursement','Dokumen klaim non-rekanan','Dokumen standar apa saja yang perlu disiapkan saat berobat di klinik di luar jaringan rekanan?',null,$ts(-18000),null]);
            $id=$c1;
            $response['seeded']=['organizations'=>2,'members'=>3,'consultations'=>4,'programs'=>2,'faqs'=>2,'questions'=>2];
            break;
        case 'workspace_outcome':
            $id=ws_id($data,'id');
            $version=ws_id($data,'version');
            $outcome=$data['outcome']??null;
            if (!in_array($outcome,['won','lost',''],true)) fail('Hasil bisnis tidak valid.');
            $change=ws_query($db,"UPDATE consultations SET outcome=?,version=version+1
                WHERE id=? AND version=? AND status IN ('done','closed') AND NOT EXISTS
                (SELECT 1 FROM consultation_reviews WHERE consultation_id=? AND review_flag='closed')",
                [$outcome,$id,$version,$id]);
            if (!$change->rowCount()) fail('Data berubah atau konsultasi belum final. Muat ulang daftar.',409);
            $action='workspace_outcome_'.($outcome ?: 'clear');
            break;
        case 'workspace_verify':
            $id=ws_id($data,'id');
            $state=ws_text($data,'verification',20,true);
            if (!in_array($state,['unverified','verified','suspended'],true)) fail('Status verifikasi tidak valid.');
            ws_organization_exists($db,$id);
            ws_query($db,'REPLACE INTO organization_checks(organization_id,verification) VALUES (?,?)',[$id,$state]);
            if ($state!=='verified') {
                ws_query($db,"UPDATE consultation_shares SET status='revoked',revoked_by=?,revoked_at=? WHERE organization_id=? AND status='active'",
                    [$actorName,$now,$id]);
            }
            break;
        case 'workspace_review':
            $id=ws_id($data,'id');
            $original=ws_id($data,'duplicate_of');
            $flag=ws_text($data,'review_flag',16,true);
            $note=ws_text($data,'note',1000,true);
            if (!in_array($flag,['possible','reviewed','closed'],true) || $original>=$id) fail('Pilih pengajuan sebelumnya dan tindakan yang valid.');
            if (!ws_query($db,'SELECT id FROM consultations WHERE id=?'.$lock,[$id])->fetchColumn() ||
                !ws_query($db,'SELECT id FROM consultations WHERE id=?',[$original])->fetchColumn()) fail('Pengajuan tidak ditemukan.',404);
            $previous=ws_query($db,'SELECT review_flag,duplicate_of FROM consultation_reviews WHERE consultation_id=?',[$id])->fetch();
            if ($flag!=='possible' && (!$previous || $previous['review_flag']!=='possible' || $previous['duplicate_of']!=$original)) fail('Muat ulang antrean duplikat.',409);
            ws_query($db,'REPLACE INTO consultation_reviews(consultation_id,duplicate_of,review_flag,note) VALUES (?,?,?,?)',[$id,$original,$flag,$note]);
            if ($flag==='closed') {
                ws_query($db,"UPDATE consultations SET status='done',outcome='',summary=?,updated_at=?,version=version+1 WHERE id=?",
                    ['Pengajuan ditutup karena duplikat. Silakan lanjutkan melalui pengajuan sebelumnya.',$now,$id]);
                ws_history($db,$id,'done','','admin:'.$_SESSION['admin_id'],$now);
            }
            $action='workspace_review_'.$flag;
            break;
        case 'workspace_organization':
            $businessEmail=strtolower(ws_text($data,'business_email',150));
            if ($businessEmail!=='' && !filter_var($businessEmail,FILTER_VALIDATE_EMAIL)) fail('Periksa format email bisnis organisasi.');
            $contactPhone=ws_text($data,'contact_phone',25);
            $orgCode=strtoupper(preg_replace('/[^A-Za-z0-9_-]/','',ws_text($data,'org_code',12)) ?? '');
            $contactName=ws_text($data,'contact_name',150);
            $employeeEstimate=ws_text($data,'employee_estimate',60);
            $values=[ws_text($data,'name',150,true),ws_text($data,'benefits',8000),ws_text($data,'guide',8000),$orgCode,$contactName,$employeeEstimate,$businessEmail,$contactPhone];
            if (isset($data['id'])) {
                $id=ws_id($data,'id');
                $previousName=ws_query($db,'SELECT name FROM organizations WHERE id=?'.$lock,[$id])->fetchColumn();
                if ($previousName===false) fail('Perusahaan tidak ditemukan.',404);
                if ($previousName!==$values[0]) {
                    ws_query($db,'DELETE FROM organization_checks WHERE organization_id=?',[$id]);
                    ws_query($db,"UPDATE consultation_shares SET status='revoked',revoked_by=?,revoked_at=? WHERE organization_id=? AND status='active'",
                        [$actorName,$now,$id]);
                }
                ws_query($db,'UPDATE organizations SET name=?,benefits=?,guide=?,org_code=?,contact_name=?,employee_estimate=?,business_email=?,contact_phone=? WHERE id=?',[...$values,$id]);
            } else {
                ws_query($db,'INSERT INTO organizations(name,benefits,guide,org_code,contact_name,employee_estimate,business_email,contact_phone) VALUES(?,?,?,?,?,?,?,?)',$values);
                $id=(int)$db->lastInsertId();
            }
            break;
        case 'workspace_user':
            $position=ws_text($data,'position',120);
            $role=ws_text($data,'role',20,true);
            if (!in_array($role,['hr','employee','consultant'],true)) fail('Peran tidak tersedia.');
            $org=$role==='consultant'?null:ws_id($data,'organization_id');
            ws_organization_exists($db,$org);
            $password=$data['password']??null;
            if (!is_string($password) || mb_strlen(trim($password))<12 || strlen($password)>72 || str_contains($password,"\0")) fail('Gunakan minimal 12 karakter dan maksimal 72 byte.');
            ws_query($db,'INSERT INTO members(name,email,password_hash,role,organization_id) VALUES(?,?,?,?,?)',
                [ws_text($data,'name',150,true),ws_email($data),password_hash($password,PASSWORD_DEFAULT),$role,$org]);
            $id=(int)$db->lastInsertId();
            if ($position !== '') ws_query($db,'INSERT INTO member_profiles(member_id,job_title) VALUES(?,?)',[$id,$position]);
            break;
        case 'workspace_access':
            $id=ws_id($data,'id');
            if (!is_bool($data['active']??null)) fail('Status akses tidak valid.');
            if (!ws_query($db,'UPDATE members SET active=?,revision=revision+1 WHERE id=?',[(int)$data['active'],$id])->rowCount()) fail('Akun tidak ditemukan.',404);
            if (!$data['active']) {
                $open=ws_query($db,"SELECT id FROM consultations WHERE assigned_to=? AND status NOT IN ('done','closed')".$lock,[$id])->fetchColumn();
                if ($open && ($data['release_open']??false)!==true) {
                    $db->rollBack();
                    fail('Konsultan masih memiliki pengajuan aktif. Muat ulang lalu konfirmasi pengembalian ke antrean.',409);
                }
                if ($open) ws_query($db,"UPDATE consultations SET assigned_to=NULL,updated_at=? WHERE assigned_to=? AND status NOT IN ('done','closed')",[$now,$id]);
            }
            break;
        case 'workspace_assign':
        case 'workspace_share':
            $id=ws_id($data,'id');
            $case=ws_query($db,"SELECT COALESCE(m.organization_id,c.organization_id) AS org,c.status,c.version,first_event.actor,s.organization_id AS granted".
                ws_case_source($db).' WHERE c.id=?'.$lock,[$id])->fetch();
            if (!$case) fail('Pengajuan tidak ditemukan.',404);
            $org=array_key_exists('organization_id',$data)?ws_id($data,'organization_id',true):$case['org'];
            $public=$case['actor']==='public';
            if ($action==='workspace_assign') {
                if ($case['status']==='closed') fail('Pengajuan yang sudah ditutup bersifat final dan tidak dapat diubah lagi.',409);
                if (array_key_exists('version',$data) && $data['version']!==null && (int)$case['version']!==ws_id($data,'version')) {
                    fail('Data konsultasi telah diperbarui oleh pengguna lain. Muat ulang halaman sebelum menyimpan.',409);
                }
                $staff=ws_id($data,'assigned_to',true);
                ws_organization_exists($db,$org);
                if ($staff && !ws_query($db,"SELECT id FROM members WHERE id=? AND role='consultant' AND active=1".$lock,[$staff])->fetchColumn()) fail('Konsultan tidak tersedia.');
                if ($org!==$case['org'] && (!$public || $case['granted'])) fail('Organisasi pengajuan HR atau konsultasi yang dibagikan tidak dapat diganti.',409);
                ws_query($db,'UPDATE consultations SET assigned_to=?,organization_id=?,updated_at=?,version=version+1 WHERE id=?',[$staff,$org,$now,$id]);
                break;
            }
            if (!is_bool($data['shared']??null)) fail('Pilih status berbagi.');
            if (!$public || !$org || !isset($data['organization_id']) || $org!==$case['org']) fail('Periksa organisasi dan asal pengajuan.',409);
            if ($data['shared']) {
                if (!ws_query($db,"SELECT organization_id FROM organization_checks WHERE organization_id=? AND verification='verified'".$lock,[$org])->fetchColumn()) fail('Verifikasi organisasi terlebih dahulu.',409);
                ws_query($db,"REPLACE INTO consultation_shares(consultation_id,organization_id,note,status,approved_by,approved_at,revoked_by,revoked_at) VALUES (?,?,?,'active',?,?,'',NULL)",
                    [$id,$org,ws_text($data,'note',1000,true),$actorName,$now]);
            } else {
                ws_query($db,"UPDATE consultation_shares SET status='revoked',revoked_by=?,revoked_at=? WHERE consultation_id=? AND status='active'",
                    [$actorName,$now,$id]);
            }
            $action=$data['shared']?'workspace_share':'workspace_revoke';
            break;
        default: fail('Aksi tidak ditemukan.',404);
    }
    log_action($db,$action,'workspace',$id);
    $db->commit();
    respond($response);
}

function ws_update(PDO $db,array $data,array $user): never
{
    if (!in_array($user['role'],['admin','consultant'],true)) fail('Akses ditolak.',403);
    $id=ws_id($data,'id'); $status=ws_text($data,'status',20,true);
    if (!in_array($status,['new','review','waiting','consulting','summary','done','closed'],true)) fail('Status tidak dikenal.');
    $visibility=array_key_exists('visibility',$data) && $data['visibility']!==null ? ws_text($data,'visibility',12,true) : 'internal';
    if (!in_array($visibility,['internal','shared'],true)) fail('Visibilitas tindak lanjut tidak valid.');
    $note=ws_text($data,'note',4000);
    if ($status==='closed') {
        if ($note==='') fail('Alasan penutupan wajib diisi.');
        $visibility='internal';
    }
    $summary=ws_text($data,'summary',4000,$status==='done');
    $filter=$user['role']==='admin'?'':' AND assigned_to=?';
    $args=$filter?[$id,$user['id']]:[$id];
    $now=gmdate('Y-m-d H:i:s');
    $lock=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'?' FOR UPDATE':'';
    $db->beginTransaction();
    $current=ws_query($db,'SELECT id,status,version FROM consultations WHERE id=?'.$filter.$lock,$args)->fetch();
    if (!$current) {
        $db->rollBack(); fail('Pengajuan tidak ditemukan.',404);
    }
    if ($current['status']==='closed') {
        $db->rollBack(); fail('Pengajuan yang sudah ditutup bersifat final dan tidak dapat diubah lagi.',409);
    }
    if (ws_query($db,"SELECT consultation_id FROM consultation_reviews WHERE consultation_id=? AND review_flag='closed'",[$id])->fetchColumn()) {
        $db->rollBack(); fail('Duplikat sudah ditutup. Minta admin meninjau kembali.',409);
    }
    if (array_key_exists('version',$data) && $data['version']!==null && (int)$current['version']!==ws_id($data,'version')) {
        $db->rollBack(); fail('Data konsultasi telah diperbarui oleh pengguna lain. Muat ulang halaman sebelum menyimpan.',409);
    }
    ws_query($db,"UPDATE consultations SET status=?,summary=?,updated_at=?,version=version+1,
        outcome=CASE WHEN ? IN ('done','closed') THEN outcome ELSE '' END WHERE id=?".$filter,[$status,$summary,$now,$status,...$args]);
    ws_history($db,$id,$status,$note,$user['role'].':'.$user['id'],$now,$visibility);
    $auditActor=$user['role']==='admin' ? (string)($_SESSION['admin_username']??$user['name']) : ($user['name'].' (Konsultan)');
    ws_audit_log($db,$auditActor,'workspace_update_'.$status,'consultation',$id);
    $db->commit();
    respond(['ok'=>true]);
}

function workspace_dispatch(PDO $db,string $action): never
{
    $read=in_array($action,['workspace_session','workspace_data','workspace_audit'],true);
    if ($_SERVER['REQUEST_METHOD']!==($read?'GET':'POST')) fail('Metode tidak diizinkan.',405);
    if (!$read && strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') fail('Gunakan JSON.',415);
    workspace_schema($db);
    $user=ws_user($db);
    $input=$read?[]:body();
    if ($action==='workspace_session') ws_session($user);
    if (!website_enabled($db) && ($user['role']??'')!=='admin' && $action!=='workspace_logout') fail('Situs sedang dalam pemeliharaan.',503);
    if ($action==='workspace_login') ws_login($db,$input);
    if ($action==='brief_create') ws_create($db,$input,$user);
    if ($action==='brief_track') ws_track($db,$input);
    if (!$user) fail('Silakan masuk kembali.',401);
    if ($action==='workspace_data') ws_data($db,$user);
    if ($action==='workspace_audit') {
        if ($user['role']!=='admin') fail('Akses ditolak.',403);
        ws_audit($db);
    }
    if (!hash_equals(csrf_token(),$_SERVER['HTTP_X_CSRF_TOKEN']??'')) fail('Muat ulang portal dan coba lagi.',419);
    if ($action==='workspace_logout') {destroy_admin_session();respond(['ok'=>true]);}
    if ($action==='workspace_update') ws_update($db,$input,$user);
    if ($user['role']!=='admin') fail('Akses ditolak.',403);
    ws_admin($db,$action,$input);
}