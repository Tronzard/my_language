Tronzard's List
===============

Files
  index.html         the whole site: navbar, Nouns / Verbs / Rules tabs, and all data
  style.css          styling and colour themes
  app.js             builds the lists and rule cards, search, List/Cards, jump links, saved cards,
                     theme picker, online counter
  api/presence.js    (optional) Vercel function behind the "online" counter in the navbar

Just double-click index.html - no server needed. (The online counter only appears when deployed, see below.)

Editing words
  The data is at the end of index.html, inside three blocks:
    <script type="application/json" id="nouns-data"> ... </script>
    <script type="application/json" id="verbs-data"> ... </script>
    <script type="application/json" id="rules-data"> ... </script>
  One entry per line. Keep it valid JSON (commas between entries, none after the last).

  Noun entry:
    {"article": "der", "noun": "Abflug", "plural": "die Abflüge", "english": "departure (flight)",
     "example": "Der Abflug ist heute früh.", "exampleEnglish": "The departure is early today."}

  Verb entry:
    {"infinitive": "machen", "english": "to do, to make", "type": "regular",
     "present": {"ich": "mache", "du": "machst", "er": "macht", "wir": "machen", "ihr": "macht", "sie": "machen"},
     "auxiliary": "hat", "partizip2": "gemacht"}
    "type" is "regular" or "irregular" and decides the section.
    Optional: "modal": true (shows a tag), "note": "..." (small note under the Perfekt form).

  Rules: a list of sections, each with cards, each card with blocks.
    Section: {"id", "title", "de", "cols": 2|3 (optional), "cards": [...]}
    Card:    {"title", "subtitle", "color", "tip" (optional), "span": "wide"|"full" (optional), "blocks": [...]}
             colors: blue, sky, rose, mint, lavender, peach, lemon
    Blocks:  {"type": "rule", "text"}            highlighted rule
             {"type": "list", "items": [{"text", "ex", "note"}]}
             {"type": "steps", "items": ["..."]}  numbered checklist
             {"type": "table", "head": [...], "rows": [[...]], "foot"}
             {"type": "words", "items": [["durch", "through"], ...]}
             {"type": "example", "items": ["..."]}
             {"type": "note", "text"}
    Text can use <b>bold</b> (write it as <b>...<\/b> inside the data block).

Links
  index.html#nouns, index.html#verbs and index.html#rules open a tab directly.

Themes
  The palette button in the navbar switches between Sky, Coffee, Matcha, Lavender (pastel) and Dark.
  The choice is saved in the browser. With nothing chosen, the site follows the device's light/dark setting.
  Theme colours are CSS variables at the top of style.css (:root[data-theme=...]).

People online (Vercel)
  1. Deploy the folder as it is (index.html at the root, api/presence.js inside "api").
  2. In the Vercel dashboard: project → Storage → create/connect an Upstash Redis database (free tier is fine).
     This adds UPSTASH_REDIS_REST_URL / _TOKEN (or KV_REST_API_URL / _TOKEN) to the project.
  3. Redeploy. The green "N online" badge appears next to the logo.
  Counts browsers with the site open in a visible tab during the last ~70 seconds (pings every 30 s,
  paused while the tab is in the background). Without Redis connected the badge just stays hidden.

Cards you mark as known are saved in the browser (localStorage).
Nouns: a known card hides the article. Verbs: a known card hides hat/ist.
