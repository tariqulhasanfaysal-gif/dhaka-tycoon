const express = require('express');
const http = require('http');
const crypto = require('crypto');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
app.set('trust proxy', 1);

const server = http.createServer(app);
const io = new Server(server, {
  pingInterval: 10000,
  pingTimeout: 20000,
  maxHttpBufferSize: 10 * 1024, // 10 KB cap per socket packet
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: true
  }
});

app.use(express.static(path.join(__dirname, 'public')));

const ALLOWED_TOKENS = ['🛺', '🐯', '🏏', '☕', '🐟', '🚕'];
const PLAYER_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];

const TURN_TIMEOUT_MS = 90 * 1000;
const OFFLINE_TURN_TIMEOUT_MS = 20 * 1000;
const DEBT_TIMEOUT_MS = 120 * 1000;
const CARD_REVEAL_TIMEOUT_MS = 45 * 1000;
const AUCTION_START_MS = 25 * 1000;
const AUCTION_BID_RESET_MS = 20 * 1000;
const TRADE_TIMEOUT_MS = 60 * 1000;
const HOST_MIGRATE_GRACE_MS = 30 * 1000;

const MAX_GLOBAL_ROOMS = 500;
const MAX_ROOMS_PER_IP = 3;
const MAX_CREATES_PER_MIN = 6;

const BOARD_TEMPLATE = [
  { id: 0, name: 'Padma Bridge GO', type: 'go' },
  { id: 1, name: 'Mirpur 10', type: 'property', group: 'brown', price: 60, houseCost: 50, rents: [2, 10, 30, 90, 160, 250] },
  { id: 2, name: 'Samajik', type: 'samajik' },
  { id: 3, name: 'Jatrabari', type: 'property', group: 'brown', price: 60, houseCost: 50, rents: [4, 20, 60, 180, 320, 450] },
  { id: 4, name: 'NBR Income Tax', type: 'tax', amount: 200 },
  { id: 5, name: 'Dhaka Metro Rail', type: 'transport', price: 200 },
  { id: 6, name: 'Mohammadpur', type: 'property', group: 'lightblue', price: 100, houseCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 7, name: 'Vaggo', type: 'vaggo' },
  { id: 8, name: 'Farmgate', type: 'property', group: 'lightblue', price: 100, houseCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 9, name: 'New Market', type: 'property', group: 'lightblue', price: 120, houseCost: 50, rents: [8, 40, 100, 300, 450, 600] },
  { id: 10, name: 'Airport Rd Jam', type: 'jail' },
  { id: 11, name: 'Dhanmondi', type: 'property', group: 'pink', price: 140, houseCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 12, name: 'DESCO Power', type: 'utility', price: 150 },
  { id: 13, name: 'Lalmatia', type: 'property', group: 'pink', price: 140, houseCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 14, name: 'Bailey Road', type: 'property', group: 'pink', price: 160, houseCost: 100, rents: [12, 60, 180, 500, 700, 900] },
  { id: 15, name: 'Kamalapur Station', type: 'transport', price: 200 },
  { id: 16, name: 'Uttara Sector 3', type: 'property', group: 'orange', price: 180, houseCost: 100, rents: [14, 70, 200, 550, 750, 950] },
  { id: 17, name: 'Samajik', type: 'samajik' },
  { id: 18, name: 'Bashundhara R/A', type: 'property', group: 'orange', price: 180, houseCost: 100, rents: [14, 70, 200, 550, 750, 950] },
  { id: 19, name: 'Mirpur DOHS', type: 'property', group: 'orange', price: 200, houseCost: 100, rents: [16, 80, 220, 600, 800, 1000] },
  { id: 20, name: 'Hatirjheel Chill', type: 'parking' },
  { id: 21, name: 'Motijheel', type: 'property', group: 'red', price: 220, houseCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 22, name: 'Vaggo', type: 'vaggo' },
  { id: 23, name: 'Karwan Bazar', type: 'property', group: 'red', price: 220, houseCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 24, name: 'Tejgaon', type: 'property', group: 'red', price: 240, houseCost: 150, rents: [20, 100, 300, 750, 925, 1100] },
  { id: 25, name: 'Shahjalal Airport', type: 'transport', price: 200 },
  { id: 26, name: 'Banani', type: 'property', group: 'yellow', price: 260, houseCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 27, name: 'Niketan', type: 'property', group: 'yellow', price: 260, houseCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 28, name: 'Dhaka WASA', type: 'utility', price: 150 },
  { id: 29, name: 'Mohakhali DOHS', type: 'property', group: 'yellow', price: 280, houseCost: 150, rents: [24, 120, 360, 850, 1025, 1200] },
  { id: 30, name: 'Wrong-Way Driving', type: 'gotojail' },
  { id: 31, name: 'Gulshan 1', type: 'property', group: 'green', price: 300, houseCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 32, name: 'Gulshan 2', type: 'property', group: 'green', price: 300, houseCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 33, name: 'Samajik', type: 'samajik' },
  { id: 34, name: 'Baridhara DOHS', type: 'property', group: 'green', price: 320, houseCost: 200, rents: [28, 150, 450, 1000, 1200, 1400] },
  { id: 35, name: 'Sadarghat Terminal', type: 'transport', price: 200 },
  { id: 36, name: 'Vaggo', type: 'vaggo' },
  { id: 37, name: 'Baridhara Diplomatic', type: 'property', group: 'darkblue', price: 350, houseCost: 200, rents: [35, 175, 500, 1100, 1300, 1500] },
  { id: 38, name: 'VAT & Duty', type: 'tax', amount: 100 },
  { id: 39, name: 'Gulshan Avenue', type: 'property', group: 'darkblue', price: 400, houseCost: 200, rents: [50, 200, 600, 1400, 1700, 2000] }
];

const VAGGO_CARDS = [
  { text: 'Took Dhaka Metro Rail and skipped all traffic! Advance to Uttara Sector 3.', action: 'move', target: 16 },
  { text: '3-hour monsoon waterlogging jam at Shantinagar! Move back 3 spaces.', action: 'moveRel', steps: -3 },
  { text: 'Caught riding without a helmet! Go directly to Airport Rd Jam.', action: 'jail' },
  { text: 'bKash cashback promo came through! Collect ৳50.', action: 'cash', amount: 50 },
  { text: 'Advance to Padma Bridge GO and collect ৳200.', action: 'move', target: 0 },
  { text: 'WASA road digging outside your buildings! Pay ৳30 per Apartment and ৳100 per Hotel.', action: 'repairs', house: 30, hotel: 100 },
  { text: 'Late-night biryani treat at Old Dhaka for the squad. Pay ৳60.', action: 'cash', amount: -60 },
  { text: 'Advance to Gulshan Avenue!', action: 'move', target: 39 },
  { text: 'Advance to nearest Utility! If owned, pay 10x a fresh dice roll.', action: 'nearestUtility' },
  { text: 'Express ride on Elevated Expressway to Banani!', action: 'move', target: 26 },
  { text: 'Speeding fine on Airport Road. Pay ৳40.', action: 'cash', amount: -40 },
  { text: 'Won a photography contest at Hatirjheel! Collect ৳80.', action: 'cash', amount: 80 }
];

const SAMAJIK_CARDS = [
  { text: 'Eid Salami from elders! Collect ৳25 from every player.', action: 'collectAll', amount: 25 },
  { text: 'Freelance remittance bonus arrived! Collect ৳150.', action: 'cash', amount: 150 },
  { text: 'Paid annual Dhaka City Corporation holding tax. Pay ৳100.', action: 'cash', amount: -100 },
  { text: 'Won a local cricket tournament bet! Collect ৳100.', action: 'cash', amount: 100 },
  { text: 'Traffic sergeant fined you for wrong lane. Go directly to Jail.', action: 'jail' },
  { text: 'DESCO overcharged your meter bill. Pay ৳50.', action: 'cash', amount: -50 },
  { text: 'Sold old electronics at Multiplan Center. Collect ৳75.', action: 'cash', amount: 75 },
  { text: 'Advance to Padma Bridge GO and collect ৳200.', action: 'move', target: 0 },
  { text: 'Received government student stipend! Collect ৳60.', action: 'cash', amount: 60 },
  { text: 'Hospital checkup at Dhanmondi. Pay ৳50.', action: 'cash', amount: -50 },
  { text: 'Sold homemade pitha during winter fest! Collect ৳90.', action: 'cash', amount: 90 },
  { text: 'Advance to Dhanmondi!', action: 'move', target: 11 }
];

const rooms = {};
const createRateMap = new Map();

// Use rightmost proxy-appended IP in x-forwarded-for (not client-spoofable leftmost)
function getClientIp(socket) {
  const fwd = socket.handshake.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim().length > 0) {
    const parts = fwd.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return socket.handshake.address || 'unknown';
}

// Strip HTML meta-chars, control chars, zero-width & Unicode bidi overrides
function sanitizeName(raw, fallback) {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/[<>&"'`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const sliced = Array.from(cleaned).slice(0, 16).join('');
  return sliced || fallback;
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    const bytes = crypto.randomBytes(4);
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[bytes[i] % chars.length];
    if (!rooms[code]) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function shuffledIndices(length) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function drawCard(room, type) {
  if (type === 'vaggo') {
    if (room.vaggoIdx >= room.vaggoDeck.length) {
      room.vaggoDeck = shuffledIndices(VAGGO_CARDS.length);
      room.vaggoIdx = 0;
    }
    return VAGGO_CARDS[room.vaggoDeck[room.vaggoIdx++]];
  }
  if (room.samajikIdx >= room.samajikDeck.length) {
    room.samajikDeck = shuffledIndices(SAMAJIK_CARDS.length);
    room.samajikIdx = 0;
  }
  return SAMAJIK_CARDS[room.samajikDeck[room.samajikIdx++]];
}

function createFreshBoard() {
  return BOARD_TEMPLATE.map(t => ({
    ...t,
    ownerSeat: null,
    houses: 0,
    mortgaged: false
  }));
}

function getEffectiveTurnTimeout(room) {
  const current = room.players[room.turnIndex];
  if (current && !current.connected) return OFFLINE_TURN_TIMEOUT_MS;
  return TURN_TIMEOUT_MS;
}

function setPhase(room, phase, durationMs = null) {
  room.phase = phase;
  room.phaseDeadline = durationMs ? Date.now() + durationMs : null;
  room.actionSeq += 1;
  // Never allow open trades to linger into CARD_REVEAL, BUY_DECISION, AUCTION, DEBT_RESOLUTION, or GAME_OVER
  if (['CARD_REVEAL', 'BUY_DECISION', 'AUCTION', 'DEBT_RESOLUTION', 'GAME_OVER'].includes(phase)) {
    room.trade = null;
  }
}

function finishActionPhase(room) {
  if (room.phase === 'GAME_OVER') return;
  const current = room.players[room.turnIndex];
  if (!current || current.bankrupt) {
    advanceTurn(room);
    return;
  }
  if (room.rolledDoubles && !current.inJail) {
    room.rolledDoubles = false;
    setPhase(room, 'ROLL', getEffectiveTurnTimeout(room));
    addLog(room, `🎲 Doubles bonus! ${current.name} gets to roll again.`);
  } else {
    setPhase(room, 'END_TURN', getEffectiveTurnTimeout(room));
  }
}

function addLog(room, msg) {
  room.lastActivity = Date.now();
  room.logs.unshift({ id: ++room.logSeq, msg });
  if (room.logs.length > 50) room.logs.pop();
}

function createEventBuilder(room, actor, { rolled = false, dice = null, isDoubles = false } = {}) {
  return {
    id: ++room.eventSeq,
    turnIndex: room.turnIndex,
    actor: actor ? { seat: actor.seat, name: actor.name, token: actor.token, color: actor.color } : null,
    rolled,
    dice: dice ? [...dice] : [...room.dice],
    isDoubles,
    moveLegs: [],
    outcomes: [],
    startCash: actor ? actor.cash : 0,
    cashDiff: 0
  };
}

function finalizeEvent(room, ev, actor) {
  if (!ev) return;
  if (actor) {
    ev.cashDiff = actor.cash - ev.startCash;
  }
  delete ev.startCash;
  room.lastEvent = ev;
}

function isTileTradable(room, tileId, ownerSeat) {
  const t = room.board[tileId];
  if (!t || t.ownerSeat !== ownerSeat || t.houses > 0) return false;
  if (t.group && room.board.some(g => g.group === t.group && g.houses > 0)) return false;
  return true;
}

function getLiquidationPower(room, seat) {
  let extra = 0;
  room.board.forEach(tile => {
    if (tile.ownerSeat === seat) {
      if (tile.houses > 0) extra += tile.houses * Math.floor(tile.houseCost / 2);
      if (!tile.mortgaged) extra += Math.floor(tile.price / 2);
    }
  });
  return extra;
}

function checkGameOver(room) {
  const alive = room.players.filter(p => !p.bankrupt);
  if (alive.length <= 1) {
    setPhase(room, 'GAME_OVER', null);
    room.debt = null;
    room.pendingCard = null;
    room.auction = null;
    room.trade = null;
    room.winner = alive[0]
      ? { seat: alive[0].seat, name: alive[0].name, token: alive[0].token, color: alive[0].color }
      : null;
    if (room.winner) {
      addLog(room, `🏆 ${room.winner.name} wins Dhaka Tycoon!`);
    }
    return true;
  }
  return false;
}

function executeBankruptcy(room, debtor, creditorSeat = null, reasonText = null) {
  let buildingProceeds = 0;
  room.board.forEach(tile => {
    if (tile.ownerSeat === debtor.seat && tile.houses > 0) {
      buildingProceeds += tile.houses * Math.floor(tile.houseCost / 2);
      tile.houses = 0;
    }
  });

  const estateCash = Math.max(0, debtor.cash) + buildingProceeds;
  debtor.cash = 0;
  debtor.bankrupt = true;
  room.trade = null;

  if (room.debt && room.debt.debtorSeat === debtor.seat) {
    room.debt = null;
  }
  if (room.pendingCard && room.pendingCard.actorSeat === debtor.seat) {
    room.pendingCard = null;
  }

  const prefix = reasonText || `${debtor.name} went bankrupt`;
  if (creditorSeat !== null) {
    const creditor = room.players.find(p => p.seat === creditorSeat && !p.bankrupt);
    if (creditor) {
      creditor.cash += estateCash;
      room.board.forEach(tile => {
        if (tile.ownerSeat === debtor.seat) {
          tile.ownerSeat = creditor.seat;
        }
      });
      const bNote = buildingProceeds > 0 ? ` (incl. ৳${buildingProceeds} from liquidated buildings)` : '';
      addLog(room, `💀 ${prefix}! ৳${estateCash}${bNote} and all unbuilt properties transferred to ${creditor.name}.`);
    } else {
      room.board.forEach(tile => {
        if (tile.ownerSeat === debtor.seat) {
          tile.ownerSeat = null;
          tile.mortgaged = false;
        }
      });
      addLog(room, `💀 ${prefix} and returned all assets to the bank.`);
    }
  } else {
    room.board.forEach(tile => {
      if (tile.ownerSeat === debtor.seat) {
        tile.ownerSeat = null;
        tile.mortgaged = false;
      }
    });
    addLog(room, `💀 ${prefix} to the bank! Properties are back on the market.`);
  }

  if (!checkGameOver(room)) {
    if (room.phase === 'AUCTION' && room.auction) {
      if (room.auction.highestBidderSeat === debtor.seat) {
        room.auction.highestBidderSeat = null;
        room.auction.highestBid = 0;
      }
      if (!room.auction.passedSeats.includes(debtor.seat)) {
        room.auction.passedSeats.push(debtor.seat);
      }
      checkAuctionComplete(room);
    }
    if (room.turnIndex === debtor.seat && room.phase !== 'AUCTION') {
      advanceTurn(room);
    }
  }
}

function chargePlayer(room, player, amount, creditorSeat = null, resumePhase = 'END_TURN', pendingJailMove = 0, ev = null) {
  if (amount <= 0) return 'PAID';

  if (player.cash >= amount) {
    player.cash -= amount;
    if (creditorSeat !== null) {
      const creditor = room.players.find(p => p.seat === creditorSeat && !p.bankrupt);
      if (creditor) creditor.cash += amount;
    }
    return 'PAID';
  }

  const maxPossible = player.cash + getLiquidationPower(room, player.seat);
  if (maxPossible < amount) {
    if (ev) {
      ev.outcomes.push({
        kind: 'BANKRUPT',
        title: 'BANKRUPTCY',
        icon: '💀',
        text: `${player.name} could not cover ৳${amount} and went bankrupt!`,
        accent: '#ef4444'
      });
    }
    executeBankruptcy(room, player, creditorSeat);
    return 'BANKRUPT';
  }

  // Enforce a 2-minute debt liquidation deadline so AFK/departed debtors never freeze the game
  setPhase(room, 'DEBT_RESOLUTION', DEBT_TIMEOUT_MS);
  room.debt = {
    debtorSeat: player.seat,
    creditorSeat,
    amount,
    resumePhase,
    pendingJailMove
  };
  addLog(room, `⚠️ ${player.name} owes ৳${amount} (has ৳${player.cash}). Raise funds within 2 minutes or go bankrupt!`);
  return 'DEBT';
}
function tryAutoSettleDebt(room) {
  if (room.phase !== 'DEBT_RESOLUTION' || !room.debt) return false;
  const debtor = room.players.find(p => p.seat === room.debt.debtorSeat);
  if (!debtor || debtor.bankrupt || debtor.cash < room.debt.amount) return false;

  const { creditorSeat, amount, resumePhase, pendingJailMove } = room.debt;
  debtor.cash -= amount;
  if (creditorSeat !== null) {
    const creditor = room.players.find(p => p.seat === creditorSeat && !p.bankrupt);
    if (creditor) creditor.cash += amount;
  }

  room.debt = null;
  addLog(room, `✅ ${debtor.name} raised enough funds and automatically paid the ৳${amount} debt!`);

  if (resumePhase === 'JAIL_RELEASE_MOVE' && pendingJailMove > 0) {
    const ev = createEventBuilder(room, debtor, { rolled: false });
    debtor.inJail = false;
    debtor.jailTurns = 0;
    const oldPos = debtor.pos;
    debtor.pos = (debtor.pos + pendingJailMove) % 40;
    ev.moveLegs.push({ from: oldPos, to: debtor.pos, mode: 'forward' });
    resolveLanding(room, debtor, pendingJailMove, { ev });
    finalizeEvent(room, ev, debtor);
  } else {
    finishActionPhase(room);
  }
  return true;
}


function sendToJail(room, player, ev = null, reason = null) {
  const fromPos = player.pos;
  player.pos = 10;
  player.inJail = true;
  player.jailTurns = 0;
  room.rolledDoubles = false;
  room.doublesCount = 0;
  if (ev) {
    if (fromPos !== 10) ev.moveLegs.push({ from: fromPos, to: 10, mode: 'jump' });
    ev.outcomes.push({
      kind: 'JAIL_SENT',
      title: 'AIRPORT RD TRAFFIC JAM',
      icon: '🚓',
      text: reason || `${player.name} was sent directly to Airport Rd Jam!`,
      accent: '#ef4444'
    });
  }
  setPhase(room, 'END_TURN', getEffectiveTurnTimeout(room));
}

function calculateRent(room, tile, diceSum, isCardUtility = false) {
  if (tile.ownerSeat === null || tile.mortgaged) return 0;
  if (tile.type === 'property') {
    if (tile.houses > 0) return tile.rents[tile.houses];
    const groupTiles = room.board.filter(t => t.group === tile.group);
    const ownsAll = groupTiles.every(t => t.ownerSeat === tile.ownerSeat && !t.mortgaged);
    return ownsAll ? tile.rents[0] * 2 : tile.rents[0];
  }
  if (tile.type === 'transport') {
    const count = room.board.filter(t => t.type === 'transport' && t.ownerSeat === tile.ownerSeat && !t.mortgaged).length;
    return 25 * Math.pow(2, count - 1);
  }
  if (tile.type === 'utility') {
    if (isCardUtility) {
      const freshRoll = crypto.randomInt(1, 7) + crypto.randomInt(1, 7);
      return freshRoll * 10;
    }
    const count = room.board.filter(t => t.type === 'utility' && t.ownerSeat === tile.ownerSeat && !t.mortgaged).length;
    return diceSum * (count >= 2 ? 10 : 4);
  }
  return 0;
}

function resolveLanding(room, player, diceSum, opts = {}) {
  const { preserveCard = false, isCardUtility = false, ev = null, depth = 0 } = opts;
  if (depth > 4) {
    finishActionPhase(room);
    return;
  }
  const tile = room.board[player.pos];
  if (!preserveCard) room.lastCard = null;

  if (tile.type === 'gotojail') {
    const msg = `${player.name} caught wrong-way driving! Sent to Airport Rd Jam.`;
    addLog(room, `🚓 ${msg}`);
    sendToJail(room, player, ev, msg);
    return;
  }

  if (tile.type === 'tax') {
    addLog(room, `💸 ${player.name} landed on ${tile.name} (৳${tile.amount}).`);
    if (ev) {
      ev.outcomes.push({
        kind: 'TAX',
        title: tile.name.toUpperCase(),
        icon: '🏛️',
        text: `${player.name} owes ৳${tile.amount} to the Bank for ${tile.name}.`,
        amountText: `-৳${tile.amount}`,
        amountColor: '#f87171',
        accent: '#ef4444'
      });
    }
    const status = chargePlayer(room, player, tile.amount, null, 'END_TURN', 0, ev);
    if (status === 'PAID') finishActionPhase(room);
    return;
  }

  if (tile.type === 'parking') {
    if (ev) {
      ev.outcomes.push({
        kind: 'PARKING',
        title: 'HATIRJHEEL CHILL SPOT',
        icon: '🌳',
        text: `${player.name} is chilling at Free Parking. Zero rent!`,
        accent: '#10b981'
      });
    }
    finishActionPhase(room);
    return;
  }

  if (tile.type === 'go') {
    if (ev && !ev.outcomes.some(o => o.kind === 'GO')) {
      ev.outcomes.push({
        kind: 'GO',
        title: 'PADMA BRIDGE GO',
        icon: '💰',
        text: `${player.name} landed on Padma Bridge GO (+৳200)!`,
        amountText: '+৳200',
        amountColor: '#4ade80',
        accent: '#10b981'
      });
    }
    finishActionPhase(room);
    return;
  }

  if (tile.type === 'vaggo' || tile.type === 'samajik') {
    const card = drawCard(room, tile.type);
    room.lastCard = { deck: tile.name, text: card.text };
    room.pendingCard = {
      deck: tile.name,
      type: tile.type,
      card,
      text: card.text,
      actorSeat: player.seat,
      diceSum,
      depth
    };
    addLog(room, `🎴 [${tile.name}] ${player.name}: ${card.text}`);
    const timeout = player.connected ? CARD_REVEAL_TIMEOUT_MS : OFFLINE_TURN_TIMEOUT_MS;
    setPhase(room, 'CARD_REVEAL', timeout);
    return;
  }

  if (['property', 'transport', 'utility'].includes(tile.type)) {
    if (tile.ownerSeat === null) {
      setPhase(room, 'BUY_DECISION', getEffectiveTurnTimeout(room));
    } else if (tile.ownerSeat !== player.seat && !tile.mortgaged) {
      const owner = room.players.find(p => p.seat === tile.ownerSeat);
      const rent = calculateRent(room, tile, diceSum, isCardUtility);
      const rentMsg = `${player.name} owes ৳${rent} rent to ${owner.name} for ${tile.name}.`;
      addLog(room, `🏠 ${rentMsg}`);
      if (ev) {
        ev.outcomes.push({
          kind: 'RENT',
          title: `RENT — ${tile.name.toUpperCase()}`,
          icon: '🏠',
          text: rentMsg,
          amountText: `-৳${rent}`,
          amountColor: '#f87171',
          accent: '#f59e0b'
        });
      }
      const status = chargePlayer(room, player, rent, owner.seat, 'END_TURN', 0, ev);
      if (status === 'PAID') finishActionPhase(room);
    } else {
      finishActionPhase(room);
    }
    return;
  }

  finishActionPhase(room);
}

function executePendingCard(room) {
  if (room.phase !== 'CARD_REVEAL' || !room.pendingCard) return false;
  const { card, actorSeat, diceSum, depth } = room.pendingCard;
  room.pendingCard = null;

  const player = room.players.find(p => p.seat === actorSeat && !p.bankrupt);
  if (!player) {
    advanceTurn(room);
    return true;
  }

  const ev = createEventBuilder(room, player, { rolled: false });

  if (card.action === 'cash') {
    if (card.amount >= 0) {
      player.cash += card.amount;
      finishActionPhase(room);
    } else {
      const status = chargePlayer(room, player, Math.abs(card.amount), null, 'END_TURN', 0, ev);
      if (status === 'PAID') finishActionPhase(room);
    }
  } else if (card.action === 'collectAll') {
    let collected = 0;
    room.players.forEach(p => {
      if (p.seat !== player.seat && !p.bankrupt) {
        const pay = Math.min(p.cash, card.amount);
        p.cash -= pay;
        collected += pay;
      }
    });
    player.cash += collected;
    finishActionPhase(room);
  } else if (card.action === 'jail') {
    sendToJail(room, player, ev, `${player.name} was sent directly to Airport Rd Jam!`);
  } else if (card.action === 'move') {
    const fromPos = player.pos;
    if (card.target < player.pos) {
      player.cash += 200;
      addLog(room, `💰 ${player.name} passed Padma Bridge GO and collected ৳200.`);
      if (card.target !== 0) {
        ev.outcomes.push({
          kind: 'GO_PASS',
          title: 'PASSED PADMA BRIDGE GO',
          icon: '💰',
          text: `${player.name} passed GO and collected ৳200!`,
          amountText: '+৳200',
          amountColor: '#4ade80',
          accent: '#10b981'
        });
      }
    }
    player.pos = card.target;
    if (fromPos !== card.target) {
      ev.moveLegs.push({ from: fromPos, to: card.target, mode: 'forward' });
    }
    resolveLanding(room, player, diceSum, { preserveCard: true, ev, depth: depth + 1 });
  } else if (card.action === 'moveRel') {
    const fromPos = player.pos;
    const toPos = (player.pos + card.steps + 40) % 40;
    player.pos = toPos;
    if (fromPos !== toPos) {
      ev.moveLegs.push({ from: fromPos, to: toPos, mode: card.steps < 0 ? 'backward' : 'forward' });
    }
    resolveLanding(room, player, diceSum, { preserveCard: true, ev, depth: depth + 1 });
  } else if (card.action === 'nearestUtility') {
    const fromPos = player.pos;
    const utilities = [12, 28];
    let target = utilities.find(u => u > player.pos);
    if (target === undefined) {
      target = utilities[0];
      player.cash += 200;
      addLog(room, `💰 ${player.name} passed Padma Bridge GO and collected ৳200.`);
      ev.outcomes.push({
        kind: 'GO_PASS',
        title: 'PASSED PADMA BRIDGE GO',
        icon: '💰',
        text: `${player.name} passed GO and collected ৳200!`,
        amountText: '+৳200',
        amountColor: '#4ade80',
        accent: '#10b981'
      });
    }
    player.pos = target;
    if (fromPos !== target) {
      ev.moveLegs.push({ from: fromPos, to: target, mode: 'forward' });
    }
    resolveLanding(room, player, diceSum, { preserveCard: true, isCardUtility: true, ev, depth: depth + 1 });
  } else if (card.action === 'repairs') {
    let total = 0;
    room.board.forEach(t => {
      if (t.ownerSeat === player.seat && t.houses > 0) {
        total += t.houses === 5 ? card.hotel : t.houses * card.house;
      }
    });
    if (total > 0) {
      addLog(room, `🔧 ${player.name} owes ৳${total} in building repairs.`);
      ev.outcomes.push({
        kind: 'REPAIRS',
        title: 'BUILDING REPAIRS',
        icon: '🔧',
        text: `${player.name} owes ৳${total} for building maintenance.`,
        amountText: `-৳${total}`,
        amountColor: '#f87171',
        accent: '#ef4444'
      });
      const status = chargePlayer(room, player, total, null, 'END_TURN', 0, ev);
      if (status === 'PAID') finishActionPhase(room);
    } else {
      finishActionPhase(room);
    }
  } else {
    finishActionPhase(room);
  }

  finalizeEvent(room, ev, player);
  return true;
}

function startAuction(room, tileId) {
  setPhase(room, 'AUCTION', AUCTION_START_MS);
  room.auction = {
    tileId,
    highestBid: 0,
    highestBidderSeat: null,
    passedSeats: []
  };
  addLog(room, `🔨 Auction started for ${room.board[tileId].name}!`);
}

function finishAuction(room, timedOut = false) {
  if (!room.auction) return;
  const tile = room.board[room.auction.tileId];
  const { highestBid, highestBidderSeat } = room.auction;

  if (highestBidderSeat !== null) {
    const winner = room.players.find(p => p.seat === highestBidderSeat && !p.bankrupt);
    if (winner && winner.cash >= highestBid) {
      winner.cash -= highestBid;
      tile.ownerSeat = winner.seat;
      addLog(room, `🔨 ${winner.name} won ${tile.name} at auction for ৳${highestBid}${timedOut ? ' (timer ended)' : ''}!`);
    } else {
      addLog(room, `🔨 Auction for ${tile.name} voided (bidder could not cover ৳${highestBid}).`);
    }
  } else {
    addLog(room, `🔨 Nobody bid on ${tile.name}. It stays unowned.`);
  }

  room.auction = null;
  finishActionPhase(room);
}

function checkAuctionComplete(room) {
  if (!room.auction) return;
  const active = room.players.filter(p => !p.bankrupt).map(p => p.seat);
  const remaining = active.filter(s => !room.auction.passedSeats.includes(s));

  if (remaining.length === 0 || (remaining.length === 1 && room.auction.highestBidderSeat === remaining[0])) {
    finishAuction(room, false);
  }
}

function advanceTurn(room) {
  if (room.phase === 'GAME_OVER') return;
  room.rolledDoubles = false;
  room.doublesCount = 0;

  const total = room.players.length;
  for (let i = 1; i <= total; i++) {
    const nextIdx = (room.turnIndex + i) % total;
    if (!room.players[nextIdx].bankrupt) {
      room.turnIndex = nextIdx;
      setPhase(room, 'ROLL', getEffectiveTurnTimeout(room));
      return;
    }
  }
}

function migrateHostIfNeeded(room, { immediate = false } = {}) {
  const host = room.players.find(p => p.seat === room.hostSeat);
  if (host && host.connected) return false;
  if (!immediate && host && host.disconnectedAt && (Date.now() - host.disconnectedAt < HOST_MIGRATE_GRACE_MS)) {
    return false;
  }
  const nextConnected = room.players.find(p => p.connected && !p.bankrupt);
  if (nextConnected && nextConnected.seat !== room.hostSeat) {
    room.hostSeat = nextConnected.seat;
    addLog(room, `👑 ${nextConnected.name} is now the room host.`);
    return true;
  }
  return false;
}

function reindexLobbyPlayers(room) {
  const oldHostSecret = room.players.find(p => p.seat === room.hostSeat)?.secret;
  room.players.forEach((p, i) => {
    p.seat = i;
    p.color = PLAYER_COLORS[i % PLAYER_COLORS.length];
    if (p.secret === oldHostSecret) room.hostSeat = i;
    const s = io.sockets.sockets.get(p.socketId);
    if (s && s.connected) {
      s.data.seat = i;
      s.emit('joined', { roomCode: room.code, seat: i, secret: p.secret, uid: p.uid });
    }
  });
  if (!room.players.some(p => p.seat === room.hostSeat) && room.players.length > 0) {
    room.hostSeat = 0;
  }
}

function sanitizeRoom(room) {
  const now = Date.now();
  const phaseRemainingMs = room.phaseDeadline ? Math.max(0, room.phaseDeadline - now) : null;
  const tradeRemainingMs = room.trade && room.trade.expiresAt ? Math.max(0, room.trade.expiresAt - now) : null;

  return {
    code: room.code,
    hostSeat: room.hostSeat,
    started: room.started,
    actionSeq: room.actionSeq,
    players: room.players.map(p => ({
      uid: p.uid,
      seat: p.seat,
      name: p.name,
      token: p.token,
      color: p.color,
      cash: p.cash,
      pos: p.pos,
      inJail: p.inJail,
      jailTurns: p.jailTurns,
      bankrupt: p.bankrupt,
      connected: p.connected,
      offlineMs: !p.connected && p.disconnectedAt ? Math.max(0, now - p.disconnectedAt) : 0
    })),
    board: room.board,
    turnIndex: room.turnIndex,
    phase: room.phase,
    phaseRemainingMs,
    dice: room.dice,
    lastCard: room.lastCard,
    pendingCard: room.pendingCard ? {
      deck: room.pendingCard.deck,
      type: room.pendingCard.type,
      text: room.pendingCard.text,
      actorSeat: room.pendingCard.actorSeat
    } : null,
    lastEvent: room.lastEvent,
    auction: room.auction,
    debt: room.debt ? {
      debtorSeat: room.debt.debtorSeat,
      creditorSeat: room.debt.creditorSeat,
      amount: room.debt.amount
    } : null,
    trade: room.trade ? {
      fromSeat: room.trade.fromSeat,
      toSeat: room.trade.toSeat,
      offerCash: room.trade.offerCash,
      offerTiles: room.trade.offerTiles,
      requestCash: room.trade.requestCash,
      requestTiles: room.trade.requestTiles,
      remainingMs: tradeRemainingMs
    } : null,
    logs: room.logs,
    winner: room.winner
  };
}

function leaveCurrentRoom(socket, { intentional = false } = {}) {
  const prevCode = socket.data?.roomCode;
  const prevSeat = socket.data?.seat;
  if (!prevCode || !rooms[prevCode]) {
    socket.data = {};
    return;
  }

  const room = rooms[prevCode];
  const playerIdx = room.players.findIndex(p => p.seat === prevSeat);

  socket.leave(prevCode);
  socket.data = {};

  if (playerIdx === -1) return;
  const player = room.players[playerIdx];
  if (player.socketId !== socket.id) return;

  if (intentional && !room.started) {
    const wasHost = player.seat === room.hostSeat;
    room.players.splice(playerIdx, 1);
    if (room.players.length === 0) {
      delete rooms[prevCode];
      return;
    }
    if (wasHost) room.hostSeat = -1;
    reindexLobbyPlayers(room);
    if (wasHost && room.players[room.hostSeat]) {
      addLog(room, `👑 ${room.players[room.hostSeat].name} is now the room host.`);
    } else {
      migrateHostIfNeeded(room, { immediate: true });
    }
    addLog(room, `${player.name} left the lobby.`);
    io.to(prevCode).emit('roomUpdate', sanitizeRoom(room));
    return;
  }

  if (intentional && room.started) {
    player.connected = false;
    player.disconnectedAt = Date.now();
    if (!player.bankrupt && room.phase !== 'GAME_OVER') {
      const creditorSeat = (room.phase === 'DEBT_RESOLUTION' && room.debt && room.debt.debtorSeat === player.seat)
        ? room.debt.creditorSeat
        : null;
      executeBankruptcy(room, player, creditorSeat, `${player.name} forfeited and left the game`);
    }
    migrateHostIfNeeded(room, { immediate: true });
    io.to(prevCode).emit('roomUpdate', sanitizeRoom(room));
    return;
  }

  // Unintentional disconnect: delay host migration until grace period
  player.connected = false;
  player.disconnectedAt = Date.now();
  // If it's currently this player's non-debt turn and remaining time > 20s, cap it to 20s from disconnect
  const current = room.players[room.turnIndex];
  if (current && current.seat === player.seat && ['ROLL', 'CARD_REVEAL', 'BUY_DECISION', 'END_TURN'].includes(room.phase)) {
    const fastDeadline = Date.now() + OFFLINE_TURN_TIMEOUT_MS;
    if (!room.phaseDeadline || room.phaseDeadline > fastDeadline) {
      room.phaseDeadline = fastDeadline;
    }
  }
  io.to(prevCode).emit('roomUpdate', sanitizeRoom(room));
}

// 1-second authoritative loop: turn timers, offline skips, debt expiry, auction expiry, trade expiry, host grace migration
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach(code => {
    const room = rooms[code];
    if (!room) return;
    let changed = false;

    try {
      // 1. Delayed host migration after grace period
      if (migrateHostIfNeeded(room, { immediate: false })) {
        changed = true;
      }

      // 2. Trade 60s expiry
      if (room.trade && room.trade.expiresAt && now >= room.trade.expiresAt) {
        addLog(room, `⏱️ Trade offer expired.`);
        room.trade = null;
        changed = true;
      }

      // 3. Active game phase deadlines
      if (room.started && room.phase !== 'GAME_OVER') {
        const current = room.players[room.turnIndex];

        if (room.phase === 'AUCTION' && room.phaseDeadline && now >= room.phaseDeadline) {
          finishAuction(room, true);
          changed = true;
        } else if (room.phase === 'DEBT_RESOLUTION' && room.debt && room.phaseDeadline && now >= room.phaseDeadline) {
          const debtor = room.players.find(p => p.seat === room.debt.debtorSeat);
          const creditorSeat = room.debt.creditorSeat;
          room.debt = null;
          if (debtor && !debtor.bankrupt) {
            executeBankruptcy(room, debtor, creditorSeat, `${debtor.name} ran out of time to settle debt`);
          }
          changed = true;
        } else if (['ROLL', 'CARD_REVEAL', 'BUY_DECISION', 'END_TURN'].includes(room.phase) && current) {
          const offlineExpired = !current.connected && current.disconnectedAt && (now - current.disconnectedAt >= OFFLINE_TURN_TIMEOUT_MS);
          const deadlineExpired = room.phaseDeadline && now >= room.phaseDeadline;

          if (deadlineExpired || offlineExpired) {
            if (room.phase === 'CARD_REVEAL') {
              addLog(room, `⏱️ ${current.name}'s card auto-resolved.`);
              executePendingCard(room);
              changed = true;
            } else if (room.phase === 'BUY_DECISION') {
              room.rolledDoubles = false;
              room.doublesCount = 0;
              addLog(room, `⏱️ ${current.name} ${!current.connected ? 'is offline' : 'timed out'} on buy decision — sending to auction.`);
              startAuction(room, current.pos);
              changed = true;
            } else if (room.phase === 'END_TURN') {
              addLog(room, `⏱️ ${current.name}'s turn auto-ended.`);
              advanceTurn(room);
              changed = true;
            } else if (room.phase === 'ROLL') {
              addLog(room, `⏱️ ${current.name} ${!current.connected ? 'is offline' : 'was AFK'} — skipping turn.`);
              advanceTurn(room);
              changed = true;
            }
          }
        }
      }

      room.timerErrorCount = 0;
      if (changed) {
        io.to(code).emit('roomUpdate', sanitizeRoom(room));
      }
    } catch (err) {
      console.error(`[Timer Error] room=${code}`, err);
      room.timerErrorCount = (room.timerErrorCount || 0) + 1;
      if (room.timerErrorCount >= 3) {
        room.timerErrorCount = 0;
        room.pendingCard = null;
        room.auction = null;
        room.trade = null;
        if (room.started && room.phase !== 'GAME_OVER') {
          if (room.phase === 'DEBT_RESOLUTION' && room.debt) {
            const debtor = room.players.find(p => p.seat === room.debt.debtorSeat);
            const creditorSeat = room.debt.creditorSeat;
            room.debt = null;
            if (debtor && !debtor.bankrupt) executeBankruptcy(room, debtor, creditorSeat);
          } else {
            advanceTurn(room);
          }
          io.to(code).emit('roomUpdate', sanitizeRoom(room));
        }
      } else if (room.started && room.phase !== 'GAME_OVER') {
        room.phaseDeadline = Date.now() + 15000;
      }
    }
  });
}, 1000);

// Periodic cleanup of idle/finished rooms (even if sockets remain open) and rate-limit map
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach(code => {
    const room = rooms[code];
    const idleMs = now - room.lastActivity;
    const allOffline = room.players.every(p => !p.connected);
    const shouldDelete =
      (room.phase === 'GAME_OVER' && idleMs > 15 * 60 * 1000) ||
      (!room.started && idleMs > 30 * 60 * 1000) ||
      (allOffline && idleMs > 20 * 60 * 1000) ||
      (idleMs > 60 * 60 * 1000);
    if (shouldDelete) {
      delete rooms[code];
    }
  });

  for (const [ip, timestamps] of createRateMap.entries()) {
    const recent = timestamps.filter(t => now - t < 60000);
    if (recent.length === 0) createRateMap.delete(ip);
    else createRateMap.set(ip, recent);
  }
}, 5 * 60 * 1000);

function safeOn(socket, event, handler) {
  socket.on(event, (...args) => {
    try {
      handler(...args);
    } catch (err) {
      console.error(`[Socket Error] event=${event} socket=${socket.id}`, err);
      const lastArg = args[args.length - 1];
      if (typeof lastArg === 'function') {
        try { lastArg({ ok: false, error: 'Server error' }); } catch {}
      }
      socket.emit('errorMsg', 'Action failed due to a server error. Please try again.');
      const code = socket.data?.roomCode;
      if (code && rooms[code]) {
        io.to(code).emit('roomUpdate', sanitizeRoom(rooms[code]));
      }
    }
  });
}

io.on('connection', (socket) => {
  if (socket.recovered && socket.data?.roomCode && rooms[socket.data.roomCode]) {
    const room = rooms[socket.data.roomCode];
    const player = room.players.find(p => p.seat === socket.data.seat);
    if (player) {
      player.socketId = socket.id;
      player.connected = true;
      player.disconnectedAt = null;
      room.lastActivity = Date.now();
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
    }
  } else {
    socket.data = {};
  }

  safeOn(socket, 'peekRoom', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const code = typeof data.roomCode === 'string' ? data.roomCode.toUpperCase().trim() : '';
    const room = rooms[code];
    if (!room) {
      socket.emit('roomPreview', { found: false });
      return;
    }
    socket.emit('roomPreview', {
      found: true,
      code: room.code,
      started: room.started,
      takenTokens: room.players.map(p => p.token),
      playerCount: room.players.length
    });
  });

  safeOn(socket, 'createRoom', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};

    const ip = getClientIp(socket);
    const now = Date.now();
    const history = (createRateMap.get(ip) || []).filter(t => now - t < 60000);
    if (history.length >= MAX_CREATES_PER_MIN) {
      return socket.emit('errorMsg', 'Too many rooms created. Wait a minute and try again.');
    }
    const activeByIp = Object.values(rooms).filter(r => r.creatorIp === ip).length;
    if (activeByIp >= MAX_ROOMS_PER_IP) {
      return socket.emit('errorMsg', 'You already have too many active rooms open. Leave one first.');
    }
    if (Object.keys(rooms).length >= MAX_GLOBAL_ROOMS) {
      return socket.emit('errorMsg', 'Server room capacity reached. Try again shortly.');
    }
    history.push(now);
    createRateMap.set(ip, history);

    leaveCurrentRoom(socket, { intentional: true });

    const token = ALLOWED_TOKENS.includes(data.token) ? data.token : ALLOWED_TOKENS[0];
    const name = sanitizeName(data.name, 'Player 1');
    const code = generateRoomCode();
    const secret = crypto.randomBytes(24).toString('hex');
    const uid = crypto.randomBytes(6).toString('hex');

    const player = {
      uid,
      seat: 0,
      secret,
      socketId: socket.id,
      name,
      token,
      color: PLAYER_COLORS[0],
      cash: 1500,
      pos: 0,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      connected: true,
      disconnectedAt: null
    };

    rooms[code] = {
      code,
      creatorIp: ip,
      hostSeat: 0,
      started: false,
      actionSeq: 1,
      eventSeq: 0,
      players: [player],
      board: createFreshBoard(),
      vaggoDeck: shuffledIndices(VAGGO_CARDS.length),
      vaggoIdx: 0,
      samajikDeck: shuffledIndices(SAMAJIK_CARDS.length),
      samajikIdx: 0,
      turnIndex: 0,
      phase: 'LOBBY',
      phaseDeadline: null,
      dice: [1, 1],
      rolledDoubles: false,
      doublesCount: 0,
      lastCard: null,
      pendingCard: null,
      lastEvent: null,
      auction: null,
      debt: null,
      trade: null,
      logSeq: 1,
      logs: [{ id: 1, msg: `Room ${code} created by ${player.name}.` }],
      winner: null,
      lastActivity: now
    };

    socket.join(code);
    socket.data = { roomCode: code, seat: 0 };
    socket.emit('joined', { roomCode: code, seat: 0, secret, uid });
    io.to(code).emit('roomUpdate', sanitizeRoom(rooms[code]));
  });

  safeOn(socket, 'joinRoom', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const code = typeof data.roomCode === 'string' ? data.roomCode.toUpperCase().trim() : '';
    const room = rooms[code];
    if (!room) return socket.emit('errorMsg', 'Room not found.');
    if (room.started) return socket.emit('errorMsg', 'Game already in progress.');
    if (room.players.length >= 6) return socket.emit('errorMsg', 'Room is full (max 6 players).');

    const token = ALLOWED_TOKENS.includes(data.token) ? data.token : null;
    if (!token) return socket.emit('errorMsg', 'Select a valid token.');
    if (room.players.some(p => p.token === token)) {
      return socket.emit('errorMsg', 'That token is already taken.');
    }

    leaveCurrentRoom(socket, { intentional: true });

    const seat = room.players.length;
    const secret = crypto.randomBytes(24).toString('hex');
    const uid = crypto.randomBytes(6).toString('hex');
    const name = sanitizeName(data.name, `Player ${seat + 1}`);

    const player = {
      uid,
      seat,
      secret,
      socketId: socket.id,
      name,
      token,
      color: PLAYER_COLORS[seat % PLAYER_COLORS.length],
      cash: 1500,
      pos: 0,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      connected: true,
      disconnectedAt: null
    };

    room.players.push(player);
    addLog(room, `${player.token} ${player.name} joined the lobby.`);
    socket.join(code);
    socket.data = { roomCode: code, seat };
    socket.emit('joined', { roomCode: code, seat, secret, uid });
    io.to(code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'rejoinRoom', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const code = typeof data.roomCode === 'string' ? data.roomCode.toUpperCase().trim() : '';
    const secret = typeof data.secret === 'string' ? data.secret : '';

    const room = rooms[code];
    if (!room) return socket.emit('rejoinFailed', 'Room no longer exists.');

    const player = room.players.find(p => p.secret === secret);
    if (!player) return socket.emit('rejoinFailed', 'Invalid session credentials.');

    if (socket.data?.roomCode && socket.data.roomCode !== code) {
      leaveCurrentRoom(socket, { intentional: true });
    }

    if (player.socketId && player.socketId !== socket.id) {
      const oldSock = io.sockets.sockets.get(player.socketId);
      if (oldSock) {
        oldSock.emit('sessionReplaced', 'This seat was opened in another tab. Use a Private/Incognito window to join as a different player.');
        oldSock.leave(code);
        oldSock.data = {};
        oldSock.disconnect(true);
      }
    }

    player.socketId = socket.id;
    player.connected = true;
    player.disconnectedAt = null;
    room.lastActivity = Date.now();

    // Restore full turn deadline if they reconnected during their own non-debt turn
    if (room.started && room.turnIndex === player.seat && ['ROLL', 'BUY_DECISION', 'END_TURN'].includes(room.phase)) {
      room.phaseDeadline = Date.now() + TURN_TIMEOUT_MS;
    } else if (room.started && room.phase === 'CARD_REVEAL' && room.pendingCard?.actorSeat === player.seat) {
      room.phaseDeadline = Date.now() + CARD_REVEAL_TIMEOUT_MS;
    }

    socket.join(code);
    socket.data = { roomCode: code, seat: player.seat };
    socket.emit('joined', { roomCode: code, seat: player.seat, secret: player.secret, uid: player.uid });
    io.to(code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'leaveRoom', (data, ack) => {
    const cb = typeof data === 'function' ? data : (typeof ack === 'function' ? ack : null);
    leaveCurrentRoom(socket, { intentional: true });
    if (cb) cb({ ok: true });
  });

  // Uses stable player uid instead of shifting seat index so double-click can never kick an innocent player
  safeOn(socket, 'kickPlayer', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || room.started) return;
    if (socket.data.seat !== room.hostSeat) return;

    const targetUid = typeof data.targetUid === 'string' ? data.targetUid : '';
    if (!targetUid) return;

    const idx = room.players.findIndex(p => p.uid === targetUid);
    if (idx === -1 || room.players[idx].seat === room.hostSeat) return;

    const [removed] = room.players.splice(idx, 1);
    reindexLobbyPlayers(room);

    const kickedSock = io.sockets.sockets.get(removed.socketId);
    if (kickedSock) {
      kickedSock.leave(room.code);
      kickedSock.data = {};
      kickedSock.emit('rejoinFailed', 'You were removed from the lobby by the host.');
    }

    addLog(room, `🚫 ${removed.name} was removed from the lobby.`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'startGame', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.started) return;
    if (socket.data.seat !== room.hostSeat) return;

    const offline = room.players.filter(p => !p.connected);
    if (offline.length > 0) {
      return socket.emit('errorMsg', `Wait for offline player(s) (${offline.map(p => p.name).join(', ')}) to reconnect, or kick them first.`);
    }
    if (room.players.length < 2) {
      return socket.emit('errorMsg', 'Need at least 2 players to start.');
    }

    for (let i = room.players.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [room.players[i], room.players[j]] = [room.players[j], room.players[i]];
    }

    reindexLobbyPlayers(room);
    room.started = true;
    room.turnIndex = 0;
    room.lastEvent = null;
    setPhase(room, 'ROLL', TURN_TIMEOUT_MS);
    addLog(room, `🚀 Game started! Turn order shuffled — ${room.players[0].name} goes first.`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'rematch', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'GAME_OVER') return;
    if (socket.data.seat !== room.hostSeat) {
      return socket.emit('errorMsg', 'Only the host can start a rematch.');
    }

    const activePlayers = room.players.filter(p => p.connected);
    if (activePlayers.length < 2) {
      return socket.emit('errorMsg', 'Need at least 2 connected players for a rematch.');
    }

    // Shuffle players and reset all state
    for (let i = activePlayers.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [activePlayers[i], activePlayers[j]] = [activePlayers[j], activePlayers[i]];
    }

    room.players = activePlayers.map((p) => ({
      ...p,
      cash: 1500,
      pos: 0,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      disconnectedAt: null
    }));

    reindexLobbyPlayers(room);
    room.board = createFreshBoard();
    room.vaggoDeck = shuffledIndices(VAGGO_CARDS.length);
    room.vaggoIdx = 0;
    room.samajikDeck = shuffledIndices(SAMAJIK_CARDS.length);
    room.samajikIdx = 0;
    room.turnIndex = 0;
    room.dice = [1, 1];
    room.rolledDoubles = false;
    room.doublesCount = 0;
    room.lastCard = null;
    room.pendingCard = null;
    room.lastEvent = null;
    room.auction = null;
    room.debt = null;
    room.trade = null;
    room.winner = null;
    room.started = true;
    setPhase(room, 'ROLL', TURN_TIMEOUT_MS);
    addLog(room, `🔄 Rematch started! ${room.players[0].name} goes first.`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'payJailFine', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase !== 'ROLL') return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat || !current.inJail) return;
    if (current.cash < 50) return socket.emit('errorMsg', 'Need ৳50 cash to pay bail.');

    current.cash -= 50;
    current.inJail = false;
    current.jailTurns = 0;
    room.actionSeq += 1;
    addLog(room, `🔓 ${current.name} paid ৳50 fine and escaped Airport Rd Jam!`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'rollDice', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase !== 'ROLL') return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat || current.bankrupt) return;

    const d1 = crypto.randomInt(1, 7);
    const d2 = crypto.randomInt(1, 7);
    const sum = d1 + d2;
    const isDoubles = d1 === d2;
    room.dice = [d1, d2];

    const ev = createEventBuilder(room, current, { rolled: true, dice: [d1, d2], isDoubles });

    if (current.inJail) {
      if (isDoubles) {
        current.inJail = false;
        current.jailTurns = 0;
        room.rolledDoubles = false;
        room.doublesCount = 0;
        addLog(room, `🎲 ${current.name} rolled doubles (${d1}+${d2}) and escaped Jail!`);
        ev.outcomes.push({
          kind: 'JAIL_ESCAPE',
          title: 'ESCAPED TRAFFIC JAM!',
          icon: '🔓',
          text: `${current.name} rolled doubles (${d1}+${d2}) and escaped Airport Rd Jam!`,
          accent: '#10b981'
        });
        const oldPos = current.pos;
        current.pos = (current.pos + sum) % 40;
        ev.moveLegs.push({ from: oldPos, to: current.pos, mode: 'forward' });
        resolveLanding(room, current, sum, { ev });
      } else {
        current.jailTurns += 1;
        if (current.jailTurns >= 3) {
          addLog(room, `⏳ ${current.name} failed 3rd roll and owes mandatory ৳50 bail.`);
          ev.outcomes.push({
            kind: 'JAIL_BAIL',
            title: 'MANDATORY BAIL',
            icon: '🔓',
            text: `${current.name} failed 3rd jail roll and must pay ৳50 bail.`,
            amountText: '-৳50',
            amountColor: '#f87171',
            accent: '#f59e0b'
          });
          const status = chargePlayer(room, current, 50, null, 'JAIL_RELEASE_MOVE', sum, ev);
          if (status === 'PAID') {
            current.inJail = false;
            current.jailTurns = 0;
            const oldPos = current.pos;
            current.pos = (current.pos + sum) % 40;
            ev.moveLegs.push({ from: oldPos, to: current.pos, mode: 'forward' });
            resolveLanding(room, current, sum, { ev });
          }
        } else {
          const msg = `${current.name} rolled ${d1}+${d2} and stays in Airport Rd Jam (${current.jailTurns}/3).`;
          addLog(room, `🚦 ${msg}`);
          ev.outcomes.push({
            kind: 'JAIL_STAY',
            title: 'STUCK IN TRAFFIC JAM',
            icon: '🚦',
            text: msg,
            accent: '#ef4444'
          });
          setPhase(room, 'END_TURN', getEffectiveTurnTimeout(room));
        }
      }
      finalizeEvent(room, ev, current);
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
      return;
    }

    if (isDoubles) {
      room.doublesCount += 1;
      room.rolledDoubles = true;
      if (room.doublesCount >= 3) {
        const msg = `${current.name} rolled 3 doubles in a row! Sent to Airport Rd Jam.`;
        addLog(room, `🚨 ${msg}`);
        sendToJail(room, current, ev, msg);
        finalizeEvent(room, ev, current);
        io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
        return;
      }
    } else {
      room.rolledDoubles = false;
      room.doublesCount = 0;
    }

    const oldPos = current.pos;
    current.pos = (current.pos + sum) % 40;
    ev.moveLegs.push({ from: oldPos, to: current.pos, mode: 'forward' });
    addLog(room, `🎲 ${current.name} rolled ${d1} + ${d2} = ${sum} → ${room.board[current.pos].name}`);

    if (current.pos < oldPos) {
      current.cash += 200;
      addLog(room, `💰 ${current.name} passed Padma Bridge GO and collected ৳200.`);
      if (current.pos !== 0) {
        ev.outcomes.push({
          kind: 'GO_PASS',
          title: 'PASSED PADMA BRIDGE GO',
          icon: '💰',
          text: `${current.name} passed GO and collected ৳200!`,
          amountText: '+৳200',
          amountColor: '#4ade80',
          accent: '#10b981'
        });
      }
    }

    resolveLanding(room, current, sum, { ev });
    finalizeEvent(room, ev, current);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'resolveCard', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'CARD_REVEAL' || !room.pendingCard) return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    if (socket.data.seat !== room.pendingCard.actorSeat) return;

    if (executePendingCard(room)) {
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
    }
  });

  safeOn(socket, 'buyProperty', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'BUY_DECISION') return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat) return;

    const tile = room.board[current.pos];
    if (!tile || tile.ownerSeat !== null) return;
    if (current.cash < tile.price) {
      return socket.emit('errorMsg', `Need ৳${tile.price} cash. Mortgage first or send to auction.`);
    }

    current.cash -= tile.price;
    tile.ownerSeat = current.seat;
    addLog(room, `📜 ${current.name} bought ${tile.name} for ৳${tile.price}!`);
    finishActionPhase(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'declineProperty', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'BUY_DECISION') return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat) return;

    addLog(room, `${current.name} declined to buy ${room.board[current.pos].name} at list price.`);
    startAuction(room, current.pos);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'placeBid', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'AUCTION' || !room.auction) return;
    const bidder = room.players.find(p => p.seat === socket.data.seat);
    if (!bidder || bidder.bankrupt) return;
    if (room.auction.passedSeats.includes(bidder.seat)) return;

    const amount = Number(data.amount);
    if (!Number.isInteger(amount) || amount <= room.auction.highestBid) {
      return socket.emit('errorMsg', `Bid must be higher than ৳${room.auction.highestBid}.`);
    }
    if (bidder.cash < amount) {
      return socket.emit('errorMsg', 'You do not have enough cash for that bid.');
    }

    room.auction.highestBid = amount;
    room.auction.highestBidderSeat = bidder.seat;
    room.phaseDeadline = Date.now() + AUCTION_BID_RESET_MS;
    room.actionSeq += 1;
    addLog(room, `🙋 ${bidder.name} bid ৳${amount} for ${room.board[room.auction.tileId].name}!`);
    checkAuctionComplete(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'passAuction', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'AUCTION' || !room.auction) return;
    const bidder = room.players.find(p => p.seat === socket.data.seat);
    if (!bidder || bidder.bankrupt) return;
    if (room.auction.highestBidderSeat === bidder.seat) {
      return socket.emit('errorMsg', 'You currently hold the highest bid.');
    }
    if (!room.auction.passedSeats.includes(bidder.seat)) {
      room.auction.passedSeats.push(bidder.seat);
      room.actionSeq += 1;
      addLog(room, `${bidder.name} passed on the auction.`);
    }
    checkAuctionComplete(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'buildHouse', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || ['GAME_OVER', 'AUCTION', 'CARD_REVEAL', 'DEBT_RESOLUTION'].includes(room.phase)) return;

    const player = room.players.find(p => p.seat === socket.data.seat);
    if (!player || player.bankrupt) return;
    const tileId = Number.isInteger(data.tileId) ? data.tileId : -1;
    const tile = room.board[tileId];
    if (!tile || tile.type !== 'property' || tile.ownerSeat !== player.seat || tile.mortgaged) return;
    if (tile.houses >= 5) return socket.emit('errorMsg', 'Maximum upgrade (Luxury Hotel) already built.');

    const groupTiles = room.board.filter(t => t.group === tile.group);
    if (!groupTiles.every(t => t.ownerSeat === player.seat && !t.mortgaged)) {
      return socket.emit('errorMsg', 'You must own all unmortgaged properties in this color group first.');
    }
    const minHouses = Math.min(...groupTiles.map(t => t.houses));
    if (tile.houses > minHouses) {
      return socket.emit('errorMsg', 'Build evenly across the color group.');
    }
    if (player.cash < tile.houseCost) {
      return socket.emit('errorMsg', `Need ৳${tile.houseCost} to build here.`);
    }

    player.cash -= tile.houseCost;
    tile.houses += 1;
    room.actionSeq += 1;
    const label = tile.houses === 5 ? 'a Luxury Hotel 🏨' : `Apartment #${tile.houses} 🏠`;
    addLog(room, `🏗️ ${player.name} built ${label} on ${tile.name} (-৳${tile.houseCost}).`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'sellHouse', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || ['GAME_OVER', 'AUCTION', 'CARD_REVEAL'].includes(room.phase)) return;
    if (room.phase === 'DEBT_RESOLUTION' && room.debt?.debtorSeat !== socket.data.seat) return;

    const player = room.players.find(p => p.seat === socket.data.seat);
    if (!player || player.bankrupt) return;
    const tileId = Number.isInteger(data.tileId) ? data.tileId : -1;
    const tile = room.board[tileId];
    if (!tile || tile.type !== 'property' || tile.ownerSeat !== player.seat || tile.houses <= 0) return;

    const groupTiles = room.board.filter(t => t.group === tile.group);
    const maxHouses = Math.max(...groupTiles.map(t => t.houses));
    if (tile.houses < maxHouses) {
      return socket.emit('errorMsg', 'Sell buildings evenly across the color group.');
    }

    const refund = Math.floor(tile.houseCost / 2);
    tile.houses -= 1;
    player.cash += refund;
    room.actionSeq += 1;
    addLog(room, `🏚️ ${player.name} sold a building on ${tile.name} (+৳${refund}).`);
    tryAutoSettleDebt(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  // Idempotent mortgage toggle: expects target state so double-clicking never costs 5%
  safeOn(socket, 'toggleMortgage', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || ['GAME_OVER', 'AUCTION', 'CARD_REVEAL'].includes(room.phase)) return;
    if (room.phase === 'DEBT_RESOLUTION' && room.debt?.debtorSeat !== socket.data.seat) return;

    const player = room.players.find(p => p.seat === socket.data.seat);
    if (!player || player.bankrupt) return;
    const tileId = Number.isInteger(data.tileId) ? data.tileId : -1;
    const tile = room.board[tileId];
    if (!tile || tile.ownerSeat !== player.seat) return;

    if (typeof data.expectMortgaged === 'boolean' && tile.mortgaged !== data.expectMortgaged) {
      return; // Stale duplicate click
    }

    if (!tile.mortgaged) {
      if (tile.houses > 0) {
        return socket.emit('errorMsg', 'Sell buildings on this property before mortgaging.');
      }
      if (tile.group && room.board.some(t => t.group === tile.group && t.houses > 0)) {
        return socket.emit('errorMsg', 'Sell all buildings in this color group before mortgaging.');
      }
      const val = Math.floor(tile.price / 2);
      tile.mortgaged = true;
      player.cash += val;
      room.actionSeq += 1;
      addLog(room, `🏦 ${player.name} mortgaged ${tile.name} for +৳${val}.`);
    } else {
      if (room.phase === 'DEBT_RESOLUTION') return socket.emit('errorMsg', 'Settle your debt before unmortgaging properties.');
      const cost = Math.ceil(tile.price * 0.55);
      if (player.cash < cost) return socket.emit('errorMsg', `Need ৳${cost} to unmortgage.`);
      tile.mortgaged = false;
      player.cash -= cost;
      room.actionSeq += 1;
      addLog(room, `🏦 ${player.name} unmortgaged ${tile.name} for -৳${cost}.`);
    }
    tryAutoSettleDebt(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'payDebt', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'DEBT_RESOLUTION' || !room.debt) return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    if (socket.data.seat !== room.debt.debtorSeat) return;

    const debtor = room.players.find(p => p.seat === room.debt.debtorSeat);
    if (!debtor || debtor.cash < room.debt.amount) {
      return socket.emit('errorMsg', `Still need ৳${room.debt.amount - (debtor?.cash || 0)} more cash.`);
    }

    if (tryAutoSettleDebt(room)) {
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
    }
  });

  safeOn(socket, 'declareBankruptcy', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'DEBT_RESOLUTION' || !room.debt) return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    if (socket.data.seat !== room.debt.debtorSeat) return;

    const debtor = room.players.find(p => p.seat === room.debt.debtorSeat);
    const creditorSeat = room.debt.creditorSeat;
    room.debt = null;
    executeBankruptcy(room, debtor, creditorSeat);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  // Trades only allowed during ROLL and END_TURN (never blocking BUY_DECISION) + 60s expiry + ack callback
  safeOn(socket, 'proposeTrade', (data = {}, ack) => {
    const reply = (ok, error) => {
      if (typeof ack === 'function') ack({ ok, error });
      if (!ok && error) socket.emit('errorMsg', error);
    };
    if (!data || typeof data !== 'object') return reply(false, 'Invalid trade payload.');
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || !['ROLL', 'END_TURN'].includes(room.phase)) {
      return reply(false, 'Trades can only be proposed during Roll or End Turn phases.');
    }
    if (room.trade) return reply(false, 'Another trade proposal is already pending.');

    const fromSeat = socket.data.seat;
    const toSeat = Number.isInteger(data.toSeat) ? data.toSeat : -1;
    if (fromSeat === toSeat) return reply(false, 'Select another player.');

    const fromP = room.players.find(p => p.seat === fromSeat && !p.bankrupt);
    const toP = room.players.find(p => p.seat === toSeat && !p.bankrupt);
    if (!fromP || !toP) return reply(false, 'Player not available.');
    if (!toP.connected) return reply(false, `${toP.name} is currently offline.`);

    let offerCash = Number.isInteger(data.offerCash) && data.offerCash >= 0 ? data.offerCash : 0;
    let requestCash = Number.isInteger(data.requestCash) && data.requestCash >= 0 ? data.requestCash : 0;
    if (offerCash > 0 && requestCash > 0) {
      if (offerCash >= requestCash) {
        offerCash -= requestCash;
        requestCash = 0;
      } else {
        requestCash -= offerCash;
        offerCash = 0;
      }
    }
    if (offerCash > fromP.cash || requestCash > toP.cash) {
      return reply(false, 'Cash amount exceeds available balance.');
    }

    const offerTiles = Array.isArray(data.offerTiles)
      ? [...new Set(data.offerTiles.filter(id => Number.isInteger(id) && id >= 0 && id < 40))]
      : [];
    const requestTiles = Array.isArray(data.requestTiles)
      ? [...new Set(data.requestTiles.filter(id => Number.isInteger(id) && id >= 0 && id < 40))]
      : [];

    if (!offerTiles.every(id => isTileTradable(room, id, fromSeat)) ||
        !requestTiles.every(id => isTileTradable(room, id, toSeat))) {
      return reply(false, 'Traded properties must be owned and have zero buildings in their color group.');
    }

    if (offerCash === 0 && requestCash === 0 && offerTiles.length === 0 && requestTiles.length === 0) {
      return reply(false, 'Select cash or properties to trade.');
    }

    room.trade = {
      fromSeat,
      toSeat,
      offerCash,
      offerTiles,
      requestCash,
      requestTiles,
      expiresAt: Date.now() + TRADE_TIMEOUT_MS
    };
    room.actionSeq += 1;
    addLog(room, `🤝 ${fromP.name} sent a trade offer to ${toP.name} (60s to respond).`);
    reply(true);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'respondTrade', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.trade) return;
    if (!room.started || !['ROLL', 'END_TURN'].includes(room.phase)) {
      room.trade = null;
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
      return socket.emit('errorMsg', 'Trades cannot be completed right now.');
    }
    if (socket.data.seat !== room.trade.toSeat) return;

    const { fromSeat, toSeat, offerCash, offerTiles, requestCash, requestTiles } = room.trade;
    const fromP = room.players.find(p => p.seat === fromSeat && !p.bankrupt);
    const toP = room.players.find(p => p.seat === toSeat && !p.bankrupt);
    room.trade = null;
    room.actionSeq += 1;

    if (!data.accept || !fromP || !toP) {
      addLog(room, `❌ ${toP ? toP.name : 'Player'} declined the trade offer.`);
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
      return;
    }

    const stillValid =
      fromP.cash >= offerCash &&
      toP.cash >= requestCash &&
      offerTiles.every(id => isTileTradable(room, id, fromSeat)) &&
      requestTiles.every(id => isTileTradable(room, id, toSeat));

    if (!stillValid) {
      addLog(room, `⚠️ Trade cancelled because cash or buildings in a color group changed.`);
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
      return;
    }

    fromP.cash = fromP.cash - offerCash + requestCash;
    toP.cash = toP.cash - requestCash + offerCash;
    offerTiles.forEach(id => { room.board[id].ownerSeat = toSeat; });
    requestTiles.forEach(id => { room.board[id].ownerSeat = fromSeat; });

    addLog(room, `🤝 Trade completed between ${fromP.name} and ${toP.name}!`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'cancelTrade', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.trade) return;
    if (socket.data.seat !== room.trade.fromSeat) return;
    room.trade = null;
    room.actionSeq += 1;
    addLog(room, `Trade offer cancelled.`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'skipDisconnectedTurn', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase === 'GAME_OVER') return;

    if (room.phase === 'AUCTION') {
      return socket.emit('errorMsg', 'Auctions close automatically when the countdown finishes.');
    }
    if (room.phase === 'DEBT_RESOLUTION') {
      return socket.emit('errorMsg', 'Debt resolution has an automatic 2-minute countdown.');
    }

    const current = room.players[room.turnIndex];
    if (!current || current.connected) return;

    const offlineMs = Date.now() - (current.disconnectedAt || 0);
    if (offlineMs < OFFLINE_TURN_TIMEOUT_MS) {
      return socket.emit('errorMsg', `Wait ${Math.ceil((OFFLINE_TURN_TIMEOUT_MS - offlineMs) / 1000)}s before skipping offline player.`);
    }

    if (room.phase === 'CARD_REVEAL') {
      addLog(room, `⏭️ Auto-resolved card for offline player ${current.name}.`);
      executePendingCard(room);
    } else if (room.phase === 'BUY_DECISION') {
      room.rolledDoubles = false;
      room.doublesCount = 0;
      addLog(room, `⏭️ Offline player ${current.name} skipped on purchase — starting auction.`);
      startAuction(room, current.pos);
    } else {
      addLog(room, `⏭️ Skipped offline player ${current.name}'s turn.`);
      advanceTurn(room);
    }
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'endTurn', (data = {}) => {
    if (!data || typeof data !== 'object') data = {};
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'END_TURN') return;
    if (Number.isInteger(data.expectedSeq) && data.expectedSeq !== room.actionSeq) return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat) return;

    advanceTurn(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'disconnect', () => {
    leaveCurrentRoom(socket, { intentional: false });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Dhaka Tycoon server running on port ${PORT}`);
});
