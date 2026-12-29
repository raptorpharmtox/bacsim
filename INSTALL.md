# Raptor BACsim v1.0.6 — installation and deployment

This archive contains the exact compiled web application from the deployed
v1.0.6 release, its JavaScript source and dependency lockfile, regression
tests, and an optional local HTTP server. The application is entirely
client-side. No R, Python, database, account, API key, or backend is
required for the web application.

## Option 1: Run on your own computer

1. Extract the ZIP archive into a folder.
2. Make sure Node.js 20 or later is installed (https://nodejs.org/).
3. Open a terminal in the extracted raptor-bacsim-v1.0.6 directory.
4. Run:

       node serve.mjs

5. Open http://127.0.0.1:8080/ in your browser.
6. Press Ctrl+C in the terminal to stop the server.

On Windows you can instead double-click start-windows.bat after Node.js is
installed, then open the same address. If port 8080 is occupied, run e.g.
node serve.mjs 8081 and open http://127.0.0.1:8081/.

The bundled server uses only Node.js built-ins. No npm install is required
to run the prebuilt release. Serve over HTTP rather than double-clicking
index.html, because browsers restrict Web Workers under file:// URLs.
The server listens only on 127.0.0.1, not on other network interfaces.

## Option 2: Host on your own website

Upload the CONTENTS of dist/ to your web server's desired public or private
directory. Serve them as ordinary static files, preserving relative paths.
Use HTTPS on an internet-facing deployment. index.html is the entry point.
Your hosting provider needs no Node.js or Python runtime for these files.

IMPORTANT: The source-package ZIP bundled in dist/ includes the
investigator-provided reference-case parameter inputs and summary
statistics. There are no case identifiers; nevertheless, confirm that
these details are authorized for public disclosure before deploying the
source package publicly. Otherwise remove that ZIP and its source-package
download link from index.html. The application itself does not need that
ZIP to run.

## Option 3: Edit or rebuild the application

With Node.js 20+ and npm installed, in the extracted directory:

    npm ci
    npm test
    npm run build
    node serve.mjs

npm ci downloads the pinned dependencies specified in package-lock.json;
internet access to npm is needed unless already cached. npm test runs the
numerical and reference-case regression tests. Rebuilding updates
dist/app.js and dist/worker.js. For subsequent changes, regenerate the
source-package ZIP in dist/ if you want the download to reflect your edits.

The optional Python and R reference scripts in tests/ require their own
runtimes/packages but are not required for the deployed application.

## Archive layout

- dist/ — ready-to-host app, styles, worker, source package, library notices
- src/ — unbundled JavaScript source code
- tests/ — regression checks and reference implementations
- package.json, package-lock.json — build metadata and pinned dependency tree
- serve.mjs, start-windows.bat — convenient local HTTP launcher
- README.md — scientific assumptions, validation and model documentation

Release source commit: 8fc6c553b367abc9f7b8002bb94f679778b8e5f4.
No account credentials, Git metadata or node_modules are included.
For research use only; see README.md and the site's Methods section.
