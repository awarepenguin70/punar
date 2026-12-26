"""Demo inventory in paise. Only Razorpay test credentials are accepted."""

import os, json, hmac, re, secrets, time, sqlite3
from contextlib import closing, contextmanager
import httpx
from fastapi import APIRouter, Request, HTTPException
from pydantic import Field
from .models import Model, Basket, State
from .market import owner

router = APIRouter(prefix="/api/shop")
PRICES = dict(
    cloth=9900,
    needle=4900,
    thread=12900,
    hoop=8900,
    scissors=7900,
    pot=7900,
    soil=5900,
    mint=3900,
    paper=4900,
    pencil=1500,
    crayons=6500,
)


def credentials():
    key = os.getenv("RAZORPAY_KEY_ID", "")
    secret = os.getenv("RAZORPAY_KEY_SECRET", "")
    if not key and not secret:
        return None
    if not re.fullmatch("rzp_test_[a-zA-Z0-9]+", key) or not secret:
        raise HTTPException(503)
    return key, secret


def tables(db):
    db.execute("""create table if not exists checkouts(
 id text primary key, customer text, cart text, amount integer,
 status text, stamp integer, payment text unique)""")


def erase(db, key):
    tables(db)
    db.execute("delete from checkouts where customer=?", (key,))


@contextmanager
def connection():
    with closing(sqlite3.connect(os.getenv("DB_PATH", "punar.sqlite"))) as db, db:
        db.row_factory = sqlite3.Row
        tables(db)
        yield db


class Order(Model):
    cart: Basket
    amount: int = Field(gt=0, strict=True)
    simulate: bool


class Payment(Model):
    razorpay_order_id: str = Field(pattern="^order_[A-Za-z0-9]{1,64}$")
    razorpay_payment_id: str = Field(pattern="^pay_[A-Za-z0-9]{1,64}$")
    razorpay_signature: str = Field(pattern="^[a-fA-F0-9]{64}$")


async def gateway(method, path, auth, body=None):
    try:
        async with httpx.AsyncClient(timeout=15, auth=auth) as client:
            result = await client.request(
                method, "https://api.razorpay.com/v1/" + path, json=body
            )
            result.raise_for_status()
            data = result.json()
            if not isinstance(data, dict):
                raise ValueError()
            return data
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502)


@router.get("")
def shop(request: Request):
    key = owner(request)
    try:
        mode = "test" if credentials() else "local"
    except HTTPException:
        mode = "invalid"
    with connection() as db:
        history = [
            dict(
                id=r["id"],
                amount=r["amount"],
                status=r["status"],
                stamp=r["stamp"],
                cart=json.loads(r["cart"]),
            )
            for r in db.execute(
                "select * from checkouts where customer=? and status!='open' order by rowid desc limit 20",
                (key,),
            )
        ]
    return dict(prices=PRICES, mode=mode, history=history)


def saved(db, key):
    row = db.execute("select data from sessions where id=?", (key,)).fetchone()
    if not row:
        raise HTTPException(409)
    return State.model_validate_json(row[0])


def finish(db, key, cart):
    state = saved(db, key)
    if state.cart == cart:
        state.cart = {}
        db.execute(
            "update sessions set data=? where id=?", (state.model_dump_json(), key)
        )


@router.post("/order")
async def order(request: Request, body: Order):
    key = owner(request)
    auth = credentials()
    if (
        not body.cart
        or body.simulate != (auth is None)
        or not body.cart.keys() <= PRICES.keys()
    ):
        raise HTTPException(400)
    amount = sum(PRICES[k] * n for k, n in body.cart.items())
    cart = json.dumps(body.cart, sort_keys=True)
    stamp = int(time.time())
    with connection() as db:
        db.execute("begin immediate")
        if body.amount != amount or saved(db, key).cart != body.cart:
            raise HTTPException(409)
        if not auth:
            oid = "demo_" + secrets.token_hex(8)
            db.execute(
                "insert into checkouts values(?,?,?,?,'simulation',?,null)",
                (oid, key, cart, amount, stamp),
            )
            finish(db, key, body.cart)
            return dict(id=oid, status="simulation")
        prior = db.execute(
            "select id from checkouts where customer=? and cart=? and amount=? and status='open' and stamp>? order by rowid desc limit 1",
            (key, cart, amount, stamp - 1800),
        ).fetchone()
        if prior:
            return dict(id=prior["id"], amount=amount, key=auth[0])
    data = await gateway(
        "POST",
        "orders",
        auth,
        dict(amount=amount, currency="INR", receipt=secrets.token_hex(14)),
    )
    oid = data.get("id", "")
    if (
        not re.fullmatch("order_[A-Za-z0-9]{1,64}", oid)
        or data.get("amount") != amount
        or data.get("currency") != "INR"
    ):
        raise HTTPException(502)
    with connection() as db:
        if saved(db, key).cart != body.cart:
            raise HTTPException(409)
        db.execute(
            "insert into checkouts values(?,?,?,?,'open',?,null)",
            (oid, key, cart, amount, stamp),
        )
    return dict(id=oid, amount=amount, key=auth[0])


@router.post("/verify")
async def verify(request: Request, body: Payment):
    key = owner(request)
    auth = credentials()
    if not auth:
        raise HTTPException(503)
    with connection() as db:
        row = db.execute(
            "select * from checkouts where id=? and customer=?",
            (body.razorpay_order_id, key),
        ).fetchone()
    if not row:
        raise HTTPException(404)
    oid = row["id"]
    pid = body.razorpay_payment_id
    signature = hmac.digest(
        auth[1].encode(), (oid + "|" + pid).encode(), "sha256"
    ).hex()
    if not hmac.compare_digest(signature, body.razorpay_signature):
        raise HTTPException(400)
    if row["status"] != "verified":
        data = await gateway("GET", "payments/" + pid, auth)
        if not all(
            data.get(k) == v
            for k, v in dict(
                id=pid,
                order_id=oid,
                currency="INR",
                amount=row["amount"],
                status="captured",
                captured=True,
            ).items()
        ):
            raise HTTPException(409)
        with connection() as db:
            if db.execute(
                "update checkouts set status='verified',payment=? where id=? and customer=? and status='open'",
                (pid, oid, key),
            ).rowcount:
                finish(db, key, json.loads(row["cart"]))
    return dict(id=oid, status="verified")
