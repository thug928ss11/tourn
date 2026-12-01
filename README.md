# XFOV

Buildless HTML, CSS and JavaScript site. Serve `dist/` using a static HTTP server.

The default background is `dist/bg1.mp4`, playing muted on load. Clicking the entry button starts the separate `dist/soundtrack.mp3` at 25% volume. The Ivera tab switches to a background playlist of `ivera-1029.mp4` and `ivera-1103.mp4`; leaving that tab restores the default background. Both showcase MP4s have their audio streams removed. All video elements are muted and set to zero volume. There are no visible playback or animation controls, as requested.

The Discord user roster is intentionally pending. No members are fabricated. A future server endpoint should return the public roster for the selected staff role. Keep bot tokens on the server, never in these browser files.

Info and roster content are in `dist/index.html`. Founders: Koni, Vu35, Kaiden.

The Ivera tab includes a browser-only reconstruction of the menu declared in `../../ero.txt`. `build-preview.py` extracts page, section and literal control definitions into `dist/preview-data.js` without executing Lua. Rerun it from this directory after changing the source menu. Some runtime-generated option lists are unavailable in a standalone preview; those selectors are disabled. Preview controls hold their settings only within the current page session and have no game connection.
