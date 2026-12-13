# Time Series seminar website

Interactive seminar site for Data Mining (21AI563), Module 5: Time Series Data and Trend Analysis, Batch 4.
It is a plain static site (no build step, no npm install needed to run it).

## Put it on GitHub with GitHub Desktop

1. Open GitHub Desktop and choose File > Add local repository. Pick this folder (`time-series-seminar`). If it says it is not a repository, click "create a repository" and accept the defaults.
2. Write a summary such as "First version" and click Commit to main.
3. Click Publish repository. Name it `time-series-seminar`. Untick "Keep this code private" only if you want it public.

## Host it on Cloudflare

1. In the Cloudflare dashboard go to Workers & Pages > Create > Import a repository.
2. Choose the `time-series-seminar` repo.
3. Worker name: `time-series-seminar`. Leave the build command empty. Deploy command: `npx wrangler deploy`.
4. After the first deploy the site is at `https://time-series-seminar.<your-subdomain>.workers.dev/`.

Every later commit and push to the repo redeploys the site automatically.

## Run it on your own computer

Browsers block ES modules from `file://`, so serve the `public` folder:

    cd public
    python -m http.server 8000

then open http://localhost:8000.

## Keys

- Right arrow, Space, Page Down: next. Left arrow, Page Up: previous. Home / End: first / last slide.
- Space also steps through slides 14 and 18.
- F: fullscreen. N: show the script notes. ?: help.
- The address bar shows the slide, for example `#9`, so a link opens that slide directly.

## Editing

- Team names and USNs: `public/js/team.js`.
- Slide text: `public/index.html`.
- The example data on every chart is sample data made for the seminar, and it is labelled that way on the slides.
- Fonts are self-hosted in `public/fonts`, and three.js is in `public/vendor`, so the site works offline.
