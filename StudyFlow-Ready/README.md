# StudyFlow AI — VS Code Ready

## IMPORTANT: open the extracted folder, not the ZIP file

1. Download `StudyFlow-Ready.zip`.
2. In Windows File Explorer, right-click the ZIP and choose **Extract All...**.
3. Open the extracted `StudyFlow-Ready` folder.
4. Right-click inside the folder and choose **Open with Code**, or open VS Code → File → Open Folder → select `StudyFlow-Ready`.
5. Install **Node.js 22 LTS or newer** from https://nodejs.org/ and restart VS Code.
6. In VS Code, open **Terminal → New Terminal** and run:

   ```bash
   npm install
   npm run dev
   ```

7. The app opens in your browser at `http://localhost:5173`. Keep the terminal open while using the website.

### Easy Windows start

After Node.js is installed, double-click `START-STUDYFLOW.bat`. It installs dependencies if needed and starts the website.

## AI ChatGPT setup

The AI Study Coach requires an OpenAI API key. Copy `.env.example` to `.env.local`, then add your key:

```dotenv
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4.1-mini
```

Restart the development server after saving `.env.local`. Never put the key in frontend code or share it. API usage may incur charges. The planner works without the key; only live AI replies are unavailable.

## AI writing tools

Open **AI Study Coach** to use the Writing Assistant. Paste text or describe a task, then choose **Write**, **Rewrite**, **Summarize**, or **Fix grammar**. The result appears in the ChatGPT conversation. These tools use the same secure server-side OpenAI connection as the study coach.

## Production build

```bash
npm install
npm run build
npm start
```

Then open http://127.0.0.1:4173.

## Windows desktop installer

Install dependencies once, then build the Windows installer:

```powershell
npm install
npm run package:win
```

The installer is written to `release/StudyFlow-Setup-2.0.0.exe`. It installs a desktop app and creates Start Menu and desktop shortcuts. The installed app stores its SQLite planner data in the current Windows user's app data folder and starts its local server automatically. Close another StudyFlow server using port 4173 before opening the desktop app.

For local development in an Electron window, run `npm run desktop`.

## Project folders

- `src/` — React interface, styles, and logo assets
- `server.js` — local Node.js server
- `server/` — chat and database API handlers
- `database/schema.sql` — database schema
- `data/studyflow.db` — SQLite database
- `.env.example` — AI configuration example

## Notes

The installed desktop build is a local, single-user app. Its sign-in/registration remains a demonstration gate, not production authentication. The Forgot password screen is UI-only until a real authentication provider and email delivery service are connected. Do not use real passwords. For a public multi-user release, use server-side accounts, secure sessions, verified password-reset links, and a production database.

Use Settings → Appearance to switch between Light and Dark (black-glass) themes. The preference is saved in this browser.


## OpenAI API setup

1. Create your own secret API key at https://platform.openai.com/api-keys.
2. Open the `.env.local` file in the project root (beside `package.json`).
3. Set `OPENAI_API_KEY=your_real_key_here` (replace the example with your real key; do not add quotes).
4. Save the file and restart the development server (`Ctrl+C`, then `npm run dev`).

The `.env.local` file is ignored by Git. Never paste the secret key into frontend files or share it in screenshots/chats. ChatGPT subscriptions and API billing are separate; check API billing/usage if OpenAI reports quota errors.

The supplied project did not contain a usable API key: its value was a placeholder. For security, the placeholder was cleared rather than left in place. You must add your own key locally; I cannot generate or retrieve one for you.
