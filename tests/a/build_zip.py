"""Build the agreed commit only. Run from the repository root."""
import argparse
import json
from pathlib import Path
import subprocess
from zipfile import ZipFile, ZIP_DEFLATED

parser = argparse.ArgumentParser()
parser.add_argument('revision', help='Dohodnutý commit po integrácii')
parser.add_argument('surname', help='Potvrdené priezvisko')
args = parser.parse_args()
if not args.surname.replace('-', '').isalpha():
    parser.error('Neplatné priezvisko')


def git(*command):
    return subprocess.check_output(['git', *command])


sha = git('rev-parse', '--verify', '--end-of-options', args.revision + '^{commit}').decode().strip()
files = {}
allowed = {'.html', '.css', '.js', '.mjs', '.webmanifest', '.json', '.png', '.svg',
           '.webp', '.ico', '.jpg', '.jpeg', '.woff', '.woff2', '.ttf', '.md', '.pdf'}
for row in git('ls-tree', '-rz', sha).split(b'\0'):
    if not row:
        continue
    metadata, raw = row.split(b'\t', 1)
    name = raw.decode()
    path = Path(name)
    if path.parts[0] in ('tests', 'tmp', 'node_modules') or any(part.startswith('.') for part in path.parts):
        continue
    if name == 'PROMPTS.md':
        continue
    if (path.suffix.lower() not in allowed or not metadata.startswith(b'100') or
            any(word in name.lower() for word in ('secret', 'credential', 'token', 'private-key'))):
        parser.error('Skontroluj súbor pred balením: ' + name)
    files[name] = git('cat-file', 'blob', metadata.split()[-1].decode())

logs = ['docs/prompts-a.md', 'docs/prompts-b.md']
required = {'index.html', 'README.md', 'data/a.json', 'data/b.json', *logs}
missing = required.difference(files)
if missing:
    parser.error('Chýbajú súbory: ' + ', '.join(sorted(missing)))
puzzles = json.loads(files['data/a.json']) + json.loads(files['data/b.json'])
if len(puzzles) != 18 or len({p['id'] for p in puzzles}) != 18:
    parser.error('Skontroluj počet a ID úloh')
files['PROMPTS.md'] = b'\n\n'.join(files[name] for name in logs)
target = Path('ZZ_' + args.surname + '.zip')
with ZipFile(target, 'x', ZIP_DEFLATED) as archive:
    for name, data in files.items():
        archive.writestr(name, data)
with ZipFile(target) as archive:
    if archive.testzip() is not None or set(archive.namelist()) != files.keys():
        raise ValueError('Chyba kontroly ZIP')
print(target, sha)
