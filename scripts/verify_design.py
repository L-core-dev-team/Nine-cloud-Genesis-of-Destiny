#!/usr/bin/env python3
"""Check design package integrity; NOT a game/runtime/production test."""
from pathlib import Path
import json, re
root = Path(__file__).resolve().parents[1]

def require(condition, message):
    if not condition:
        raise SystemExit(f"FAIL: {message}")

required = ['README.md','AGENTS.md','CLAUDE.md','docs/design/FINAL.md','docs/execution/ROADMAP.md','docs/execution/F0-KICKOFF.md','docs/execution/STATUS.md','docs/research/SOURCES.md','examples/fate-fixture.json','docs/execution/HANDOFF.md','docs/execution/PLAYTEST-PROTOCOL.md']
for p in required:
    require((root / p).is_file(), p)
mds = [p for p in root.rglob('*.md') if '.git' not in p.relative_to(root).parts and 'node_modules' not in p.relative_to(root).parts]
links = 0
for p in mds:
    for link in re.findall(r'\[[^\]]+\]\(([^)]+)\)', p.read_text(encoding='utf-8')):
        if '://' in link or link.startswith('#') or link.startswith('mailto:'):
            continue
        target = link.split('#', 1)[0]
        require((p.parent / target).exists(), f'{p.relative_to(root)} -> {target}')
        links += 1
f = json.loads((root / 'examples/fate-fixture.json').read_text(encoding='utf-8'))
require(f['fixtureOnly'] is True and f['canonStatus'] == 'NON_CANON_SANDBOX', 'fixture designation')
refs = {f"{d['id']}@{d['version']}" for d in f['definitions']}
require(len(refs) == len(f['definitions']), 'duplicate definition')
require(f['pool']['currency'] == 'NONE', 'non-free fixture')
entries = f['pool']['entries']
require(all(f"{e['id']}@{e['version']}" in refs and type(e['weight']) is int and e['weight'] >= 0 for e in entries), 'invalid pool entry')
require(len({f"{e['id']}@{e['version']}" for e in entries}) == len(entries), 'duplicate pool entry')
require(sum(e['weight'] for e in entries) > 0, 'empty effective pool')
for r in f['resonances']:
    require(bool(r['requiredDefinitionRefs']) and set(r['requiredDefinitionRefs']) <= refs, 'invalid resonance reference')
print(f'PASS: {len(required)} required files; {len(mds)} Markdown files; {links} local links; synthetic fixture reference integrity. Runtime NOT_RUN.')
