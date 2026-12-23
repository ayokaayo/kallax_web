# kallax.app

The Kallax website: a static page with no build step, served by GitHub Pages at [kallax.app](https://kallax.app). Merging to `main` puts it live.

## Run it

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` as a file does not work, because the music is fetched.

## Files

| Path | What it does |
| --- | --- |
| `index.html` | The page: text, store links, search and share tags |
| `privacy.html`, `assets/legal.css` | Privacy policy |
| `sitemap.xml` | The list of pages for Google. Add new pages here |
| `assets/app.js` | Scrolling, controls, the app tour, the tap-the-beat wheel |
| `assets/scene.js`, `assets/rig.js` | The 3D scene: shelf, sleeves, turntable and mixer |
| `assets/phone.js` | The working copy of the app inside the phone |
| `assets/audio.js`, `assets/platter.js` | Playback, pitch, scratching and the mixer sound |
| `assets/data.js` | The ten demo records and their sleeve art |
| `assets/music/` | One loop per record |
| `tools/make-music.py` | Script that made the loops. Its paths point at the machine it ran on |
| `images/` | Icons, the share image, and media from the previous site |
| `styleguide/` | The app's design system |

## Keep in mind

- The [GetSongBPM](https://getsongbpm.com/) link is required by its API terms, and the footer's Discogs notice by Discogs'.
- Records, artists and sleeves on the page are invented. Don't swap in real covers without the rights.
- The FAQ appears twice in `index.html`: in the page and in the search data at the top. Change both.
- Prices and free limits must match the stores and the app.

## Credits

- [three.js](https://threejs.org) r128, MIT license.
- [Archivo](https://fonts.google.com/specimen/Archivo), SIL Open Font License 1.1.
- Drum samples from the [Sonic Pi](https://github.com/sonic-pi-net/sonic-pi) set, CC0. Everything else in the music is synthesised.
