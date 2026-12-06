
import logging
from datetime import datetime
from typing import TypedDict
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from expense_tracker.ai import ai_tools
from expense_tracker.exceptions.category import CategoryNotFoundException
from expense_tracker.exceptions.llm import LLMRequestFailedException
from expense_tracker.exceptions.transaction import NegativeTransactionException, TransactionNotFoundException
from expense_tracker.models.user import User
from expense_tracker.schemas.llm import LLMDto, ChatResponse

logger = logging.getLogger(__name__)

# Errors this app defines itself, which the tools can raise. They are passed on unchanged.
DEFINED_ERRORS = (
    CategoryNotFoundException,
    TransactionNotFoundException,
    NegativeTransactionException,
)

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


def build_system_instruction(user: User) -> str:
    # The model doesn't know what day it is, so "today" or "yesterday" would be guesses.
    # Use the date in the user's own timezone: the server runs in UTC, and the tools read
    # times in the user's timezone, so the server's date can be a day off near midnight.
    user_timezone = ZoneInfo(user.timezone)
    now = datetime.now(user_timezone)

    today_text = now.strftime("%A, %d %B %Y")
    time_text = now.strftime("%H:%M")

    date_instruction = (
        "\n"
        + "Today is " + today_text + ". "
        + "The current time is " + time_text + " in the user's timezone (" + user.timezone + "). "
        + "Use this to work out dates like today, yesterday or last month, "
        + "and write dates and times for the tools in ISO format without a timezone.\n"
    )

    return SYSTEM_INSTRUCTION + date_instruction


class AgentState(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]

from typing import Annotated, TypedDict

from langchain.chat_models import init_chat_model
from langchain_core.messages import AnyMessage, HumanMessage, SystemMessage
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition


class AgentState(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]


async def call_gemini(data: LLMDto, user: User, session: AsyncSession,) -> ChatResponse:

    model = init_chat_model(
        model=data.model,
        model_provider="google_genai",
        api_key=data.api_key,
    )

    tools = ai_tools.get_available_tools(user, session)
    model = model.bind_tools(tools)

    async def call_model(state: AgentState):
        response = await model.ainvoke(state["messages"])
        return {"messages": [response]}

    builder = StateGraph(AgentState)

    builder.add_node("agent", call_model)
    builder.add_node("tools", ToolNode(tools))

    # Set entry point
    builder.set_entry_point("agent")

    # Agent -> Tools or END
    builder.add_conditional_edges(
        "agent",
        tools_condition,
        {
            "tools": "tools",
            END: END,
        },
    )

    # Tools -> Agent
    builder.add_edge("tools", "agent")

    # Compile
    graph = builder.compile()

    # Execute
    try:
        result = await graph.ainvoke(
            {
                "messages": [
                    SystemMessage(content=build_system_instruction(user)),
                    HumanMessage(content=data.user_prompt),
                ]
            },
            config={"recursion_limit": 20},
        )
    except DEFINED_ERRORS:
        raise
    except Exception as error:
        # Anything else: keep the full traceback in the log, and raise one error the router knows
        logger.exception("Calling the model failed")
        raise LLMRequestFailedException() from error

    final_message = result["messages"][-1]

    return ChatResponse(message=final_message.text)

