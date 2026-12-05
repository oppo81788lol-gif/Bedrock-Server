// Minecraft Bedrock AFK bot (Aternos) - uses bedrock-protocol
const bedrock = require('bedrock-protocol')
const http = require('http')
const fs = require('fs')
const path = require('path')

const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'))
// Env vars override config.json (handy on Render / Termux)
const HOST = process.env.MC_HOST || cfg.host
const PORT = parseInt(process.env.MC_PORT || cfg.port, 10)
const USERNAME = process.env.MC_USERNAME || cfg.username
let OFFLINE = (process.env.MC_OFFLINE ?? String(cfg.offline)) === 'true'
const VERSION = process.env.MC_VERSION || cfg.version || undefined
const RECONNECT_MS = (cfg.reconnectSeconds || 30) * 1000
const ANTI_AFK_MS = (cfg.antiAfkSeconds || 20) * 1000

let status = 'starting'
let client = null
let timers = []
let failures = 0
let reconnecting = false

const log = (...a) => console.log(new Date().toISOString(), ...a)
const clearTimers = () => { timers.forEach(t => clearInterval(t)); timers = [] }

function scheduleReconnect(reason) {
  if (reconnecting) return
  reconnecting = true
  // Server wants Xbox login? switch from offline to online mode automatically
  if (OFFLINE && /xbox|authenticat|not signed|sign.?in|login/i.test(reason)) {
    OFFLINE = false
    log('Server needs Xbox login -> switching to online mode')
  }
  clearTimers()
  try { client && client.removeAllListeners() } catch {}
  try { client && client.close() } catch {}
  client = null
  failures++
  // backoff: 30s, 45s, 60s ... max 2 min
  const wait = Math.min(RECONNECT_MS * (1 + (failures - 1) * 0.5), 120000)
  status = `disconnected (${reason}) - retry in ${Math.round(wait / 1000)}s`
  log(status)
  setTimeout(() => { reconnecting = false; connect() }, wait)
}

function connect() {
  status = 'connecting'
  log(`Connecting to ${HOST}:${PORT} as ${USERNAME} (offline=${OFFLINE}, version=${VERSION || 'auto'})`)

  const opts = {
    host: HOST,
    port: PORT,
    username: USERNAME,
    offline: OFFLINE,
    raknetBackend: 'jsp-raknet', // pure JS, no native build needed
    connectTimeout: 20000,
    skipPing: false,
    profilesFolder: process.env.MC_AUTH_DIR || path.join(__dirname, 'auth'),
    onMsaCode: (data) => {
      status = `LOGIN NEEDED: open ${data.verification_uri} and enter code ${data.user_code}`
      log('=====================================================')
      log(status)
      log('=====================================================')
    }
  }
  if (VERSION) opts.version = VERSION

  try {
    client = bedrock.createClient(opts)
  } catch (e) {
    return scheduleReconnect('create error: ' + e.message)
  }

  let runtimeId = null
  let tick = 0n

  client.on('start_game', (packet) => {
    runtimeId = packet.runtime_entity_id
  })

  client.on('spawn', () => {
    failures = 0
    status = 'ONLINE (in game)'
    log('Bot spawned in the server - AFK mode on')
    clearTimers()
    // Anti-AFK: swing arm + tiny rotation every few seconds
    timers.push(setInterval(() => {
      if (!client || runtimeId === null) return
      try {
        client.queue('animate', { action_id: 'swing_arm', runtime_entity_id: runtimeId })
      } catch (e) { log('anti-afk error:', e.message) }
    }, ANTI_AFK_MS))
  })

  client.on('text', (p) => {
    if (p.message) log(`[chat] ${p.source_name ? p.source_name + ': ' : ''}${p.message}`)
  })

  client.on('kick', (p) => scheduleReconnect('kicked: ' + (p.message || 'unknown')))
  client.on('disconnect', (p) => scheduleReconnect('disconnect: ' + (p && p.message || 'unknown')))
  client.on('close', () => scheduleReconnect('connection closed'))
  client.on('error', (e) => scheduleReconnect('error: ' + (e && e.message || e)))
}

// Tiny web server: status page + keeps Render free tier awake when pinged by UptimeRobot
const WEB_PORT = process.env.PORT || 3000
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(`Bedrock AFK Bot\nServer: ${HOST}:${PORT}\nStatus: ${status}\n`)
}).listen(WEB_PORT, () => log(`Status page on port ${WEB_PORT}`))

process.on('uncaughtException', (e) => { log('uncaught:', e.message); scheduleReconnect('crash: ' + e.message) })
process.on('unhandledRejection', (e) => { log('unhandled:', e && e.message || e) })

connect()
