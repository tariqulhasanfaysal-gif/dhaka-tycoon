# Dhaka Tycoon — Online Multiplayer

Real-time multiplayer Bangladesh-themed Monopoly board game built with Node.js, Express, and Socket.IO.

## Project Structure

```text
package.json
server.js
public/
└── index.html
.gitignore
README.md
```

## Run Locally

```bash
npm install
npm start
```

Open `http://localhost:3000`. To test with two players on one device, open the second player in a Private/Incognito window.

## Deploy on Render

1. Push these files to your GitHub repository (`main` branch).
2. Create a **Web Service** on Render connected to the repo:
   - **Region:** Singapore
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
3. Do not set a manual `PORT` environment variable (Render injects `PORT` automatically).
