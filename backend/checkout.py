from fastapi import APIRouter, Request

from .services import checkout as service
from .services.checkout import Order, Payment
from .services.market import owner

router = APIRouter(prefix="/api/shop")


@router.get("")
def shop(request: Request):
    return service.shop(owner(request))


@router.post("/order")
async def order(request: Request, body: Order):
    return await service.order(owner(request), body)


@router.post("/verify")
async def verify(request: Request, body: Payment):
    return await service.verify(owner(request), body)
