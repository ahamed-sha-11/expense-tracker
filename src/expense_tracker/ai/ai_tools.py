from sqlalchemy.ext.asyncio import AsyncSession

from expense_tracker.services import report_service

get_month_transactions = {
    "type": "function",
    "name": "get_month_transactions",
    "description": (
        "Get the logged-in user's transactions (income and expenses) for one calendar month. "
        "Each transaction has an amount, a type (income or expense), a category id, a note "
        "and a date. Use this when the user asks what they spent or earned in a specific month."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "year": {
                "type": "integer",
                "description": "Four-digit year, e.g. 2026",
                "minimum": 2000,
                "maximum": 2100,
            },
            "month": {
                "type": "integer",
                "description": "Month number from 1 (January) to 12 (December)",
                "minimum": 1,
                "maximum": 12,
            },
        },
        "required": ["year", "month"],
    },
}

tools = [
    get_month_transactions,
]

async def handle_tool_call(step, user_id: int, session: AsyncSession):
    tools_vs_function_map = {
        "get_month_transactions": report_service.get_monthly_report,
    }

    tool = tools_vs_function_map.get(step.name)

    if not tool:
        return None

    return await tool(
        **step.arguments,
        user_id=user_id,
        session=session
    )

