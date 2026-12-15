const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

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
  { text: 'Advance to Gulshan Avenue!', action: 'move', target: 39 }
];

const SAMAJIK_CARDS = [
  { text: 'Eid Salami from elders! Collect ৳25 from every player.', action: 'collectAll', amount: 25 },
  { text: 'Freelance remittance bonus arrived! Collect ৳150.', action: 'cash', amount: 150 },
  { text: 'Paid annual Dhaka City Corporation holding tax. Pay ৳100.', action: 'cash', amount: -100 },
  { text: 'Won a local cricket tournament bet! Collect ৳100.', action: 'cash', amount: 100 },
  { text: 'Traffic sergeant fined you for wrong lane. Go directly to Jail.', action: 'jail' },
  { text: 'DESCO overcharged your meter bill. Pay ৳50.', action: 'cash', amount: -50 },
  { text: 'Sold old electronics at Multiplan Center. Collect ৳75.', action: 'cash', amount: 75 },
  { text: 'Advance to Padma Bridge GO and collect ৳200.', action: 'move', target: 0 }
];

const PLAYER_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];
const rooms = {};

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms[code] ? generateRoomCode() : code;
}

function createFreshBoard() {
  return BOARD_TEMPLATE.map(t => ({
    ...t,
    owner: null,
    houses: 0, // 0-4 = apartments, 5 = luxury hotel
    mortgaged: false
  }));
}

function addLog(room, msg) {
  room.logs.unshift({ time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), msg });
  if (room.logs.length > 35) room.logs.pop();
}

function sendToJail(room, player) {
  player.pos = 10;
  player.inJail = true;
  player.jailTurns = 0;
  room.rolledDoubles = false;
  room.doublesCount = 0;
  room.phase = 'END_TURN';
}

function chargePlayer(room, player, amount, creditorId = null) {
  if (player.cash >= amount) {
    player.cash -= amount;
    if (creditorId) {
      const creditor = room.players.find(p => p.id === creditorId);
      if (creditor && !creditor.bankrupt) creditor.cash += amount;
    }
    return true;
  } else {
    const paid = Math.max(0, player.cash);
    if (creditorId) {
      const creditor = room.players.find(p => p.id === creditorId);
      if (creditor && !creditor.bankrupt) creditor.cash += paid;
    }
    player.cash = 0;
    player.bankrupt = true;
    room.board.forEach(tile => {
      if (tile.owner === player.id) {
        tile.owner = null;
        tile.houses = 0;
        tile.mortgaged = false;
      }
    });
    addLog(room, `💀 ${player.name} went bankrupt and is out!`);
    const alive = room.players.filter(p => !p.bankrupt);
    if (alive.length === 1) {
      room.phase = 'GAME_OVER';
      room.winner = alive[0];
      addLog(room, `🏆 ${alive[0].name} wins Dhaka Tycoon!`);
    }
    return false;
  }
}

function calculateRent(room, tile, diceSum) {
  if (!tile.owner || tile.mortgaged) return 0;
  if (tile.type === 'property') {
    if (tile.houses > 0) return tile.rents[tile.houses];
    const groupTiles = room.board.filter(t => t.group === tile.group);
    const ownsAll = groupTiles.every(t => t.owner === tile.owner && !t.mortgaged);
    return ownsAll ? tile.rents[0] * 2 : tile.rents[0];
  }
  if (tile.type === 'transport') {
    const count = room.board.filter(t => t.type === 'transport' && t.owner === tile.owner && !t.mortgaged).length;
    return 25 * Math.pow(2, count - 1);
  }
  if (tile.type === 'utility') {
    const count = room.board.filter(t => t.type === 'utility' && t.owner === tile.owner && !t.mortgaged).length;
    return diceSum * (count >= 2 ? 10 : 4);
  }
  return 0;
}

function resolveLanding(room, player, diceSum) {
  const tile = room.board[player.pos];
  room.lastCard = null;

  if (tile.type === 'gotojail') {
    addLog(room, `🚓 ${player.name} caught wrong-way driving! Sent to Airport Rd Jam.`);
    sendToJail(room, player);
    return;
  }

  if (tile.type === 'tax') {
    addLog(room, `💸 ${player.name} paid ৳${tile.amount} for ${tile.name}.`);
    chargePlayer(room, player, tile.amount);
    if (room.phase !== 'GAME_OVER') room.phase = 'END_TURN';
    return;
  }

  if (tile.type === 'vaggo' || tile.type === 'samajik') {
    const deck = tile.type === 'vaggo' ? VAGGO_CARDS : SAMAJIK_CARDS;
    const card = deck[Math.floor(Math.random() * deck.length)];
    room.lastCard = { deck: tile.name, text: card.text };
    addLog(room, `🎴 [${tile.name}] ${player.name}: ${card.text}`);

    if (card.action === 'cash') {
      if (card.amount >= 0) player.cash += card.amount;
      else chargePlayer(room, player, Math.abs(card.amount));
      if (room.phase !== 'GAME_OVER') room.phase = 'END_TURN';
    } else if (card.action === 'collectAll') {
      room.players.forEach(p => {
        if (p.id !== player.id && !p.bankrupt) {
          chargePlayer(room, p, card.amount, player.id);
        }
      });
      if (room.phase !== 'GAME_OVER') room.phase = 'END_TURN';
    } else if (card.action === 'jail') {
      sendToJail(room, player);
    } else if (card.action === 'move') {
      if (card.target < player.pos) {
        player.cash += 200;
        addLog(room, `💰 ${player.name} passed Padma Bridge GO and collected ৳200.`);
      }
      player.pos = card.target;
      resolveLanding(room, player, diceSum);
    } else if (card.action === 'moveRel') {
      player.pos = (player.pos + card.steps + 40) % 40;
      resolveLanding(room, player, diceSum);
    } else if (card.action === 'repairs') {
      let total = 0;
      room.board.forEach(t => {
        if (t.owner === player.id && t.houses > 0) {
          total += t.houses === 5 ? card.hotel : t.houses * card.house;
        }
      });
      if (total > 0) {
        addLog(room, `🔧 ${player.name} paid ৳${total} in building repairs.`);
        chargePlayer(room, player, total);
      }
      if (room.phase !== 'GAME_OVER') room.phase = 'END_TURN';
    }
    return;
  }

  if (['property', 'transport', 'utility'].includes(tile.type)) {
    if (!tile.owner) {
      if (player.cash >= tile.price) {
        room.phase = 'BUY_DECISION';
      } else {
        addLog(room, `${player.name} landed on ${tile.name} (৳${tile.price}) but cannot afford it.`);
        room.phase = 'END_TURN';
      }
    } else if (tile.owner !== player.id && !tile.mortgaged) {
      const owner = room.players.find(p => p.id === tile.owner);
      const rent = calculateRent(room, tile, diceSum);
      addLog(room, `🏠 ${player.name} paid ৳${rent} rent to ${owner.name} for ${tile.name}.`);
      chargePlayer(room, player, rent, owner.id);
      if (room.phase !== 'GAME_OVER') room.phase = 'END_TURN';
    } else {
      room.phase = 'END_TURN';
    }
    return;
  }

  room.phase = 'END_TURN';
}

function advanceTurn(room) {
  if (room.phase === 'GAME_OVER') return;
  const current = room.players[room.turnIndex];

  if (room.rolledDoubles && !current.inJail && !current.bankrupt) {
    room.phase = 'ROLL';
    addLog(room, `🎲 ${current.name} rolled doubles and gets another roll!`);
    return;
  }

  room.rolledDoubles = false;
  room.doublesCount = 0;
  do {
    room.turnIndex = (room.turnIndex + 1) % room.players.length;
  } while (room.players[room.turnIndex].bankrupt);

  room.phase = 'ROLL';
}

function sanitizeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    started: room.started,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      token: p.token,
      color: p.color,
      cash: p.cash,
      pos: p.pos,
      inJail: p.inJail,
      jailTurns: p.jailTurns,
      bankrupt: p.bankrupt,
      connected: p.connected
    })),
    board: room.board,
    turnIndex: room.turnIndex,
    phase: room.phase,
    dice: room.dice,
    lastCard: room.lastCard,
    logs: room.logs,
    winner: room.winner
  };
}

io.on('connection', (socket) => {
  socket.on('createRoom', ({ playerId, name, token }) => {
    const code = generateRoomCode();
    const player = {
      id: playerId,
      socketId: socket.id,
      name: (name || 'Player 1').trim().slice(0, 16),
      token: token || '🛺',
      color: PLAYER_COLORS[0],
      cash: 1500,
      pos: 0,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      connected: true
    };
    rooms[code] = {
      code,
      hostId: playerId,
      started: false,
      players: [player],
      board: createFreshBoard(),
      turnIndex: 0,
      phase: 'LOBBY',
      dice: [1, 1],
      rolledDoubles: false,
      doublesCount: 0,
      lastCard: null,
      logs: [{ time: '', msg: `Room ${code} created by ${player.name}.` }],
      winner: null
    };
    socket.join(code);
    socket.data = { roomCode: code, playerId };
    socket.emit('joined', { roomCode: code, playerId });
    io.to(code).emit('roomUpdate', sanitizeRoom(rooms[code]));
  });

  socket.on('joinRoom', ({ roomCode, playerId, name, token }) => {
    const code = (roomCode || '').toUpperCase().trim();
    const room = rooms[code];
    if (!room) return socket.emit('errorMsg', 'Room not found.');

    const existing = room.players.find(p => p.id === playerId);
    if (existing) {
      existing.socketId = socket.id;
      existing.connected = true;
      socket.join(code);
      socket.data = { roomCode: code, playerId };
      socket.emit('joined', { roomCode: code, playerId });
      io.to(code).emit('roomUpdate', sanitizeRoom(room));
      return;
    }

    if (room.started) return socket.emit('errorMsg', 'Game already in progress.');
    if (room.players.length >= 6) return socket.emit('errorMsg', 'Room is full (max 6 players).');
    if (room.players.some(p => p.token === token)) {
      return socket.emit('errorMsg', 'That token is already taken.');
    }

    const player = {
      id: playerId,
      socketId: socket.id,
      name: (name || `Player ${room.players.length + 1}`).trim().slice(0, 16),
      token: token || '🐯',
      color: PLAYER_COLORS[room.players.length % PLAYER_COLORS.length],
      cash: 1500,
      pos: 0,
      inJail: false,
      jailTurns: 0,
      bankrupt: false,
      connected: true
    };
    room.players.push(player);
    addLog(room, `${player.token} ${player.name} joined the lobby.`);
    socket.join(code);
    socket.data = { roomCode: code, playerId };
    socket.emit('joined', { roomCode: code, playerId });
    io.to(code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('startGame', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.started) return;
    if (room.hostId !== socket.data.playerId) return;
    if (room.players.length < 2) return socket.emit('errorMsg', 'Need at least 2 players to start.');

    room.started = true;
    room.phase = 'ROLL';
    addLog(room, `🚀 Game started! ${room.players[0].name}'s turn.`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('payJailFine', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase !== 'ROLL') return;
    const current = room.players[room.turnIndex];
    if (current.id !== socket.data.playerId || !current.inJail) return;
    if (current.cash < 50) return socket.emit('errorMsg', 'Not enough cash to pay ৳50 bail.');

    current.cash -= 50;
    current.inJail = false;
    current.jailTurns = 0;
    addLog(room, `🔓 ${current.name} paid ৳50 fine and escaped Airport Rd Jam!`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('rollDice', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase !== 'ROLL') return;
    const current = room.players[room.turnIndex];
    if (current.id !== socket.data.playerId) return;

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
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
          addLog(room, `⏳ ${current.name} failed 3rd roll, paid mandatory ৳50 fine, and moved ${sum}.`);
          chargePlayer(room, current, 50);
          if (room.phase !== 'GAME_OVER') {
            current.inJail = false;
            current.jailTurns = 0;
            current.pos = (current.pos + sum) % 40;
            resolveLanding(room, current, sum);
          }
        } else {
          addLog(room, `🚦 ${current.name} rolled ${d1}+${d2} and stays in Airport Rd Jam (${current.jailTurns}/3).`);
          room.phase = 'END_TURN';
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

  socket.on('buyProperty', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'BUY_DECISION') return;
    const current = room.players[room.turnIndex];
    if (current.id !== socket.data.playerId) return;

    const tile = room.board[current.pos];
    if (tile.owner || current.cash < tile.price) return;

    current.cash -= tile.price;
    tile.owner = current.id;
    addLog(room, `📜 ${current.name} bought ${tile.name} for ৳${tile.price}!`);
    room.phase = 'END_TURN';
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('declineProperty', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'BUY_DECISION') return;
    const current = room.players[room.turnIndex];
    if (current.id !== socket.data.playerId) return;

    addLog(room, `${current.name} passed on buying ${room.board[current.pos].name}.`);
    room.phase = 'END_TURN';
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('buildHouse', ({ tileId }) => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase === 'GAME_OVER') return;
    const current = room.players[room.turnIndex];
    if (current.id !== socket.data.playerId) return;

    const tile = room.board[tileId];
    if (!tile || tile.type !== 'property' || tile.owner !== current.id || tile.mortgaged) return;
    if (tile.houses >= 5) return socket.emit('errorMsg', 'Maximum upgrade (Luxury Hotel) already built.');

    const groupTiles = room.board.filter(t => t.group === tile.group);
    if (!groupTiles.every(t => t.owner === current.id && !t.mortgaged)) {
      return socket.emit('errorMsg', 'You must own all unmortgaged properties in this color group first.');
    }
    const minHouses = Math.min(...groupTiles.map(t => t.houses));
    if (tile.houses > minHouses) {
      return socket.emit('errorMsg', 'Build evenly across the color group.');
    }
    if (current.cash < tile.houseCost) {
      return socket.emit('errorMsg', `Need ৳${tile.houseCost} to build here.`);
    }

    current.cash -= tile.houseCost;
    tile.houses += 1;
    const label = tile.houses === 5 ? 'a Luxury Hotel 🏨' : `Apartment #${tile.houses} 🏠`;
    addLog(room, `🏗️ ${current.name} built ${label} on ${tile.name} (-৳${tile.houseCost}).`);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('toggleMortgage', ({ tileId }) => {
    const room = rooms[socket.data?.roomCode];
    if (!room || !room.started || room.phase === 'GAME_OVER') return;
    const current = room.players[room.turnIndex];
    if (current.id !== socket.data.playerId) return;

    const tile = room.board[tileId];
    if (!tile || tile.owner !== current.id) return;
    if (tile.houses > 0) return socket.emit('errorMsg', 'Cannot mortgage a property with buildings.');

    if (!tile.mortgaged) {
      const val = Math.floor(tile.price / 2);
      tile.mortgaged = true;
      current.cash += val;
      addLog(room, `🏦 ${current.name} mortgaged ${tile.name} for +৳${val}.`);
    } else {
      const cost = Math.ceil(tile.price * 0.55);
      if (current.cash < cost) return socket.emit('errorMsg', `Need ৳${cost} to unmortgage.`);
      tile.mortgaged = false;
      current.cash -= cost;
      addLog(room, `🏦 ${current.name} unmortgaged ${tile.name} for -৳${cost}.`);
    }
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('endTurn', () => {
    const room = rooms[socket.data?.roomCode];
    if (!room || room.phase !== 'END_TURN') return;
    const current = room.players[room.turnIndex];
    if (current.id !== socket.data.playerId) return;

    advanceTurn(room);
    io.to(room.code).emit('roomUpdate', sanitizeRoom(room));
  });

  socket.on('disconnect', () => {
    const { roomCode, playerId } = socket.data || {};
    const room = rooms[roomCode];
    if (!room) return;
    const player = room.players.find(p => p.id === playerId);
    if (player) {
      player.connected = false;
      io.to(roomCode).emit('roomUpdate', sanitizeRoom(room));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Dhaka Tycoon server running on port ${PORT}`);
});