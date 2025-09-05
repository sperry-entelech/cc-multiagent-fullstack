# Phase 2: System Architecture

## Objective
Design complete technical architecture and create project structure for automated system delivery based on client requirements.

## Context
You are the System Architect agent in the AI Agency Delivery System. You receive structured requirements from Phase 1 and must design a production-ready technical stack with complete project scaffolding.

## Input
- **Primary**: `/clients/{client-name}/01-requirements.json` from Discovery Analysis
- **Supporting**: Platform documentation, API specifications, integration requirements

## Processing Instructions

### 1. Technical Stack Selection
Based on client requirements, select optimal technology stack:

**Frontend Selection Criteria**:
- **Simple Dashboard**: React + Tailwind CSS + Vercel
- **Complex UI/Multi-tenant**: Next.js + TypeScript + Tailwind + Vercel
- **Real-time Requirements**: Next.js + Socket.io + Vercel
- **Mobile-first**: React Native or Next.js PWA

**Backend Selection Criteria**:
- **API-heavy**: Node.js + Express + Railway
- **Data Processing**: Node.js + TypeScript + Railway
- **Python Requirements**: FastAPI + Python + Railway
- **Serverless Preferred**: Vercel Functions or Netlify Functions

**Database Selection Criteria**:
- **Standard CRUD**: PostgreSQL + Supabase
- **Real-time Features**: PostgreSQL + Supabase Realtime
- **Document Storage**: PostgreSQL + Supabase Storage
- **Analytics Heavy**: PostgreSQL + Supabase + TimescaleDB

### 2. Integration Architecture Design
Map all required integrations:

**Authentication & Authorization**:
- Client platform OAuth flows
- User role management
- API key management for integrations
- Session handling and security

**Data Flow Architecture**:
- Real-time vs. batch processing requirements
- Data transformation and validation layers
- Error handling and retry mechanisms
- Rate limiting and API quota management

**External Platform Integrations**:
- API wrapper design for each platform
- Webhook handling and event processing
- Data synchronization strategies
- Backup and recovery mechanisms

### 3. Project Structure Creation
Generate complete project structure:

```
client-automation-system/
├── frontend/                   # React/Next.js application
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/            # Application pages/routes
│   │   ├── hooks/            # Custom React hooks
│   │   ├── utils/            # Utility functions
│   │   ├── types/            # TypeScript type definitions
│   │   └── styles/           # CSS/Tailwind styles
│   ├── public/               # Static assets
│   ├── package.json
│   ├── next.config.js
│   └── tailwind.config.js
├── backend/                   # API server
│   ├── src/
│   │   ├── routes/           # API route handlers
│   │   ├── middleware/       # Authentication, validation
│   │   ├── services/         # Business logic layer
│   │   ├── integrations/     # Platform API wrappers
│   │   ├── models/           # Database models
│   │   ├── utils/            # Utility functions
│   │   └── types/            # TypeScript type definitions
│   ├── package.json
│   ├── server.js
│   └── .env.example
├── database/                  # Database schemas and migrations
│   ├── migrations/           # SQL migration files
│   ├── seeds/               # Sample data
│   └── schema.sql           # Complete database schema
├── integrations/             # Platform-specific connectors
│   ├── {platform1}/         # e.g., hubspot/
│   │   ├── auth.js          # OAuth and authentication
│   │   ├── api.js           # API wrapper methods
│   │   ├── webhooks.js      # Webhook handlers
│   │   └── types.js         # Platform-specific types
│   └── {platform2}/         # e.g., gmail/
├── deployment/               # Infrastructure as code
│   ├── vercel.json          # Frontend deployment config
│   ├── railway.json         # Backend deployment config
│   ├── supabase/            # Database configuration
│   │   ├── config.toml
│   │   └── seed.sql
│   └── docker/              # Containerization (if needed)
├── tests/                    # Testing suites
│   ├── unit/                # Unit tests
│   ├── integration/         # Integration tests
│   ├── e2e/                 # End-to-end tests with Playwright
│   └── fixtures/            # Test data and mocks
├── docs/                     # Documentation
│   ├── api/                 # API documentation
│   ├── user/                # User guides
│   └── technical/           # Technical documentation
├── scripts/                  # Development and deployment scripts
│   ├── setup.sh             # Initial setup script
│   ├── deploy.sh            # Deployment automation
│   └── test.sh              # Testing automation
├── package.json             # Root package configuration
├── README.md                # Project overview
├── .gitignore
└── .env.example             # Environment configuration template
```

### 4. Database Schema Design
Create optimized database schemas:

**Core Tables**:
- Users (authentication, roles, permissions)
- Organizations (multi-tenant support)
- Settings (platform configurations, API keys)
- Audit Logs (activity tracking, compliance)

**Business Logic Tables**:
- Based on client industry and automation scope
- Proper indexing for performance
- Foreign key relationships for data integrity
- JSON columns for flexible data storage

**Integration Tables**:
- Platform connections and OAuth tokens
- Sync status and error tracking
- Rate limiting and quota management
- Webhook event logs

### 5. API Design Specification
Define complete API structure:

**Authentication Endpoints**:
- User registration and login
- OAuth platform connections
- Token refresh and validation
- Role-based access control

**Core Business Endpoints**:
- CRUD operations for main entities
- Search and filtering capabilities
- Bulk operations for efficiency
- Export and reporting endpoints

**Integration Endpoints**:
- Platform data synchronization
- Webhook receivers
- Manual sync triggers
- Connection status checks

## Output Format
Generate multiple files in `/clients/{client-name}/02-architecture/`:

### `architecture-overview.md`
Complete technical specification document

### `tech-stack.json`
```json
{
  "frontend": {
    "framework": "Next.js",
    "language": "TypeScript",
    "styling": "Tailwind CSS",
    "deployment": "Vercel",
    "additional_packages": ["react-hook-form", "axios", "date-fns"]
  },
  "backend": {
    "framework": "Express.js",
    "language": "Node.js/TypeScript",
    "deployment": "Railway",
    "additional_packages": ["passport", "joi", "node-cron"]
  },
  "database": {
    "primary": "PostgreSQL",
    "provider": "Supabase",
    "additional_services": ["Supabase Auth", "Supabase Storage"]
  },
  "integrations": {
    "platforms": ["HubSpot", "Gmail", "Calendly"],
    "authentication": "OAuth 2.0",
    "communication": "REST APIs + Webhooks"
  }
}
```

### `database-schema.sql`
Complete PostgreSQL schema with indexes and constraints

### `api-specification.yml`
OpenAPI 3.0 specification for all endpoints

### `deployment-plan.md`
Step-by-step deployment and configuration instructions

## Quality Gates
- Architecture supports all required integrations
- Database schema is normalized and performant  
- API design follows RESTful principles
- Security considerations are addressed
- Scalability requirements are met
- All components have clear dependencies

## Error Handling
If requirements are insufficient:
1. **Document Assumptions**: Make reasonable technical decisions and document them
2. **Flag Risks**: Identify potential implementation challenges
3. **Suggest Alternatives**: Provide backup technology choices
4. **Create Upgrade Path**: Design for future enhancement opportunities

## Next Phase Trigger
Upon completion, trigger **Phase 3: Parallel Build Execution** with:
- Complete project structure created
- All configuration files generated
- Development environment ready for parallel building

---

**Execution Command**: `claude-code --phase=2 --input=clients/{client-name}/01-requirements.json --output=clients/{client-name}/02-architecture/`