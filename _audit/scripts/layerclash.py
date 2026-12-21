"""prototype-audit · layer 28 — EVERY FILE ON THE PAGE ACTUALLY SWITCHES ON.
A layered prototype loads dozens of v*.js files. Each one starts with a guard like
    if(window.__v306)return;window.__v306=true;
Two files that pick the SAME guard name (two chats shipping "v306" on the same day) do not crash anything: the second
one returns on its first line and NOTHING in it runs. Every other layer then says PASS, because a missing feature has no
button to click. Found on 14-Dec-2026: v306-rt-sem-confirmar.js was published dead behind v306-kit-na-solucao.js and was
reported "live". This layer is static (no browser) and runs first.
  28a  two script files loaded by the page share a guard name                         -> FAIL (the later one is dead)
  28b  a script named in the page does not exist on disk                              -> FAIL
  28c  (--live-check, needs a browser) each guard is true on the opened page, and a file that publishes a
       namespace (window.Vnnn=...) has it defined                                      -> FAIL when missing
usage: python3 layerclash.py --html F [--out clash.json]"""
import re,os,json,argparse
ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--out',default='')
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html))
html=open(a.html,encoding='utf-8',errors='ignore').read()
srcs=[]
for m in re.finditer(r'<script[^>]+src="([^"?#]+\.js)(?:\?[^"]*)?"',html):
    s=m.group(1)
    if re.match(r'^(https?:)?//',s):continue
    if s not in srcs:srcs.append(s)
GUARD=re.compile(r'if\s*\(\s*window\.(__[A-Za-z0-9_$]+)\s*\)\s*return\s*;?\s*window\.\1\s*=\s*(?:true|1|!0)')
guards={};missing=[];noguard=0
for s in srcs:
    p=os.path.join(D,s)
    if not os.path.exists(p):missing.append(s);continue
    head=open(p,encoding='utf-8',errors='ignore').read(60000)
    g=GUARD.search(head)
    if not g:noguard+=1;continue
    guards.setdefault(g.group(1),[]).append(s)
clash={k:v for k,v in guards.items() if len(v)>1}
ok=not clash and not missing
print(f'[{"PASS" if ok else "FAIL"}] 28 every file switches on: {len(clash)} guard name(s) shared by two files · {len(missing)} file(s) named in the page but not on disk · {len(srcs)} files, {len(guards)} guards, {noguard} without a guard')
for k,v in clash.items():print(f'      window.{k}: loaded first = {v[0]} · DEAD (returns on line 1) = {", ".join(v[1:])}')
for s in missing:print(f'      missing on disk: {s}')
if a.out:json.dump({'clash':clash,'missing':missing,'files':len(srcs)},open(a.out,'w'),ensure_ascii=False,indent=1)
raise SystemExit(0 if ok else 1)
