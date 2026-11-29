import asyncio
import os
from datetime import UTC
from uuid import UUID, uuid4

import httpx
import pytest

from app.domain.entities.bookmark import Bookmark, BookmarkType, TargetId
from app.domain.entities.user.value_objects import UserId


@pytest.mark.parametrize("kind", list(BookmarkType))
def test_bookmark_identity(kind):
    bookmark = Bookmark.create(UserId(uuid4()), kind, TargetId(" 00409 "))
    assert bookmark.target_id.value == "00409"
    assert bookmark.id.value.version == 4
    assert bookmark.created_at.tzinfo is UTC


@pytest.mark.parametrize("invalid", ["", "  ", "a" * 129])
def test_invalid_target(invalid):
    with pytest.raises(ValueError):
        TargetId(invalid)


@pytest.mark.skipif(not os.getenv("BOOKMARK_TEST_URL"), reason="Изисква тестов сървър с два демопрофила.")
async def test_bookmark_http():
    url = os.environ["BOOKMARK_TEST_URL"]
    async with httpx.AsyncClient(base_url=url) as alice, httpx.AsyncClient(base_url=url) as bob:
        assert (await alice.get("/bookmarks")).status_code == 401
        for i, client in enumerate([alice, bob], start=1):
            login = await client.post(
                "/auth/email/login", json={"email": f"jury{i}@grandvarna.example", "password": f"VarnaDemo{i}!"}
            )
            assert login.status_code == 200, login.text
            if i == 2:
                client.cookies.clear()
                client.headers["Authorization"] = "Bearer " + login.json()["sid"]
        target = str(uuid4())
        route = {"type": "ROUTE", "target_id": target}
        results = await asyncio.gather(*(alice.post("/bookmarks", json=route) for _ in range(8)))
        assert sorted(r.status_code for r in results) == [200] * 7 + [201], [r.text for r in results]
        item = results[0].json()
        assert all(r.json() == item for r in results)
        path = "/bookmarks/" + str(UUID(item["id"]))
        assert (await bob.delete(path)).status_code == 404
        assert item not in (await bob.get("/bookmarks")).json()["items"]
        own_copy = await bob.post("/bookmarks", json=route)
        assert own_copy.status_code == 201
        assert own_copy.json()["id"] != item["id"]
        assert (await bob.delete("/bookmarks/" + own_copy.json()["id"])).status_code == 204
        stop = await alice.post("/bookmarks", json={**route, "type": "BUS_STOP"})
        assert stop.status_code == 201
        page = (await alice.get("/bookmarks", params={"type": "ROUTE", "limit": 1})).json()
        assert page == {"items": [item], "limit": 1, "offset": 0}
        assert (await alice.get("/bookmarks?offset=1")).json()["items"][0] == item
        assert (await alice.post("/bookmarks", json={**route, "user_id": target})).status_code == 422
        assert (await alice.post("/bookmarks", json={**route, "target_id": " "})).status_code == 422
        assert (await alice.get("/bookmarks?limit=201")).status_code == 422
        assert (await alice.delete(path)).status_code == 204
        assert (await alice.delete(path)).status_code == 404
        assert (await alice.delete("/bookmarks/" + stop.json()["id"])).status_code == 204


@pytest.mark.skipif(os.getenv("TRANSPORT_FIXTURE") != "1", reason="Изисква локален транспортен източник.")
async def test_gateway():
    async with httpx.AsyncClient(base_url=os.environ["BOOKMARK_TEST_URL"]) as client:
        path = "/transport/Ajax/FindStation?query=test"
        headers = {"Authorization": "Bearer private", "Cookie": "sid=private", "Origin": "http://localhost:8081"}
        response = await client.get(path, headers=headers)
        assert response.json() == {"path": "/Ajax/FindStation?query=test", "auth": None, "cookie": None}
        assert "set-cookie" not in response.headers
        assert response.headers["access-control-allow-origin"] == headers["Origin"]
        assert (await client.options(path, headers=headers)).status_code == 204
        assert (await client.post(path)).status_code == 405
        assert (await client.get(path + "unavailable")).status_code == 503
        assert (await client.get(path + "delayed", timeout=20)).status_code == 504
        assert (await client.get("/transport/Ajax/unknown")).status_code == 404
