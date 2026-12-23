import hashlib, io, ipaddress, json, re, socket, subprocess, warnings
from pathlib import Path
from urllib.parse import urlsplit, urljoin
from PIL import Image, ImageOps

folder = Path('img')
folder.mkdir(exist_ok=True)
if folder.is_symlink():
    raise ValueError('Invalid image directory')
files = [Path('catalog-data.js'), Path('legacy-data.js'), *sorted(Path('data').rglob('*.js'))]
pattern = re.compile(r'("(?:img|imgAlt|image|imageUrl|photo|thumbnail)"\s*:\s*)("(?:\\.|[^"\\])*")')
Image.MAX_IMAGE_PIXELS = 24000000
warnings.simplefilter('error', Image.DecompressionBombWarning)
size = sum(p.stat().st_size for p in Path('.').rglob('*') if '.git' not in p.parts and p.is_file() and not p.is_symlink())
limit = min(180*1024**2-sum(p.stat().st_size for p in folder.glob('*.webp')), 880*1024**2-size)
cache = {}
attempts = saved = 0

def download(url):
    for _ in range(4):
        u = urlsplit(url)
        host = u.hostname or ''
        if u.scheme not in ('http','https') or u.username is not None or u.port not in (None,80,443) or not re.fullmatch('[a-z0-9.-]+',host):
            raise ValueError()
        port = u.port or (443 if u.scheme=='https' else 80)
        ip = ipaddress.ip_address(socket.gethostbyname(host))
        if not ip.is_global or ip.is_multicast:
            raise ValueError()
        target = u._replace(netloc=host+':'+str(port),fragment='').geturl()
        raw = subprocess.check_output(['curl','-q','-s','--noproxy','*','--proto','=http,https','--resolve',f'{host}:{port}:{ip}','--max-time','10','--max-filesize','10000000','-i','--url',target],timeout=12)
        header, body = raw.split(b'\r\n\r\n',1)
        status = int(header.split()[1])
        if status == 200:
            return body
        if status not in (301,302,303,307,308):
            raise ValueError()
        url = urljoin(url,re.search(br'(?im)^location:\s*([^\r\n]+)', header)[1].decode().strip())
    raise ValueError()

def local(url):
    global attempts, saved, limit
    dest = folder / (hashlib.sha256(url.encode()).hexdigest()[:32]+'.webp')
    if dest.is_symlink():
        return url
    if dest.is_file() and dest.stat().st_size:
        return str(dest)
    if attempts >= 250 or limit <= 0 or time.monotonic() >= deadline:
        return url
    attempts += 1
    try:
        with Image.open(io.BytesIO(download(url)),formats=['JPEG','PNG','WEBP','GIF']) as im:
            if getattr(im,'is_animated',False) or min(im.size)<8:
                return url
            im.thumbnail((1200,1200),Image.Resampling.LANCZOS)
            image = ImageOps.exif_transpose(im).convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
            buf = io.BytesIO()
            image.save(buf,'WEBP',quality=81,method=5)
            if buf.tell()>limit:
                return url
            dest.write_bytes(buf.getvalue())
            limit -= buf.tell()
            saved += 1
            return str(dest)
    except Exception:
        dest.unlink(missing_ok=True)
        return url

def replace(m):
    url = json.loads(m[2])
    if not url.startswith(('https://','http://','//')):
        return m[0]
    key = 'https:'+url if url.startswith('//') else url
    if urlsplit(key).hostname in ('ferosah.com','www.ferosah.com'):
        return m[0]
    if key not in cache:
        cache[key] = local(key)
    return m[1]+json.dumps(cache[key]) if cache[key]!=key else m[0]

import random, time, datetime
deadline = time.monotonic()+900
local_refs, remaining = set(), set()
random.shuffle(files)
for path in files:
    if not path.is_file() or path.is_symlink():
        continue
    old = path.read_bytes().decode()
    if attempts < 250 and limit > 0:
        matches = list(pattern.finditer(old))
        random.shuffle(matches)
        for match in matches:
            replace(match)
            if attempts >= 250 or limit <= 0:
                break
    new = pattern.sub(replace, old)
    for m in pattern.finditer(new):
        value = json.loads(m[2])
        if re.fullmatch(r'img/[a-f0-9]{32}\.webp', value):
            local_refs.add(value)
        elif value.startswith(('https://','http://','//')):
            value = 'https:'+value if value.startswith('//') else value
            if urlsplit(value).hostname not in ('ferosah.com','www.ferosah.com'):
                remaining.add(value)
    if new != old:
        path.write_bytes(new.encode())
print(f'{saved} images saved from {attempts} attempts')

report = dict(done=len(local_refs), remaining=len(remaining), saved=saved,
              attempted=attempts, limited=limit<=0, updated=datetime.datetime.now(datetime.timezone.utc).isoformat())
status = folder / 'image-progress.json'
if status.is_symlink():
    raise ValueError('Invalid status path')
if attempts or not status.exists() or any(json.loads(status.read_text()).get(k)!=report[k] for k in ('done','remaining','limited')):
    status.write_text(json.dumps(report)+'\n')
