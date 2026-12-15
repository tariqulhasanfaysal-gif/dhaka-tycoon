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
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: true
  }
});

app.use(express.static(path.join(__dirname, 'public')));

const ALLOWED_TOKENS = ['🛺', '🐯', '🏏', '☕', '🐟', '🚕'];
const PLAYER_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];

const TURN_TIMEOUT_MS = 90 * 1000;
const DISCONNECT_GRACE_MS = 90 * 1000;
const AUCTION_START_MS = 25 * 1000;
const AUCTION_BID_RESET_MS = 20 * 1000;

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

function getClientIp(socket) {
  const fwd = socket.handshake.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return socket.handshake.address || 'unknown';
}

function sanitizeName(raw, fallback) {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return cleaned || fallback;
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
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
  } else {
    if (room.samajikIdx >= room.samajikDeck.length) {
      room.samajikDeck = shuffledIndices(SAMAJIK_CARDS.length);
      room.samajikIdx = 0;
    }
    return SAMAJIK_CARDS[room.samajikDeck[room.samajikIdx++]];
  }
}

function createFreshBoard() {
  return BOARD_TEMPLATE.map(t => ({
    ...t,
    ownerSeat: null,
    houses: 0,
    mortgaged: false
  }));
}

function setPhase(room, phase, durationMs = null) {
  room.phase = phase;
  room.phaseDeadline = durationMs ? Date.now() + durationMs : null;
  if (['AUCTION', 'DEBT_RESOLUTION', 'GAME_OVER'].includes(phase)) {
    room.trade = null;
  }
}

function addLog(room, msg) {
  room.lastActivity = Date.now();
  room.logs.unshift({ id: ++room.logSeq, msg });
  if (room.logs.length > 45) room.logs.pop();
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

function executeBankruptcy(room, debtor, creditorSeat = null) {
  // Standard rule: liquidate all buildings back to the bank at half price first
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
      addLog(room, `💀 ${debtor.name} went bankrupt! ৳${estateCash}${bNote} and all unbuilt properties transferred to ${creditor.name}.`);
    } else {
      room.board.forEach(tile => {
        if (tile.ownerSeat === debtor.seat) {
          tile.ownerSeat = null;
          tile.mortgaged = false;
        }
      });
      addLog(room, `💀 ${debtor.name} went bankrupt and returned all assets to the bank.`);
    }
  } else {
    room.board.forEach(tile => {
      if (tile.ownerSeat === debtor.seat) {
        tile.ownerSeat = null;
        tile.mortgaged = false;
      }
    });
    addLog(room, `💀 ${debtor.name} went bankrupt to the bank! Properties are back on the market.`);
  }

  if (!checkGameOver(room)) {
    if (room.turnIndex === debtor.seat) {
      room.rolledDoubles = false;
      room.doublesCount = 0;
      advanceTurn(room);
    }
  }
}

function chargePlayer(room, player, amount, creditorSeat = null, resumePhase = 'END_TURN', pendingJailMove = 0) {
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
    executeBankruptcy(room, player, creditorSeat);
    return 'BANKRUPT';
  }

  // Never auto-bankrupt on timer during DEBT_RESOLUTION; deadline is null
  setPhase(room, 'DEBT_RESOLUTION', null);
  room.debt = {
    debtorSeat: player.seat,
    creditorSeat,
    amount,
    resumePhase,
    pendingJailMove
  };
  addLog(room, `⚠️ ${player.name} owes ৳${amount} (has ৳${player.cash}). Sell buildings or mortgage properties to raise funds!`);
  return 'DEBT';
}

function sendToJail(room, player) {
  player.pos = 10;
  player.inJail = true;
  player.jailTurns = 0;
  room.rolledDoubles = false;
  room.doublesCount = 0;
  setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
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
  const { preserveCard = false, isCardUtility = false } = opts;
  const tile = room.board[player.pos];
  if (!preserveCard) room.lastCard = null;

  if (tile.type === 'gotojail') {
    addLog(room, `🚓 ${player.name} caught wrong-way driving! Sent to Airport Rd Jam.`);
    sendToJail(room, player);
    return;
  }

  if (tile.type === 'tax') {
    addLog(room, `💸 ${player.name} landed on ${tile.name} (৳${tile.amount}).`);
    const status = chargePlayer(room, player, tile.amount, null, 'END_TURN');
    if (status === 'PAID') setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
    return;
  }

  if (tile.type === 'vaggo' || tile.type === 'samajik') {
    const card = drawCard(room, tile.type);
    room.lastCard = { deck: tile.name, text: card.text };
    addLog(room, `🎴 [${tile.name}] ${player.name}: ${card.text}`);

    if (card.action === 'cash') {
      if (card.amount >= 0) {
        player.cash += card.amount;
        setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
      } else {
        const status = chargePlayer(room, player, Math.abs(card.amount), null, 'END_TURN');
        if (status === 'PAID') setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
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
      setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
    } else if (card.action === 'jail') {
      sendToJail(room, player);
    } else if (card.action === 'move') {
      if (card.target < player.pos) {
        player.cash += 200;
        addLog(room, `💰 ${player.name} passed Padma Bridge GO and collected ৳200.`);
      }
      player.pos = card.target;
      resolveLanding(room, player, diceSum, { preserveCard: true });
    } else if (card.action === 'moveRel') {
      player.pos = (player.pos + card.steps + 40) % 40;
      resolveLanding(room, player, diceSum, { preserveCard: true });
    } else if (card.action === 'nearestUtility') {
      const utilities = [12, 28];
      let target = utilities.find(u => u > player.pos);
      if (target === undefined) {
        target = utilities[0];
        player.cash += 200;
        addLog(room, `💰 ${player.name} passed Padma Bridge GO and collected ৳200.`);
      }
      player.pos = target;
      resolveLanding(room, player, diceSum, { preserveCard: true, isCardUtility: true });
    } else if (card.action === 'repairs') {
      let total = 0;
      room.board.forEach(t => {
        if (t.ownerSeat === player.seat && t.houses > 0) {
          total += t.houses === 5 ? card.hotel : t.houses * card.house;
        }
      });
      if (total > 0) {
        addLog(room, `🔧 ${player.name} owes ৳${total} in building repairs.`);
        const status = chargePlayer(room, player, total, null, 'END_TURN');
        if (status === 'PAID') setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
      } else {
        setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
      }
    }
    return;
  }

  if (['property', 'transport', 'utility'].includes(tile.type)) {
    if (tile.ownerSeat === null) {
      setPhase(room, 'BUY_DECISION', TURN_TIMEOUT_MS);
    } else if (tile.ownerSeat !== player.seat && !tile.mortgaged) {
      const owner = room.players.find(p => p.seat === tile.ownerSeat);
      const rent = calculateRent(room, tile, diceSum, isCardUtility);
      addLog(room, `🏠 ${player.name} owes ৳${rent} rent to ${owner.name} for ${tile.name}.`);
      const status = chargePlayer(room, player, rent, owner.seat, 'END_TURN');
      if (status === 'PAID') setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
    } else {
      setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
    }
    return;
  }

  setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
}

function startAuction(room, tileId) {
  setPhase(room, 'AUCTION', AUCTION_START_MS);
  room.auction = {
    tileId,
    highestBid: 0,
    highestBidderSeat: null,
    passedSeats: []
  };
  addLog(room, `🔨 Auction started for ${room.board[tileId].name}! (Closes automatically when bidding stops)`);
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
  setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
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
  const current = room.players[room.turnIndex];

  if (current && room.rolledDoubles && !current.inJail && !current.bankrupt) {
    setPhase(room, 'ROLL', TURN_TIMEOUT_MS);
    addLog(room, `🎲 ${current.name} rolled doubles and gets another roll!`);
    return;
  }

  room.rolledDoubles = false;
  room.doublesCount = 0;
  const total = room.players.length;
  for (let i = 1; i <= total; i++) {
    const nextIdx = (room.turnIndex + i) % total;
    if (!room.players[nextIdx].bankrupt) {
      room.turnIndex = nextIdx;
      setPhase(room, 'ROLL', TURN_TIMEOUT_MS);
      return;
    }
  }
}

function migrateHostIfNeeded(room) {
  const host = room.players.find(p => p.seat === room.hostSeat);
  if (!host || !host.connected) {
    const nextConnected = room.players.find(p => p.connected && !p.bankrupt);
    if (nextConnected) {
      room.hostSeat = nextConnected.seat;
      addLog(room, `👑 ${nextConnected.name} is now the room host.`);
    }
  }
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
      s.emit('joined', { roomCode: room.code, seat: i, secret: p.secret });
    }
  });
  if (!room.players.some(p => p.seat === room.hostSeat) && room.players.length > 0) {
    room.hostSeat = 0;
  }
}

function sanitizeRoom(room) {
  return {
    code: room.code,
    hostSeat: room.hostSeat,
    started: room.started,
    players: room.players.map(p => ({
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
      disconnectedAt: p.disconnectedAt
    })),
    board: room.board,
    turnIndex: room.turnIndex,
    phase: room.phase,
    phaseDeadline: room.phaseDeadline,
    dice: room.dice,
    lastCard: room.lastCard,
    auction: room.auction,
    debt: room.debt ? {
      debtorSeat: room.debt.debtorSeat,
      creditorSeat: room.debt.creditorSeat,
      amount: room.debt.amount
    } : null,
    trade: room.trade,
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
    room.players.splice(playerIdx, 1);
    if (room.players.length === 0) {
      delete rooms[prevCode];
      return;
    }
    reindexLobbyPlayers(room);
    migrateHostIfNeeded(room);
    addLog(room, `${player.name} left the lobby.`);
    io.to(prevCode).emit('roomUpdate', sanitizeRoom(room));
  } else {
    player.connected = false;
    player.disconnectedAt = Date.now();
    migrateHostIfNeeded(room);
    if (intentional) {
      addLog(room, `${player.name} left the table.`);
    }
    io.to(prevCode).emit('roomUpdate', sanitizeRoom(room));
  }
}

// 1-second authoritative turn & auction timer loop
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach(code => {
    const room = rooms[code];
    if (!room || !room.started || !room.phaseDeadline || now < room.phaseDeadline) return;

    try {
      const current = room.players[room.turnIndex];
      if (room.phase === 'AUCTION') {
        finishAuction(room, true);
        io.to(code).emit('roomUpdate', sanitizeRoom(room));
      } else if (room.phase === 'BUY_DECISION' && current) {
        addLog(room, `⏱️ ${current.name} timed out on buy decision — sending to auction.`);
        startAuction(room, current.pos);
        io.to(code).emit('roomUpdate', sanitizeRoom(room));
      } else if (room.phase === 'END_TURN' && current) {
        addLog(room, `⏱️ ${current.name}'s turn auto-ended.`);
        advanceTurn(room);
        io.to(code).emit('roomUpdate', sanitizeRoom(room));
      } else if (room.phase === 'ROLL' && current) {
        addLog(room, `⏱️ ${current.name} was AFK — skipping turn.`);
        room.rolledDoubles = false;
        room.doublesCount = 0;
        advanceTurn(room);
        io.to(code).emit('roomUpdate', sanitizeRoom(room));
      }
    } catch (err) {
      console.error(`[Timer Error] room=${code}`, err);
      room.phaseDeadline = null;
    }
  });
}, 1000);

// Periodic cleanup of stale rooms and rate-limit map
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach(code => {
    const room = rooms[code];
    const idleMs = now - room.lastActivity;
    const allOffline = room.players.every(p => !p.connected);
    if ((room.phase === 'GAME_OVER' && idleMs > 15 * 60 * 1000) ||
        (allOffline && idleMs > 30 * 60 * 1000) ||
        idleMs > 3 * 60 * 60 * 1000) {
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
      socket.emit('errorMsg', 'Action failed due to a server error. Please try again.');
      const code = socket.data?.roomCode;
      if (code && rooms[code]) {
        io.to(code).emit('roomUpdate', sanitizeRoom(rooms[code]));
      }
    }
  });
}

io.on('connection', (socket) => {
  // Handle Socket.IO Connection State Recovery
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
    if (history.length >= 6) {
      return socket.emit('errorMsg', 'Too many rooms created. Wait a minute and try again.');
    }
    if (Object.keys(rooms).length >= 500) {
      return socket.emit('errorMsg', 'Server room capacity reached. Try again shortly.');
    }
    history.push(now);
    createRateMap.set(ip, history);

    leaveCurrentRoom(socket, { intentional: true });

    const token = ALLOWED_TOKENS.includes(data.token) ? data.token : ALLOWED_TOKENS[0];
    const name = sanitizeName(data.name, 'Player 1');
    const code = generateRoomCode();
    const secret = crypto.randomBytes(24).toString('hex');

    const player = {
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
      hostSeat: 0,
      started: false,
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
      auction: null,
      debt: null,
      trade: null,
      logSeq: 0,
      logs: [{ id: 1, msg: `Room ${code} created by ${player.name}.` }],
      winner: null,
      lastActivity: now
    };

    socket.join(code);
    socket.data = { roomCode: code, seat: 0 };
    socket.emit('joined', { roomCode: code, seat: 0, secret });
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
    const name = sanitizeName(data.name, `Player ${seat + 1}`);

    const player = {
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
    socket.emit('joined', { roomCode: code, seat, secret });
    io.to(code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'rejoinRoom', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const code = typeof data.roomCode === 'string' ? data.roomCode.toUpperCase().trim() : '';
    const secret = typeof data.secret === 'string' ? data.secret : '';

    const room = rooms[code];
    if (!room) return socket.emit('rejoinFailed', 'Room no longer exists.');

    // Match by secret ONLY so seat re-indexing after lobby kicks never locks out offline players
    const player = room.players.find(p => p.secret === secret);
    if (!player) return socket.emit('rejoinFailed', 'Invalid session credentials.');

    if (socket.data?.roomCode && socket.data.roomCode !== code) {
      leaveCurrentRoom(socket, { intentional: true });
    }

    // Evict any older tab/socket holding the same seat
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

    socket.join(code);
    socket.data = { roomCode: code, seat: player.seat };
    socket.emit('joined', { roomCode: code, seat: player.seat, secret: player.secret });
    io.to(code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'leaveRoom', (data, ack) => {
    const cb = typeof data === 'function' ? data : (typeof ack === 'function' ? ack : null);
    leaveCurrentRoom(socket, { intentional: true });
    if (cb) cb({ ok: true });
  });

  safeOn(socket, 'kickPlayer', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || room.started) return;
    if (socket.data.seat !== room.hostSeat) return;
    const targetSeat = Number.isInteger(data.targetSeat) ? data.targetSeat : -1;
    if (targetSeat === room.hostSeat) return;

    const idx = room.players.findIndex(p => p.seat === targetSeat);
    if (idx === -1) return;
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

    // Shuffle turn order
    for (let i = room.players.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [room.players[i], room.players[j]] = [room.players[j], room.players[i]];
    }

    reindexLobbyPlayers(room);
    room.started = true;
    room.turnIndex = 0;
    setPhase(room, 'ROLL', TURN_TIMEOUT_MS);
    addLog(room, `🚀 Game started! Turn order shuffled — ${room.players[0].name} goes first.`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'payJailFine', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase !== 'ROLL') return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat || !current.inJail) return;
    if (current.cash < 50) return socket.emit('errorMsg', 'Need ৳50 cash to pay bail.');

    current.cash -= 50;
    current.inJail = false;
    current.jailTurns = 0;
    addLog(room, `🔓 ${current.name} paid ৳50 fine and escaped Airport Rd Jam!`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'rollDice', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase !== 'ROLL') return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat || current.bankrupt) return;

    const d1 = crypto.randomInt(1, 7);
    const d2 = crypto.randomInt(1, 7);
    const sum = d1 + d2;
    const isDoubles = d1 === d2;
    room.dice = [d1, d2];

    if (current.inJail) {
      if (isDoubles) {
        current.inJail = false;
        current.jailTurns = 0;
        room.rolledDoubles = false;
        addLog(room, `🎲 ${current.name} rolled doubles (${d1}+${d2}) and escaped Jail!`);
        current.pos = (current.pos + sum) % 40;
        resolveLanding(room, current, sum);
      } else {
        current.jailTurns += 1;
        if (current.jailTurns >= 3) {
          addLog(room, `⏳ ${current.name} failed 3rd roll and owes mandatory ৳50 bail.`);
          const status = chargePlayer(room, current, 50, null, 'JAIL_RELEASE_MOVE', sum);
          if (status === 'PAID') {
            current.inJail = false;
            current.jailTurns = 0;
            current.pos = (current.pos + sum) % 40;
            resolveLanding(room, current, sum);
          }
        } else {
          addLog(room, `🚦 ${current.name} rolled ${d1}+${d2} and stays in Airport Rd Jam (${current.jailTurns}/3).`);
          setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
        }
      }
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
      return;
    }

    if (isDoubles) {
      room.doublesCount += 1;
      room.rolledDoubles = true;
      if (room.doublesCount >= 3) {
        addLog(room, `🚨 ${current.name} rolled 3 doubles in a row! Sent to Jail.`);
        sendToJail(room, current);
        io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
        return;
      }
    } else {
      room.rolledDoubles = false;
      room.doublesCount = 0;
    }

    const oldPos = current.pos;
    current.pos = (current.pos + sum) % 40;
    addLog(room, `🎲 ${current.name} rolled ${d1} + ${d2} = ${sum} → ${room.board[current.pos].name}`);

    if (current.pos < oldPos) {
      current.cash += 200;
      addLog(room, `💰 ${current.name} passed Padma Bridge GO and collected ৳200.`);
    }

    resolveLanding(room, current, sum);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'buyProperty', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'BUY_DECISION') return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat) return;

    const tile = room.board[current.pos];
    if (!tile || tile.ownerSeat !== null) return;
    if (current.cash < tile.price) {
      return socket.emit('errorMsg', `Need ৳${tile.price} cash. Mortgage/trade first or send to auction.`);
    }

    current.cash -= tile.price;
    tile.ownerSeat = current.seat;
    addLog(room, `📜 ${current.name} bought ${tile.name} for ৳${tile.price}!`);
    setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'declineProperty', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'BUY_DECISION') return;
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
      addLog(room, `${bidder.name} passed on the auction.`);
    }
    checkAuctionComplete(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'buildHouse', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || ['GAME_OVER', 'AUCTION'].includes(room.phase)) return;
    if (room.phase === 'DEBT_RESOLUTION' && room.debt?.debtorSeat !== socket.data.seat) return;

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
    const label = tile.houses === 5 ? 'a Luxury Hotel 🏨' : `Apartment #${tile.houses} 🏠`;
    addLog(room, `🏗️ ${player.name} built ${label} on ${tile.name} (-৳${tile.houseCost}).`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'sellHouse', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || ['GAME_OVER', 'AUCTION'].includes(room.phase)) return;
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
    addLog(room, `🏚️ ${player.name} sold a building on ${tile.name} (+৳${refund}).`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'toggleMortgage', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || ['GAME_OVER', 'AUCTION'].includes(room.phase)) return;
    if (room.phase === 'DEBT_RESOLUTION' && room.debt?.debtorSeat !== socket.data.seat) return;

    const player = room.players.find(p => p.seat === socket.data.seat);
    if (!player || player.bankrupt) return;
    const tileId = Number.isInteger(data.tileId) ? data.tileId : -1;
    const tile = room.board[tileId];
    if (!tile || tile.ownerSeat !== player.seat) return;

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
      addLog(room, `🏦 ${player.name} mortgaged ${tile.name} for +৳${val}.`);
    } else {
      const cost = Math.ceil(tile.price * 0.55);
      if (player.cash < cost) return socket.emit('errorMsg', `Need ৳${cost} to unmortgage.`);
      tile.mortgaged = false;
      player.cash -= cost;
      addLog(room, `🏦 ${player.name} unmortgaged ${tile.name} for -৳${cost}.`);
    }
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'payDebt', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'DEBT_RESOLUTION' || !room.debt) return;
    if (socket.data.seat !== room.debt.debtorSeat) return;

    const debtor = room.players.find(p => p.seat === room.debt.debtorSeat);
    if (!debtor || debtor.cash < room.debt.amount) {
      return socket.emit('errorMsg', `Still need ৳${room.debt.amount - (debtor?.cash || 0)} more cash.`);
    }

    const { creditorSeat, amount, resumePhase, pendingJailMove } = room.debt;
    debtor.cash -= amount;
    if (creditorSeat !== null) {
      const creditor = room.players.find(p => p.seat === creditorSeat && !p.bankrupt);
      if (creditor) creditor.cash += amount;
    }

    room.debt = null;
    addLog(room, `✅ ${debtor.name} settled the ৳${amount} debt!`);

    if (resumePhase === 'JAIL_RELEASE_MOVE' && pendingJailMove > 0) {
      debtor.inJail = false;
      debtor.jailTurns = 0;
      debtor.pos = (debtor.pos + pendingJailMove) % 40;
      resolveLanding(room, debtor, pendingJailMove);
    } else {
      setPhase(room, 'END_TURN', TURN_TIMEOUT_MS);
    }
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'declareBankruptcy', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'DEBT_RESOLUTION' || !room.debt) return;
    if (socket.data.seat !== room.debt.debtorSeat) return;

    const debtor = room.players.find(p => p.seat === room.debt.debtorSeat);
    const creditorSeat = room.debt.creditorSeat;
    room.debt = null;
    executeBankruptcy(room, debtor, creditorSeat);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'proposeTrade', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || !['ROLL', 'BUY_DECISION', 'END_TURN'].includes(room.phase)) return;
    if (room.trade) return socket.emit('errorMsg', 'Another trade proposal is already pending.');

    const fromSeat = socket.data.seat;
    const toSeat = Number.isInteger(data.toSeat) ? data.toSeat : -1;
    if (fromSeat === toSeat) return;

    const fromP = room.players.find(p => p.seat === fromSeat && !p.bankrupt);
    const toP = room.players.find(p => p.seat === toSeat && !p.bankrupt);
    if (!fromP || !toP) return;

    const offerCash = Number.isInteger(data.offerCash) && data.offerCash >= 0 ? data.offerCash : 0;
    const requestCash = Number.isInteger(data.requestCash) && data.requestCash >= 0 ? data.requestCash : 0;
    if (offerCash > fromP.cash || requestCash > toP.cash) {
      return socket.emit('errorMsg', 'Cash amount exceeds available balance.');
    }

    const offerTiles = Array.isArray(data.offerTiles)
      ? [...new Set(data.offerTiles.filter(id => Number.isInteger(id) && id >= 0 && id < 40))]
      : [];
    const requestTiles = Array.isArray(data.requestTiles)
      ? [...new Set(data.requestTiles.filter(id => Number.isInteger(id) && id >= 0 && id < 40))]
      : [];

    if (!offerTiles.every(id => isTileTradable(room, id, fromSeat)) ||
        !requestTiles.every(id => isTileTradable(room, id, toSeat))) {
      return socket.emit('errorMsg', 'Traded properties must be owned and have zero buildings in their color group.');
    }

    if (offerCash === 0 && requestCash === 0 && offerTiles.length === 0 && requestTiles.length === 0) {
      return socket.emit('errorMsg', 'Select cash or properties to trade.');
    }

    room.trade = { fromSeat, toSeat, offerCash, offerTiles, requestCash, requestTiles };
    addLog(room, `🤝 ${fromP.name} sent a trade offer to ${toP.name}.`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'respondTrade', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.trade) return;
    if (!room.started || !['ROLL', 'BUY_DECISION', 'END_TURN'].includes(room.phase)) {
      room.trade = null;
      io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
      return socket.emit('errorMsg', 'Trades cannot be completed during auctions, debt resolution, or game over.');
    }
    if (socket.data.seat !== room.trade.toSeat) return;

    const { fromSeat, toSeat, offerCash, offerTiles, requestCash, requestTiles } = room.trade;
    const fromP = room.players.find(p => p.seat === fromSeat && !p.bankrupt);
    const toP = room.players.find(p => p.seat === toSeat && !p.bankrupt);
    room.trade = null;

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
      return socket.emit('errorMsg', 'Cannot skip during debt resolution — wait for the player to reconnect.');
    }

    const current = room.players[room.turnIndex];
    if (!current || current.connected) return;

    const offlineMs = Date.now() - (current.disconnectedAt || 0);
    if (offlineMs < DISCONNECT_GRACE_MS) {
      return socket.emit('errorMsg', `Wait ${Math.ceil((DISCONNECT_GRACE_MS - offlineMs) / 1000)}s before skipping disconnected player.`);
    }

    if (room.phase === 'BUY_DECISION') {
      addLog(room, `⏭️ Offline player ${current.name} skipped on purchase — starting auction.`);
      startAuction(room, current.pos);
    } else {
      addLog(room, `⏭️ Skipped disconnected player ${current.name}'s turn.`);
      room.rolledDoubles = false;
      room.doublesCount = 0;
      advanceTurn(room);
    }
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'endTurn', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'END_TURN') return;
    const current = room.players[room.turnIndex];
    if (!current || current.seat !== socket.data.seat) return;

    advanceTurn(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  safeOn(socket, 'disconnect', () => {
    const { roomCode, seat } = socket.data || {};
    const room = rooms[roomCode];
    if (!room) return;
    const player = room.players.find(p => p.seat === seat);
    if (player && player.socketId === socket.id) {
      player.connected = false;
      player.disconnectedAt = Date.now();
      migrateHostIfNeeded(room);
      // Do NOT auto-pass from auctions on disconnect — auction countdown handles inactivity cleanly
      io.to(roomCode).emit('roomUpdate', sanitizeRoom(room));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Dhaka Tycoon server running on port ${PORT}`);
});
