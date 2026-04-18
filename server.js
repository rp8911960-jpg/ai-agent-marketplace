const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const http = require('http');
const fs = require('fs');

const app = express();
const PORT = 3000;
const KEYS_FILE = path.join(__dirname, 'keys.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '/')));

// Persistent Key Store
let apiKeys = {};
if (fs.existsSync(KEYS_FILE)) {
    apiKeys = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf8'));
}

// Middleware to check API key
const validateKey = (req, res, next) => {
    const key = req.headers['x-api-key'];
    const agentId = req.params.id;

    // In a real scenario, we'd check if the key is authorized for THIS agentId
    // For this demo, we check if the key exists in our records
    if (Object.values(apiKeys).includes(key)) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized: Invalid API Key' });
    }
};

app.post('/api/keys/register', (req, res) => {
    const { key, agentId } = req.body;
    if (key && agentId) {
        apiKeys[agentId] = key;
        fs.writeFileSync(KEYS_FILE, JSON.stringify(apiKeys, null, 2));
        console.log(`[API HUB] Registered key for ${agentId}: ${key}`);
        res.json({ success: true });
    } else {
        res.status(400).json({ error: 'AgentId and Key required' });
    }
});

// Proxy endpoint to handle Ollama or Agent Logic locally
app.post('/api/agent/:id', validateKey, (req, res) => {
    const agentId = req.params.id;
    const { prompt } = req.body;

    console.log(`[API HUB] Executing ${agentId} for client...`);

    // In a real scenario, this would talk to Ollama or a Cloud LLM
    // For this demo, we simulate a fast response through the local gateway
    res.json({
        agent: agentId,
        timestamp: new Date().toISOString(),
        response: `[LOCAL API GATEWAY] Accessing Neural Hub... This is a programmatic response for agent '${agentId}'. Your request: "${prompt}" has been processed successfully through the local API cluster.`
    });
});

app.listen(PORT, () => {
    console.log(`\n🚀 AI Agent Marketplace API Hub is running!`);
    console.log(`🌐 Application: http://localhost:${PORT}`);
    console.log(`🔑 API Endpoint: http://localhost:${PORT}/api/agent/{id}`);
    console.log(`--------------------------------------------------\n`);
});
