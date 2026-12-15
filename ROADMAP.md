# Student Finance Roadmap

Each milestone leaves a working `index.html` you can open in a browser. For each test, start with an empty app in a fresh browser profile and enter the sample data listed below. For persistence checks, reopen the same address in the same profile.

## Milestone 1 · Basic transaction tracker

- [x] **Develop.** Add income and expenses, list transactions for the current session, and show income minus expenses as the remaining balance.
- [ ] **Test.** Add $1,000 in income and $400 in expenses. Both transactions should appear, and the remaining balance should be $600.

## Milestone 2 · Transaction management

- [x] **Develop.** Add dates, categories, editing, deleting, and monthly filtering for the transaction list. Save transactions in `localStorage`. Include savings and tithing as outflow categories.
- [x] **Test.** Add a $1,000 January paycheck, $40 in January groceries, and $60 in February entertainment. Edit groceries to $50 and delete the entertainment entry. Refresh the browser and verify January shows the paycheck and updated groceries entry, and February shows an empty list.

## Milestone 3 · Monthly budgeting

- [x] **Develop.** Set and update monthly spending limits by category. Show spending progress bars, amounts left, and overspending warnings. Save limits in `localStorage`.
- [x] **Test.** Set a $200 January grocery limit and record $150 in groceries. Verify that $50 remains and the progress bar is 75% full. Add another $60 and check for a $10 overspending warning. Reopen the app to confirm January's limit persisted, then switch to February and verify that it has its own budget.

## Milestone 4 · Financial dashboard

- [x] **Develop.** Show monthly income, outflows, and the remaining balance, with a spending chart by category. Carry each month's ending balance forward, including through months with no transactions. Refine the layout for desktop and mobile. Use HTML, CSS, and vanilla JavaScript throughout. Keep the two-week reminder in the user's calendar.
- [x] **Test.** Enter a $1,000 paycheck, $600 rent, and $100 savings in January. Verify that January shows $1,000 in income, $700 in outflows, $300 remaining, and the correct chart totals. Leave February empty and add $50 in March groceries. Verify that February carries $300 forward and March ends with $250. At desktop and phone widths, check that the chart is readable and the controls fit without horizontal scrolling.
