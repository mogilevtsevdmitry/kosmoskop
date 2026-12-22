from array import array
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import gzip, json, os, webbrowser
from functools import lru_cache, partial
from urllib.parse import unquote
from datetime import date
os.chdir(os.path.dirname(os.path.abspath(__file__)))
with open('public/minor.json') as f:
    physical = json.load(f)
tables = []
for filename in ('num.gz','un.gz','COMET'):
    with (gzip.open if filename.endswith('.gz') else open)(filename,'rb') as f:
        f.readline()
        f.readline()
        data=f.read()
        # Keep a compact fixed-width identifier index alongside the original rows.
        width = (24, 13, 44)[len(tables)]
        offsets = array('I')
        names = bytearray()
        pos = 0
        while pos < len(data):
            offsets.append(pos)
            names.extend(data[pos:pos+width].lower())
            end = data.find(b'\n', pos)
            if end < 0: break
            pos = end + 1
        tables.append((data, names, offsets, width))

def search(term):
    found=[]
    for k,(data,lower,offsets,width) in enumerate(tables):
        # Match only identifiers, never the numerical elements.
        key=term.lower().encode()
        pos=0
        while (idx:=lower.find(key,pos))>=0:
            row=idx//width
            pos=(row+1)*width
            if idx+len(key)>pos: continue
            start=offsets[row]
            name=data[start:start+width].decode(errors='replace').strip()
            if k==0 and term.isdigit() and name.split()[0]!=term: continue
            epoch,a,e,i,w,node,M=map(float,data[start+width:start+width+82].split()[:7])
            if k==2:
                t=int(M)
                epoch=(date(t//10000,t//100%100,1)-date(2000,1,1)).days+M%100-1.5
                a=a/(1-e) if e!=1 else a
                M=0
            else: epoch-=51544.5
            designation = (name.split()[0] if k == 0 else
                           name.split('/')[0].split('(')[0].strip() if k == 2 else name)
            found.append([name,a,e,i,w,node,M,epoch,k,physical.get(designation)])
            if len(found)==30:return found
    return found

@lru_cache(maxsize=512)
def search_json(query):
    term=unquote(query).strip()
    return json.dumps(search(term) if 0<len(term)<=43 else []).encode()


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith('/search?'):return super().do_GET()
        body=search_json(self.path[8:])
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(body)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler, directory='public'))
    url='http://127.0.0.1:%s/'%server.server_port
    print(url,flush=True)
    webbrowser.open(url)
    server.serve_forever()
