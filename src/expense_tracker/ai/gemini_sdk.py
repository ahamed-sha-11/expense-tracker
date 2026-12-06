from dataclasses import dataclass
from typing import TypedDict, Annotated

from langchain_core.messages import AnyMessage
from langgraph.graph import StateGraph
from langgraph.graph.message import add_messages
from langchain.chat_models import init_chat_model
from sqlalchemy.ext.asyncio import AsyncSession

from expense_tracker.ai import ai_tools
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

@dataclass
class AgentState(TypedDict):
    message: Annotated[list[AnyMessage], add_messages]

async def call_gemini(data: LLMDto, user: User, session: AsyncSession,) -> ChatResponse:

    model = init_chat_model(
        model=data.model,
        model_provider="google_genai",
        api_key=data.api_key,
    )

    tools = ai_tools.get_available_tools(user, session)
    model = model.bind_tools(tools)

    build = StateGraph(AgentState)
