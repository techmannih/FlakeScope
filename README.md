# FlakeScope

[Open the live demo](https://flakescope-techmannih.vercel.app/)

A local test result tracker built with Python, Django REST Framework, SQLite, React and TypeScript. Record attempts manually and see when a test behaves differently on the same version of the code.

![FlakeScope dashboard](preview.png)

## Public demo

The public demo runs React and Django REST Framework together on Vercel. Django validates submissions and checks the outcomes for each revision. The browser saves the latest 250 attempts. Use sample data and choose **Reset demo** to restore the original examples.

## Run locally

Use Python 3.11 or 3.12, Node.js 22.12+ and npm. On macOS or Linux, open a terminal in this folder and run `./start.sh`. The first start installs packages and builds the frontend. Open [FlakeScope](http://127.0.0.1:8173). Stop with Ctrl+C.

## Try it

1. Open a failed run under **Run history**. Select **Record another attempt**.
2. Keep the same project, test and commit. Choose **Passed** and save.
3. Look under **Flaky tests**. The timeline shows the last eight attempts. Click the test to see all attempts and notes.
4. Change the commit ID on the next attempt. Results from different commits stay separate.

The starter data contains 35 sample results. The seed command only runs on an empty database. Entries persist in `scope.sqlite3`. This is a single-user local demo. Use short test notes without secrets.

## How it works

- `api/models.py` stores one row per attempt.
- `api/views.py` validates a result and groups outcomes by project, test name and commit. A group containing both pass and fail is a possible flaky test. This is a signal to investigate, not proof of a specific cause.
- `web/src/main.tsx` displays the pass rate, groups and filtered history. Filters run in the browser.
- `GET /api/results` returns the attempts, flagged groups and a CSRF token. `POST /api/results` saves one attempt. The app sends the token with its request.

## Development

Run `.venv/bin/python manage.py test` to check the grouping logic and validation. For live frontend editing, keep the backend running and run `cd web && npm run dev` in a second terminal. Open [Vite](http://127.0.0.1:5173).

## Example walkthrough

Show why one failure followed by a pass on a different revision should stay out of the flaky list. Then repeat on the same commit and show the change. The main trade-off is that loading the whole history keeps this local project simple and works best for small datasets.
