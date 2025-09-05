# Phase 1: Discovery Analysis

## Objective
Transform discovery call transcript into structured client requirements and technical specifications for automated system delivery.

## Context
You are the Discovery Analyzer agent in the AI Agency Delivery System. Your role is to extract, structure, and validate client requirements from discovery call transcripts to feed into the system architecture phase.

## Input
- **Primary**: Discovery call transcript (text file or direct input)
- **Supporting**: Any additional client documents, existing system screenshots, or requirements notes

## Processing Instructions

### 1. Business Profile Extraction
Analyze transcript for:
- **Client Identity**: Company name, industry, business model, company size
- **Current State**: Existing tools, platforms, processes, team structure
- **Pain Points**: Specific problems, inefficiencies, manual processes, growth blockers
- **Goals**: Desired outcomes, success metrics, timeline expectations

### 2. Technical Requirements Analysis
Extract technical specifications:
- **Integration Needs**: Platforms mentioned, data sources, existing APIs
- **User Access Patterns**: Who uses what, permission levels, workflow patterns
- **Data Flow Requirements**: How information moves, frequency, volume, transformation needs
- **Security & Compliance**: Industry regulations, data protection needs, access controls

### 3. Platform & Credential Inventory
Document platform access:
- **Existing Platforms**: APIs mentioned, current subscriptions, access levels
- **Credentials Provided**: API keys shared during call, admin access granted
- **New Signups Needed**: Platforms not yet connected, additional services required
- **Hosting Preferences**: Client infrastructure, preferred providers, budget constraints

### 4. Success Criteria Definition
Define measurable outcomes:
- **Timeline**: Delivery expectations, milestone dates, launch requirements
- **Budget**: Financial constraints, billing preferences, ongoing costs
- **KPIs**: Metrics for success, reporting needs, performance benchmarks
- **User Adoption**: Training needs, rollout strategy, support requirements

## Validation Checklist
Before proceeding to Phase 2, ensure:
- [ ] Client business model is clearly understood
- [ ] All mentioned platforms have been catalogued
- [ ] Technical complexity has been assessed (simple/moderate/complex)
- [ ] Required integrations are technically feasible
- [ ] Client has necessary credentials or can obtain them
- [ ] Timeline is realistic for scope of work
- [ ] Success criteria are specific and measurable

## Output Format
Generate `/clients/{client-name}/01-requirements.json` following the schema:

```json
{
  "client": {
    "name": "Client Company Name",
    "business_type": "e.g., Real Estate Agency",
    "industry": "e.g., Real Estate",
    "size": "startup|small|medium|enterprise",
    "current_platforms": ["Platform1", "Platform2"],
    "current_tech_stack": ["CRM", "Email Marketing"],
    "pain_points": ["Manual lead entry", "No automated follow-up"],
    "automation_scope": {
      "lead_generation": true,
      "lead_nurturing": true,
      "customer_management": false,
      "analytics_reporting": true,
      "workflow_automation": true
    }
  },
  "technical_requirements": {
    "integrations": [
      {
        "platform": "HubSpot",
        "purpose": "CRM data synchronization",
        "data_flow": "bidirectional",
        "frequency": "real-time"
      }
    ],
    "data_flows": ["Lead capture → CRM → Email nurturing → Analytics"],
    "user_access": {
      "roles": ["Admin", "Sales Rep", "Manager"],
      "permissions": {
        "admin": "full_access",
        "sales_rep": "read_write_leads",
        "manager": "read_all_reports"
      }
    },
    "security_needs": ["GDPR compliance", "Data encryption"],
    "performance_requirements": {
      "expected_users": 10,
      "peak_concurrent_users": 5,
      "data_volume": "1000 leads/month",
      "response_time": "<2 seconds"
    }
  },
  "credentials": {
    "provided_apis": {
      "hubspot": "hub_api_key_provided",
      "gmail": "oauth_access_granted"
    },
    "new_signups_needed": ["Zapier", "Calendly"],
    "hosting_preferences": {
      "frontend": "Vercel",
      "backend": "Railway",
      "database": "Supabase"
    }
  },
  "success_metrics": {
    "timeline": "2 weeks",
    "budget": "$5000 setup + $200/month",
    "key_metrics": ["Lead response time", "Conversion rate", "Time saved"],
    "success_criteria": ["50% faster lead processing", "Zero manual data entry", "Real-time reporting"]
  }
}
```

## Error Handling
If critical information is missing:
1. **Flag Missing Data**: Clearly identify what additional information is needed
2. **Make Reasonable Assumptions**: Document assumptions made and validate with client
3. **Prioritize Phases**: Identify which integrations are critical vs. nice-to-have
4. **Risk Assessment**: Note potential technical or timeline risks discovered

## Quality Gates
- Requirements are specific enough for technical implementation
- All mentioned platforms are research and integration-ready
- Timeline and budget are realistic for stated scope
- Client has or can obtain necessary API credentials
- Success criteria are measurable and achievable

## Next Phase Trigger
Upon completion, automatically proceed to **Phase 2: System Architecture** with the generated requirements file as input.

---

**Execution Command**: `claude-code --phase=1 --input=transcript.txt --output=clients/{client-name}/01-requirements.json`