# Python OOP Exam (Flask + Tailwind + Gemini)

A 101-question exam (theory, coding and multiple choice). Multiple-choice answers are marked by the Python server;
theory and coding answers are marked by the Gemini API.

## Run it
1. Get a free key at https://aistudio.google.com/apikey
2. `python -m venv venv` then activate it (`source venv/bin/activate` or `venv\Scripts\activate` on Windows)
3. `pip install -r requirements.txt`
4. Copy `.env.example` to `.env` and paste your key
5. `python app.py` and open http://127.0.0.1:5000

## Notes
- The API key stays on the server. MCQ answers are never sent to the browser.
- Each submission is saved to `results.jsonl` (name, roll number, score).
- Free-tier limits are low and change often. If you see a 404 or "rate-limited" error, change `GEMINI_MODEL` in `.env`
  (check available names at https://ai.google.dev/gemini-api/docs/models) or wait a minute and retry.
- Edit `questions.json` to add or change questions. Types: `theory`, `code`, `mcq`.
- Tailwind loads from its CDN, so the page needs an internet connection. That is fine for local use; build Tailwind properly before real deployment.
<!-- gitdraw: 1798034495 -->
