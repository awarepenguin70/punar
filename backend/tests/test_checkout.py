import hmac
import pytest
from fastapi.testclient import TestClient
from backend.main import app, counts
from backend.services import checkout

headers = {"X-Punar": "1"}
basket = {"cloth": 1, "needle": 2}
order = dict(amount=19700, cart=basket, simulate=True)


@pytest.fixture
def client(monkeypatch, tmp_path):
    counts.clear()
    monkeypatch.setenv("DB_PATH", str(tmp_path / "cart.sqlite"))
    monkeypatch.delenv("RAZORPAY_KEY_ID", raising=False)
    monkeypatch.delenv("RAZORPAY_KEY_SECRET", raising=False)
    c = TestClient(app, headers=headers)
    c.get("/api/state")
    assert c.put("/api/state", json=dict(cart=basket)).is_success
    return c


def test_demo(client):
    for invalid in [{"cloth": -1}, {"cloth": 1.5}, {"fake": 1}]:
        assert client.put("/api/state", json={"cart": invalid}).is_error
    assert client.post("/api/shop/order", json=dict(order, amount=1)).status_code == 409
    assert client.post("/api/shop/order", json=order).json()["status"] == "simulation"
    assert client.post("/api/shop/order", json=order).status_code == 409
    assert client.get("/api/state").json()["cart"] == {}
    assert client.get("/api/shop").json()["history"][0]["amount"] == 19700
    client.delete("/api/state")
    client.get("/api/state")
    assert not client.get("/api/shop").json()["history"]


def test_testmode(client, monkeypatch):
    monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_live_invalid")
    monkeypatch.setenv("RAZORPAY_KEY_SECRET", "mock")
    assert client.post("/api/shop/order", json=order).status_code == 503
    monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_test_mock")
    assert client.post("/api/shop/order", json=order).status_code == 400
    captured = False

    async def fake(method, path, auth, body=None):
        assert auth == ("rzp_test_mock", "mock")
        if method == "POST":
            assert path == "orders" and body["amount"] == 19700
            return dict(id="order_mock", **body)
        assert path == "payments/pay_mock"
        return dict(
            id="pay_mock",
            order_id="order_mock",
            currency="INR",
            amount=19700,
            status="captured" if captured else "authorized",
            captured=captured,
        )

    monkeypatch.setattr(checkout, "gateway", fake)
    assert (
        client.post("/api/shop/order", json=dict(order, simulate=False)).json()["id"]
        == "order_mock"
    )
    proof = dict(
        razorpay_order_id="order_mock",
        razorpay_payment_id="pay_mock",
        razorpay_signature="0" * 64,
    )
    assert client.post("/api/shop/verify", json=proof).status_code == 400
    proof["razorpay_signature"] = hmac.digest(
        b"mock", b"order_mock|pay_mock", "sha256"
    ).hex()
    other = TestClient(app, headers=headers)
    other.get("/api/state")
    assert other.post("/api/shop/verify", json=proof).status_code == 404
    assert client.post("/api/shop/verify", json=proof).status_code == 409
    assert client.get("/api/state").json()["cart"] == basket
    captured = True
    for _ in range(2):
        assert (
            client.post("/api/shop/verify", json=proof).json()["status"] == "verified"
        )
    assert len(client.get("/api/shop").json()["history"]) == 1
    assert not client.get("/api/state").json()["cart"]
