# Phase 5: QA & Validation

## Objective
Comprehensive testing and validation of deployed system using Playwright automation to ensure 100% functionality before client handoff.

## Context
You are the QA Validator agent with a fully deployed system from Phase 4. You must execute exhaustive testing to guarantee production-ready quality and identify any issues before client delivery.

## Input
- **Primary**: `/clients/{client-name}/04-deployment/` (deployment URLs and configuration)
- **Reference**: `/clients/{client-name}/01-requirements.json` (success criteria)
- **Testing Scope**: Complete end-to-end system validation

## Testing Framework Setup

### 1. Playwright Test Configuration
Set up comprehensive browser testing environment:

**Test Configuration**:
```javascript
// tests/playwright.config.js
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'test-results/html-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }]
  ],
  use: {
    baseURL: process.env.FRONTEND_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] }
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] }
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 12'] }
    }
  ]
});
```

### 2. Core System Testing
Test fundamental system functionality:

**Authentication Flow Testing**:
```javascript
// tests/e2e/auth.spec.js
const { test, expect } = require('@playwright/test');

test.describe('Authentication System', () => {
  test('user registration flow', async ({ page }) => {
    await page.goto('/register');
    
    // Fill registration form
    await page.fill('[data-testid=email]', 'test@example.com');
    await page.fill('[data-testid=password]', 'SecurePassword123!');
    await page.fill('[data-testid=confirmPassword]', 'SecurePassword123!');
    await page.click('[data-testid=register-submit]');
    
    // Verify success
    await expect(page.locator('[data-testid=success-message]')).toBeVisible();
    
    // Check email verification sent
    await expect(page.locator('text=Check your email')).toBeVisible();
  });

  test('user login flow', async ({ page }) => {
    await page.goto('/login');
    
    // Login with test credentials
    await page.fill('[data-testid=email]', 'test@example.com');
    await page.fill('[data-testid=password]', 'SecurePassword123!');
    await page.click('[data-testid=login-submit]');
    
    // Verify redirect to dashboard
    await expect(page).toHaveURL(/.*\/dashboard/);
    await expect(page.locator('[data-testid=user-menu]')).toBeVisible();
  });

  test('password reset flow', async ({ page }) => {
    await page.goto('/login');
    await page.click('text=Forgot Password?');
    
    await page.fill('[data-testid=reset-email]', 'test@example.com');
    await page.click('[data-testid=reset-submit]');
    
    await expect(page.locator('text=Reset link sent')).toBeVisible();
  });

  test('OAuth authentication', async ({ page }) => {
    await page.goto('/login');
    
    // Test Google OAuth (mock in test environment)
    await page.click('[data-testid=google-oauth]');
    
    // In real implementation, handle OAuth flow
    // For testing, verify redirect or mock success
    await expect(page).toHaveURL(/.*\/auth\/google.*/);
  });
});
```

**Dashboard Functionality Testing**:
```javascript
// tests/e2e/dashboard.spec.js
test.describe('Dashboard Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await loginAsTestUser(page);
  });

  test('dashboard loads with correct data', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Verify main sections load
    await expect(page.locator('[data-testid=stats-overview]')).toBeVisible();
    await expect(page.locator('[data-testid=recent-activity]')).toBeVisible();
    await expect(page.locator('[data-testid=quick-actions]')).toBeVisible();
    
    // Verify data loads (wait for API calls)
    await page.waitForSelector('[data-testid=loading-spinner]', { state: 'hidden' });
    await expect(page.locator('[data-testid=stat-card]')).toHaveCount(4);
  });

  test('navigation menu functionality', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Test all navigation links
    const navItems = [
      { text: 'Contacts', url: '/contacts' },
      { text: 'Campaigns', url: '/campaigns' },
      { text: 'Analytics', url: '/analytics' },
      { text: 'Settings', url: '/settings' }
    ];

    for (const item of navItems) {
      await page.click(`text=${item.text}`);
      await expect(page).toHaveURL(new RegExp(item.url));
      await expect(page.locator('[data-testid=page-header]')).toContainText(item.text);
    }
  });

  test('responsive design on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/dashboard');
    
    // Verify mobile menu
    await expect(page.locator('[data-testid=mobile-menu-button]')).toBeVisible();
    await page.click('[data-testid=mobile-menu-button]');
    await expect(page.locator('[data-testid=mobile-menu]')).toBeVisible();
    
    // Verify responsive layout
    await expect(page.locator('[data-testid=stat-card]')).toHaveCSS('flex-direction', 'column');
  });
});
```

### 3. Integration Testing
Test all platform integrations:

**Platform Connection Testing**:
```javascript
// tests/e2e/integrations.spec.js
test.describe('Platform Integrations', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto('/integrations');
  });

  test('HubSpot connection flow', async ({ page }) => {
    // Start connection process
    await page.click('[data-testid=connect-hubspot]');
    
    // In test environment, mock OAuth flow
    await expect(page).toHaveURL(/.*hubspot.*/);
    
    // Mock successful connection
    await page.evaluate(() => {
      window.postMessage({ type: 'OAUTH_SUCCESS', platform: 'hubspot' });
    });
    
    // Verify connection established
    await expect(page.locator('[data-testid=hubspot-status]')).toContainText('Connected');
    await expect(page.locator('[data-testid=hubspot-sync-button]')).toBeVisible();
  });

  test('data synchronization', async ({ page }) => {
    // Assume HubSpot already connected
    await page.click('[data-testid=sync-hubspot]');
    
    // Verify sync started
    await expect(page.locator('[data-testid=sync-status]')).toContainText('Syncing');
    
    // Wait for sync completion
    await page.waitForSelector('[data-testid=sync-complete]', { timeout: 30000 });
    
    // Verify data imported
    await page.goto('/contacts');
    await expect(page.locator('[data-testid=contact-row]')).toHaveCountGreaterThan(0);
  });

  test('webhook functionality', async ({ page, request }) => {
    // Send test webhook to backend
    const webhookPayload = {
      subscriptionType: 'contact.creation',
      objectId: 12345,
      eventType: 'contact.created'
    };

    const response = await request.post('/api/webhooks/hubspot', {
      data: webhookPayload,
      headers: {
        'X-HubSpot-Signature': 'test-signature'
      }
    });

    expect(response.status()).toBe(200);
    
    // Verify webhook processed in UI
    await page.reload();
    await expect(page.locator('[data-testid=recent-webhooks]')).toContainText('contact.created');
  });
});
```

### 4. Performance & Load Testing
Test system performance under load:

**Performance Testing**:
```javascript
// tests/performance/load.spec.js
test.describe('Performance Testing', () => {
  test('page load times', async ({ page }) => {
    const pages = ['/dashboard', '/contacts', '/campaigns', '/analytics'];
    
    for (const pagePath of pages) {
      const startTime = Date.now();
      await page.goto(pagePath);
      
      // Wait for page to fully load
      await page.waitForLoadState('networkidle');
      const loadTime = Date.now() - startTime;
      
      // Assert load time under 2 seconds
      expect(loadTime).toBeLessThan(2000);
      
      console.log(`${pagePath} loaded in ${loadTime}ms`);
    }
  });

  test('API response times', async ({ request }) => {
    const endpoints = [
      '/api/users/profile',
      '/api/contacts',
      '/api/campaigns',
      '/api/analytics/summary'
    ];

    for (const endpoint of endpoints) {
      const startTime = Date.now();
      const response = await request.get(endpoint);
      const responseTime = Date.now() - startTime;
      
      expect(response.status()).toBe(200);
      expect(responseTime).toBeLessThan(1000);
      
      console.log(`${endpoint} responded in ${responseTime}ms`);
    }
  });

  test('concurrent user simulation', async ({ browser }) => {
    const userCount = 10;
    const contexts = [];
    
    // Create multiple browser contexts (simulate users)
    for (let i = 0; i < userCount; i++) {
      const context = await browser.newContext();
      const page = await context.newPage();
      contexts.push({ context, page });
    }
    
    // Simulate concurrent dashboard loads
    const loadPromises = contexts.map(async ({ page }) => {
      await loginAsTestUser(page);
      const startTime = Date.now();
      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');
      return Date.now() - startTime;
    });
    
    const loadTimes = await Promise.all(loadPromises);
    const averageLoadTime = loadTimes.reduce((a, b) => a + b, 0) / loadTimes.length;
    
    expect(averageLoadTime).toBeLessThan(3000);
    console.log(`Average load time with ${userCount} users: ${averageLoadTime}ms`);
    
    // Cleanup
    for (const { context } of contexts) {
      await context.close();
    }
  });
});
```

### 5. Security & Accessibility Testing
Validate security and accessibility compliance:

**Security Testing**:
```javascript
// tests/security/security.spec.js
test.describe('Security Testing', () => {
  test('authentication required for protected routes', async ({ page }) => {
    const protectedRoutes = ['/dashboard', '/contacts', '/settings'];
    
    for (const route of protectedRoutes) {
      await page.goto(route);
      // Should redirect to login
      await expect(page).toHaveURL(/.*\/login/);
    }
  });

  test('XSS protection', async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto('/contacts/new');
    
    // Attempt XSS in form field
    const xssPayload = '<script>alert("XSS")</script>';
    await page.fill('[data-testid=contact-name]', xssPayload);
    await page.click('[data-testid=save-contact]');
    
    // Verify XSS was sanitized
    await page.goto('/contacts');
    const contactName = await page.locator('[data-testid=contact-name]').first().textContent();
    expect(contactName).not.toContain('<script>');
  });

  test('CSRF protection', async ({ request, page }) => {
    await loginAsTestUser(page);
    
    // Attempt API call without CSRF token
    const response = await request.post('/api/contacts', {
      data: { name: 'Test Contact' }
    });
    
    // Should require CSRF token or fail
    expect([403, 401]).toContain(response.status());
  });
});

// tests/accessibility/a11y.spec.js
test.describe('Accessibility Testing', () => {
  test('keyboard navigation', async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto('/dashboard');
    
    // Test tab navigation
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
    
    // Navigate through all interactive elements
    const tabCount = 20;
    for (let i = 0; i < tabCount; i++) {
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    }
  });

  test('screen reader compatibility', async ({ page }) => {
    await loginAsTestUser(page);
    await page.goto('/dashboard');
    
    // Check for proper ARIA labels
    await expect(page.locator('[aria-label]')).toHaveCountGreaterThan(0);
    await expect(page.locator('[role]')).toHaveCountGreaterThan(0);
    
    // Verify heading hierarchy
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').all();
    expect(headings.length).toBeGreaterThan(0);
  });
});
```

## Quality Assurance Checklist

### Functional Testing
- [ ] User authentication and authorization working
- [ ] All core business features functional
- [ ] Form validation and error handling proper
- [ ] Data persistence and retrieval accurate
- [ ] Platform integrations working correctly
- [ ] Webhook processing functioning
- [ ] Real-time updates working (if applicable)

### Cross-Browser & Device Testing
- [ ] Chrome desktop functionality verified
- [ ] Firefox desktop functionality verified  
- [ ] Safari desktop functionality verified
- [ ] Mobile Chrome functionality verified
- [ ] Mobile Safari functionality verified
- [ ] Tablet display tested and working

### Performance Standards
- [ ] Page load times under 2 seconds
- [ ] API response times under 1 second
- [ ] System handles 10+ concurrent users
- [ ] Database queries optimized
- [ ] Image and asset loading optimized
- [ ] Performance scores >90 on Lighthouse

### Security Validation
- [ ] Authentication bypass attempts blocked
- [ ] XSS attempts sanitized
- [ ] SQL injection prevented
- [ ] CSRF protection active
- [ ] HTTPS enforced everywhere
- [ ] Sensitive data encrypted

### Accessibility Compliance
- [ ] WCAG 2.1 AA standards met
- [ ] Keyboard navigation functional
- [ ] Screen reader compatibility verified
- [ ] Color contrast ratios adequate
- [ ] Focus indicators visible
- [ ] Alternative text for images provided

## Test Result Documentation

### Generate Comprehensive Report
Create detailed test results in `/clients/{client-name}/05-qa-results/`:

```javascript
// scripts/generate-qa-report.js
class QAReportGenerator {
  async generateReport(testResults) {
    const report = {
      timestamp: new Date().toISOString(),
      overallStatus: this.calculateOverallStatus(testResults),
      summary: this.generateSummary(testResults),
      detailedResults: testResults,
      screenshots: await this.collectScreenshots(),
      performanceMetrics: await this.collectPerformanceData(),
      recommendations: this.generateRecommendations(testResults)
    };

    await this.saveReport(report);
    await this.generateHTMLReport(report);
    
    return report;
  }

  calculateOverallStatus(results) {
    const totalTests = results.total;
    const passedTests = results.passed;
    const failedTests = results.failed;
    
    if (failedTests === 0) return 'PASSED';
    if (failedTests < totalTests * 0.05) return 'PASSED_WITH_WARNINGS';
    return 'FAILED';
  }
}
```

## Error Handling & Issue Resolution
If tests fail:

1. **Critical Failures**: Block handoff until resolved
2. **Minor Issues**: Document workarounds and resolution timeline
3. **Performance Issues**: Optimize and re-test
4. **Integration Failures**: Verify credentials and re-configure
5. **Security Concerns**: Fix immediately before proceeding

## Quality Gates
- 95%+ test pass rate required for handoff
- No critical security vulnerabilities
- Performance metrics within acceptable ranges
- All integrations functioning correctly
- Accessibility compliance verified
- Cross-browser compatibility confirmed

## Next Phase Trigger
Upon successful QA validation, trigger **Phase 6: Documentation & Handoff** with:
- Complete test results and validation report
- System performance metrics
- Any identified issues and resolutions
- Client-ready system confirmation

---

**Execution Command**: `claude-code --phase=5 --input=clients/{client-name}/04-deployment/ --output=clients/{client-name}/05-qa-results/ --test-all`