# Funny Job Title Generator

A modern, lightweight, JSON-powered web app that generates painfully accurate 2026 corporate & tech job titles, realistic downloadable corporate ID badges, mini job descriptions, email signatures, LinkedIn parody announcements, and AI employee portrait prompts.

Built with **pure HTML, CSS, vanilla JavaScript, and JSON** — zero frameworks, zero jQuery, zero build step.

## Features

- **Modern Job Title Generator**: Roll random combinations of `Levels`, `Modern Domains`, and `Funny Roles` (click **Generate Title** or press `Space`), with per-slot **Lock** toggles and clickable **Word Bank** chips.
- **Live Hero Overlay**: Hero banner dynamically updates with your personalized name, company, title, department, and motto.
- **Daily Responsibilities**: Generates a 3-bullet mini fake job post from JSON with a quick **Shuffle bullets** option.
- **Downloadable Corporate ID Badge (PNG)**: Realistic CR80 PVC-style employee access card with custom **Upload Photo** support (100% client-side), holographic `VERIFIED` seal, RFID chip, employee ID, motto, and barcode.
- **Make It Official**: Auto-personalized **Email Signature**, **LinkedIn Announcement** parody post, and **AI Employee Portrait Prompt** (ready to paste into ChatGPT, Gemini, Midjourney, or Claude), plus a **Sample Prompt-Generated Posters** gallery with lightbox zoom.

## Sample Outputs

### Generated Corporate ID Badge
![Generated Corporate ID Badge](prompt-generated/company-badge-karthikeyan-t.png)

### Sample AI Prompt-Generated Employee Portrait
![QuantumBuzzword AI Strategy Portrait](prompt-generated/QuantumBuzzword%20AI%20Strategy%20Portrait.png)

## Project Structure

```text
├── index.html          # Main app markup
├── css/styles.css      # Clean light theme & responsive layout
├── js/app.js           # Vanilla JS generator, canvas badge & UI logic
├── data/titles.json    # All titles, perks, mottos, templates & sample posters
├── images/             # Hero banner image
└── prompt-generated/   # Sample AI-generated employee posters
```

## Run Locally

Because the app fetches `data/titles.json`, serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

## Customize

Edit `data/titles.json` to add your own levels, domains, roles, responsibilities, companies, mottos, LinkedIn templates, or sample posters.

## Deploy to Vercel

Push to GitHub and import into [Vercel](https://vercel.com/new) as a static site (Framework Preset: `Other`, no build command, output directory `.`), or run:

```bash
npx vercel
```
