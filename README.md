# Household Budget 3D

Household budget app with a Power BI-style dashboard and 3D charts (three.js).
Add income and expenses by voice or text, e.g. "I spent 450 on groceries yesterday".

- 3D income vs expenses columns and spending donut
- Budget vs actual per category
- Voice/text commands: add entries, set budgets, ask questions, undo
- Installs as an app and works offline
- Backup file save/restore and CSV export

## Install

App address: https://glretief-ux.github.io/household-budget-3d/

- **iPad / iPhone:** open it in Safari, tap Share, then **Add to Home Screen**.
- **Windows:** open it in Edge or Chrome and click **Install app**.

Entries are stored on each device only. To move them, use **Data → Save backup file**, then **Open backup file** on the other device.

When changing files, bump `VERSION` in `sw.js`.
three.js r128 is bundled under the MIT licence (`three.LICENSE.txt`).
