"""Package production files only. Run after npm run build."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys

base = Path(__file__).resolve().parents[1]
dist = base / 'dist'
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / 'Downloads'
out.mkdir(parents=True, exist_ok=True)
archive = out / 'neoagency-cpanel.zip'
files = {
    'public_html/.htaccess': base / 'hosting/.htaccess',
    'public_html/api/index.php': base / 'hosting/index.php',
    'neo-private/api/config.example.php': base / 'hosting/config.example.php',
    'neo-private/src/data/catalog.json': base / 'src/data/catalog.json',
}
for name in ('index.php','questions.php','resources.php','workspace.php'):
    files['neo-private/api/'+name] = base / 'api' / name
vendor = base / 'api/vendor'
for path in vendor.rglob('*'):
    if path.is_file() and (path.suffix == '.php' or path.name == 'LICENSE'):
        files['neo-private/api/vendor/'+path.relative_to(vendor).as_posix()] = path
for path in dist.rglob('*'):
    if not path.is_file():
        continue
    relative = path.relative_to(dist).as_posix()
    if path.suffix not in {'.ttf','.webp','.js','.html','.css','.txt','.png','.woff','.jpeg','.jpg','.woff2'}:
        raise ValueError(relative)
    files['public_html/'+relative] = path
with ZipFile(archive.with_suffix('.tmp'), 'w', ZIP_DEFLATED) as z:
    for name, path in sorted(files.items()):
        if path.is_symlink() or not path.resolve().is_relative_to(base):
            raise ValueError(name)
        z.write(path,name)
    z.writestr('neo-private/.htaccess','Require all denied\n')
    z.writestr('public_html/api/uploads/.htaccess','Options -Indexes\n<FilesMatch "(?i)\\.(php[0-9]?|phtml|phar)$">\nRequire all denied\n</FilesMatch>\n')
with ZipFile(archive.with_suffix('.tmp')) as z:
    assert z.testzip() is None
    for path in ['public_html/index.html','neo-private/api/vendor/autoload.php','neo-private/api/vendor/phpmailer/phpmailer/src/PHPMailer.php']:
        assert z.getinfo(path).file_size > 0
    assert not any(any(key in name.lower() for key in ['config.local','.sqlite','info-akun','.env','node_modules','/storage/']) for name in z.namelist())
    print(len(z.namelist()),'files verified')
archive.with_suffix('.tmp').replace(archive)
print(archive, archive.stat().st_size, 'bytes')
