# ⚽ World Cup 2026 Hub

An interactive, real-time companion website for the FIFA World Cup 2026 (USA · Canada · Mexico). Live group standings, full fixture schedule, an interactive knockout bracket, top-scorer statistics, stadium gallery, and detailed team pages with full squads — all in a dark, RTL Hebrew interface.

**🔗 Live demo:** _[add your Netlify URL here]_

![Status](https://img.shields.io/badge/status-live-success) ![Stack](https://img.shields.io/badge/stack-vanilla%20JS%20%2B%20Netlify-blue) ![No frameworks](https://img.shields.io/badge/frameworks-none-lightgrey)

---

## ✨ Highlights

- **Live data** from [football-data.org](https://www.football-data.org) — standings, fixtures and scorers update automatically.
- **Smart polling** — refreshes every 60s while a match is live, every 10 min otherwise; pauses when the tab is hidden. Stays fresh without ever hitting the API rate limit.
- **Secure by design** — the API key is never exposed to the browser. A Netlify serverless function proxies every request with the token stored as a server-side environment variable.
- **Resilient data layer** — the upstream API returns standings as a single flat table with no group field, so the app re-builds all 12 groups itself by matching teams on their 3-letter codes (TLA), handling every API name variant.
- **Interactive knockout bracket** — official FIFA round-of-32 pairings, route numbering, per-match dates, vertical centering, and connector lines. The round of 32 even shows the team currently projected into each slot based on live standings.
- **48 full squads** — every team's roster grouped by position (GK / DEF / MID / FWD) with club and coach.
- **Fully responsive & RTL** — built for Hebrew, works cleanly from desktop down to mobile.

---

## 🛠️ Tech Stack

| Area | Choice | Why |
|------|--------|-----|
| Frontend | **Vanilla JS, HTML, CSS** | No framework overhead — fast load, full control, zero build step |
| Hosting | **Netlify** (static + serverless) | Free, instant deploys, built-in functions |
| Backend | **Netlify Function** (Node) | Hides the API key, solves CORS, validates requests |
| Data | **football-data.org REST API** | Live World Cup standings, fixtures, scorers |
| Assets | **flagcdn.com** flags, optimized stadium photos | Lightweight, fast |

No frameworks, no bundler, no dependencies on the client — the entire app is plain JavaScript.

---

## 🧩 Engineering challenges solved

A few problems that took real debugging and shaped the architecture:

1. **API key security** — moved the token server-side into a Netlify Function so it never reaches the browser.
2. **Standings with no group field** — the API returns one flat 48-team table (or 12 separate tables, depending on tournament stage) with `group: null`. The app merges every table and slices it into the 12 official groups by matching each team's TLA code, then sorts each group by points → goal difference → goals for.
3. **Name & flag variants** — the API uses names like "Congo DR", "Cape Verde Islands", "Korea Republic", "Bosnia-Herzegovina". All are normalized so Hebrew names and flags resolve correctly.
4. **Rate-limit-aware refresh** — a self-regulating polling cadence that backs off automatically and never exceeds the free tier's 10 requests/minute.

---

## 📁 Project structure

```
wc2026-hub/
├── index.html              Main page — markup + all styling
├── app.js                  App logic: data fetching, rendering, polling
├── squads.js               48-team squad dataset
├── netlify/
│   └── functions/
│       └── wc.js           Serverless proxy (hides API key, solves CORS)
├── netlify.toml            Deploy config + security headers
├── stadiums/               Optimized stadium images
└── README.md
```

---

## 🚀 Running it yourself

This is a static site plus one serverless function, so it deploys to Netlify with no build step.

1. Fork/clone this repo.
2. Get a free API token from [football-data.org](https://www.football-data.org).
3. Deploy to Netlify (drag the folder in, or connect the repo).
4. In **Site settings → Environment variables**, add `FOOTBALL_DATA_TOKEN` with your token.
5. **Trigger a deploy** so the function picks up the variable.

The site falls back to static draw data when no live API is configured, so it renders fine without a token too.

---

## 📝 Notes & limitations

- Per-match goalscorer detail isn't available on the API's free tier (the matches endpoint returns scores only), so it isn't shown. Tournament-wide top scorers **are** shown in the Statistics tab.
- The FIFA World Cup logo is trademarked, so this project uses an **original** stylized trophy emblem rather than the official mark.
- Historical team facts (appearances, best result) are based on general knowledge and not individually source-verified.

---
---

# ⚽ מונדיאל 2026 — מרכז המידע (עברית)

אתר אינטראקטיבי בזמן אמת לקראת גביע העולם 2026 (ארה"ב · קנדה · מקסיקו). טבלאות בתים חיות, לוח משחקים מלא, ברקט נוקאאוט אינטראקטיבי, סטטיסטיקת כובשים, גלריית אצטדיונים, ועמודי נבחרת מפורטים עם סגלים מלאים — בעיצוב כהה ובממשק עברי מימין-לשמאל.

**🔗 הדגמה חיה:** _[הוסף כאן את כתובת ה-Netlify שלך]_

## ✨ עיקרי הפרויקט

- **נתונים חיים** מ-football-data.org — טבלאות, משחקים וכובשים מתעדכנים אוטומטית.
- **רענון חכם** — כל 60 שניות כשיש משחק חי, כל 10 דקות אחרת; נעצר כשהטאב מוסתר. תמיד עדכני, בלי לחרוג ממגבלת ה-API.
- **מאובטח בתכנון** — מפתח ה-API לעולם לא נחשף לדפדפן. פונקציית שרת (Netlify) מתווכת כל בקשה, עם הטוקן שמור כמשתנה סביבה בצד השרת.
- **שכבת נתונים עמידה** — ה-API מחזיר טבלה שטוחה ללא שדה בית, אז האתר בונה מחדש את 12 הבתים בעצמו לפי התאמת קוד TLA, כולל טיפול בכל וריאנטי השמות.
- **ברקט נוקאאוט אינטראקטיבי** — הצלבות FIFA רשמיות, מספרי מסלולים, תאריכים, מירכוז אנכי וקווי חיבור. סיבוב 32 אף מציג את הנבחרת הצפויה לכל סלוט לפי המצב הנוכחי בטבלאות.
- **48 סגלים מלאים** — כל נבחרת לפי עמדות (שוערים / הגנה / קישור / התקפה) עם קבוצה ומאמן.
- **רספונסיבי מלא ו-RTL** — בנוי לעברית, עובד נקי מהדסקטופ ועד המובייל.

## 🛠️ הטכנולוגיות

JavaScript טהור, HTML ו-CSS (ללא framework וללא build), אירוח ב-Netlify עם פונקציית שרת (Node) לתיווך מאובטח, ונתונים חיים מ-football-data.org.

## 🧩 אתגרים הנדסיים שנפתרו

1. **אבטחת מפתח API** — הועבר לצד השרת כך שלעולם לא מגיע לדפדפן.
2. **טבלאות ללא שדה בית** — ה-API מחזיר טבלה אחת שטוחה (או 12 נפרדות) עם `group: null`. האתר מאחד הכל ומפלח ל-12 בתים לפי קוד TLA, ממוין לפי נקודות → הפרש שערים → שערים.
3. **וריאנטי שמות ודגלים** — שמות כמו "Congo DR", "Cape Verde Islands", "Korea Republic" מנורמלים כדי שהשמות בעברית והדגלים יתאימו.
4. **רענון מודע למגבלת קצב** — קצב פולינג שמווסת את עצמו ולעולם לא חורג מ-10 בקשות/דקה.

## 🚀 הרצה עצמית

אתר סטטי + פונקציית שרת אחת, נפרס ל-Netlify ללא build:

1. שכפל את הריפו.
2. השג טוקן חינמי מ-football-data.org.
3. פרוס ל-Netlify (גרירת תיקייה או חיבור הריפו).
4. הוסף משתנה סביבה `FOOTBALL_DATA_TOKEN` עם הטוקן.
5. הפעל deploy מחדש כדי שהפונקציה תיקח את המשתנה.

האתר נופל לנתוני הגרלה סטטיים כשאין API מוגדר, אז הוא נראה תקין גם בלי טוקן.

## 📝 הערות ומגבלות

- פירוט מבקיעים לכל משחק אינו זמין בתוכנית החינמית של ה-API, ולכן אינו מוצג. מלך השערים הכללי כן מוצג בטאב הסטטיסטיקה.
- הלוגו הרשמי של FIFA מוגן בזכויות, ולכן הפרויקט משתמש בסמל גביע מקורי משלו.
- נתונים היסטוריים על נבחרות מבוססים על ידע כללי ואינם מאומתים פרטנית.
