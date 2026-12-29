from fastapi import APIRouter, Request

from .models import Lang
from .services import market as service
from .services.market import Listing, Note, owner

router = APIRouter(prefix="/api/market")


@router.get("")
def browse(request: Request):
    return service.browse(owner(request))


@router.post("")
def publish(request: Request, item: Listing):
    return service.publish(owner(request), item)


@router.get("/{pid}/photo")
def photo(request: Request, pid: str):
    return service.photo(owner(request), pid)


@router.post("/{pid}/translate")
async def translate_listing(request: Request, pid: str, lang: Lang):
    return await service.translate_listing(owner(request), pid, lang)


@router.post("/{pid}/ask")
def inquire(request: Request, pid: str, note: Note):
    return service.inquire(owner(request), pid, note)


@router.post("/{qid}/reply")
def reply(request: Request, qid: str, note: Note):
    return service.reply(owner(request), qid, note)


@router.post("/{pid}/sold")
def sold(request: Request, pid: str):
    return service.sold(owner(request), pid)


@router.delete("/{pid}")
def remove(request: Request, pid: str):
    return service.remove(owner(request), pid)
