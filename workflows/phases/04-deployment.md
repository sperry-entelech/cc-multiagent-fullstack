# Phase 4: Deployment & Environment Setup

## Objective
Deploy complete system to production hosting with environment configuration, SSL certificates, domain setup, and platform integration activation.

## Context
You are the Deployment Manager agent with built frontend, backend, and integrations from Phase 3. You must orchestrate the entire deployment sequence to deliver a fully functional system to the client.

## Input
- **Primary**: `/clients/{client-name}/03-build/` (complete built components)
- **Reference**: `/clients/{client-name}/02-architecture/` (deployment specifications)
- **Credentials**: Client hosting accounts and API keys

## Deployment Sequence

### 1. Infrastructure Provisioning
Set up hosting environments in client accounts:

**Database Deployment (Supabase)**:
```javascript
// scripts/deploy-database.js
const { SupabaseManagementAPI } = require('@supabase/management-api');

class DatabaseDeployment {
  constructor(credentials) {
    this.supabase = new SupabaseManagementAPI(credentials.supabaseToken);
  }

  async createProject(projectConfig) {
    // Create new Supabase project
    const project = await this.supabase.createProject({
      name: projectConfig.name,
      organization_id: projectConfig.organizationId,
      region: projectConfig.region || 'us-east-1',
      plan: projectConfig.plan || 'free'
    });

    // Wait for project to be ready
    await this.waitForProjectReady(project.id);
    
    // Run database migrations
    await this.runMigrations(project);
    
    // Set up RLS policies
    await this.setupSecurity(project);
    
    // Seed initial data if needed
    if (projectConfig.seedData) {
      await this.seedDatabase(project, projectConfig.seedData);
    }

    return {
      projectId: project.id,
      databaseUrl: project.database.host,
      apiUrl: project.api.url,
      anonKey: project.api.keys.anon,
      serviceKey: project.api.keys.service_role
    };
  }

  async runMigrations(project) {
    const migrations = await this.loadMigrations();
    
    for (const migration of migrations) {
      console.log(`Running migration: ${migration.name}`);
      await this.supabase.query(project.id, migration.sql);
    }
  }

  async setupSecurity(project) {
    // Enable RLS on all tables
    const rlsPolicies = await this.loadRLSPolicies();
    
    for (const policy of rlsPolicies) {
      await this.supabase.query(project.id, policy.sql);
    }
  }
}
```

**Backend Deployment (Railway)**:
```javascript
// scripts/deploy-backend.js
const { RailwayAPI } = require('@railway/cli');
const fs = require('fs');
const path = require('path');

class BackendDeployment {
  constructor(credentials) {
    this.railway = new RailwayAPI(credentials.railwayToken);
  }

  async deployAPI(deployConfig) {
    // Create new Railway project
    const project = await this.railway.createProject({
      name: deployConfig.name,
      description: `${deployConfig.clientName} Automation API`,
      isPublic: false
    });

    // Create environment and set variables
    const environment = await this.railway.createEnvironment(project.id, {
      name: 'production'
    });

    // Set environment variables
    await this.setEnvironmentVariables(project.id, environment.id, {
      NODE_ENV: 'production',
      DATABASE_URL: deployConfig.databaseUrl,
      JWT_SECRET: deployConfig.jwtSecret,
      FRONTEND_URL: deployConfig.frontendUrl,
      ...deployConfig.platformCredentials
    });

    // Deploy from GitHub repository
    const deployment = await this.railway.createDeployment(project.id, {
      repo: deployConfig.repoUrl,
      branch: 'main',
      rootDirectory: 'backend'
    });

    // Wait for deployment to complete
    await this.waitForDeployment(deployment.id);

    // Get service URL
    const service = await this.railway.getService(deployment.serviceId);
    
    return {
      projectId: project.id,
      serviceId: deployment.serviceId,
      url: service.url,
      status: 'deployed'
    };
  }

  async setEnvironmentVariables(projectId, environmentId, variables) {
    for (const [key, value] of Object.entries(variables)) {
      await this.railway.createVariable(projectId, environmentId, {
        name: key,
        value: value
      });
    }
  }
}
```

**Frontend Deployment (Vercel)**:
```javascript
// scripts/deploy-frontend.js
const { VercelAPI } = require('@vercel/node');

class FrontendDeployment {
  constructor(credentials) {
    this.vercel = new VercelAPI(credentials.vercelToken);
  }

  async deployApp(deployConfig) {
    // Create project
    const project = await this.vercel.createProject({
      name: deployConfig.name,
      gitRepository: {
        repo: deployConfig.repoUrl,
        type: 'github'
      },
      buildCommand: 'npm run build',
      outputDirectory: '.next',
      installCommand: 'npm install',
      rootDirectory: 'frontend'
    });

    // Set environment variables
    await this.vercel.createProjectEnv(project.id, [
      {
        key: 'NEXT_PUBLIC_API_URL',
        value: deployConfig.apiUrl,
        type: 'encrypted',
        target: ['production', 'preview']
      },
      {
        key: 'NEXT_PUBLIC_SUPABASE_URL',
        value: deployConfig.supabaseUrl,
        type: 'encrypted',
        target: ['production', 'preview']
      },
      {
        key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
        value: deployConfig.supabaseAnonKey,
        type: 'encrypted',
        target: ['production', 'preview']
      }
    ]);

    // Create deployment
    const deployment = await this.vercel.createDeployment({
      name: project.name,
      files: await this.prepareFiles(deployConfig.buildPath),
      projectSettings: {
        buildCommand: 'npm run build',
        outputDirectory: '.next'
      }
    });

    // Configure custom domain if provided
    if (deployConfig.customDomain) {
      await this.setupCustomDomain(project.id, deployConfig.customDomain);
    }

    return {
      projectId: project.id,
      deploymentId: deployment.id,
      url: deployment.url,
      customDomain: deployConfig.customDomain
    };
  }

  async setupCustomDomain(projectId, domain) {
    // Add domain to project
    await this.vercel.addDomain(projectId, domain);
    
    // Create SSL certificate
    await this.vercel.createCertificate(domain);
    
    // Configure DNS records
    const dnsRecords = await this.vercel.getDNSRecords(domain);
    
    console.log('Configure these DNS records:');
    dnsRecords.forEach(record => {
      console.log(`${record.name} ${record.type} ${record.value}`);
    });
    
    return dnsRecords;
  }
}
```

### 2. Platform Integration Activation
Connect and activate all external platform integrations:

**Integration Activation Service**:
```javascript
// scripts/activate-integrations.js
class IntegrationActivator {
  constructor(deploymentUrls, platformCredentials) {
    this.deploymentUrls = deploymentUrls;
    this.credentials = platformCredentials;
  }

  async activateAllIntegrations() {
    const results = [];
    
    for (const [platform, creds] of Object.entries(this.credentials)) {
      try {
        const result = await this.activateIntegration(platform, creds);
        results.push({ platform, status: 'active', ...result });
      } catch (error) {
        results.push({ platform, status: 'error', error: error.message });
      }
    }
    
    return results;
  }

  async activateIntegration(platform, credentials) {
    switch (platform) {
      case 'hubspot':
        return await this.activateHubSpot(credentials);
      case 'gmail':
        return await this.activateGmail(credentials);
      case 'calendly':
        return await this.activateCalendly(credentials);
      default:
        throw new Error(`Unknown platform: ${platform}`);
    }
  }

  async activateHubSpot(credentials) {
    // Set up webhook endpoints
    const webhookUrl = `${this.deploymentUrls.api}/webhooks/hubspot`;
    
    const webhookSubscription = await this.createHubSpotWebhook({
      endpoint: webhookUrl,
      events: ['contact.creation', 'contact.propertyChange', 'deal.creation']
    });

    // Test connection
    const connectionTest = await this.testHubSpotConnection(credentials);
    
    return {
      webhookId: webhookSubscription.id,
      webhookUrl,
      connectionValid: connectionTest.valid,
      accountId: connectionTest.accountId
    };
  }

  async activateGmail(credentials) {
    // Set up OAuth redirect URI
    const redirectUri = `${this.deploymentUrls.api}/auth/gmail/callback`;
    
    // Configure OAuth application
    await this.configureGmailOAuth(redirectUri);
    
    // Test connection
    const connectionTest = await this.testGmailConnection(credentials);
    
    return {
      redirectUri,
      connectionValid: connectionTest.valid,
      email: connectionTest.email
    };
  }
}
```

### 3. SSL Certificate & Domain Configuration
Set up secure access and custom domains:

**SSL and Domain Service**:
```javascript
// scripts/configure-ssl.js
class SSLConfigurator {
  async setupSSL(deploymentInfo, domainConfig) {
    const results = [];
    
    // Frontend SSL (Vercel handles automatically)
    results.push({
      service: 'frontend',
      domain: domainConfig.frontend,
      ssl: 'auto-configured',
      status: 'active'
    });

    // Backend SSL (Railway with custom domain)
    if (domainConfig.backend) {
      const backendSSL = await this.configureBackendSSL(
        deploymentInfo.backend.projectId,
        domainConfig.backend
      );
      results.push(backendSSL);
    }

    // Webhook SSL verification
    await this.verifyWebhookSSL(deploymentInfo.backend.url);
    
    return results;
  }

  async configureBackendSSL(projectId, domain) {
    // Add custom domain to Railway project
    await this.railway.addCustomDomain(projectId, domain);
    
    // Configure SSL certificate
    const sslConfig = await this.railway.configureTLS(projectId, domain);
    
    return {
      service: 'backend',
      domain,
      ssl: sslConfig.status,
      certificateExpiry: sslConfig.expiresAt
    };
  }
}
```

### 4. Environment Configuration & Secrets
Securely configure all environment variables and API keys:

**Environment Setup**:
```javascript
// scripts/setup-environment.js
class EnvironmentSetup {
  async configureAllEnvironments(deploymentInfo, clientCredentials) {
    // Generate secure secrets
    const secrets = this.generateSecrets();
    
    // Configure backend environment
    await this.configureBackendEnv(deploymentInfo.backend, {
      ...secrets,
      ...clientCredentials,
      DATABASE_URL: deploymentInfo.database.url,
      FRONTEND_URL: deploymentInfo.frontend.url
    });

    // Configure frontend environment
    await this.configureFrontendEnv(deploymentInfo.frontend, {
      NEXT_PUBLIC_API_URL: deploymentInfo.backend.url,
      NEXT_PUBLIC_SUPABASE_URL: deploymentInfo.database.apiUrl,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: deploymentInfo.database.anonKey
    });

    // Set up monitoring and logging
    await this.configureMonitoring(deploymentInfo);
    
    return { configured: true, secretsGenerated: Object.keys(secrets) };
  }

  generateSecrets() {
    return {
      JWT_SECRET: this.generateRandomString(64),
      ENCRYPTION_KEY: this.generateRandomString(32),
      WEBHOOK_SECRET: this.generateRandomString(32),
      SESSION_SECRET: this.generateRandomString(32)
    };
  }

  async configureMonitoring(deploymentInfo) {
    // Set up error tracking
    await this.configureErrorTracking(deploymentInfo);
    
    // Set up performance monitoring
    await this.configurePerformanceMonitoring(deploymentInfo);
    
    // Set up uptime monitoring
    await this.configureUptimeMonitoring(deploymentInfo);
  }
}
```

## Deployment Checklist

### Infrastructure Deployment
- [ ] Database project created and migrations run
- [ ] Backend API deployed and running
- [ ] Frontend application deployed and accessible
- [ ] SSL certificates configured and active
- [ ] Custom domains configured (if applicable)
- [ ] Environment variables set securely

### Platform Integration Setup
- [ ] OAuth applications configured for each platform
- [ ] Webhook endpoints created and verified
- [ ] API credentials tested and working
- [ ] Integration connection flows tested
- [ ] Error handling and retry logic verified
- [ ] Rate limiting configured properly

### Security & Performance
- [ ] All API endpoints secured with authentication
- [ ] HTTPS enforced on all services
- [ ] CORS configured correctly
- [ ] Rate limiting active on APIs
- [ ] Error logging and monitoring setup
- [ ] Performance monitoring configured

### Functional Verification
- [ ] User registration and login working
- [ ] Platform connections can be established
- [ ] Data synchronization functioning
- [ ] Real-time updates working (if applicable)
- [ ] Email notifications sending
- [ ] Error handling graceful and informative

## Output Generation
Create deployment summary in `/clients/{client-name}/04-deployment/`:

### `deployment-summary.json`
```json
{
  "deploymentId": "uuid",
  "timestamp": "2024-01-15T10:30:00Z",
  "status": "deployed",
  "services": {
    "frontend": {
      "provider": "Vercel",
      "url": "https://client-automation.vercel.app",
      "customDomain": "https://dashboard.clientcompany.com",
      "status": "active"
    },
    "backend": {
      "provider": "Railway",
      "url": "https://api-production.railway.app",
      "status": "active"
    },
    "database": {
      "provider": "Supabase",
      "projectId": "supabase-project-id",
      "status": "active"
    }
  },
  "integrations": [
    {
      "platform": "hubspot",
      "status": "active",
      "webhookConfigured": true,
      "connectionValid": true
    }
  ],
  "ssl": {
    "frontend": "active",
    "backend": "active",
    "webhooks": "verified"
  }
}
```

### `client-access-info.md`
Complete client handoff information with URLs, credentials, and next steps.

## Error Handling & Recovery
If deployment fails at any stage:

1. **Database Issues**: Retry with different region or plan
2. **Hosting Problems**: Fallback to alternative providers
3. **Domain Configuration**: Provide manual DNS setup instructions  
4. **Integration Failures**: Document manual configuration steps
5. **SSL Problems**: Use temporary URLs while resolving certificates

## Quality Gates
- All services respond to health checks
- Integration connections established successfully
- SSL certificates valid and properly configured
- Performance meets requirements under load
- Security scanning passes all checks
- Client can access system with provided credentials

## Next Phase Trigger
Upon successful deployment, trigger **Phase 5: QA & Validation** with:
- Complete deployment URLs and access information
- Integration status and connection details
- System ready for comprehensive testing

---

**Execution Command**: `claude-code --phase=4 --input=clients/{client-name}/03-build/ --output=clients/{client-name}/04-deployment/ --deploy`