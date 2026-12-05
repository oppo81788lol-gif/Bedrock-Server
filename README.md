# Bedrock AFK Bot (Aternos)

## 1. Config
`config.json` me apna address daalo:
- host: `AyushXXXX.aternos.me`   (apna asli address)
- port: `19132`                  (Aternos page pe jo Port likha hai)
- offline: `false` (Xbox login) / `true` (agar server Xbox login nahi maangta)
- version: khali chhodo (auto). Agar error aaye to Aternos pe version change karke 1.26.60 ya usse purana lo, aur yahan likho, e.g. "1.26.60"

## 2. Phone pe (Termux) - easy way
    pkg update && pkg install nodejs -y
    cd bedrock-afk-bot
    bash start.sh

(start.sh bot ko hamesha chalata rehta hai. Termux ko battery 'No restrictions' do.)

## 2b. Manual
    pkg update && pkg install nodejs git -y
    cd bedrock-afk-bot
    npm install --ignore-scripts
    node index.js

Pehli baar console me ek link + code aayega (microsoft.com/link). Wahan code daalo
aur ek **alag Microsoft account** se login karo (main account nahi). Token `auth/` me save hota hai.

## 3. Render.com (free)
- Ye folder GitHub pe daalo (auth/ aur node_modules nahi)
- Build: `npm install --ignore-scripts`   Start: `node index.js`
- Env vars: MC_HOST, MC_PORT, MC_USERNAME (optional)
- Logs me login code dikhega. Note: free Render restart pe `auth/` mit jata hai, to dubara login lagega.
- UptimeRobot se Render URL ko har 5 min ping karo.

## Zaroori baatein
- Pehle Aternos site pe server **Start** karo. Bot server start nahi kar sakta.
- Aternos AFK bots pasand nahi karta, account ban/restriction ka risk apne upar.

## Railway.com pe deploy
1. Ye folder GitHub repo me daalo (node_modules/auth nahi).
2. Railway -> New Project -> Deploy from GitHub repo.
3. Variables tab me daalo: MC_HOST, MC_PORT=19132, MC_USERNAME=BOT247, MC_OFFLINE=true
4. (Sirf Xbox login ho to) Volume banao, mount path /data, aur variable MC_AUTH_DIR=/data/auth. Deploy logs me login code dikhega.
5. Pehle Aternos pe server Start karo, bot khud join karega.
