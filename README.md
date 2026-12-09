# CampusCare: AFIT Lost & Found and Safety Reporting module

CSC441 Human-Computer Interaction term project, Group 10 (Topic 10).
This is a clickable prototype built as a module of the AFIT Student Portal. Students use it to:

- report a lost item,
- hand in a found item,
- report a non-emergency safety or facility fault,

and then follow each report along a status trail: Submitted → Assigned → In progress → Resolved.

## Run it

Open `index.html` in any modern browser. It needs no build step, server or internet connection, and it also works straight from the file system (`file://`).

To publish it, upload the whole folder to any static host, such as GitHub Pages or Netlify.

## Pages

| Page | Purpose |
|---|---|
| `index.html` | Dashboard: emergency line, three report paths, path helper, drafts, recent reports |
| `lost.html`, `found.html`, `safety.html` | Four-step report forms, which share `assets/js/wizard.js` (chosen by `body[data-flow]`) |
| `emergency.html` | Emergency numbers (the safety triage question sends people here when someone is in danger) |
| `submitted.html` | Confirmation with the tracking code and what happens next |
| `reports.html`, `report.html` | My reports (Active and Closed tabs) and the detail page with its status trail |
| `track.html` | Look up any report, including anonymous ones, by its code |
| `browse.html` | Search handed-in items |

Deep links: `?resume=1` (continue a draft), `safety.html?safe=1` (skip triage), `report.html?id=SAF-2033`, `reports.html?tab=closed`, `track.html?code=SAF-2033`, `browse.html?q=keys`.

## Structure

```
assets/css/  tokens.css      design tokens (AFIT portal colours, type, spacing)
             base.css        font, reset, focus, accessibility helpers
             layout.css      portal shell: sidebar, top bar, page header, grids
             components.css  buttons, cards, forms, stepper, status trail, dialogs
             icons.css       Lucide line icons as CSS masks (generated)
assets/js/   theme.js        applies a saved dark theme before paint
             data.js         sample data: AFIT places, categories, statuses
             store.js        reports and drafts in localStorage (campuscare:v4)
             ui.js           shared helpers, toasts, dialogs, sidebar, theme toggle
             wizard.js       the report form engine
             pages/*.js      page-specific scripts
assets/img/  AFIT crest, favicons, campus photos (from afit.edu.ng),
             item-*.webp: photos of the sample handed-in items (StockSnap, CC0 public domain)
assets/fonts Public Sans (the Student Portal's typeface)
```

The scripts are plain `<script defer>` files under one `window.CC` namespace, with no modules or bundler. This is what lets the pages run from `file://`.

## Design system

The look comes from the AFIT Student Portal (student.afit.edu.ng):

- dark navy sidebar `#1a2035` with the AFIT crest;
- white top bar with search and the student's name;
- page title with a breadcrumb;
- white 10px-radius cards;
- AFIT navy `#003366` for primary buttons;
- the Public Sans font.

Meaning colours are blue for lost, green for found, amber for safety and red for danger. Each colour always appears together with a word or an icon.

The app is light by default. The moon button in the top bar switches to a dark theme, and the choice is remembered.

## Facilitator controls

The round dark button at the bottom right is for the person running a usability test, not for students. From it you can:

- play the staff side (move a report to its next status);
- simulate a dropped connection on submit;
- make the next photo too large;
- reset the demo data between participants.

## Sample data

Places are real AFIT Kaduna facilities taken from afit.edu.ng and the portal's hostel list, for example the Institute Library, the Love Garden and the AVM Udeagulu Block. The student record (Edet Destiny), the items and the report codes are sample data. The Air Police number shown (0806 177 1734) was supplied by the group.
