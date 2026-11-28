from google import genai
from sqlalchemy.ext.asyncio import AsyncSession

from expense_tracker.ai import ai_tools
from expense_tracker.ai.ai_tools import tools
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

async def call_gemini(data: LLMDto, user_id: int, session: AsyncSession) -> ChatResponse:

    gemini_api_key = data.api_key
    client = genai.Client(api_key=gemini_api_key)
    previous_id = None

    function_call_step_count = 0
    user_input = data.user_prompt
    while True:
        interaction = await client.aio.interactions.create(
            model=data.model,
            system_instruction=SYSTEM_INSTRUCTION,
            input=user_input,
            tools=tools,
            previous_interaction_id = previous_id,
            response_format=ChatResponse.model_json_schema()
        )

        function_results = []

        steps = interaction.steps or []

        for step in steps:
            if step.type == "function_call":
                function_call_step_count += 1
                if function_call_step_count > MAX_TOOL_ROUNDS:
                    raise Exception("llm keeps looping the tool call")

                result = await ai_tools.handle_tool_call(step, user_id, session)

                # The tool returns a pydantic model, so pydantic turns it into JSON text
                if result is None:
                    result_text = "Unknown tool"
                else:
                    result_text = result.model_dump_json()

                function_results.append({
                    "type": "function_result",
                    "name": step.name,
                    "call_id": step.id,
                    "result": [{"type": "text", "text": result_text}],
                })

        if not function_results:
            break

        user_input = function_results
        previous_id = interaction.id

    output = ChatResponse.model_validate_json(interaction.output_text)
    return output

