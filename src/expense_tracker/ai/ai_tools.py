from datetime import date
from typing import List

from langchain_core.tools import tool
from sqlalchemy.ext.asyncio import AsyncSession

from expense_tracker.models import Transaction
from expense_tracker.models.user import User
from expense_tracker.schemas.transaction import (
    TransactionCreate,
    TransactionResponse,
    TransactionUpdate, MonthOnMonthComparisonResponse,
)
from expense_tracker.services import transaction_service, report_service


def get_available_tools(
    current_user: User,
    session: AsyncSession,
):

    @tool
    async def create_transaction(data: TransactionCreate) -> dict:
        """
        Create a new income or expense transaction for the authenticated user.

        Use this tool when the user wants to record a new transaction.

        Args:
            data: Transaction details, including amount, transaction type,
                category, note, and transaction date.

        Returns:
            The newly created transaction, including its ID and details.
        """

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
    async def update_transaction(transaction_id: int, data: TransactionUpdate) -> dict:
        """
        Update an existing income or expense transaction belonging to
        the authenticated user.

        Use this tool when the user explicitly requests a change to an
        existing transaction.

        Args:
            transaction_id: ID of the transaction to update.
            data: Fields to update, such as amount, transaction type,
                category, note, or transaction date. Only provide the
                fields that need to be changed.

        Returns:
            The updated transaction, including its ID and updated details.
        """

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
    async def get_month_on_month_comparison(year: int, month_one: int, month_two: int) -> dict:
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
