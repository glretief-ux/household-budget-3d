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

Entries are saved on each device and can sync between them.

## Sync across devices

1. Create a **private** repository for the data, for example `budget-data`, with a README.
2. On GitHub: Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token.
   Repository access: **Only select repositories**, pick the data repository. Permissions: **Contents: Read and write**.
3. In the app on each device: **Data**, enter `yourname/budget-data` and the key, then **Connect**.

The data is stored in `budget.json` in that repository. The key is kept in the browser's storage on each device,
which other pages on the same `github.io` address can read, so limit the key to the data repository only.
When the key expires, create a new one and enter it again.

When changing files, bump `VERSION` in `sw.js`.
three.js r128 is bundled under the MIT licence (`three.LICENSE.txt`).
