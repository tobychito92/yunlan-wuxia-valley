from pathlib import Path
import gzip,base64,re,json,struct,sys
def packed(path):
    text=Path(path).read_text()
    raw=gzip.decompress(base64.b64decode(re.search(r"const yunlanTravelerGLB='([^']+)';",text)[1]))
    n=struct.unpack_from('<I',raw,12)[0]
    return json.loads(raw[20:20+n]),raw[28+n:]
a,x=packed(sys.argv[1]);b,y=packed(sys.argv[2])
for k in ('nodes','meshes','materials','skins','images','textures','samplers','scenes'):
    assert a[k]==b[k],k
for k in ('animations','bufferViews','accessors'):
    assert a[k]==b[k][:len(a[k])],k
assert x==y[:len(x)],'prior GLB buffers changed'
assert len(a['animations'])==33 and len(b['animations'])==35
assert [v['name'] for v in b['animations'][-2:]]==['TurnLeft','TurnRight']
for v in b['animations'][-2:]:
    paths={ch['target']['path'] for ch in v['channels']};assert 'rotation' in paths and 'translation' in paths
print('PASS Blender turn clips appended; all previous animations, bones, face, textures and mesh bytes unchanged')
