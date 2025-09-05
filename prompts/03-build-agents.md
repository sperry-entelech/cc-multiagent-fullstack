# 03: Build Agents

## Objective  
Implement the MCP agent system based on the architecture designed in phase 2, creating functional agents for template duplication and deployment.

## Context
Using the architecture specifications from step 02, build the actual agents that will power the 90-second template deployment system.

## Tasks for Claude Code

### 1. Discovery Agent Implementation
- Build client requirement analysis logic
- Implement template matching algorithms
- Create parameter extraction functionality
- Develop recommendation engine

### 2. Template Duplicator Implementation
- Build API-based template cloning functionality  
- Implement parameter substitution engine
- Create dependency resolution system
- Develop error handling and retry logic

### 3. Deployment Agent Implementation
- Build environment setup automation
- Implement configuration management
- Create validation and testing framework
- Develop monitoring and alerting system

### 4. Integration Framework
- Build API credential management system
- Implement secure key storage and rotation
- Create communication layer between agents
- Develop unified logging and monitoring

## Implementation Requirements

### Discovery Agent (`/agents/discovery-agent/`)
- **Core Module**: `analyzer.py` - Main analysis engine
- **Config**: `config.json` - Template mapping configuration
- **Utils**: `requirements_parser.py` - Client requirement parsing
- **API**: `api_interface.py` - External service integrations

### Template Duplicator (`/agents/template-duplicator/`)
- **Core Module**: `duplicator.py` - Main cloning engine
- **Config**: `templates.json` - Template configuration database
- **Utils**: `parameter_manager.py` - Parameter substitution logic
- **API**: `platform_apis.py` - Multi-platform API integrations

### Deployment Agent (`/agents/deployment-agent/`)
- **Core Module**: `deployer.py` - Main deployment engine
- **Config**: `environments.json` - Environment configurations
- **Utils**: `validator.py` - Testing and validation logic
- **Monitor**: `health_check.py` - Monitoring and alerts

## Quality Requirements
- **Performance**: Each agent must complete tasks within allocated time budget
- **Reliability**: 99.5% success rate for standard deployments  
- **Security**: Secure handling of API credentials and client data
- **Monitoring**: Comprehensive logging and error reporting

## Expected Outputs
- `/agents/discovery-agent/` - Complete Discovery Agent implementation
- `/agents/template-duplicator/` - Complete Template Duplicator implementation
- `/agents/deployment-agent/` - Complete Deployment Agent implementation  
- `/outputs/agent-test-results.md` - Testing and validation results
- `/outputs/performance-benchmarks.md` - Speed and reliability metrics

## Success Criteria
- All three agents successfully implemented and tested
- 90-second deployment goal achieved in test scenarios
- Quality gates passed for reliability and security
- Ready for production testing and deployment

## Next Step
After completion, proceed to `04-test-system.md` to create comprehensive testing and validation framework.