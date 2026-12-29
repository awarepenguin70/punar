import os
import sqlite3
from contextlib import closing

from fastapi import HTTPException

from ..models import State
from . import checkout, market


def session_state(key: str, method: str, body: State | None) -> State:
    with closing(sqlite3.connect(os.getenv("DB_PATH", "punar.sqlite"))) as db, db:
        db.execute("create table if not exists sessions(id text primary key,data text)")
        if method == "DELETE":
            db.execute("delete from sessions where id=?", (key,))
            market.erase(db, key)
            checkout.erase(db, key)

            return State()
        if method == "PUT":
            if not body or not body.cart.keys() <= checkout.PRICES.keys():
                raise HTTPException(422)
            db.execute(
                "insert or replace into sessions values(?,?)",
                (key, body.model_dump_json()),
            )
            return body
        row = db.execute("select data from sessions where id=?", (key,)).fetchone()
        return State.model_validate_json(row[0]) if row else State()
