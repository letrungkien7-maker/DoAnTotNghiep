import io
import time

from fastapi.testclient import TestClient

from app.core.cache import SimpleTTLCache


def test_ttl_cache_logic():
    cache = SimpleTTLCache(default_ttl_seconds=1, max_size=3)
    cache.set("key1", "val1")
    assert cache.get("key1") == "val1"

    # Expiration test
    time.sleep(1.1)
    assert cache.get("key1") is None

    # Invalidation test
    cache.set("prefix_a", 10)
    cache.set("prefix_b", 20)
    cache.set("other_c", 30)
    cache.invalidate(prefix="prefix_")
    assert cache.get("prefix_a") is None
    assert cache.get("prefix_b") is None
    assert cache.get("other_c") == 30

    stats = cache.stats()
    assert stats["max_size"] == 3


def test_recommendation_cache_stats_api(client: TestClient):
    res = client.get("/api/v1/recommendations/cache/stats")
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert "total_keys" in data["data"]
    assert "active_keys" in data["data"]


def test_upload_image_endpoint_authenticated(client: TestClient, user_token_headers: dict):
    # Upload valid png file
    file_content = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    file = io.BytesIO(file_content)

    response = client.post(
        "/api/v1/listings/upload-image",
        files={"file": ("test_house.png", file, "image/png")},
        headers=user_token_headers,
    )
    assert response.status_code == 201
    json_data = response.json()
    assert json_data["success"] is True
    assert "image_url" in json_data["data"]
    assert "public_id" in json_data["data"]
    assert (
        json_data["data"]["image_url"].startswith("/uploads/")
        or "cloudinary" in json_data["data"]["image_url"]
    )


def test_upload_image_invalid_extension(client: TestClient, user_token_headers: dict):
    # Upload forbidden file type
    file = io.BytesIO(b"malicious script")
    response = client.post(
        "/api/v1/listings/upload-image",
        files={"file": ("danger.exe", file, "application/octet-stream")},
        headers=user_token_headers,
    )
    assert response.status_code == 400


def test_chatbot_streaming_sse(client: TestClient):
    payload = {"message": "Tìm chung cư Cầu Giấy dưới 4 tỷ 2 phòng ngủ"}
    with client.stream("POST", "/api/v1/chatbot/message/stream", json=payload) as response:
        assert response.status_code == 200
        assert "text/event-stream" in response.headers["content-type"]

        events = []
        for line in response.iter_lines():
            if line:
                events.append(line)

        full_stream = "\n".join(events)
        assert "event: start" in full_stream
        assert "event: token" in full_stream
        assert "event: complete" in full_stream
        assert "event: end" in full_stream
