import hashlib
import logging
import os
import time
import uuid
from pathlib import Path
from typing import Tuple

import httpx
from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

logger = logging.getLogger("app.upload_service")

UPLOAD_DIR = Path("uploads/listings")
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


class UploadService:
    @staticmethod
    def _ensure_upload_dir() -> Path:
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        return UPLOAD_DIR

    @classmethod
    async def upload_listing_image(cls, file: UploadFile) -> Tuple[str, str]:
        """
        Upload listing image to Cloudinary (if configured) or local persistent storage.
        Returns (image_url, public_id).
        """
        filename = file.filename or "image.jpg"
        ext = os.path.splitext(filename)[1].lower()

        if ext not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Định dạng tệp không được hỗ trợ ({ext}). Chỉ chấp nhận JPG, JPEG, PNG, WEBP.",
            )

        contents = await file.read()
        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Kích thước tệp vượt quá giới hạn tối đa 10MB ({len(contents) / (1024 * 1024):.1f}MB).",
            )

        # Check if Cloudinary is configured
        if (
            settings.CLOUDINARY_CLOUD_NAME
            and settings.CLOUDINARY_API_KEY
            and settings.CLOUDINARY_API_SECRET
        ):
            try:
                return await cls._upload_to_cloudinary(contents, ext)
            except Exception as e:
                # Fallback to local storage if Cloudinary fails
                logger.warning(
                    "Cloudinary upload failed: %s. Falling back to local storage.", e, exc_info=True
                )

        # Local storage fallback
        return await cls._save_local(contents, ext)

    @classmethod
    async def _upload_to_cloudinary(cls, contents: bytes, ext: str) -> Tuple[str, str]:
        timestamp = int(time.time())
        public_id = f"bds_{uuid.uuid4().hex[:12]}"

        # Cloudinary signature calculation
        to_sign = f"public_id={public_id}&timestamp={timestamp}{settings.CLOUDINARY_API_SECRET}"
        signature = hashlib.sha1(to_sign.encode("utf-8")).hexdigest()

        url = f"https://api.cloudinary.com/v1_1/{settings.CLOUDINARY_CLOUD_NAME}/image/upload"
        files = {"file": ("upload" + ext, contents)}
        data = {
            "api_key": settings.CLOUDINARY_API_KEY,
            "timestamp": str(timestamp),
            "public_id": public_id,
            "signature": signature,
        }

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, data=data, files=files)
            if resp.status_code == 200:
                result = resp.json()
                return result["secure_url"], result["public_id"]
            else:
                raise RuntimeError(f"Cloudinary error: {resp.text}")

    @classmethod
    async def _save_local(cls, contents: bytes, ext: str) -> Tuple[str, str]:
        upload_path = cls._ensure_upload_dir()
        unique_name = f"{uuid.uuid4().hex}{ext}"
        target_file = upload_path / unique_name

        with open(target_file, "wb") as f:
            f.write(contents)

        image_url = f"/uploads/listings/{unique_name}"
        public_id = f"local_{unique_name}"
        return image_url, public_id
