# Abir Ahosan Ratul: my blog

Thoughts, stories and links. Each post fills the screen with its own dark green scene.

**Read it:** https://abirahosan.github.io/abir-blog/

## Writing a post

Only I can write. Visitors can only read.

1. Open the blog, scroll to the bottom and press **Owner**.
2. Sign in with a GitHub key (once for each browser). The window shows how to make one.
3. **Write** and **Settings** now show at the top. **Edit** and **Delete** show inside a post.

A new post shows for visitors after about a minute. Drafts stay in the browser they were written in.

## What is inside

| Place | What it is |
|---|---|
| `index.html` | The page and its styles |
| `data/blog.json` | All posts and the blog's name and texts |
| `photos/` | Photos used in posts |
| `img/` | The scenes and the opening film |
| `fonts/` | Geist, Newsreader, Anek Bangla and Noto Serif Bengali (SIL Open Font License) |
| (from SoundCloud) | The song: [Purpose Is Glorious](https://soundcloud.com/natalieholtmusic/purpose-is-glorious) by Natalie Holt, streamed by SoundCloud's own player and not stored here |
| `music/theme.mp3` | Plays where the song can't, and after a SoundCloud preview ends: an original piece, played with the free FluidR3 orchestra (Frank Wen, MIT License) |
| `js/music.js` | Plays the music and remembers if a visitor muted it |
| `js/host.js` | Loads the posts, and saves them when the owner is signed in |
| `js/blog.js` | The posts, the reader and the editor |
| `js/stage.js`, `js/flight.js` | The scenes, the opening and the flight between them (WebGL) |
| `js/melt.js` | The melting text |

There is nothing to install or build. To run it on your own computer:

```
python3 -m http.server
```

Then open http://localhost:8000
