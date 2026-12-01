#!/usr/bin/env python3
"""Check design package integrity; NOT a game/runtime/production test."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
required=['README.md','AGENTS.md','CLAUDE.md','docs/design/FINAL.md','docs/execution/ROADMAP.md','docs/execution/F0-KICKOFF.md','docs/execution/STATUS.md','docs/research/SOURCES.md','examples/fate-fixture.json']
for p in required: assert (root/p).is_file(),p
mds=list(root.rglob('*.md')); links=0
for p in mds:
    for link in re.findall(r'\[[^\]]+\]\(([^)]+)\)',p.read_text(encoding='utf-8')):
        if '://' in link or link.startswith('#') or link.startswith('mailto:'): continue
        target=link.split('#',1)[0]
        assert (p.parent/target).exists(),f'{p.relative_to(root)} -> {target}'
        links+=1
f=json.loads((root/'examples/fate-fixture.json').read_text())
assert f['fixtureOnly'] and f['canonStatus']=='NON_CANON_SANDBOX'
refs={f"{d['id']}@{d['version']}" for d in f['definitions']}
assert len(refs)==len(f['definitions'])
assert f['pool']['currency']=='NONE'
assert all(f"{e['id']}@{e['version']}" in refs and type(e['weight']) is int and e['weight']>=0 for e in f['pool']['entries'])
assert sum(e['weight'] for e in f['pool']['entries'])>0
for r in f['resonances']: assert set(r['requiredDefinitionRefs'])<=refs
print(f'PASS: {len(required)} required files; {len(mds)} Markdown files; {links} local links; synthetic fixture reference integrity. Runtime NOT_RUN.')
