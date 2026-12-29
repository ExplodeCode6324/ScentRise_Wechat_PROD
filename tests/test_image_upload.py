from io import BytesIO

import pytest
from PIL import Image

from wxcloudrun import db, views
from wxcloudrun.model import Category, Product


@pytest.mark.parametrize(
    ("image_format", "extension", "mime"),
    [
        ("JPEG", "jpg", "image/jpeg"),
        ("PNG", "png", "image/png"),
        ("WEBP", "webp", "image/webp"),
        ("GIF", "gif", "image/gif"),
    ],
)
def test_admin_image_upload(client, login, app_context, monkeypatch, image_format, extension, mime):
    login()
    category = Category(name="测试系列")
    product = Product(
        product_series=category.name,
        product_name="测试",
        product_model="IMG-2",
        category=category,
    )
    db.session.add(product)
    db.session.commit()
    image = BytesIO()
    Image.new("RGB", (16, 12), "blue").save(image, format=image_format)
    payload = image.getvalue()
    url = f"https://example.invalid/test.{extension}"

    def upload(data, path, content_type):
        assert data == payload
        assert path.endswith(f".{extension}")
        assert content_type == mime
        return {"success": True, "url": url}

    monkeypatch.setattr(views, "storage_upload", upload)
    response = client.post(
        f"/api/admin/products/{product.id}/images",
        data={"image_type": "main", "file": (BytesIO(payload), f"image.{extension}")},
    )
    assert response.status_code == 201
    assert response.get_json()["data"]["imageUrl"] == url
    assert product.product_image == url
