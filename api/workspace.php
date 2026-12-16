<?php
declare(strict_types=1);

function workspace_schema(PDO $db): void
{
    $pk = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? 'INTEGER AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $db->exec("CREATE TABLE IF NOT EXISTS organizations (
        id $pk, name VARCHAR(150) NOT NULL UNIQUE, benefits TEXT NOT NULL, guide TEXT NOT NULL)");
    $db->exec("CREATE TABLE IF NOT EXISTS members (
        id $pk, name VARCHAR(150) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, role VARCHAR(20) NOT NULL,
        organization_id INTEGER NULL, password_hash VARCHAR(255) NOT NULL, active INTEGER NOT NULL DEFAULT 1,
        revision INTEGER NOT NULL DEFAULT 1, FOREIGN KEY(organization_id) REFERENCES organizations(id))");
    $db->exec("CREATE TABLE IF NOT EXISTS consultations (
        id $pk, ref VARCHAR(32) NOT NULL UNIQUE, request_hash CHAR(64) NOT NULL UNIQUE,
        payload_hash CHAR(64) NOT NULL, token_hash CHAR(64) NOT NULL,
        company VARCHAR(150) NOT NULL, name VARCHAR(150) NOT NULL, email VARCHAR(150) NOT NULL, phone VARCHAR(25) NOT NULL,
        product VARCHAR(32) NOT NULL, team_size VARCHAR(80) NOT NULL, dependents VARCHAR(80) NOT NULL,
        timing VARCHAR(80) NOT NULL, benefits TEXT NOT NULL, message TEXT NOT NULL, consent_at DATETIME NOT NULL,
        status VARCHAR(20) NOT NULL, summary TEXT NOT NULL, assigned_to INTEGER NULL, organization_id INTEGER NULL,
        created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL,
        FOREIGN KEY(organization_id) REFERENCES organizations(id), FOREIGN KEY(assigned_to) REFERENCES members(id))");
    $db->exec("CREATE TABLE IF NOT EXISTS consultation_history (
        id $pk, consultation_id INTEGER NOT NULL, status VARCHAR(20) NOT NULL, note TEXT NOT NULL,
        actor VARCHAR(64) NOT NULL, changed_at DATETIME NOT NULL, FOREIGN KEY(consultation_id) REFERENCES consultations(id))");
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
    if (authenticated()) return ['id'=>(int)$_SESSION['admin_id'],'name'=>$_SESSION['admin_username'],'role'=>'admin','organization_id'=>null];
    if (!isset($_SESSION['member'])) return null;
    $user = ws_query($db,'SELECT id,name,role,organization_id FROM members WHERE id=? AND active=1 AND revision=?',
        [$_SESSION['member'],$_SESSION['revision']])->fetch();
    if (!$user || time()-$_SESSION['last_activity']>1800 || time()-$_SESSION['login_at']>28800) {
        $_SESSION=[];
        return null;
    }
    $_SESSION['last_activity']=time();
    return $user;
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
    $member=ws_query($db,'SELECT id,revision,password_hash FROM members WHERE email=? AND active=1',[$email])->fetch();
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

function ws_history(PDO $db, int $id, string $status, string $note, string $actor,string $time): void
{
    ws_query($db,'INSERT INTO consultation_history (consultation_id,status,note,actor,changed_at) VALUES (?,?,?,?,?)',[$id,$status,$note,$actor,$time]);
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
        register_login_failure($db,$limit);
        $now=gmdate('Y-m-d H:i:s');
        $db->beginTransaction();
        ws_query($db,"INSERT INTO consultations(company,name,email,phone,product,team_size,dependents,timing,benefits,message,organization_id,
            ref,request_hash,payload_hash,token_hash,consent_at,created_at,updated_at,status,summary)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new','')",[...$values,$ref,$request,$digest,hash('sha256',$token),$now,$now,$now]);
        ws_history($db,(int)$db->lastInsertId(),'new','',$organization ? 'hr:'.$user['id'] : 'public',$now);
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

function ws_data(PDO $db,array $user): never
{
    $role=$user['role'];
    $admin=$role==='admin';
    $org=$user['organization_id'];
    $organizations=$users=$cases=[];
    if ($admin || $org) $organizations=ws_query($db,'SELECT id,name,benefits,guide FROM organizations'.($admin?'':' WHERE id=?').' ORDER BY name',$admin?[]:[$org])->fetchAll();
    if ($admin) $users=ws_query($db,'SELECT id,name,email,role,organization_id,active FROM members ORDER BY name')->fetchAll();
    if (in_array($role,['admin','consultant','hr'],true)) {
        [$where,$args]=match($role){
            'admin'=>['',[]], 'consultant'=>[' WHERE assigned_to=?',[$user['id']]], 'hr'=>[' WHERE organization_id=?',[$org]]
        };
        $cases=ws_query($db,'SELECT id,ref,company,name,email,phone,product,team_size AS size,dependents,timing,benefits,message,status,summary,assigned_to,organization_id,created_at,updated_at FROM consultations'.$where.' ORDER BY updated_at DESC,id DESC',$args)->fetchAll();
        $note=$role==='hr'?"'' AS note":'h.note';
        $events=ws_query($db,"SELECT h.consultation_id,h.status,h.changed_at AS `at`,$note FROM consultation_history h JOIN consultations c ON c.id=h.consultation_id".$where.' ORDER BY h.id',$args);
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
    $done=count(array_filter($cases,fn($c)=>$c['status']==='done'));
    respond(['ok'=>true,'organizations'=>$organizations,'users'=>$users,'cases'=>$cases,
        'reports'=>['total'=>count($cases),'open'=>count($cases)-$done,'done'=>$done]]);
}

function ws_organization_exists(PDO $db,?int $id): void
{
    if ($id && !ws_query($db,'SELECT id FROM organizations WHERE id=?',[$id])->fetchColumn()) fail('Perusahaan tidak ditemukan.',404);
}

function ws_admin(PDO $db,string $action,array $data): never
{
    switch ($action) {
        case 'workspace_organization':
            $values=[ws_text($data,'name',150,true),ws_text($data,'benefits',8000),ws_text($data,'guide',8000)];
            if (isset($data['id'])) {
                $id=ws_id($data,'id'); ws_organization_exists($db,$id);
                ws_query($db,'UPDATE organizations SET name=?,benefits=?,guide=? WHERE id=?',[...$values,$id]);
            } else {
                ws_query($db,'INSERT INTO organizations(name,benefits,guide) VALUES(?,?,?)',$values);
                $id=(int)$db->lastInsertId();
            }
            break;
        case 'workspace_user':
            $role=ws_text($data,'role',20,true);
            if (!in_array($role,['hr','employee','consultant'],true)) fail('Peran tidak tersedia.');
            $org=$role==='consultant'?null:ws_id($data,'organization_id');
            ws_organization_exists($db,$org);
            $password=$data['password']??null;
            if (!is_string($password) || mb_strlen(trim($password))<12 || strlen($password)>72 || str_contains($password,"\0")) fail('Gunakan minimal 12 karakter dan maksimal 72 byte.');
            ws_query($db,'INSERT INTO members(name,email,password_hash,role,organization_id) VALUES(?,?,?,?,?)',
                [ws_text($data,'name',150,true),ws_email($data),password_hash($password,PASSWORD_DEFAULT),$role,$org]);
            $id=(int)$db->lastInsertId();
            break;
        case 'workspace_access':
            $id=ws_id($data,'id');
            if (!is_bool($data['active']??null)) fail('Status akses tidak valid.');
            if (!ws_query($db,'UPDATE members SET active=?,revision=revision+1 WHERE id=?',[(int)$data['active'],$id])->rowCount()) fail('Akun tidak ditemukan.',404);
            break;
        case 'workspace_assign':
            $id=ws_id($data,'id');$staff=ws_id($data,'assigned_to',true);$org=ws_id($data,'organization_id',true);
            ws_organization_exists($db,$org);
            if ($staff && !ws_query($db,"SELECT id FROM members WHERE id=? AND role='consultant' AND active=1",[$staff])->fetchColumn()) fail('Konsultan tidak tersedia.');
            if (!ws_query($db,'SELECT id FROM consultations WHERE id=?',[$id])->fetchColumn()) fail('Pengajuan tidak ditemukan.',404);
            ws_query($db,'UPDATE consultations SET assigned_to=?,organization_id=?,updated_at=? WHERE id=?',[$staff,$org,gmdate('Y-m-d H:i:s'),$id]);
            break;
        default: fail('Aksi tidak ditemukan.',404);
    }
    log_action($db,$action,'workspace',$id);
    respond(['ok'=>true]);
}

function ws_update(PDO $db,array $data,array $user): never
{
    if (!in_array($user['role'],['admin','consultant'],true)) fail('Akses ditolak.',403);
    $id=ws_id($data,'id'); $status=ws_text($data,'status',20,true);
    if (!in_array($status,['new','review','waiting','consulting','summary','done'],true)) fail('Status tidak dikenal.');
    $note=ws_text($data,'note',4000);
    $summary=ws_text($data,'summary',4000,$status==='done');
    $filter=$user['role']==='admin'?'':' AND assigned_to=?';
    $args=$filter?[$id,$user['id']]:[$id];
    $now=gmdate('Y-m-d H:i:s');
    $db->beginTransaction();
    ws_query($db,'UPDATE consultations SET status=?,summary=?,updated_at=? WHERE id=?'.$filter,[$status,$summary,$now,...$args]);
    if (!ws_query($db,'SELECT id FROM consultations WHERE id=?'.$filter,$args)->fetchColumn()) {
        $db->rollBack(); fail('Pengajuan tidak ditemukan.',404);
    }
    ws_history($db,$id,$status,$note,$user['role'].':'.$user['id'],$now);
    $db->commit();
    respond(['ok'=>true]);
}

function workspace_dispatch(PDO $db,string $action): never
{
    $read=in_array($action,['workspace_session','workspace_data'],true);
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
    if (!hash_equals(csrf_token(),$_SERVER['HTTP_X_CSRF_TOKEN']??'')) fail('Muat ulang portal dan coba lagi.',419);
    if ($action==='workspace_logout') {destroy_admin_session();respond(['ok'=>true]);}
    if ($action==='workspace_update') ws_update($db,$input,$user);
    if ($user['role']!=='admin') fail('Akses ditolak.',403);
    ws_admin($db,$action,$input);
}
