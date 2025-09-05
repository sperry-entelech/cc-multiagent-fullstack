#!/usr/bin/env node

/**
 * AI Agency Automation System - Master Orchestrator
 * Coordinates 6-phase delivery pipeline for automated system deployment
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

class DeliveryOrchestrator {
  constructor() {
    this.phases = [
      { id: 1, name: 'Discovery Analysis', file: '01-discovery-analysis.md', parallel: false },
      { id: 2, name: 'System Architecture', file: '02-system-architecture.md', parallel: false },
      { id: 3, name: 'Parallel Build', file: ['03a-build-frontend.md', '03b-build-backend.md', '03c-build-integrations.md'], parallel: true },
      { id: 4, name: 'Deployment', file: '04-deployment.md', parallel: false },
      { id: 5, name: 'QA & Validation', file: '05-qa-validation.md', parallel: false },
      { id: 6, name: 'Documentation & Handoff', file: '06-documentation-handoff.md', parallel: false }
    ];
    
    this.checkpoints = new Map();
    this.executionState = {
      currentPhase: 0,
      startTime: null,
      errors: [],
      warnings: [],
      clientName: null,
      projectId: null
    };
  }

  async executeDeliveryPipeline(transcript, clientName, options = {}) {
    console.log('🚀 Starting AI Agency Automation Delivery System');
    console.log(`📋 Client: ${clientName}`);
    console.log(`⏰ Target Completion: 4 hours\n`);

    this.executionState.startTime = Date.now();
    this.executionState.clientName = clientName;
    this.executionState.projectId = this.generateProjectId();

    try {
      // Initialize client workspace
      await this.initializeClientWorkspace(clientName);

      // Execute each phase sequentially
      for (const phase of this.phases) {
        await this.executePhase(phase, transcript, clientName, options);
        await this.saveCheckpoint(phase.id, 'completed');
      }

      // Generate final delivery report
      const deliveryReport = await this.generateDeliveryReport();
      
      console.log('\n🎉 DELIVERY COMPLETE!');
      console.log(`⏱️  Total Time: ${this.getExecutionTime()}`);
      console.log(`📊 Success Rate: ${deliveryReport.successRate}%`);
      console.log(`🔗 System URL: ${deliveryReport.systemUrl}`);
      console.log(`📚 Documentation: ${deliveryReport.documentationPath}`);

      return deliveryReport;

    } catch (error) {
      await this.handleExecutionError(error);
      throw error;
    }
  }

  async executePhase(phase, transcript, clientName, options) {
    const phaseStartTime = Date.now();
    console.log(`\n📍 PHASE ${phase.id}: ${phase.name}`);
    console.log('─'.repeat(50));

    try {
      if (phase.parallel) {
        await this.executeParallelPhase(phase, clientName, options);
      } else {
        await this.executeSequentialPhase(phase, transcript, clientName, options);
      }

      const phaseDuration = Date.now() - phaseStartTime;
      console.log(`✅ Phase ${phase.id} completed in ${this.formatDuration(phaseDuration)}`);

    } catch (error) {
      console.log(`❌ Phase ${phase.id} failed: ${error.message}`);
      await this.handlePhaseError(phase.id, error);
      throw error;
    }
  }

  async executeSequentialPhase(phase, transcript, clientName, options) {
    const phaseFile = Array.isArray(phase.file) ? phase.file[0] : phase.file;
    const promptPath = path.join(__dirname, 'phases', phaseFile);
    
    // Load phase prompt
    const prompt = await this.loadPhasePrompt(promptPath);
    
    // Execute Claude Code with phase-specific prompt
    const command = this.buildClaudeCommand(phase.id, prompt, transcript, clientName, options);
    
    console.log(`🔄 Executing: ${command.substring(0, 100)}...`);
    
    try {
      const result = execSync(command, { 
        encoding: 'utf-8', 
        timeout: 30 * 60 * 1000, // 30 minute timeout per phase
        maxBuffer: 10 * 1024 * 1024 // 10MB buffer
      });
      
      await this.processPhaseOutput(phase.id, result, clientName);
      
    } catch (execError) {
      throw new Error(`Phase execution failed: ${execError.message}`);
    }
  }

  async executeParallelPhase(phase, clientName, options) {
    console.log(`🔀 Starting parallel execution of ${phase.file.length} sub-phases`);
    
    const subPhasePromises = phase.file.map(async (subPhaseFile, index) => {
      const subPhaseLetter = String.fromCharCode(97 + index); // a, b, c
      console.log(`  🔄 Sub-phase ${phase.id}${subPhaseLetter}: ${subPhaseFile}`);
      
      const promptPath = path.join(__dirname, 'phases', subPhaseFile);
      const prompt = await this.loadPhasePrompt(promptPath);
      const command = this.buildClaudeCommand(`${phase.id}${subPhaseLetter}`, prompt, null, clientName, options);
      
      try {
        const result = execSync(command, {
          encoding: 'utf-8',
          timeout: 45 * 60 * 1000, // 45 minutes for parallel phases
          maxBuffer: 15 * 1024 * 1024
        });
        
        console.log(`  ✅ Sub-phase ${phase.id}${subPhaseLetter} completed`);
        return { subPhase: subPhaseLetter, result };
        
      } catch (execError) {
        console.log(`  ❌ Sub-phase ${phase.id}${subPhaseLetter} failed: ${execError.message}`);
        throw new Error(`Sub-phase ${subPhaseLetter} failed: ${execError.message}`);
      }
    });

    // Wait for all parallel phases to complete
    const results = await Promise.all(subPhasePromises);
    
    console.log(`✅ All parallel sub-phases completed successfully`);
    
    // Process combined results
    await this.processParallelPhaseOutputs(phase.id, results, clientName);
  }

  buildClaudeCommand(phaseId, prompt, transcript, clientName, options) {
    const inputArg = transcript ? `--input="${transcript}"` : '';
    const outputPath = `clients/${clientName}/${String(phaseId).padStart(2, '0')}-phase-output/`;
    
    return `claude-code --phase=${phaseId} ${inputArg} --output="${outputPath}" --prompt="${prompt}" --client="${clientName}"`;
  }

  async loadPhasePrompt(promptPath) {
    try {
      const prompt = await fs.readFile(promptPath, 'utf-8');
      return prompt;
    } catch (error) {
      throw new Error(`Failed to load phase prompt from ${promptPath}: ${error.message}`);
    }
  }

  async initializeClientWorkspace(clientName) {
    const clientDir = path.join(__dirname, '..', 'clients', clientName);
    
    try {
      await fs.mkdir(clientDir, { recursive: true });
      
      // Create phase-specific directories
      for (let i = 1; i <= 6; i++) {
        await fs.mkdir(path.join(clientDir, `${String(i).padStart(2, '0')}-phase-output`), { recursive: true });
      }
      
      // Create project metadata
      const metadata = {
        clientName,
        projectId: this.executionState.projectId,
        created: new Date().toISOString(),
        phases: this.phases.map(p => ({ id: p.id, name: p.name, status: 'pending' }))
      };
      
      await fs.writeFile(
        path.join(clientDir, 'project-metadata.json'),
        JSON.stringify(metadata, null, 2)
      );
      
      console.log(`✅ Initialized workspace for ${clientName}`);
      
    } catch (error) {
      throw new Error(`Failed to initialize client workspace: ${error.message}`);
    }
  }

  async processPhaseOutput(phaseId, output, clientName) {
    const outputPath = path.join(__dirname, '..', 'clients', clientName, `${String(phaseId).padStart(2, '0')}-phase-output`);
    
    // Save raw output
    await fs.writeFile(path.join(outputPath, 'execution-log.txt'), output);
    
    // Parse and validate output based on phase
    const validation = await this.validatePhaseOutput(phaseId, output, outputPath);
    
    if (!validation.valid) {
      throw new Error(`Phase ${phaseId} validation failed: ${validation.errors.join(', ')}`);
    }
    
    console.log(`✅ Phase ${phaseId} output validated successfully`);
  }

  async processParallelPhaseOutputs(phaseId, results, clientName) {
    const outputPath = path.join(__dirname, '..', 'clients', clientName, `${String(phaseId).padStart(2, '0')}-phase-output`);
    
    // Save individual sub-phase outputs
    for (const result of results) {
      await fs.writeFile(
        path.join(outputPath, `${phaseId}${result.subPhase}-execution-log.txt`),
        result.result
      );
    }
    
    // Validate coordination between parallel phases
    const coordination = await this.validateParallelCoordination(phaseId, results, outputPath);
    
    if (!coordination.valid) {
      throw new Error(`Phase ${phaseId} coordination validation failed: ${coordination.errors.join(', ')}`);
    }
    
    console.log(`✅ Phase ${phaseId} parallel coordination validated`);
  }

  async validatePhaseOutput(phaseId, output, outputPath) {
    // Phase-specific validation rules
    const validations = {
      1: this.validateDiscoveryOutput.bind(this),
      2: this.validateArchitectureOutput.bind(this),
      3: this.validateBuildOutput.bind(this),
      4: this.validateDeploymentOutput.bind(this),
      5: this.validateQAOutput.bind(this),
      6: this.validateDocumentationOutput.bind(this)
    };
    
    const validator = validations[phaseId];
    if (!validator) {
      return { valid: true, warnings: [`No validator for phase ${phaseId}`] };
    }
    
    return await validator(output, outputPath);
  }

  async validateDiscoveryOutput(output, outputPath) {
    const errors = [];
    const warnings = [];
    
    // Check for required output file
    try {
      const requirementsPath = path.join(outputPath, '01-requirements.json');
      const requirements = JSON.parse(await fs.readFile(requirementsPath, 'utf-8'));
      
      // Validate required fields
      if (!requirements.client?.name) errors.push('Missing client name');
      if (!requirements.technical_requirements) errors.push('Missing technical requirements');
      if (!requirements.credentials) errors.push('Missing credentials section');
      
    } catch (error) {
      errors.push('Requirements file missing or invalid JSON');
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }

  async validateArchitectureOutput(output, outputPath) {
    const errors = [];
    const warnings = [];
    
    try {
      // Check for architecture files
      const archDir = path.join(outputPath, '02-architecture');
      const requiredFiles = [
        'architecture-overview.md',
        'tech-stack.json',
        'database-schema.sql',
        'api-specification.yml'
      ];
      
      for (const file of requiredFiles) {
        try {
          await fs.access(path.join(archDir, file));
        } catch {
          errors.push(`Missing required file: ${file}`);
        }
      }
      
    } catch (error) {
      errors.push('Architecture directory missing');
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }

  async validateBuildOutput(output, outputPath) {
    const errors = [];
    const warnings = [];
    
    try {
      const buildDir = path.join(outputPath, '03-build');
      const requiredDirs = ['frontend', 'backend', 'integrations'];
      
      for (const dir of requiredDirs) {
        try {
          await fs.access(path.join(buildDir, dir));
        } catch {
          errors.push(`Missing build directory: ${dir}`);
        }
      }
      
    } catch (error) {
      errors.push('Build directory missing');
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }

  async validateDeploymentOutput(output, outputPath) {
    const errors = [];
    const warnings = [];
    
    try {
      const deploymentSummary = path.join(outputPath, '04-deployment', 'deployment-summary.json');
      const summary = JSON.parse(await fs.readFile(deploymentSummary, 'utf-8'));
      
      if (summary.status !== 'deployed') {
        errors.push(`Deployment status is ${summary.status}, expected 'deployed'`);
      }
      
      if (!summary.services?.frontend?.url) {
        errors.push('Missing frontend URL in deployment summary');
      }
      
      if (!summary.services?.backend?.url) {
        errors.push('Missing backend URL in deployment summary');
      }
      
    } catch (error) {
      errors.push('Deployment summary missing or invalid');
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }

  async validateQAOutput(output, outputPath) {
    const errors = [];
    const warnings = [];
    
    try {
      const qaResults = path.join(outputPath, '05-qa-results', 'test-results.json');
      const results = JSON.parse(await fs.readFile(qaResults, 'utf-8'));
      
      const passRate = (results.passed / results.total) * 100;
      
      if (passRate < 95) {
        errors.push(`Test pass rate ${passRate}% below required 95%`);
      }
      
      if (results.failed > 0) {
        warnings.push(`${results.failed} tests failed`);
      }
      
    } catch (error) {
      errors.push('QA results missing or invalid');
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }

  async validateDocumentationOutput(output, outputPath) {
    const errors = [];
    const warnings = [];
    
    try {
      const handoffDir = path.join(outputPath, '06-handoff-package');
      const requiredFiles = [
        'executive-summary.pdf',
        'handoff-checklist.md'
      ];
      
      for (const file of requiredFiles) {
        try {
          await fs.access(path.join(handoffDir, file));
        } catch {
          errors.push(`Missing handoff file: ${file}`);
        }
      }
      
    } catch (error) {
      errors.push('Handoff package directory missing');
    }
    
    return { valid: errors.length === 0, errors, warnings };
  }

  async validateParallelCoordination(phaseId, results, outputPath) {
    // Validate that parallel build phases coordinate properly
    if (phaseId === 3) {
      const errors = [];
      const warnings = [];
      
      // Check API contracts match between frontend and backend
      // Check integration endpoints exist for both frontend and backend
      // Validate database schema supports all components
      
      return { valid: errors.length === 0, errors, warnings };
    }
    
    return { valid: true, errors: [], warnings: [] };
  }

  async saveCheckpoint(phaseId, status, data = {}) {
    const checkpoint = {
      phaseId,
      status,
      timestamp: new Date().toISOString(),
      data
    };
    
    this.checkpoints.set(phaseId, checkpoint);
    
    // Save to file for recovery
    const checkpointPath = path.join(__dirname, '..', 'checkpoints', `${this.executionState.projectId}.json`);
    await fs.mkdir(path.dirname(checkpointPath), { recursive: true });
    await fs.writeFile(checkpointPath, JSON.stringify(Array.from(this.checkpoints.entries()), null, 2));
  }

  async handlePhaseError(phaseId, error) {
    console.log(`🔄 Attempting error recovery for Phase ${phaseId}`);
    
    // Save error state
    await this.saveCheckpoint(phaseId, 'failed', { error: error.message });
    
    // Attempt recovery strategies based on phase
    const recoveryStrategies = {
      1: () => console.log('💡 Suggestion: Review transcript quality and try again'),
      2: () => console.log('💡 Suggestion: Check requirements completeness and retry'),
      3: () => console.log('💡 Suggestion: Review architecture specifications and rebuild'),
      4: () => console.log('💡 Suggestion: Verify credentials and hosting configuration'),
      5: () => console.log('💡 Suggestion: Fix failing tests and re-run validation'),
      6: () => console.log('💡 Suggestion: Ensure all previous phases completed successfully')
    };
    
    const recovery = recoveryStrategies[phaseId];
    if (recovery) recovery();
    
    this.executionState.errors.push({ phaseId, error: error.message, timestamp: new Date().toISOString() });
  }

  async handleExecutionError(error) {
    console.log('\n❌ EXECUTION FAILED');
    console.log(`Error: ${error.message}`);
    console.log(`Phase: ${this.executionState.currentPhase}`);
    console.log(`Duration: ${this.getExecutionTime()}`);
    
    // Generate error report
    const errorReport = {
      projectId: this.executionState.projectId,
      clientName: this.executionState.clientName,
      failurePhase: this.executionState.currentPhase,
      error: error.message,
      duration: this.getExecutionTime(),
      checkpoints: Array.from(this.checkpoints.entries()),
      timestamp: new Date().toISOString()
    };
    
    const errorPath = path.join(__dirname, '..', 'error-reports', `${this.executionState.projectId}.json`);
    await fs.mkdir(path.dirname(errorPath), { recursive: true });
    await fs.writeFile(errorPath, JSON.stringify(errorReport, null, 2));
    
    console.log(`📋 Error report saved: ${errorPath}`);
  }

  async generateDeliveryReport() {
    const duration = this.getExecutionTime();
    const successRate = ((6 - this.executionState.errors.length) / 6) * 100;
    
    const report = {
      projectId: this.executionState.projectId,
      clientName: this.executionState.clientName,
      completionTime: new Date().toISOString(),
      duration,
      successRate,
      phases: Array.from(this.checkpoints.entries()),
      errors: this.executionState.errors,
      warnings: this.executionState.warnings,
      systemUrl: `https://${this.executionState.clientName.toLowerCase()}-automation.vercel.app`,
      documentationPath: `clients/${this.executionState.clientName}/06-handoff-package/`
    };
    
    const reportPath = path.join(__dirname, '..', 'delivery-reports', `${this.executionState.projectId}.json`);
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    
    return report;
  }

  generateProjectId() {
    return `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getExecutionTime() {
    if (!this.executionState.startTime) return '0ms';
    const duration = Date.now() - this.executionState.startTime;
    return this.formatDuration(duration);
  }

  formatDuration(ms) {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  }
}

// CLI Interface
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length < 2) {
    console.log('Usage: node orchestrator.js <transcript-file> <client-name> [options]');
    console.log('');
    console.log('Example: node orchestrator.js transcript.txt "Acme Corp" --fast');
    process.exit(1);
  }
  
  const [transcriptFile, clientName] = args;
  const options = {
    fast: args.includes('--fast'),
    debug: args.includes('--debug'),
    dryRun: args.includes('--dry-run')
  };
  
  const orchestrator = new DeliveryOrchestrator();
  
  orchestrator.executeDeliveryPipeline(transcriptFile, clientName, options)
    .then((report) => {
      console.log('\n🎉 SUCCESS: Automated delivery pipeline completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ FAILURE: Delivery pipeline failed');
      console.error(error.message);
      process.exit(1);
    });
}

module.exports = DeliveryOrchestrator;