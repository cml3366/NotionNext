"""Transactional integration checks. All fixture rows roll back; no mail is sent."""
import asyncio
import os
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import quote
from uuid import uuid4

for name,filename in [('JWT_SECRET_KEY','jwt_secret_key'),('SHENAAI_LLM_KEY_ENCRYPTION_KEY','llm_key_encryption_key'),('AUDIT_HMAC_KEY','audit_hmac_key')]:
    os.environ[name]=Path('/run/secrets/'+filename).read_text().strip()
password=Path('/run/secrets/db_password').read_text().strip()
os.environ['DATABASE_URL']='postgresql+asyncpg://shenaai:'+quote(password,safe='')+'@postgres:5432/shenaai_db'
del password

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.requests import Request
from shenaai_platform.models import UserRole
from cml3366 import api

async def main():
    checks=0
    one=SimpleNamespace(id=uuid4(),username='事务测试读者',role=UserRole.USER)
    two=SimpleNamespace(id=uuid4(),username='另一个测试读者',role=UserRole.USER)
    administrator=SimpleNamespace(id=uuid4(),username='事务测试管理员',role=UserRole.ADMIN)
    async with api.engine.connect() as connection:
        transaction=await connection.begin()
        session=AsyncSession(bind=connection,join_transaction_mode='create_savepoint',expire_on_commit=False)
        try:
            created=await api.create_post(api.PostInput(title='事务测试：发布审核',body='仅在数据库事务内可见的测试内容，不会发布到真实社区。',category='读书交流'),one,session)
            ident=__import__('uuid').UUID(created['id'])
            assert not any(str(p['id'])==str(ident) for p in (await api.posts(session))['posts']);checks+=1
            try:await api.review_post(ident,api.ReviewInput(status='published'),one,session)
            except HTTPException as e:assert e.status_code==403;checks+=1
            else:raise AssertionError('Ordinary user could moderate')
            await api.review_post(ident,api.ReviewInput(status='published'),administrator,session)
            public=await api.get_post(ident,Request({'type':'http','headers':[]}),session)
            assert public['post']['title']=='事务测试：发布审核' and 'user_id' not in public['post'];checks+=1
            await api.reply(ident,api.ReplyInput(body='这条回复在审核前不可公开。'),one,session)
            assert not (await api.get_post(ident,Request({'type':'http','headers':[]}),session))['replies'];checks+=1
            try:await api.remove_post(ident,two,session)
            except HTTPException as e:assert e.status_code==404;checks+=1
            else:raise AssertionError('Cross-user deletion allowed')
            await api.save_reading('yingxu',api.ReadingInput(chapter='c136',scroll=120,ratio=.5),one,session)
            assert (await api.reading('yingxu',one,session))['chapter']=='c136';checks+=1
            assert (await api.reading('yingxu',two,session))['chapter'] is None;checks+=1
            await api.save_reading('yiliang',api.ReadingInput(chapter='c058',scroll=80,ratio=.8),one,session)
            assert (await api.reading('yiliang',one,session))['chapter']=='c058' and (await api.reading('yingxu',one,session))['chapter']=='c136';checks+=1
            try:await api.save_reading('yiliang',api.ReadingInput(chapter='c059',scroll=0,ratio=0),one,session)
            except HTTPException as e:assert e.status_code==422;checks+=1
            else:raise AssertionError('Invalid chapter accepted')
            await api.delete_reading('yiliang',one,session)
            assert (await api.reading('yiliang',one,session))['chapter'] is None and (await api.reading('yingxu',one,session))['chapter']=='c136';checks+=1
            await api.remove_post(ident,one,session)
            try:await api.get_post(ident,Request({'type':'http','headers':[]}),session)
            except HTTPException as e:assert e.status_code==404;checks+=1
            else:raise AssertionError('Deleted post remained public')
        finally:
            await session.close()
            await transaction.rollback()
    print('PASS: %d transactional checks; all fixture rows rolled back; no emails or orders.' % checks)

asyncio.run(main())
