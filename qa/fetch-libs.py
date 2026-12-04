"""QA 전용: 이 컨테이너에 없는 Chromium 공유 라이브러리를 Debian trixie 에서 받아
.libs/ 아래에 풀어 둡니다(루트 권한 없이 Playwright 스크린샷을 찍기 위한 용도).
사용: python3 qa/fetch-libs.py [추가패키지...]
"""
import os, re, subprocess, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIBDIR = os.path.join(ROOT, '.libs')
POOL = os.path.join(LIBDIR, 'pool')
SUITE = os.environ.get('DEB_SUITE', 'trixie')

BASE_PKGS = """
libnspr4 libnss3 libsqlite3-0 libatk1.0-0 libatk-bridge2.0-0 libatspi2.0-0
libcairo2 libpixman-1-0 libpng16-16 libxcb1 libxcb-render0 libxcb-shm0 libxrender1 libxext6
libfontconfig1 libfreetype6 libbrotli1 libexpat1 libharfbuzz0b libgraphite2-3
libfribidi0 libthai0 libdatrie1 libpango-1.0-0 libpangocairo-1.0-0 libpangoft2-1.0-0
libcups2 libdbus-1-3 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libxkbcommon0
libasound2t64 libasound2 libglib2.0-0 libpcre2-8-0 libffi8 libsystemd0 liblzma5
libzstd1 libbz2-1.0 liblz4-1 libgcrypt20 libgpg-error0 libselinux1 libuuid1 libblkid1
libmount1 libcap2 libxau6 libxdmcp6 libbsd0 libmd0 libxi6 libxtst6 libdrm2 libudev1
libdeflate0 libjpeg62-turbo libbrotli1 libwebp7 libsharpyuv0
""".split()


def resolve(pkg):
    url = f'https://packages.debian.org/{SUITE}/amd64/{pkg}/download'
    try:
        html = urllib.request.urlopen(url, timeout=30).read().decode('utf-8', 'ignore')
    except Exception as e:
        print('  resolve fail', pkg, e)
        return None
    m = re.search(r'href="(https?://[^"]+?\.deb)"', html)
    return m.group(1) if m else None


def fetch(pkg):
    url = resolve(pkg)
    if not url:
        return False
    name = url.rsplit('/', 1)[-1]
    dest = os.path.join(POOL, name)
    if not os.path.exists(dest):
        try:
            with urllib.request.urlopen(url, timeout=120) as r, open(dest, 'wb') as f:
                f.write(r.read())
        except Exception as e:
            print('  download fail', pkg, e)
            return False
    out = os.path.join(LIBDIR, 'root')
    subprocess.run(['dpkg-deb', '-x', dest, out], check=True)
    print('  ok', pkg, name)
    return True


def missing_libs(binary, libdir):
    env = dict(os.environ, LD_LIBRARY_PATH=f'{libdir}/root/usr/lib/x86_64-linux-gnu:{libdir}/root/lib/x86_64-linux-gnu')
    out = subprocess.run(['ldd', binary], env=env, capture_output=True, text=True).stdout
    return sorted({l.split()[0] for l in out.splitlines() if 'not found' in l})


if __name__ == '__main__':
    os.makedirs(POOL, exist_ok=True)
    for p in BASE_PKGS + sys.argv[1:]:
        fetch(p)
    chrome = '/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome'
    shell = '/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell'
    for b in (shell, chrome):
        print(b.rsplit('/', 1)[-1], 'missing:', missing_libs(b, LIBDIR))
