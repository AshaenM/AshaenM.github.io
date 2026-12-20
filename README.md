# Ashaen Manuel: portfolio

My personal site, live at https://ashaenm.github.io/. Plain HTML, CSS and JavaScript with no build step, hosted on GitHub Pages.

The Quantum Chess entry on the page has a small playable board based on [the game](https://github.com/AshaenM/Quantum-Chess).

## Run it locally

The page loads `data.json`, so it needs a web server rather than opening the file directly:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Update the content

Most content is in `data.json`:

- `projects`: the first one gets the large layout. Each needs a title, summary, tech list, image, alt text and links. `points` is optional. `"playable": true` shows the chess board instead of an image, and works for one project.
- `moreProjects`: the "Smaller builds" list. Leave out `url` for private work.
- `experience`: newest first. `intro` and `steps` (a promotion history) are optional.
- `skills` and `education`.

The introduction, Playka section, About text and contact details are in `index.html`.

## Files

```
index.html          Page structure, introduction, Playka, About, contact
data.json           Projects, experience, skills, education
scripts/main.js     Renders data.json and runs the chess board
styles/style.css    All styling
assets/             Images
about.html, contact.html, experience.html, projects.html
                    Redirects that keep old links working
```

Copyright © 2026 Ashaen Manuel. All rights reserved.
