# Urban Air Quality Assistant

Every winter, cities like Delhi, Lahore and Dhaka sit under a layer of smog for weeks. Air quality apps already exist, but most of them show a number and a red warning and leave you to work out the rest. A parent with a toddler, or someone looking after an elderly parent, mostly wants to know a few simple things:

- *When is it okay to step out today?*
- *Should I open the windows?*
- *What can I do at home if I can't afford a purifier?*

This app answers those questions. It takes the hourly pollution forecast for where you live, considers who is in your family, and turns that into a short plan for the day. It's meant to be calm, readable and usable by anyone in the house.

**Demo video:** _add your YouTube (unlisted) or Google Drive link here_

---

## What it does

**A quick setup.** On first launch you answer three questions: where you live, who is at home (young children, seniors, someone with asthma, a runner) and what your home is like (purifier or not, gas stove, how you commute). It takes about 30 seconds, and the answers stay in the browser.

**One glance to know where you stand.** The home screen leads with a single card: a soft colour, a simple icon and one sentence written for the most sensitive person in your family. For example: *"A cosy indoor day. Keep windows closed for now. It clears up around 2 PM–4 PM."* Below it, a 12-hour strip shows which hours are clear and which are smoggy, and outlines the best window to go out. The raw PM2.5, PM10 and NO₂ numbers sit in a drawer for anyone who wants them.

**Three small things to do today.** The app chooses three actions that suit your family and today's forecast. On a smoggy day for a family without a purifier, that might be keeping the windows shut until the afternoon, building a box-fan filter for the bedroom, and moving the grandparents' walk to the clearest hours. When you tick one off, it tells you what that was worth in everyday terms, such as *"that kept about 0.7 cigarettes' worth of smoke out of your family's lungs."* A weekly summary adds these up.

**Ask a question, by voice or text.** Tap the mic and ask something like *"Can Grandpa walk at 4 PM?"* or *"What's the cheapest way to clean bedroom air?"* A language model running on your own laptop checks the live forecast and answers in a sentence or two. Every answer can be read aloud.

**A neighbourhood page.** A map of smoke and dust spots that neighbours have reported, such as garbage burning, construction dust or idling traffic. You can add one in a single tap. There's also a carpool board for school and office runs, and a counter showing how much CO₂ the neighbourhood has saved together.

## Designed for the whole family

There is one interface for everyone, rather than separate "kid" or "senior" modes. A few choices make that work:

- **Easy to read.** Body text is 18px and uses Atkinson Hyperlegible, a font made for readers with low vision. Dark slate text sits on a warm off-white background.
- **Calm colours.** Air status uses soft green, honey and terracotta instead of alarm red. Each status also has an icon (a leaf, a steaming mug, a little house) and plain words, so colour is never the only signal. Smoggy hours on the timeline are also striped.
- **Gentle wording.** The app never says "hazardous" or "toxic". It suggests what to do instead of listing what to avoid.
- **Easy to tap.** Every button is at least 48×48px with plenty of space between them, and there are no hidden swipe gestures.
- **Screen-reader friendly.** Everything has proper labels, and the app respects the "reduce motion" setting.

## How it works

```
Browser (React)
   │
   ├── Open-Meteo APIs ── hourly PM2.5 / PM10 / NO₂ / O₃, wind, city search (free, no key)
   │
   └── /api/ask, /api/actions  (served by the Vite server)
            │
            └── Ollama on localhost ── local LLM (llama3.2 by default)
                    ├─ tool: get_air_forecast    → live Open-Meteo data
                    └─ tool: calculate_exposure  → cigarette / CO₂ maths
```

- **Local model first.** Questions go to a model running on the same laptop through [Ollama](https://ollama.com). The model calls tools to fetch the live forecast and do the health maths, so its numbers come from data rather than guesses.
- **Picking the daily actions.** The app scores about 14 possible actions (window timing, purifier use, box-fan filter, wet mopping, kitchen fan, N95 for the commute, indoor play for kids and so on) against the forecast and your household. The local model then chooses three and rewrites them in friendly language, returning structured JSON. Each choice is checked against the original list before it's shown.
- **It still works without the model.** If Ollama isn't running or a reply can't be used, the app uses built-in rule-based answers and the top three actions by score. Answers are labelled *Answered by local AI* or *Quick offline answer*, so you can always tell which one you got.
- **Voice** uses the browser's own Web Speech API, so there are no extra services.

### The numbers behind the impact messages
- **Smoke:** Berkeley Earth estimates that breathing 22 µg/m³ of PM2.5 for 24 hours is roughly equal to smoking one cigarette. So `cigarettes = PM2.5 × hours ÷ 528`.
- **CO₂:** about 0.17 kg per km by car, 0.085 kg in a shared car and 0.03 kg by bus, with a typical commute taken as 12 km.
- **When the air counts as hazy or heavy:** from 35 and 75 µg/m³ PM2.5. For families with children, seniors or someone with asthma, the thresholds drop to 25 and 55, so they get advice earlier.

These are rough figures to make the advice concrete. They are not medical advice.

## Running it locally

You need **Node.js 18+** and **Ollama**.

```bash
# 1. get a local model (2 GB; any chat model with tool support works)
ollama pull llama3.2

# 2. install and run the app
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173. The first question can take a little longer while the model loads into memory.

To switch models, change `OLLAMA_MODEL` in `.env`. On a machine with 16 GB of RAM, `qwen3:8b` gives noticeably better answers than `llama3.2`.

> Voice input works in Chrome, Edge and Safari on `localhost`.

## Tech stack

| Part | What we used |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS v4, Lucide icons |
| Air quality & weather | Open-Meteo Air Quality, Forecast and Geocoding APIs (CAMS model data) |
| AI | Ollama running `llama3.2` locally, with tool calling and JSON output |
| Voice | Web Speech API (SpeechRecognition and speechSynthesis) |
| Maps | Leaflet with OpenStreetMap tiles |
| Storage | Browser `localStorage` |

Everything here is free to use. There are no API keys or paid services.

## Project structure

```
├── server/
│   ├── handlers.js         /api/ask and /api/actions, with fallback
│   └── llm.js              Ollama client, tool definitions, prompts
├── src/
│   ├── App.jsx             app shell, tabs, data loading
│   ├── components/
│   │   ├── Onboarding.jsx      3-step household setup
│   │   ├── StatusBanner.jsx    the main status card
│   │   ├── HourlyTimeline.jsx  12-hour clear/smoggy strip
│   │   ├── AirDetailsDrawer.jsx
│   │   ├── ActionCards.jsx     today's 3 steps
│   │   ├── WeeklyImpact.jsx
│   │   ├── AssistantBar.jsx    voice + text questions
│   │   ├── NeighborhoodHub.jsx hazard reports, carpools, CO₂ counter
│   │   └── HazardMap.jsx
│   └── lib/
│       ├── airQuality.js       Open-Meteo calls, status levels, best window
│       ├── actions.js          scoring the daily actions
│       ├── impact.js           cigarette and CO₂ maths
│       ├── fallbackAssistant.js  offline answers
│       ├── community.js        neighbourhood data
│       └── speech.js
└── vite.config.js          also serves the /api routes
```

## Known limitations and what's next

- **Neighbourhood data is per device for now.** Hazard reports and carpools are kept in the browser, and a few sample entries labelled "sample" are added so the page isn't empty. The next step is a shared database such as Supabase, so neighbours see each other's reports.
- **Forecasts only, no sensors.** Air data comes from a forecast model. Adding readings from nearby ground stations (OpenAQ) would make "right now" more accurate.
- **The AI only works where Ollama is installed.** The hosted demo would fall back to offline answers unless it's connected to a server running a model.
- **Planned extras:** cleaner walking and commute routes, and photo checks ("is my purifier in the right spot?").

## Data sources and credits

- Air quality and weather: [Open-Meteo](https://open-meteo.com/), based on Copernicus Atmosphere Monitoring Service (CAMS) data
- Map tiles: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Cigarette equivalence: Berkeley Earth, *Air Pollution and Cigarette Equivalence*
- Box-fan filter design: the Corsi-Rosenthal box
