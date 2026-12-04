from google.genai._gaos.types.interactions import Interaction
from sqlalchemy.ext.asyncio.session import AsyncSession

from expense_tracker.ai import gemini_sdk
from expense_tracker.core.security import decrypt_api_key
from expense_tracker.models import LLMCredentials
from expense_tracker.models.user import User
from expense_tracker.schemas.llm import LLMChat, LLMDto, ChatResponse
from expense_tracker.services import llm_service


async def query_llm(data: LLMChat, current_user: User, session: AsyncSession) -> ChatResponse:

    user_prompt = data.user_prompt
    llm_credential: LLMCredentials = await llm_service.get_llm_credentials(current_user.id, session)
    llm_dto = get_llm_details(llm_credential, user_prompt)
    return await gemini_sdk.call_gemini(llm_dto, current_user, session)


def get_llm_details(llm_credential: LLMCredentials, user_prompt) -> LLMDto:
    
    decrypted_api_key = decrypt_api_key(llm_credential.encrypted_api_key, llm_credential.nonce)
    return LLMDto(
        user_prompt=user_prompt,
        api_key=decrypted_api_key,
        model=llm_credential.model,
    )