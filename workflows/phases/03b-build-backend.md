# Phase 3B: Backend Build (Parallel)

## Objective
Build complete Node.js/Express backend API with authentication, business logic, and database integration based on architecture specifications.

## Context
You are the Backend Builder agent executing in parallel with Frontend and Integration builders. You create the API layer that connects frontend UI to database and external integrations.

## Input
- **Primary**: `/clients/{client-name}/02-architecture/` (complete architecture specifications)
- **Reference**: `/clients/{client-name}/01-requirements.json` (business requirements)

## Build Specifications

### 1. Server Setup & Configuration
Initialize robust Express.js server:

**Core Server Configuration**:
```javascript
// server.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // requests per window
});
app.use(limiter);

// Compression and parsing
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/integrations', integrationRoutes);

// Error handling
app.use(errorHandler);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

**Environment Configuration**:
```javascript
// config/env.js
module.exports = {
  PORT: process.env.PORT || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET,
  DATABASE_URL: process.env.DATABASE_URL,
  FRONTEND_URL: process.env.FRONTEND_URL,
  
  // Platform API credentials
  HUBSPOT_CLIENT_ID: process.env.HUBSPOT_CLIENT_ID,
  HUBSPOT_CLIENT_SECRET: process.env.HUBSPOT_CLIENT_SECRET,
  GMAIL_CLIENT_ID: process.env.GMAIL_CLIENT_ID,
  GMAIL_CLIENT_SECRET: process.env.GMAIL_CLIENT_SECRET,
  
  // Database config
  DB_POOL_MIN: parseInt(process.env.DB_POOL_MIN) || 2,
  DB_POOL_MAX: parseInt(process.env.DB_POOL_MAX) || 10,
};
```

### 2. Database Layer & Models
Create comprehensive database integration:

**Database Connection**:
```javascript
// config/database.js
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  min: process.env.DB_POOL_MIN,
  max: process.env.DB_POOL_MAX,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Connection health check
pool.on('connect', () => {
  console.log('Connected to database');
});

pool.on('error', (err) => {
  console.error('Database connection error:', err);
});

module.exports = pool;
```

**Model Layer**:
```javascript
// models/User.js
class User {
  static async create({ email, password, role = 'user' }) {
    const query = `
      INSERT INTO users (email, password_hash, role, created_at)
      VALUES ($1, $2, $3, NOW())
      RETURNING id, email, role, created_at
    `;
    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await pool.query(query, [email, hashedPassword, role]);
    return result.rows[0];
  }

  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  static async update(id, updates) {
    const setClause = Object.keys(updates)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');
    
    const query = `
      UPDATE users SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    
    const values = [id, ...Object.values(updates)];
    const result = await pool.query(query, values);
    return result.rows[0];
  }
}

module.exports = User;
```

### 3. Authentication & Authorization
Implement secure authentication system:

**JWT Authentication**:
```javascript
// middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

module.exports = { authenticateToken, authorizeRoles };
```

**OAuth Integration Flow**:
```javascript
// services/oauth.js
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/api/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findByGoogleId(profile.id);
    
    if (!user) {
      user = await User.create({
        googleId: profile.id,
        email: profile.emails[0].value,
        name: profile.displayName,
        avatar: profile.photos[0].value
      });
    }

    return done(null, user);
  } catch (error) {
    return done(error, null);
  }
}));
```

### 4. Core Business Logic APIs
Create all required business endpoints:

**RESTful API Structure**:
```javascript
// routes/api.js
const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');
const router = express.Router();

// Get all items with pagination and filtering
router.get('/items', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, sortBy, sortOrder } = req.query;
    const offset = (page - 1) * limit;

    const items = await Item.findAll({
      userId: req.user.id,
      search,
      sortBy,
      sortOrder,
      limit: parseInt(limit),
      offset
    });

    const total = await Item.count({ userId: req.user.id, search });
    
    res.json({
      items,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new item
router.post('/items', 
  authenticateToken, 
  validateRequest('createItem'),
  async (req, res) => {
    try {
      const item = await Item.create({
        ...req.body,
        userId: req.user.id
      });

      // Trigger any required integrations
      await IntegrationService.syncNewItem(item, req.user);

      res.status(201).json(item);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);
```

**Input Validation Middleware**:
```javascript
// middleware/validation.js
const Joi = require('joi');

const schemas = {
  createItem: Joi.object({
    title: Joi.string().required().min(3).max(100),
    description: Joi.string().max(500),
    status: Joi.string().valid('active', 'inactive', 'pending'),
    tags: Joi.array().items(Joi.string()).max(10)
  }),
  
  updateUser: Joi.object({
    name: Joi.string().min(2).max(50),
    email: Joi.string().email(),
    preferences: Joi.object()
  })
};

const validateRequest = (schemaName) => {
  return (req, res, next) => {
    const schema = schemas[schemaName];
    const { error } = schema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(d => d.message)
      });
    }
    
    next();
  };
};

module.exports = { validateRequest };
```

### 5. Integration Management Layer
Create platform integration coordination:

**Integration Service**:
```javascript
// services/integrations.js
class IntegrationService {
  static async syncData(userId, platformId, syncType = 'incremental') {
    try {
      const integration = await Integration.findByUserAndPlatform(userId, platformId);
      
      if (!integration || !integration.isActive) {
        throw new Error('Integration not active');
      }

      const connector = this.getConnector(platformId);
      const data = await connector.fetchData(integration.credentials);
      
      // Process and store data
      await this.processIncomingData(userId, platformId, data);
      
      // Update sync status
      await Integration.updateSyncStatus(integration.id, 'success');
      
      return { success: true, recordsProcessed: data.length };
    } catch (error) {
      await Integration.updateSyncStatus(integration.id, 'error', error.message);
      throw error;
    }
  }

  static async handleWebhook(platformId, payload, signature) {
    // Verify webhook signature
    if (!this.verifyWebhookSignature(platformId, payload, signature)) {
      throw new Error('Invalid webhook signature');
    }

    // Process webhook data
    const connector = this.getConnector(platformId);
    await connector.processWebhookData(payload);
    
    return { received: true };
  }
}
```

### 6. Background Jobs & Scheduling
Implement automated processing:

**Job Queue System**:
```javascript
// services/jobs.js
const cron = require('node-cron');
const Queue = require('bull');

// Create job queues
const syncQueue = new Queue('data sync');
const emailQueue = new Queue('email processing');

// Process sync jobs
syncQueue.process('platform-sync', async (job) => {
  const { userId, platformId } = job.data;
  return await IntegrationService.syncData(userId, platformId);
});

// Schedule periodic syncs
cron.schedule('0 */6 * * *', async () => {
  console.log('Running scheduled data sync');
  
  const activeIntegrations = await Integration.findAllActive();
  
  for (const integration of activeIntegrations) {
    await syncQueue.add('platform-sync', {
      userId: integration.userId,
      platformId: integration.platformId
    });
  }
});
```

## Build Checklist

### Core API Functionality
- [ ] Authentication endpoints complete and secure
- [ ] All business logic endpoints implemented
- [ ] Input validation on all routes
- [ ] Error handling implemented throughout
- [ ] Database models and migrations complete
- [ ] API documentation generated

### Security & Performance
- [ ] JWT authentication working properly
- [ ] Rate limiting configured
- [ ] Input sanitization implemented
- [ ] SQL injection prevention verified
- [ ] CORS properly configured
- [ ] Environment variables secured

### Integration Ready
- [ ] Integration management endpoints created
- [ ] Webhook receivers implemented
- [ ] OAuth flows for platforms working
- [ ] Background job processing setup
- [ ] Database connection pooling optimized
- [ ] Logging and monitoring configured

## Output Structure
Generate complete backend in `/clients/{client-name}/03-build/backend/`:

```
backend/
├── src/
│   ├── routes/             # API route handlers
│   ├── middleware/         # Authentication, validation, etc.
│   ├── models/            # Database models
│   ├── services/          # Business logic layer
│   ├── config/            # Configuration files
│   ├── utils/             # Utility functions
│   └── types/             # TypeScript definitions
├── tests/                 # Test files
├── migrations/            # Database migrations
├── package.json
├── server.js
├── .env.example
└── README.md
```

## Parallel Coordination
While building backend:
- **Frontend Builder** expects specific API endpoints you must provide
- **Integration Builder** needs webhook receivers and OAuth callbacks
- Ensure database schema supports all integration data requirements
- Coordinate real-time features if WebSocket implementation needed

## Quality Gates
- All API endpoints return consistent response formats
- Authentication is secure and scalable
- Database queries are optimized with proper indexing
- Error responses provide helpful information without exposing internals
- API performance meets client requirements
- Integration points are robust and handle failures gracefully

---

**Execution Command**: `claude-code --phase=3b --input=clients/{client-name}/02-architecture/ --output=clients/{client-name}/03-build/backend/ --parallel`