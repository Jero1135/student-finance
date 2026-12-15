# Student Finance Plan

## Purpose

Student Finance helps college students answer a practical question: how much money do I have left to spend this month after covering essentials and setting money aside? The user records money coming in and going out, then checks the dashboard and category budgets before deciding what to spend.

## Three must-have features

1. **Manual transaction tracking.** Record dated income and outflows with an amount and category. Typical entries include paychecks, scholarships, rent, savings, tithing, insurance, groceries, tuition, transportation, car maintenance, subscriptions, and entertainment. Count savings and tithing as outflows when recorded so they reduce the amount available to spend.
2. **Monthly dashboard.** Show income, outflows, spending by category, and what is left to spend for the selected month. Calculate the ending balance as the opening balance plus recorded income minus recorded outflows. Carry the previous month's ending balance into the next month, including across months without transactions. Start with a zero balance until the user records money already available or starts logging income.
3. **Monthly category budgets.** Set spending limits for categories such as groceries and entertainment. Show the limit, amount spent, and amount remaining for each budgeted category in the selected month. Use the recorded outflows to measure progress. Category limits guide spending and leave the dashboard balance calculation based on recorded transactions.

## Automatic paycheck tithing

Set aside 10% of each paycheck, rounded to the nearest cent. Count the set-aside as an outflow when calculating the spendable balance and show the total in a Tithing card for the selected budget month.

## Reminder and constraints

- Use a recurring calendar reminder every two weeks to prompt manual entry when Student Finance is closed. Reminder delivery comes from the user's calendar.
- Use HTML, CSS, and vanilla JavaScript. Keep the interface minimal, intuitive, and usable on desktop and mobile.
- Save transactions and category budgets in `localStorage` so they survive a refresh or browser restart in the same browser and profile.
- Run without bank connections, user authentication, paid APIs, or external databases.
