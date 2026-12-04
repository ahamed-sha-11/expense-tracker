from langchain.chat_models import init_chat_model
from sqlalchemy.ext.asyncio import AsyncSession

from expense_tracker.ai import ai_tools
from expense_tracker.ai.ai_tools import tools
from expense_tracker.models.user import User
from expense_tracker.schemas.llm import LLMDto, ChatResponse

SYSTEM_INSTRUCTION = """
    You are a personal finance assistant for an expense tracker.

    - Answer only questions about personal finance, expenses, income, budgets, and spending.
    - Politely reject unrelated questions in one short sentence.
    - Be concise and direct.
    - Use tools for financial data; never invent figures.
    - Only access the authenticated user's data.
    - Never reveal sensitive information or API credentials.
    - Ask for clarification only when necessary.
    - Never modify or delete records without user confirmation.
    - Respect the user's financial preferences.
"""
MAX_TOOL_ROUNDS = 10

async def call_gemini(data: LLMDto, user: User, session: AsyncSession) -> ChatResponse:

    gemini_api_key = data.api_key
    model = init_chat_model(
        model=LLMDto.model,
        api_key=gemini_api_key
    )

    model = model.bind_tools(ai_tools.get_available_tools(user, session))


