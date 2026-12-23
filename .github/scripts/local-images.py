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
limit = 880*1024**2-size
import os
history = Path(os.environ.get('RUNNER_TEMP','/tmp')) / 'ferosa-attempts'
tried = set(history.read_text().splitlines()) if history.exists() else set()
prior = folder/'image-progress.json'
pending = json.loads(prior.read_text()).get('remaining',0) if prior.is_file() else 0
budget = min(160000,max(8192,int(0.96*limit/max(1,pending))))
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
    if dest.stem in tried:
        return url
    tried.add(dest.stem)
    attempts += 1
    try:
        with Image.open(io.BytesIO(download(url)),formats=['JPEG','PNG','WEBP','GIF']) as im:
            if getattr(im,'is_animated',False) or min(im.size)<8:
                return url
            im.thumbnail((1200,1200),Image.Resampling.LANCZOS)
            image = ImageOps.exif_transpose(im).convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
            for edge, quality in [(1200,81),(900,78),(720,76),(560,74),(440,72)]:
                image.thumbnail((edge,edge), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                image.save(buf,'WEBP',quality=quality,method=4)
                if buf.tell() <= budget:
                    break
            if buf.tell()>limit:
                limit=0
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
from urllib.parse import quote

def supplier_images(source):
    # Match the storefront's expandPart defaults, including explicit no-photo entries.
    header = re.match(r'\s*\(window\.CATALOG_PARTS[^\n]*?\]\s*=\s*', source)
    if not header:
        return source
    start = header.end()
    try:
        raw, end = json.JSONDecoder().raw_decode(source, start)
    except ValueError:
        return source
    rows, defaults = (raw, {}) if isinstance(raw, list) else (raw.get('i', []), raw.get('d', {}))
    if 'img' in defaults:
        return source
    changed = False
    for item in random.sample(rows, len(rows)):
        sku = item.get('sku', defaults.get('sku'))
        supplier = item.get('supplier', defaults.get('supplier'))
        if not sku or 'img' in item or 'beadsmith' not in str(supplier).lower():
            continue
        url = 'https://www.beadsmith.com/site/Product_Images/' + quote(str(sku), safe="!~*'()") + '_00.default.jpg'
        if url not in cache:
            cache[url] = local(url)
        if cache[url] == url:
            remaining.add(url)
        else:
            item['img'] = cache[url]
            changed = True
    if not changed:
        return source
    return source[:start] + json.dumps(raw, ensure_ascii=False, separators=(',', ':')) + source[end:]

catalog_changed = False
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
    new = pattern.sub(replace, supplier_images(old))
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
        catalog_changed = True

# Invalidate the storefront's IndexedDB department snapshots after URL changes.
if catalog_changed:
    catalog = Path('catalog-data.js')
    raw = catalog.read_text()
    revision = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
    catalog.write_text(re.sub(r'("published"\s*:\s*")[^"]*"',lambda m:m[1]+revision+'"',raw,count=1))
print(f'{saved} images saved from {attempts} attempts')

report = dict(done=len(local_refs), remaining=len(remaining), saved=saved,
              attempted=attempts, limited=limit<=0, updated=datetime.datetime.now(datetime.timezone.utc).isoformat())
status = folder / 'image-progress.json'
if status.is_symlink():
    raise ValueError('Invalid status path')
if attempts or not status.exists() or any(json.loads(status.read_text()).get(k)!=report[k] for k in ('done','remaining','limited')):
    status.write_text(json.dumps(report)+'\n')

history.write_text('\n'.join(tried))
if os.environ.get('GITHUB_OUTPUT'):
    with open(os.environ['GITHUB_OUTPUT'],'a') as output:
        print('more='+str(bool(remaining and attempts and limit>0)).lower(),file=output)

# Include previous batches so the admin's separate product store can resolve URLs.
index = folder / 'available.json'
if index.is_symlink():
    raise ValueError('Invalid image index')
index.write_text(json.dumps(sorted(f.stem for f in folder.glob('*.webp')
    if re.fullmatch('[0-9a-f]{32}', f.stem) and f.is_file() and not f.is_symlink()), separators=(',', ':')))
