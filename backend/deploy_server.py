"""Run on the authorized ShenaAI host. Keeps secret values in memory only."""
import http.client
import json
import os
import shutil
import socket
import subprocess
import time
from pathlib import Path
from urllib.request import urlopen

class Docker(http.client.HTTPConnection):
    def __init__(self):super().__init__('localhost',timeout=45)
    def connect(self):
        self.sock=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
        self.sock.connect('/var/run/docker.sock')

def docker(method,path,data=None):
    c=Docker();c.request(method,path,body=json.dumps(data) if data is not None else None,headers={'Content-Type':'application/json'});r=c.getresponse();body=r.read();c.close()
    if r.status>=400:raise RuntimeError('Docker request failed: '+str(r.status)+' '+body[:300].decode())
    return json.loads(body) if body else None

name='cml3366-api'
source=docker('GET','/containers/shenaai_app/json')
existing=None
try:existing=docker('GET','/containers/'+name+'/json')
except RuntimeError:pass
stamp=time.strftime('%Y%m%d-%H%M%S')
old_name=None
if existing:
    old_name=name+'-rollback-'+stamp
    docker('POST','/containers/'+name+'/stop?t=15')
    docker('POST','/containers/'+name+'/rename?name='+old_name)

mounts=[]
for m in source['Mounts']:
    if m['Type']=='bind':
        mounts.append({'Type':'bind','Source':m['Source'],'Target':m['Destination'],'ReadOnly':True})
mounts.append({'Type':'bind','Source':'/opt/cml3366/backend','Target':'/app/cml3366','ReadOnly':True})
config={
  'Image':source['Image'],'Entrypoint':source['Config']['Entrypoint'],
  'Cmd':['uvicorn','cml3366.api:app','--host','0.0.0.0','--port','8000','--workers','1'],
  'WorkingDir':'/app','User':source['Config']['User'],'Env':source['Config']['Env']+['PYTHONDONTWRITEBYTECODE=1'],
  'Healthcheck':{'Test':['CMD','python','-c',"import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/v1/health',timeout=4).read()"],
    'Interval':30000000000,'Timeout':5000000000,'StartPeriod':15000000000,'Retries':3},
  'ExposedPorts':{'8000/tcp':{}},
  'HostConfig':{'NetworkMode':source['HostConfig']['NetworkMode'],'Mounts':mounts,
    'PortBindings':{'8000/tcp':[{'HostIp':'127.0.0.1','HostPort':'8011'}]},
    'RestartPolicy':{'Name':'unless-stopped'},'Memory':384*1024*1024,'NanoCpus':500000000,
    'CapDrop':['ALL'],'SecurityOpt':['no-new-privileges:true'],
    'LogConfig':{'Type':'json-file','Config':{'max-size':'10m','max-file':'3'}}}
}
created=docker('POST','/containers/create?name='+name,config)
docker('POST','/containers/'+created['Id']+'/start')
healthy=False
for i in range(25):
    try:
        with urlopen('http://127.0.0.1:8011/v1/health',timeout=3) as r:healthy=json.load(r).get('status')=='ok'
        if healthy:break
    except Exception:time.sleep(1)
if not healthy:
    docker('POST','/containers/'+name+'/stop?t=5')
    if old_name:
        docker('POST','/containers/'+name+'/rename?name='+name+'-failed-'+stamp)
        docker('POST','/containers/'+old_name+'/rename?name='+name)
        docker('POST','/containers/'+name+'/start')
    raise RuntimeError('New personal API failed health check; original ShenaAI service unchanged.')

vhost=Path('/www/server/panel/vhost/nginx/0.shenaai_api.conf')
original=vhost.read_text()
marker='# CML3366 personal site API'
if marker not in original:
    needle='    server_name shenaai.cc api.shenaai.cc;'
    start=original.index('server {',original.index(needle)+len(needle))
    at=original.index(needle,start)+len(needle)
    addition='''
    # CML3366 personal site API
    location ^~ /cml-api/ {
        proxy_pass http://127.0.0.1:8011/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 5s;
        proxy_read_timeout 25s;
        client_max_body_size 64k;
    }
'''
    backup=vhost.with_name(vhost.name+'.cml-backup-'+stamp)
    shutil.copy2(vhost,backup)
    vhost.write_text(original[:at]+addition+original[at:])
check=subprocess.run(['nginx','-t'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,universal_newlines=True)
if check.returncode:
    vhost.write_text(original)
    raise RuntimeError('Nginx validation failed; original config restored: '+check.stderr[-500:])
subprocess.run(['nginx','-s','reload'],check=True)
print(json.dumps({'service':name,'health':'ok','rollback_container':old_name,'external_path':'https://shenaai.cc/cml-api/v1/health'}))
