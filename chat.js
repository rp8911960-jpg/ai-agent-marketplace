const readline = require('readline');
const fs = require('fs');
const path = require('path');
const http = require('http');

const KEYS_FILE = path.join(__dirname, 'keys.json');
const API_URL = 'http://localhost:3000';

function getAgentInfo(agentId) {
  const keys = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf8'));
  return keys[agentId];
}

async function askAgent(agentId, key, prompt) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ prompt });
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: `/api/agent/${agentId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': key,
        'Content-Length': data.length
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (d) => body += d);
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve(JSON.parse(body).response);
        } else {
          reject(new Error(`API Error: ${res.statusCode} - ${body}`));
        }
      });
    });

    req.on('error', (e) => reject(e));
    req.write(data);
    req.end();
  });
}

async function start() {
  const agentId = process.argv[2];
  
  if (!agentId) {
    console.log('\x1b[31m%s\x1b[0m', 'Error: Please specify an agent ID (e.g., node chat.js code)');
    process.exit(1);
  }

  if (!fs.existsSync(KEYS_FILE)) {
    console.log('\x1b[31m%s\x1b[0m', 'Error: No API keys found. Please purchase an agent in the marketplace first.');
    process.exit(1);
  }

  const key = getAgentInfo(agentId);
  if (!key) {
    console.log('\x1b[31m%s\x1b[0m', `Error: No registered key found for agent '${agentId}'.`);
    process.exit(1);
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `\x1b[35m[${agentId.toUpperCase()}]\x1b[0m > `
  });

  console.log('\x1b[36m%s\x1b[0m', `\n🚀 Connected to Local AI Agent: ${agentId}`);
  console.log('\x1b[90m%s\x1b[0m', 'Type "exit" or "quit" to disconnect.\n');

  rl.prompt();

  rl.on('line', async (line) => {
    const input = line.trim();
    if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
      console.log('\x1b[90m%s\x1b[0m', '\nTerminating neural link...');
      process.exit(0);
    }

    if (input) {
      process.stdout.write('\x1b[90mThinking...\x1b[0m');
      try {
        const response = await askAgent(agentId, key, input);
        readline.cursorTo(process.stdout, 0);
        process.stdout.write('\r' + ' '.repeat(20) + '\r'); // Clear thinking line
        console.log(`\x1b[32mAgent:\x1b[0m ${response}\n`);
      } catch (e) {
        readline.cursorTo(process.stdout, 0);
        console.log('\x1b[31m%s\x1b[0m', `\nError: ${e.message}\n`);
      }
    }
    
    rl.prompt();
  }).on('close', () => {
    console.log('\x1b[90m%s\x1b[0m', '\nConnection closed.');
    process.exit(0);
  });
}

start();
