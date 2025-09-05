# 01: Analyze Templates

## Objective
Document and analyze existing automation templates to understand structure, dependencies, and customization requirements for agent-powered duplication.

## Context
This is the first step in building the MCP Automation Delivery System. We need to understand our existing templates before we can build agents to duplicate them.

## Tasks for Claude Code

### 1. Template Discovery
- Scan the `/templates/` directory structure
- Inventory all existing automation templates
- Identify template categories (lead-generation, crm-automation, email-sequences)
- Document file types and formats used

### 2. Template Structure Analysis  
- Analyze each template's configuration structure
- Identify API endpoints and authentication requirements
- Map data flow and dependencies between components
- Document external service integrations

### 3. Customization Point Identification
- Find client-specific parameters in each template
- Identify which fields need customization per deployment
- Map variable substitution points
- Document conditional logic and branching

### 4. Template Documentation
- Create structured documentation for each template type
- Document setup requirements and prerequisites  
- Identify common patterns across templates
- Note any manual steps that need automation

## Expected Outputs
- `/outputs/template-inventory.md` - Complete list of available templates
- `/outputs/template-analysis-{type}.md` - Detailed analysis for each template category
- `/outputs/customization-matrix.md` - Map of all customizable parameters
- `/outputs/api-requirements.md` - List of all external API dependencies

## Success Criteria
- Complete understanding of template structure
- Identification of all customization points
- Clear documentation of setup requirements
- Foundation for agent development in phase 2

## Next Step
After completion, proceed to `02-design-architecture.md` to design the MCP agent system based on this analysis.