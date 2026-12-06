from datetime import date, datetime
from typing import Annotated, List, Literal

from langchain_core.tools import tool
from pydantic import Field
from sqlalchemy.ext.asyncio import AsyncSession

from expense_tracker.core.config import DEFAULT_CATEGORY_ID
from expense_tracker.models import Transaction
from expense_tracker.models.types import TransactionType
from expense_tracker.models.user import User
from expense_tracker.schemas.transaction import (
    TransactionCreate,
    TransactionResponse,
    TransactionUpdate, MonthOnMonthComparisonResponse,
)
from expense_tracker.services import transaction_service, report_service


# Gemini only accepts text values in a list of choices, so the tools can't take TransactionType
# (whose values are the numbers 1 and 2). They take "income" or "expense" and turn it into TransactionType here.
def to_transaction_type(kind: str) -> TransactionType:
    if kind == "income":
        return TransactionType.INCOME
    return TransactionType.EXPENSE


# The same limits the API routes and schemas use. Putting them on the tool arguments means a bad value
# from the model is reported back to it as an argument error, instead of failing deep inside a service.
# Amounts are numbers because that is what the model naturally sends; they become exact Decimals in the schemas.
Amount = Annotated[float, Field(gt=0)]
CategoryId = Annotated[int, Field(ge=-3)]
TransactionId = Annotated[int, Field(ge=1)]
Note = Annotated[str, Field(max_length=80)]
Year = Annotated[int, Field(ge=2000, le=2100)]
Month = Annotated[int, Field(ge=1, le=12)]


def get_available_tools(
    current_user: User,
    session: AsyncSession,
):

    @tool
    async def create_transaction(
        amount: Amount,
        transaction_type: Literal["income", "expense"],
        transaction_date_time: datetime,
        category: CategoryId = DEFAULT_CATEGORY_ID,
        note: Note | None = None,
    ) -> dict:
        """
        Create a new income or expense transaction for the authenticated user.

        Use this tool when the user wants to record a new transaction.

        Args:
            amount: The amount, for example 450 or 1299.50. Must be above zero, with at most 2 decimal places.
            transaction_type: "income" for money received, "expense" for money spent.
            transaction_date_time: When it happened, in ISO format, for example 2026-12-06T13:30:00.
                Without a timezone it is read in the user's own timezone.
            category: Category ID. Use -1 (Miscellaneous) when unsure, -2 for money lent to
                someone (owed to me), and -3 for money borrowed (I owe).
            note: A short description, at most 80 characters.

        Returns:
            The newly created transaction, including its ID and details.
        """

        data = TransactionCreate(
            amount=str(amount),
            transaction_type=to_transaction_type(transaction_type),
            category=category,
            note=note,
            transaction_date_time=transaction_date_time,
        )

        transaction = await transaction_service.create_transaction(
            data,
            current_user,
            session,
        )

        return TransactionResponse.model_validate(
            transaction,
            from_attributes=True,
        ).model_dump(mode="json")

    @tool
    async def update_transaction(
        transaction_id: TransactionId,
        amount: Amount | None = None,
        transaction_type: Literal["income", "expense"] | None = None,
        category: CategoryId | None = None,
        note: Note | None = None,
        transaction_date_time: datetime | None = None,
    ) -> dict:
        """
        Update an existing income or expense transaction belonging to
        the authenticated user.

        Use this tool when the user explicitly requests a change to an
        existing transaction. Only provide the fields that need to be changed.

        Args:
            transaction_id: ID of the transaction to update.
            amount: New amount, for example 700.
            transaction_type: "income" or "expense".
            category: New category ID.
            note: New short description, at most 80 characters.
            transaction_date_time: New date and time in ISO format, for example 2026-12-06T13:30:00.

        Returns:
            The updated transaction, including its ID and updated details.
        """

        # Only the fields the model actually gave are set, so the service changes nothing else
        changes = {}
        if amount is not None:
            changes["amount"] = str(amount)
        if transaction_type is not None:
            changes["transaction_type"] = to_transaction_type(transaction_type)
        if category is not None:
            changes["category"] = category
        if note is not None:
            changes["note"] = note
        if transaction_date_time is not None:
            changes["transaction_date_time"] = transaction_date_time

        data = TransactionUpdate(**changes)

        transaction = await transaction_service.update_transaction(
            transaction_id,
            data,
            current_user,
            session,
        )

        return TransactionResponse.model_validate(
            transaction,
            from_attributes=True,
        ).model_dump(mode="json")

    @tool
    async def get_all_transactions_by_date(day: date) -> List[dict]:
        """
            get all income or expense transactions for the authenticated user for the given day.

            Args:
                day: Date to get income or expense transactions for in ISO format.

            Returns:
                List of income or expense transactions for the authenticated user.
        """

        results =[]
        transactions: List[Transaction] = await transaction_service.get_all_transaction_by_date(current_user, day, session)

        for transaction in transactions:
            results.append(TransactionResponse.model_validate(
                transaction,
                from_attributes=True,
            ).model_dump(mode="json"))

        return results

    @tool
    async def get_month_on_month_comparison(year: Year, month_one: Month, month_two: Month) -> dict:
        """
            Compare the authenticated user's total income and total expenses
            between two months of the same year.

            Use this tool when the user asks how their income, spending, or
            savings changed from one month to another, for example
            "Did I spend more in March than in February?" or
            "Compare my income for January and June 2026".
            Both months must be in the same year. To compare months from
            different years, ask the user to choose one year.

            Args:
                year: Year that both months belong to, for example 2026.
                month_one: First month to compare, as a number from 1 to 12.
                month_two: Second month to compare, as a number from 1 to 12.

            Returns:
                Income and expense totals for both months, plus the difference
                for each (later month minus earlier month).
        """

        monthly_diff = await report_service.get_month_on_month_comparison(year, month_one, month_two, current_user, session)

        return MonthOnMonthComparisonResponse.model_validate(
            monthly_diff,
            from_attributes=True,
        ).model_dump(mode="json")

    return [
        create_transaction,
        update_transaction,
        get_all_transactions_by_date,
        get_month_on_month_comparison
    ]
