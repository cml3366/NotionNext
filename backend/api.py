"""Personal site services, sharing ShenaAI identity and PostgreSQL infrastructure.

Only cml_* tables are owned by this service. No customers, passwords, merchant
keys or existing orders are copied. The original auth service owns credentials.
"""
import hashlib
import secrets
from contextlib import asynccontextmanager
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from shenaai_platform.auth import get_current_user
from shenaai_platform.database import engine, get_db
from shenaai_platform.permissions import is_admin
from shenaai_platform.payment import wechat

SCHEMA = [
    '''CREATE TABLE IF NOT EXISTS cml_posts (
      id UUID PRIMARY KEY, user_id UUID NOT NULL, username TEXT NOT NULL,
      title VARCHAR(120) NOT NULL, body TEXT NOT NULL, category VARCHAR(30) NOT NULL,
      status VARCHAR(16) NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      reviewed_at TIMESTAMPTZ, reviewed_by UUID)''',
    '''CREATE INDEX IF NOT EXISTS cml_posts_status_created ON cml_posts(status,created_at DESC)''',
    '''CREATE TABLE IF NOT EXISTS cml_replies (
      id UUID PRIMARY KEY, post_id UUID NOT NULL REFERENCES cml_posts(id), user_id UUID NOT NULL,
      username TEXT NOT NULL, body TEXT NOT NULL, status VARCHAR(16) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), reviewed_by UUID)''',
    '''CREATE INDEX IF NOT EXISTS cml_replies_post_status ON cml_replies(post_id,status,created_at)''',
    '''CREATE TABLE IF NOT EXISTS cml_reading (
      user_id UUID NOT NULL, book VARCHAR(30) NOT NULL, chapter VARCHAR(10) NOT NULL,
      scroll INTEGER NOT NULL DEFAULT 0, ratio DOUBLE PRECISION NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(user_id,book))''',
    '''CREATE TABLE IF NOT EXISTS cml_reports (
      id UUID PRIMARY KEY, user_id UUID NOT NULL, post_id UUID NOT NULL REFERENCES cml_posts(id),
      reason TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), status TEXT NOT NULL DEFAULT 'pending')''',
    '''CREATE TABLE IF NOT EXISTS cml_audit (
      id BIGSERIAL PRIMARY KEY, user_id UUID, action VARCHAR(60) NOT NULL, resource TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now())''',
    '''CREATE TABLE IF NOT EXISTS cml_limits (
      key VARCHAR(100) PRIMARY KEY, bucket BIGINT NOT NULL, count INTEGER NOT NULL)''',
    '''CREATE TABLE IF NOT EXISTS cml_products (
      id VARCHAR(40) PRIMARY KEY, name VARCHAR(100) NOT NULL, description TEXT NOT NULL DEFAULT '',
      status VARCHAR(16) NOT NULL DEFAULT 'draft', updated_at TIMESTAMPTZ NOT NULL DEFAULT now())''',
]

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        for statement in SCHEMA:
            await conn.execute(text(statement))
        for ident, name in [('cultural-objects','文化器物'),('art-and-life','艺术生活'),('digital-editions','数字作品')]:
            await conn.execute(text('INSERT INTO cml_products(id,name) VALUES(:id,:name) ON CONFLICT(id) DO NOTHING'), {'id':ident,'name':name})
    yield

app = FastAPI(title='量子文化个人站服务', lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
DB = Annotated[AsyncSession, Depends(get_db)]
User = Annotated[object, Depends(get_current_user)]
CATEGORIES = {'读书交流','哲学思辨','国学研读','科技文化','心性修养','意见与更正'}

@app.middleware('http')
async def boundary(request: Request, call_next):
    if request.method not in {'GET','HEAD','OPTIONS'}:
        if request.headers.get('origin') not in {'https://www.cml3366.cn','https://cml3366.cn'}:
            return JSONResponse({'detail':'请求来源不受支持。'}, status_code=403)
        token=request.headers.get('x-csrf-token','')
        cookie=request.cookies.get('shenaai_csrf','')
        if not token or not cookie or not secrets.compare_digest(token,cookie):
            return JSONResponse({'detail':'会话验证失败，请重新登录后再试。'},status_code=403)
    response=await call_next(request)
    response.headers['Cache-Control']='private, no-store'
    response.headers['X-Content-Type-Options']='nosniff'
    return response

def admin(user):
    if not is_admin(user): raise HTTPException(403,'当前账号没有网站管理权限。')

async def audit(db,user,action,resource):
    await db.execute(text('INSERT INTO cml_audit(user_id,action,resource) VALUES(:user,:action,:resource)'),{'user':user.id,'action':action,'resource':str(resource)})

async def rate(db,user,action,limit=20):
    key=hashlib.sha256((str(user.id)+':'+action).encode()).hexdigest()
    result=await db.execute(text('''INSERT INTO cml_limits(key,bucket,count)
      VALUES(:key,floor(extract(epoch from now())/3600)::bigint,1)
      ON CONFLICT(key) DO UPDATE SET bucket=EXCLUDED.bucket,
      count=CASE WHEN cml_limits.bucket=EXCLUDED.bucket THEN cml_limits.count+1 ELSE 1 END
      RETURNING count'''),{'key':key})
    if result.scalar_one()>limit: raise HTTPException(429,'提交较频繁，请稍后再试。')

class PostInput(BaseModel):
    title: str=Field(min_length=4,max_length=120)
    body: str=Field(min_length=10,max_length=10000)
    category: str=Field(max_length=30)

class ReplyInput(BaseModel):
    body: str=Field(min_length=2,max_length=3000)

class ReportInput(BaseModel):
    reason: str=Field(min_length=2,max_length=1000)

class ReadingInput(BaseModel):
    chapter: str=Field(pattern=r'^c[0-9]{3}$')
    scroll: int=Field(ge=0,le=10000000)
    ratio: float=Field(ge=0,le=1)

class ReviewInput(BaseModel):
    status: Literal['published','rejected']

class ReportReviewInput(BaseModel):
    status: Literal['resolved']

@app.get('/v1/health')
async def health(db:DB):
    await db.execute(text('SELECT 1'))
    return {'status':'ok','database':'connected','identity':'ShenaAI','version':'2026-11-29'}

@app.get('/v1/commerce/status')
def commerce():
    return {'wechat_configured':wechat.configured(),'checkout_enabled':False,'products_for_sale':0}

@app.get('/v1/posts')
async def posts(db:DB,category:str='',search:Annotated[str,Query(max_length=80)]='',offset:Annotated[int,Query(ge=0,le=2000)]=0):
    result=await db.execute(text('''SELECT p.id,p.username,p.title,p.body,p.category,p.created_at,
      (SELECT count(*) FROM cml_replies r WHERE r.post_id=p.id AND r.status='published') AS reply_count
      FROM cml_posts p WHERE p.status='published' AND (:category='' OR p.category=:category)
      AND (:query='' OR p.title ILIKE :pattern OR p.body ILIKE :pattern)
      ORDER BY p.created_at DESC LIMIT 50 OFFSET :offset'''),{'category':category,'query':search,'pattern':'%'+search+'%','offset':offset})
    return {'posts':[dict(r) for r in result.mappings()]}

@app.post('/v1/posts',status_code=201)
async def create_post(body:PostInput,user:User,db:DB):
    if body.category not in CATEGORIES: raise HTTPException(400,'请选择有效分区。')
    if not body.title.strip() or len(body.body.strip())<10: raise HTTPException(400,'请填写完整标题与正文。')
    await rate(db,user,'post',10)
    ident=uuid4()
    await db.execute(text('''INSERT INTO cml_posts(id,user_id,username,title,body,category)
       VALUES(:id,:user,:name,:title,:body,:category)'''),{'id':ident,'user':user.id,'name':user.username or '读者','title':body.title.strip(),'body':body.body.strip(),'category':body.category})
    await audit(db,user,'post_submitted',ident);await db.commit()
    return {'id':str(ident),'status':'pending'}

@app.get('/v1/posts/{ident}')
async def get_post(ident:UUID,request:Request,db:DB):
    result=await db.execute(text("SELECT id,user_id,username,title,body,category,created_at FROM cml_posts WHERE id=:id AND status='published'"),{'id':ident})
    row=result.mappings().first()
    if row is None: raise HTTPException(404,'帖子尚未公开或已撤下。')
    replies=await db.execute(text("SELECT id,username,body,created_at FROM cml_replies WHERE post_id=:id AND status='published' ORDER BY created_at LIMIT 200"),{'id':ident})
    post=dict(row);owner=post.pop('user_id');can_delete=False
    if request.cookies.get('shenaai_access'):
        try:
            current=await get_current_user(request,credentials=None,db=db)
            can_delete=current.id==owner
        except HTTPException:pass
    return {'post':post,'replies':[dict(r) for r in replies.mappings()],'can_delete':can_delete}

@app.delete('/v1/posts/{ident}')
async def remove_post(ident:UUID,user:User,db:DB):
    result=await db.execute(text("UPDATE cml_posts SET status='deleted' WHERE id=:id AND user_id=:user RETURNING id"),{'id':ident,'user':user.id})
    if result.first() is None:raise HTTPException(404,'未找到你可撤下的帖子。')
    await audit(db,user,'post_deleted',ident);await db.commit()
    return {'status':'deleted'}

@app.post('/v1/posts/{ident}/replies',status_code=201)
async def reply(ident:UUID,body:ReplyInput,user:User,db:DB):
    if len(body.body.strip())<2:raise HTTPException(400,'请填写回复内容。')
    exists=await db.execute(text("SELECT id FROM cml_posts WHERE id=:id AND status='published'"),{'id':ident})
    if exists.first() is None:raise HTTPException(404,'帖子尚未公开或已撤下。')
    await rate(db,user,'reply',30);reply_id=uuid4()
    await db.execute(text('INSERT INTO cml_replies(id,post_id,user_id,username,body) VALUES(:id,:post,:user,:name,:body)'),{'id':reply_id,'post':ident,'user':user.id,'name':user.username or '读者','body':body.body.strip()})
    await audit(db,user,'reply_submitted',reply_id);await db.commit()
    return {'status':'pending','id':str(reply_id)}

@app.post('/v1/posts/{ident}/report')
async def report(ident:UUID,body:ReportInput,user:User,db:DB):
    exists=await db.execute(text('SELECT id FROM cml_posts WHERE id=:id'),{'id':ident})
    if exists.first() is None:raise HTTPException(404,'帖子不存在。')
    await rate(db,user,'report',10)
    await db.execute(text('INSERT INTO cml_reports(id,user_id,post_id,reason) VALUES(:id,:user,:post,:reason)'),{'id':uuid4(),'user':user.id,'post':ident,'reason':body.reason})
    await audit(db,user,'post_reported',ident);await db.commit()
    return {'status':'received'}

BOOK_LIMITS={'yingxu':136,'yiliang':58}
def validate_book(book,chapter=None):
    if book not in BOOK_LIMITS:raise HTTPException(404,'著作不存在。')
    if chapter is not None and not (1<=int(chapter[1:])<=BOOK_LIMITS[book]):raise HTTPException(422,'章节不存在。')

@app.get('/v1/reading/{book}')
async def reading(book:str,user:User,db:DB):
    validate_book(book)
    result=await db.execute(text("SELECT chapter,scroll,ratio,updated_at FROM cml_reading WHERE user_id=:user AND book=:book"),{'user':user.id,'book':book})
    row=result.mappings().first()
    return dict(row) if row else {'chapter':None}

@app.put('/v1/reading/{book}')
async def save_reading(book:str,body:ReadingInput,user:User,db:DB):
    validate_book(book,body.chapter)
    await rate(db,user,'reading',120)
    await db.execute(text('''INSERT INTO cml_reading(user_id,book,chapter,scroll,ratio)
       VALUES(:user,:book,:chapter,:scroll,:ratio) ON CONFLICT(user_id,book)
       DO UPDATE SET chapter=EXCLUDED.chapter,scroll=EXCLUDED.scroll,ratio=EXCLUDED.ratio,updated_at=now()'''),{'user':user.id,'book':book,**body.model_dump()})
    await audit(db,user,'reading_synced',book);await db.commit()
    return {'status':'saved'}

@app.delete('/v1/reading/{book}')
async def delete_reading(book:str,user:User,db:DB):
    validate_book(book)
    await db.execute(text("DELETE FROM cml_reading WHERE user_id=:user AND book=:book"),{'user':user.id,'book':book})
    await audit(db,user,'reading_deleted',book);await db.commit()
    return {'status':'deleted'}

@app.get('/v1/admin/overview')
async def overview(user:User,db:DB):
    admin(user)
    result=await db.execute(text('''SELECT
      (SELECT count(*) FROM cml_posts WHERE status='published') AS posts,
      (SELECT count(*) FROM cml_posts WHERE status='pending')+(SELECT count(*) FROM cml_replies WHERE status='pending') AS pending,
      (SELECT count(DISTINCT user_id) FROM cml_reading) AS readers'''))
    return {**dict(result.mappings().one()),'commerce':commerce()}

@app.get('/v1/admin/posts')
async def queue(user:User,db:DB):
    admin(user)
    posts=await db.execute(text("SELECT id,username,title,body,category,created_at FROM cml_posts WHERE status='pending' ORDER BY created_at LIMIT 100"))
    replies=await db.execute(text("SELECT id,post_id,username,body,created_at FROM cml_replies WHERE status='pending' ORDER BY created_at LIMIT 100"))
    reports=await db.execute(text("SELECT id,post_id,reason,created_at FROM cml_reports WHERE status='pending' ORDER BY created_at LIMIT 100"))
    return {'posts':[dict(r) for r in posts.mappings()],'replies':[dict(r) for r in replies.mappings()],'reports':[dict(r) for r in reports.mappings()]}

@app.patch('/v1/admin/posts/{ident}')
async def review_post(ident:UUID,body:ReviewInput,user:User,db:DB):
    admin(user)
    result=await db.execute(text('UPDATE cml_posts SET status=:status,reviewed_at=now(),reviewed_by=:user WHERE id=:id RETURNING id'),{'id':ident,'status':body.status,'user':user.id})
    if result.first() is None:raise HTTPException(404,'帖子不存在。')
    await audit(db,user,'post_'+body.status,ident);await db.commit()
    return {'status':body.status}

@app.patch('/v1/admin/replies/{ident}')
async def review_reply(ident:UUID,body:ReviewInput,user:User,db:DB):
    admin(user)
    result=await db.execute(text('UPDATE cml_replies SET status=:status,reviewed_by=:user WHERE id=:id RETURNING id'),{'id':ident,'status':body.status,'user':user.id})
    if result.first() is None:raise HTTPException(404,'回复不存在。')
    await audit(db,user,'reply_'+body.status,ident);await db.commit()
    return {'status':body.status}

@app.get('/v1/admin/products')
async def products(user:User,db:DB):
    admin(user)
    result=await db.execute(text('SELECT id,name,description,status FROM cml_products ORDER BY id'))
    return {'products':[dict(r) for r in result.mappings()]}

@app.patch('/v1/admin/reports/{ident}')
async def review_report(ident:UUID,body:ReportReviewInput,user:User,db:DB):
    admin(user)
    result=await db.execute(text("UPDATE cml_reports SET status='resolved' WHERE id=:id RETURNING id"),{'id':ident})
    if result.first() is None:raise HTTPException(404,'举报记录不存在。')
    await audit(db,user,'report_resolved',ident);await db.commit()
    return {'status':'resolved'}
