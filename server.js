const express = require('express');
const bodyParser = require('body-parser');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json({ verify: verifyRequestSignature }));
app.use(bodyParser.urlencoded({ extended: true }));

// Store received webhooks for debugging
const receivedWebhooks = [];
const MAX_WEBHOOKS_STORED = 50;

// Optional: Webhook signature verification (useful for GitHub, Stripe, etc.)
function verifyRequestSignature(req, res, buf, encoding) {
  const signature = req.headers['x-hub-signature-256'] || 
                   req.headers['x-signature'] ||
                   req.headers['stripe-signature'];
  
  if (signature) {
    // For demonstration - in real scenarios, verify against your secret
    console.log(`Received signature: ${signature}`);
  }
}

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Webhook Testing Server',
    endpoints: {
      webhook: 'POST /webhook',
      webhooks: 'GET /webhooks (view received webhooks)',
      health: 'GET /health'
    }
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Main webhook endpoint
app.post('/webhook', (req, res) => {
  const webhookData = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    headers: req.headers,
    body: req.body,
    query: req.query,
    method: req.method,
    url: req.url
  };

  // Store the webhook
  receivedWebhooks.unshift(webhookData);
  if (receivedWebhooks.length > MAX_WEBHOOKS_STORED) {
    receivedWebhooks.pop();
  }

  console.log('=== WEBHOOK RECEIVED ===');
  console.log('Timestamp:', webhookData.timestamp);
  console.log('Headers:', webhookData.headers);
  console.log('Body:', JSON.stringify(webhookData.body, null, 2));
  console.log('========================');

  // Send response
  res.status(200).json({
    status: 'success',
    message: 'Webhook received successfully',
    webhookId: webhookData.id,
    receivedAt: webhookData.timestamp
  });
});

// Get all received webhooks
app.get('/webhooks', (req, res) => {
  res.json({
    count: receivedWebhooks.length,
    webhooks: receivedWebhooks
  });
});

// Get specific webhook by ID
app.get('/webhooks/:id', (req, res) => {
  const webhook = receivedWebhooks.find(w => w.id === req.params.id);
  if (!webhook) {
    return res.status(404).json({ error: 'Webhook not found' });
  }
  res.json(webhook);
});

// Clear all webhooks
app.delete('/webhooks', (req, res) => {
  const count = receivedWebhooks.length;
  receivedWebhooks.length = 0;
  res.json({ message: `Cleared ${count} webhooks` });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Webhook testing server running on port ${PORT}`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log(`📋 Endpoints:`);
  console.log(`   - POST http://localhost:${PORT}/webhook`);
  console.log(`   - GET  http://localhost:${PORT}/webhooks`);
  console.log(`   - GET  http://localhost:${PORT}/health`);
});

module.exports = app;