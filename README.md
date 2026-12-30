# Conan Health

A Vietnamese health-education chatbot starter project with a detective-inspired interface.

## Requirements

- Node.js 20 or newer
- An OpenAI API key managed by an adult/website administrator
- Internet access for API requests

## Run locally

1. Extract this folder.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. Put the API key in `.env`:

   ```env
   OPENAI_API_KEY=your_key_here
   OPENAI_MODEL=gpt-4.1-mini
   PORT=3000
   ```

## Ollama (free, no API key)

If Ollama is running locally, enable it in `.env`:

```env
OLLAMA_ENABLED=true
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2:1b
```

Without an OpenAI key or Ollama server, the project automatically uses a built-in
demo response mode. Demo replies are educational templates, not generated AI answers.

6. Start the website:

   ```bash
   npm start
   ```

7. Open http://localhost:3000 in your browser.

## Important security notes

- Never put the API key in `public/`, HTML, CSS, or browser JavaScript.
- Never upload `.env` to GitHub or share it in screenshots.
- API usage is billed separately from a ChatGPT subscription. Ask a parent/guardian or the site administrator to manage the API account, key, and spending limits.
- Add authentication, stronger rate limits, monitoring, and privacy disclosures before making the site public.
- Do not collect identifying or sensitive health information from visitors.
- This project provides general health education, not diagnosis, treatment, or emergency care.
- "Conan Health" is a fan-project name. Use original detective-themed graphics rather than copyrighted character artwork or official logos unless you have permission.
