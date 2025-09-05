# Phase 3C: Integration Build (Parallel)

## Objective
Build platform-specific integration connectors with OAuth flows, API wrappers, and webhook handlers for all client-required external platforms.

## Context
You are the Integration Builder agent executing in parallel with Frontend and Backend builders. You create the critical bridge between the client's automation system and their existing platforms.

## Input
- **Primary**: `/clients/{client-name}/02-architecture/` (integration specifications)
- **Reference**: `/clients/{client-name}/01-requirements.json` (platform requirements)

## Build Specifications

### 1. Integration Architecture Foundation
Create standardized integration framework:

**Base Integration Class**:
```javascript
// integrations/base/BaseIntegration.js
class BaseIntegration {
  constructor(credentials) {
    this.credentials = credentials;
    this.rateLimiter = new RateLimiter(this.getRateLimit());
    this.retryConfig = this.getRetryConfig();
  }

  // Abstract methods to be implemented by platform integrations
  async authenticate() { throw new Error('Not implemented'); }
  async validateConnection() { throw new Error('Not implemented'); }
  async fetchData(params = {}) { throw new Error('Not implemented'); }
  async syncData(data) { throw new Error('Not implemented'); }
  async processWebhook(payload) { throw new Error('Not implemented'); }

  // Common functionality
  async makeRequest(endpoint, options = {}) {
    await this.rateLimiter.checkLimit();
    
    try {
      const response = await this.executeRequest(endpoint, options);
      return this.handleResponse(response);
    } catch (error) {
      return this.handleError(error);
    }
  }

  async executeWithRetry(operation) {
    for (let attempt = 1; attempt <= this.retryConfig.maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        if (attempt === this.retryConfig.maxAttempts) throw error;
        await this.delay(this.retryConfig.backoffMs * attempt);
      }
    }
  }

  getRateLimit() { return { requests: 100, window: 60000 }; } // Default 100/min
  getRetryConfig() { return { maxAttempts: 3, backoffMs: 1000 }; }
}

module.exports = BaseIntegration;
```

### 2. Platform-Specific Integrations
Build connectors for each required platform:

**HubSpot Integration Example**:
```javascript
// integrations/hubspot/HubSpotIntegration.js
const BaseIntegration = require('../base/BaseIntegration');
const axios = require('axios');

class HubSpotIntegration extends BaseIntegration {
  constructor(credentials) {
    super(credentials);
    this.baseURL = 'https://api.hubapi.com';
    this.accessToken = credentials.accessToken;
  }

  async authenticate() {
    if (this.credentials.refreshToken) {
      return await this.refreshAccessToken();
    }
    throw new Error('No valid authentication credentials');
  }

  async validateConnection() {
    try {
      const response = await this.makeRequest('/account-info/v3/details');
      return { valid: true, accountId: response.portalId };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  async fetchContacts(params = {}) {
    const { limit = 100, after, properties } = params;
    
    const queryParams = new URLSearchParams({
      limit: limit.toString(),
      ...(after && { after }),
      ...(properties && { properties: properties.join(',') })
    });

    return await this.makeRequest(`/crm/v3/objects/contacts?${queryParams}`);
  }

  async createContact(contactData) {
    const payload = {
      properties: this.mapContactFields(contactData)
    };

    return await this.makeRequest('/crm/v3/objects/contacts', {
      method: 'POST',
      data: payload
    });
  }

  async updateContact(contactId, updateData) {
    const payload = {
      properties: this.mapContactFields(updateData)
    };

    return await this.makeRequest(`/crm/v3/objects/contacts/${contactId}`, {
      method: 'PATCH',
      data: payload
    });
  }

  async processWebhook(payload) {
    const { subscriptionType, objectId, eventType } = payload[0];
    
    switch (subscriptionType) {
      case 'contact.creation':
        return await this.handleContactCreated(objectId);
      case 'contact.propertyChange':
        return await this.handleContactUpdated(objectId, payload[0].propertyName);
      default:
        console.log(`Unhandled webhook type: ${subscriptionType}`);
        return { processed: false };
    }
  }

  // Platform-specific field mapping
  mapContactFields(data) {
    const mapping = {
      firstName: 'firstname',
      lastName: 'lastname',
      email: 'email',
      phone: 'phone',
      company: 'company',
      jobTitle: 'jobtitle'
    };

    const mapped = {};
    Object.entries(data).forEach(([key, value]) => {
      const hubspotField = mapping[key] || key;
      mapped[hubspotField] = value;
    });

    return mapped;
  }

  getRateLimit() { return { requests: 100, window: 10000 }; } // 100 per 10 seconds
}

module.exports = HubSpotIntegration;
```

**Gmail Integration Example**:
```javascript
// integrations/gmail/GmailIntegration.js
const BaseIntegration = require('../base/BaseIntegration');
const { google } = require('googleapis');

class GmailIntegration extends BaseIntegration {
  constructor(credentials) {
    super(credentials);
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GMAIL_CLIENT_ID,
      process.env.GMAIL_CLIENT_SECRET,
      process.env.GMAIL_REDIRECT_URI
    );
    
    this.oauth2Client.setCredentials({
      access_token: credentials.accessToken,
      refresh_token: credentials.refreshToken
    });
    
    this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  async validateConnection() {
    try {
      const profile = await this.gmail.users.getProfile({ userId: 'me' });
      return { valid: true, email: profile.data.emailAddress };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  async sendEmail({ to, subject, body, isHtml = false }) {
    const message = this.createEmailMessage({
      to,
      subject,
      body: isHtml ? body : undefined,
      text: !isHtml ? body : undefined
    });

    return await this.gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw: message }
    });
  }

  async getEmails(params = {}) {
    const { maxResults = 50, query, labelIds } = params;
    
    const response = await this.gmail.users.messages.list({
      userId: 'me',
      maxResults,
      q: query,
      labelIds
    });

    // Fetch full message details for each email
    const emails = await Promise.all(
      response.data.messages.map(async (message) => {
        const full = await this.gmail.users.messages.get({
          userId: 'me',
          id: message.id
        });
        return this.parseEmailMessage(full.data);
      })
    );

    return emails;
  }

  createEmailMessage({ to, subject, text, body }) {
    const messageParts = [
      `To: ${to}`,
      `Subject: ${subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=utf-8',
      '',
      body || text
    ];

    const message = messageParts.join('\n');
    return Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  }

  parseEmailMessage(message) {
    const headers = message.payload.headers;
    const getHeader = (name) => headers.find(h => h.name === name)?.value;

    return {
      id: message.id,
      threadId: message.threadId,
      from: getHeader('From'),
      to: getHeader('To'),
      subject: getHeader('Subject'),
      date: getHeader('Date'),
      body: this.extractEmailBody(message.payload),
      snippet: message.snippet
    };
  }
}

module.exports = GmailIntegration;
```

### 3. OAuth Authentication Flows
Implement secure OAuth handling:

**OAuth Service**:
```javascript
// integrations/oauth/OAuthService.js
class OAuthService {
  constructor() {
    this.providers = {
      hubspot: {
        authURL: 'https://app.hubspot.com/oauth/authorize',
        tokenURL: 'https://api.hubapi.com/oauth/v1/token',
        scopes: ['crm.objects.contacts.read', 'crm.objects.contacts.write']
      },
      gmail: {
        authURL: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenURL: 'https://oauth2.googleapis.com/token',
        scopes: ['https://www.googleapis.com/auth/gmail.modify']
      }
    };
  }

  generateAuthURL(provider, userId, state) {
    const config = this.providers[provider];
    const params = new URLSearchParams({
      client_id: this.getClientId(provider),
      redirect_uri: this.getRedirectURI(provider),
      scope: config.scopes.join(' '),
      response_type: 'code',
      state: `${userId}:${provider}:${state}`,
      access_type: 'offline',
      prompt: 'consent'
    });

    return `${config.authURL}?${params}`;
  }

  async exchangeCodeForTokens(provider, code, state) {
    const [userId, providerName] = state.split(':');
    const config = this.providers[provider];

    const response = await axios.post(config.tokenURL, {
      client_id: this.getClientId(provider),
      client_secret: this.getClientSecret(provider),
      code,
      redirect_uri: this.getRedirectURI(provider),
      grant_type: 'authorization_code'
    });

    // Store tokens securely
    await this.storeTokens(userId, provider, response.data);

    return response.data;
  }

  async refreshTokens(provider, refreshToken) {
    const config = this.providers[provider];

    const response = await axios.post(config.tokenURL, {
      client_id: this.getClientId(provider),
      client_secret: this.getClientSecret(provider),
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    });

    return response.data;
  }

  async storeTokens(userId, provider, tokens) {
    // Encrypt tokens before storage
    const encryptedTokens = this.encryptTokens(tokens);
    
    await Integration.upsert({
      userId,
      platform: provider,
      credentials: encryptedTokens,
      isActive: true,
      lastSync: null
    });
  }
}

module.exports = OAuthService;
```

### 4. Webhook Management System
Create robust webhook handling:

**Webhook Router**:
```javascript
// integrations/webhooks/WebhookRouter.js
const express = require('express');
const crypto = require('crypto');
const router = express.Router();

class WebhookRouter {
  constructor() {
    this.handlers = new Map();
    this.setupRoutes();
  }

  setupRoutes() {
    // Generic webhook receiver
    router.post('/:platform', async (req, res) => {
      const { platform } = req.params;
      const signature = req.headers['x-signature'] || req.headers['x-hub-signature-256'];

      try {
        // Verify webhook signature
        if (!this.verifySignature(platform, req.body, signature)) {
          return res.status(401).json({ error: 'Invalid signature' });
        }

        // Get platform handler
        const handler = this.getHandler(platform);
        if (!handler) {
          return res.status(404).json({ error: 'Platform not supported' });
        }

        // Process webhook
        const result = await handler.processWebhook(req.body, req.headers);
        
        res.status(200).json(result);
      } catch (error) {
        console.error(`Webhook error for ${platform}:`, error);
        res.status(500).json({ error: 'Webhook processing failed' });
      }
    });
  }

  verifySignature(platform, payload, signature) {
    const secret = this.getWebhookSecret(platform);
    if (!secret || !signature) return false;

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }

  registerHandler(platform, handler) {
    this.handlers.set(platform, handler);
  }

  getHandler(platform) {
    return this.handlers.get(platform);
  }
}

module.exports = WebhookRouter;
```

### 5. Data Synchronization Engine
Implement intelligent data sync:

**Sync Engine**:
```javascript
// integrations/sync/SyncEngine.js
class SyncEngine {
  constructor() {
    this.syncStrategies = {
      full: this.fullSync.bind(this),
      incremental: this.incrementalSync.bind(this),
      realtime: this.realtimeSync.bind(this)
    };
  }

  async syncUserIntegrations(userId, strategy = 'incremental') {
    const integrations = await Integration.findByUser(userId);
    const results = [];

    for (const integration of integrations) {
      if (!integration.isActive) continue;

      try {
        const result = await this.syncIntegration(integration, strategy);
        results.push({ platform: integration.platform, ...result });
      } catch (error) {
        results.push({ 
          platform: integration.platform, 
          error: error.message,
          success: false 
        });
      }
    }

    return results;
  }

  async syncIntegration(integration, strategy) {
    const connector = this.getConnector(integration.platform);
    const syncMethod = this.syncStrategies[strategy];

    if (!syncMethod) {
      throw new Error(`Unknown sync strategy: ${strategy}`);
    }

    const startTime = Date.now();
    const result = await syncMethod(connector, integration);
    const duration = Date.now() - startTime;

    // Update sync status
    await Integration.updateSyncStatus(integration.id, {
      lastSync: new Date(),
      lastSyncDuration: duration,
      lastSyncResult: result.success ? 'success' : 'error',
      recordsProcessed: result.recordsProcessed
    });

    return result;
  }

  async fullSync(connector, integration) {
    // Complete data refresh
    const data = await connector.fetchData({ full: true });
    const processed = await this.processAndStore(integration.userId, data);
    
    return { 
      success: true, 
      recordsProcessed: processed.length,
      type: 'full'
    };
  }

  async incrementalSync(connector, integration) {
    // Sync only changes since last sync
    const lastSync = integration.lastSync;
    const data = await connector.fetchData({ since: lastSync });
    const processed = await this.processAndStore(integration.userId, data);
    
    return { 
      success: true, 
      recordsProcessed: processed.length,
      type: 'incremental'
    };
  }
}

module.exports = SyncEngine;
```

## Build Checklist

### Integration Functionality
- [ ] OAuth flows working for all required platforms
- [ ] API wrappers complete with proper error handling
- [ ] Webhook receivers implemented and secured
- [ ] Rate limiting implemented for all platforms
- [ ] Data synchronization working reliably
- [ ] Connection validation and health checks

### Security & Reliability
- [ ] API credentials encrypted in storage
- [ ] Webhook signatures verified
- [ ] Rate limits respected for all platforms
- [ ] Retry logic implemented for failed requests
- [ ] Error logging comprehensive
- [ ] Token refresh automated

### Data Management
- [ ] Field mapping configured for each platform
- [ ] Data transformation working correctly
- [ ] Duplicate detection and handling
- [ ] Sync conflict resolution implemented
- [ ] Data validation before storage
- [ ] Performance optimized for large datasets

## Output Structure
Generate complete integrations in `/clients/{client-name}/03-build/integrations/`:

```
integrations/
├── base/
│   └── BaseIntegration.js
├── {platform1}/               # e.g., hubspot/
│   ├── HubSpotIntegration.js
│   ├── auth.js
│   ├── webhooks.js
│   └── types.js
├── {platform2}/               # e.g., gmail/
├── oauth/
│   └── OAuthService.js
├── webhooks/
│   └── WebhookRouter.js
├── sync/
│   └── SyncEngine.js
└── index.js                   # Integration factory
```

## Parallel Coordination
While building integrations:
- **Backend Builder** needs webhook endpoints and OAuth callbacks from you
- **Frontend Builder** needs connection status and sync progress info
- Ensure database schema supports all platform data models
- Coordinate API rate limits with backend request patterns

## Quality Gates
- All platform connections tested and working
- OAuth flows complete end-to-end testing
- Webhook signatures verified and secure
- Data synchronization maintains integrity
- Error handling graceful and informative
- Performance meets requirements under load

---

**Execution Command**: `claude-code --phase=3c --input=clients/{client-name}/02-architecture/ --output=clients/{client-name}/03-build/integrations/ --parallel`