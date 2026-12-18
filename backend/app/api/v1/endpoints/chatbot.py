import asyncio
import json
from typing import List, Optional

from fastapi import APIRouter, Depends, Path, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_active_user, get_optional_current_user
from app.models.user import User
from app.schemas.chat import (
    ChatMessageResponse,
    ChatSessionResponse,
    SendMessageRequest,
)
from app.schemas.common import ResponseBase
from app.services.chatbot_service import ChatbotService

router = APIRouter()


@router.post(
    "/message",
    response_model=ResponseBase[ChatMessageResponse],
    status_code=status.HTTP_200_OK,
    summary="Gửi tin nhắn hội thoại đến Trợ lý Chatbot AI",
    description="Nhận câu hỏi tiếng Việt, trích xuất tiêu chí, gọi Recommendation Engine và trả lời dựa trên dữ liệu thật.",
)
def send_chat_message(
    req: SendMessageRequest,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
) -> ResponseBase[ChatMessageResponse]:
    service = ChatbotService(db)
    user_id = current_user.id if current_user else None
    response = service.send_message(req=req, user_id=user_id)
    return ResponseBase[ChatMessageResponse](
        success=True,
        data=response,
        message="Nhận phản hồi từ trợ lý AI thành công",
    )


@router.post(
    "/message/stream",
    summary="Gửi tin nhắn hội thoại đến Chatbot AI với phản hồi Streaming (Server-Sent Events)",
    description="Truyền phát từng token theo chuẩn text/event-stream giúp hiển thị câu trả lời dạng máy đánh chữ trực quan.",
)
async def send_chat_message_stream(
    req: SendMessageRequest,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    service = ChatbotService(db)
    user_id = current_user.id if current_user else None
    response = await asyncio.to_thread(service.send_message, req=req, user_id=user_id)

    async def event_generator():
        # 1. Start event
        yield f"event: start\ndata: {json.dumps({'session_id': response.session_id, 'is_clarification': response.is_clarification}, ensure_ascii=False)}\n\n"

        # 2. Stream tokens with typewriter effect
        words = response.message_text.split(" ")
        for i, word in enumerate(words):
            token = word + (" " if i < len(words) - 1 else "")
            payload = json.dumps({"token": token}, ensure_ascii=False)
            yield f"event: token\ndata: {payload}\n\n"
            await asyncio.sleep(0.015)

        # 3. Complete event with full payload & listings
        complete_payload = response.model_dump(mode="json")
        yield f"event: complete\ndata: {json.dumps(complete_payload, ensure_ascii=False)}\n\n"
        yield "event: end\ndata: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get(
    "/sessions",
    response_model=ResponseBase[List[ChatSessionResponse]],
    status_code=status.HTTP_200_OK,
    summary="Lấy danh sách các phiên hội thoại của người dùng",
    description="Dành cho người dùng đã đăng nhập để xem lại lịch sử các phiên chat trước đó.",
)
def list_chat_sessions(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ResponseBase[List[ChatSessionResponse]]:
    service = ChatbotService(db)
    sessions = service.list_user_sessions(user_id=current_user.id)
    return ResponseBase[List[ChatSessionResponse]](
        success=True,
        data=sessions,
        message="Lấy danh sách phiên hội thoại thành công",
    )


@router.get(
    "/sessions/{session_id}/messages",
    response_model=ResponseBase[List[ChatMessageResponse]],
    status_code=status.HTTP_200_OK,
    summary="Lấy toàn bộ tin nhắn trong một phiên hội thoại",
    description="Truy xuất lịch sử tin nhắn của một phiên chat cụ thể theo session_id.",
)
def get_session_messages(
    session_id: str = Path(..., description="UUID của phiên hội thoại"),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
) -> ResponseBase[List[ChatMessageResponse]]:
    service = ChatbotService(db)
    user_id = current_user.id if current_user else None
    messages = service.get_session_history(session_id=session_id, user_id=user_id)
    return ResponseBase[List[ChatMessageResponse]](
        success=True,
        data=messages,
        message="Lấy lịch sử tin nhắn thành công",
    )


@router.delete(
    "/sessions/{session_id}",
    response_model=ResponseBase[dict],
    status_code=status.HTTP_200_OK,
    summary="Xóa một phiên hội thoại",
    description="Xóa phiên chat và toàn bộ tin nhắn liên quan khỏi cơ sở dữ liệu.",
)
def delete_chat_session(
    session_id: str = Path(..., description="UUID của phiên hội thoại cần xóa"),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
) -> ResponseBase[dict]:
    service = ChatbotService(db)
    user_id = current_user.id if current_user else None
    deleted = service.delete_session(session_id=session_id, user_id=user_id)
    return ResponseBase[dict](
        success=deleted,
        data={"session_id": session_id, "deleted": deleted},
        message="Xóa phiên hội thoại thành công" if deleted else "Không tìm thấy phiên hội thoại",
    )
