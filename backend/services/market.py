"""Local maker listings. A buyer's enquiry is shared only with its seller."""

import base64
import hashlib
import io
import os
import re
import secrets
import sqlite3
from contextlib import closing, contextmanager

from fastapi import HTTPException, Response
from PIL import Image
from pydantic import Field

from ..models import Lang, Model, Text
from ..sarvam_proxy.translate import translate_listing as translate


class Listing(Model):
    title: Text = Field(max_length=100)
    details: Text
    price: int = Field(gt=0, le=100000000)
    photo: str = Field(default="", max_length=600000)


class Note(Model):
    text: Text


def owner(request):
    token = request.cookies.get("punar", "")
    if not re.fullmatch("[a-f0-9]{64}", token):
        raise HTTPException(401)
    return hashlib.sha256(token.encode()).hexdigest()


def tables(db):
    db.execute(
        "CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,seller TEXT,title TEXT,details TEXT,price INTEGER,photo BLOB,sold INTEGER DEFAULT 0)"
    )
    db.execute(
        "CREATE TABLE IF NOT EXISTS inquiries(id TEXT PRIMARY KEY,product TEXT,buyer TEXT,message TEXT,reply TEXT DEFAULT '',unique(product,buyer))"
    )


def erase(db, key):
    tables(db)
    db.execute(
        "delete from inquiries where buyer=? or product in (select id from products where seller=?)",
        (key, key),
    )
    db.execute("delete from products where seller=?", (key,))


@contextmanager
def session(customer):
    with closing(sqlite3.connect(os.getenv("DB_PATH", "punar.sqlite"))) as db, db:
        db.row_factory = sqlite3.Row
        tables(db)
        yield db, customer


def thumbnail(data):
    if not data:
        return None
    try:
        raw = base64.b64decode(data, validate=True)
        with Image.open(io.BytesIO(raw), formats=["JPEG"]) as im:
            if max(im.size) > 1200:
                raise ValueError()
            out = io.BytesIO()
            im.convert("RGB").save(out, "JPEG", quality=82)
            return out.getvalue()
    except (ValueError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(422) from exc


def browse(customer: str):
    with session(customer) as (db, key):
        rows = db.execute(
            """select id,title,details,price,photo is not null as photo,sold,seller=? as mine from products
  where seller=? or id in(select product from inquiries where buyer=?) or id in(select id from products where sold=0 order by rowid desc limit 60)
  order by mine desc,rowid desc""",
            (key, key, key),
        )
        return [
            {
                **dict(r),
                "requests": [
                    dict(m)
                    for m in db.execute(
                        "select id,message,reply from inquiries where product=? and (buyer=? or ?=1)",
                        (r["id"], key, r["mine"]),
                    )
                ],
            }
            for r in rows
        ]


def publish(customer: str, item: Listing):
    with session(customer) as (db, key):
        pid = secrets.token_hex(16)
        photo = thumbnail(item.photo)
        db.execute("begin immediate")
        if (
            db.execute(
                "select count(*) from products where seller=?", (key,)
            ).fetchone()[0]
            >= 20
        ):
            raise HTTPException(409)
        db.execute(
            "insert into products(id,seller,title,details,price,photo) values(?,?,?,?,?,?)",
            (pid, key, item.title, item.details, item.price, photo),
        )
        return {"id": pid}


def photo(customer: str, pid: str):
    with session(customer) as (db, _):
        row = db.execute(
            "select photo from products where id=? and photo is not null", (pid,)
        ).fetchone()
        if not row:
            raise HTTPException(404)
        return Response(row[0], media_type="image/jpeg")


async def translate_listing(customer: str, pid: str, lang: Lang):
    # Read only publicly offered text. Never translate the private inquiry thread.
    with session(customer) as (db, _):
        row = db.execute(
            "select details from products where id=? and sold=0", (pid,)
        ).fetchone()
        if not row:
            raise HTTPException(404)
    return await translate(row["details"], lang)


def inquire(customer: str, pid: str, note: Note):
    with session(customer) as (db, key):
        if not db.execute(
            """insert or ignore into inquiries(id,product,buyer,message) select ?,id,?,? from products where id=? and sold=0 and seller!=?""",
            (secrets.token_hex(16), key, note.text, pid, key),
        ).rowcount:
            raise HTTPException(409)
        return {"ok": True}


def reply(customer: str, qid: str, note: Note):
    with session(customer) as (db, key):
        if not db.execute(
            "update inquiries set reply=? where id=? and product in(select id from products where seller=?)",
            (note.text, qid, key),
        ).rowcount:
            raise HTTPException(404)
        return {"ok": True}


def sold(customer: str, pid: str):
    with session(customer) as (db, key):
        if not db.execute(
            "update products set sold=1 where id=? and seller=? and sold=0", (pid, key)
        ).rowcount:
            raise HTTPException(409)
        return {"ok": True}


def remove(customer: str, pid: str):
    with session(customer) as (db, key):
        if not db.execute(
            "delete from products where id=? and seller=?", (pid, key)
        ).rowcount:
            raise HTTPException(404)
        db.execute("delete from inquiries where product=?", (pid,))
        return {"ok": True}
