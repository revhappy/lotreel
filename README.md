# LotReel website

One-page marketing site for [lotreel.co](https://lotreel.co). Static HTML, no build step. This folder is the GitHub Pages repo root (`index.html` at the top level).

The domain has not been purchased yet. Do not rename `CNAME.pending` until it has.

## Before you go live

1. Replace the contact placeholders in `index.html`. Search for `[Email]` and `[Phone]` (mailto, tel, and the visible button labels). There is a comment above the contact buttons marking them.
2. Optional: once unlisted YouTube copies of the samples exist, you can swap a self-hosted `<video>` for a YouTube embed by putting the 11-character video ID in that sample’s `data-youtube-id=""` attribute. Leave it empty to keep the local mp4. Each sample has a `YOUTUBE_ID` comment above it.
3. After `lotreel.co` is purchased, rename `CNAME.pending` to `CNAME` (the file already contains `lotreel.co`) and add the DNS records below.

Captions should stay in the form “Sample: 2025 Mazda CX-5” / “Sample ad with a fictional listing.” These are fictional listings (real car models, made-up dealer details), not ads for a real dealership.

## Local preview

Open `index.html` in a browser, or from this folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`. A local server is nicer for video playback than a `file://` URL.

## Sample media

Self-hosted files live in `media/`:

| File | Aspect | Voice | Label |
|---|---|---|---|
| `santafe-9x16.mp4` | 9:16 | Eric (male) | Sample: 2017 Hyundai Santa Fe Sport |
| `sorento-9x16.mp4` | 9:16 | Jessica (female) | Sample: 2019 Kia Sorento LX |
| `cx5-16x9.mp4` | 16:9 | Eric (male) | Sample: 2025 Mazda CX-5 |
| `modely-16x9.mp4` | 16:9 | Jessica (female) | Sample: 2021 Tesla Model Y |

Each mp4 has a matching `.jpg` poster. Videos are H.264 (720×1280 or 1280×720), AAC, and `+faststart` so they begin playing before the whole file downloads. They are small enough to keep in the GitHub repo (well under 25 MB each).

To replace a video later, overwrite the mp4 and poster, or change the `src` / `poster` paths in `index.html`. If you re-encode, use something like:

```bash
ffmpeg -i input.mp4 -vf "scale=720:1280" -c:v libx264 -profile:v high -pix_fmt yuv420p \
  -crf 27 -preset slow -movflags +faststart -c:a aac -b:a 96k -ac 2 media/name.mp4
```

Use `scale=1280:720` for 16:9.

## Deploy on GitHub Pages

This folder is already a git repo with an initial commit. It has no remote yet.

1. Create a new GitHub repository (public is simplest for the free Pages plan).
2. From this folder, add the remote and push the `main` branch. Example, after the repo exists:

   ```bash
   git remote add origin git@github.com:<user>/<repo>.git
   git push -u origin main
   ```

3. In the repo on GitHub: **Settings → Pages**. Under “Build and deployment,” set **Source** to **Deploy from a branch**, branch **main**, folder **/ (root)**. Save.
4. Wait a minute. The site will be at `https://<user>.github.io/<repo>/` (or `https://<user>.github.io/` if this is a user/organization site named `<user>.github.io`).

`.nojekyll` is already in the repo so GitHub will not process the site with Jekyll.

### Custom domain (after lotreel.co is purchased)

1. Rename `CNAME.pending` to `CNAME` and commit the change (`CNAME` must contain a single line, `lotreel.co`).
2. In **Settings → Pages → Custom domain**, enter `lotreel.co` and save. GitHub will start checking DNS.
3. At your domain registrar, add:

   **A records** for the apex domain `@` / `lotreel.co`:

   | Type | Host | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |

   Optional but recommended, **AAAA** records for IPv6:

   | Type | Host | Value |
   |---|---|---|
   | AAAA | @ | 2606:50c0:8000::153 |
   | AAAA | @ | 2606:50c0:8001::153 |
   | AAAA | @ | 2606:50c0:8002::153 |
   | AAAA | @ | 2606:50c0:8003::153 |

   **CNAME** for `www`:

   | Type | Host | Value |
   |---|---|---|
   | CNAME | www | `<user>.github.io` |

   Replace `<user>` with the GitHub username or organization that owns the repo. Do not add a trailing dot unless your registrar requires it.

4. Once GitHub shows the domain as properly configured, turn on **Enforce HTTPS**. DNS can take minutes to a few hours to finish propagating.

Do not put a live `CNAME` file in the repo before the domain is yours and pointed at GitHub, or Pages may fail its domain check.

## What is not in this repo

`preview_desktop.png` and `preview_mobile.png` are local layout checks. They are gitignored and should not be published.
