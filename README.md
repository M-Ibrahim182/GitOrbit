# GitOrbit

[Launch the explorer](https://mibrahim.netlify.app/gitorbit/) · [Open Express at lib/express.js](https://mibrahim.netlify.app/gitorbit/?path=lib%2Fexpress.js) · [Try Packdelta](https://mibrahim.netlify.app/gitorbit/?repo=M-Ibrahim182%2Fpackdelta)

Explore a public GitHub repository as a 3D solar system. Find out what takes up space, navigate unfamiliar folders and trace local JavaScript and TypeScript imports.

[![Express in GitOrbit](preview.png)](https://mibrahim.netlify.app/gitorbit/)

## Try a 30-second tour

1. Open the demo. It starts with the file tree from [Express at 43fca52](https://github.com/expressjs/express/tree/43fca52d28a422c8be48fd489cbd4f2d6152bab6). The example includes paths and byte counts only.
2. Choose **lib/** on the map or in the explorer. Open **express.js** and select **Preview file and scan imports**.
3. Follow **lib/application.js**. Use the back control to return or press Escape to close the inspector.
4. Enter a public repository as `owner/repo` or paste its GitHub URL. Search recursively, sort by size or file count and copy a link to the current path.

Use `ext:js` to find JavaScript files, or `lib/ ext:ts ext:tsx` for multiple suffixes under matching paths. Search applies to the explorer list.

## Reading the map

The center represents the current directory. Each planet is a direct child. Radius increases on a compressed scale with total file bytes. Planet colors match explorer icons. Orbits, rings and the asteroid belt are decorative. The map shows up to twelve entries by size. The list includes the rest.

Drag to rotate, pinch or scroll to zoom and press ◎ to reset. The motion control respects reduced-motion preferences. The file explorer also works without WebGL.

## Data and limits

- GitOrbit reads the default branch through GitHub's public API. No sign-in, access token, backend or analytics. GitHub receives repository requests directly from your browser.
- The example opens without GitHub API access. Live lookups can hit anonymous rate limits. A truncated tree is rejected to avoid misleading totals. Submodules are excluded and Git LFS pointers count at their stored size.
- Previews fetch individual files from raw.githubusercontent.com on demand. Text previews are limited to files up to 256 KiB and display up to 10,000 characters. Text is never executed.
- Import hints use pattern matching. They can miss aliases, computed paths and re-exports, or flag text in comments. Relative paths are matched against the same snapshot. Non-clickable entries are external or unresolved.
- Live share links follow the default branch. GitHub file links point at the inspected commit.

## Run locally

The static build is in `public/`. Serve it with Python 3.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open [localhost:8080](http://localhost:8080). For development, use Node.js 22+ and npm.

```sh
npm ci
npm test
npm run build
```

The explorer is in `src/app.js`, the Three.js renderer in `src/map.js` and the file index and import resolver in `src/core.js`. Rebuild after changes. Deploy the contents of `public/` to any static host. Append `?embed=1` to an iframe URL for an interactive compact map.

## License

MIT. Three.js, Space Grotesk and IBM Plex Mono license files are included in `public/`.
