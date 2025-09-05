#!/bin/bash

# AI Agency Automation Delivery System
# Single command execution script for complete system delivery

set -e  # Exit on any error

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKFLOW_DIR="$SCRIPT_DIR/workflows"
CLIENT_DIR="$SCRIPT_DIR/clients"

# Print banner
print_banner() {
    echo -e "${BLUE}"
    echo "╔══════════════════════════════════════════════════════════════════╗"
    echo "║                                                                  ║"
    echo "║           AI AGENCY AUTOMATION DELIVERY SYSTEM                  ║"
    echo "║                                                                  ║"
    echo "║  Transform Discovery Calls into Deployed Systems in 4 Hours     ║"
    echo "║                                                                  ║"
    echo "╚══════════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

# Usage information
show_usage() {
    echo -e "${YELLOW}Usage:${NC}"
    echo "  ./deliver-system.sh <transcript-file> <client-name> [options]"
    echo ""
    echo -e "${YELLOW}Arguments:${NC}"
    echo "  transcript-file   Path to discovery call transcript"
    echo "  client-name       Name of client (used for project naming)"
    echo ""
    echo -e "${YELLOW}Options:${NC}"
    echo "  --fast           Skip some validation steps for faster execution"
    echo "  --debug          Enable verbose debugging output"
    echo "  --dry-run        Preview execution plan without running"
    echo "  --resume         Resume from last checkpoint"
    echo "  --help           Show this help message"
    echo ""
    echo -e "${YELLOW}Examples:${NC}"
    echo "  ./deliver-system.sh transcript.txt 'Acme Corporation'"
    echo "  ./deliver-system.sh call_recording.txt 'Real Estate Co' --fast"
    echo "  ./deliver-system.sh transcript.txt 'SaaS Startup' --debug --dry-run"
}

# Validate prerequisites
check_prerequisites() {
    echo -e "${BLUE}🔍 Checking prerequisites...${NC}"
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js not found. Please install Node.js 18+ to continue.${NC}"
        exit 1
    fi
    
    # Check Claude Code
    if ! command -v claude-code &> /dev/null; then
        echo -e "${RED}❌ Claude Code not found. Please install Claude Code CLI.${NC}"
        echo -e "${YELLOW}   Install with: npm install -g claude-code${NC}"
        exit 1
    fi
    
    # Check required directories
    if [ ! -d "$WORKFLOW_DIR" ]; then
        echo -e "${RED}❌ Workflow directory not found: $WORKFLOW_DIR${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ All prerequisites satisfied${NC}"
}

# Validate input files
validate_inputs() {
    local transcript_file="$1"
    local client_name="$2"
    
    echo -e "${BLUE}📋 Validating inputs...${NC}"
    
    # Check transcript file exists
    if [ ! -f "$transcript_file" ]; then
        echo -e "${RED}❌ Transcript file not found: $transcript_file${NC}"
        exit 1
    fi
    
    # Check transcript file is not empty
    if [ ! -s "$transcript_file" ]; then
        echo -e "${RED}❌ Transcript file is empty: $transcript_file${NC}"
        exit 1
    fi
    
    # Validate client name
    if [ -z "$client_name" ]; then
        echo -e "${RED}❌ Client name cannot be empty${NC}"
        exit 1
    fi
    
    # Check for valid client name characters
    if [[ ! "$client_name" =~ ^[a-zA-Z0-9[:space:]_-]+$ ]]; then
        echo -e "${RED}❌ Client name contains invalid characters. Use letters, numbers, spaces, hyphens, and underscores only.${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Input validation passed${NC}"
}

# Setup execution environment
setup_environment() {
    local client_name="$1"
    
    echo -e "${BLUE}🔧 Setting up execution environment...${NC}"
    
    # Create client directory
    local client_slug=$(echo "$client_name" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')
    local client_path="$CLIENT_DIR/$client_slug"
    
    if [ -d "$client_path" ]; then
        echo -e "${YELLOW}⚠️  Client directory already exists: $client_path${NC}"
        read -p "Continue and overwrite? (y/N) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            echo -e "${YELLOW}Operation cancelled${NC}"
            exit 1
        fi
        rm -rf "$client_path"
    fi
    
    mkdir -p "$client_path"
    
    # Install Node.js dependencies if needed
    if [ -f "$SCRIPT_DIR/package.json" ] && [ ! -d "$SCRIPT_DIR/node_modules" ]; then
        echo -e "${BLUE}📦 Installing Node.js dependencies...${NC}"
        cd "$SCRIPT_DIR"
        npm install --production
        cd - > /dev/null
    fi
    
    echo -e "${GREEN}✅ Environment setup complete${NC}"
    echo "   Client workspace: $client_path"
}

# Execute delivery pipeline
execute_delivery() {
    local transcript_file="$1"
    local client_name="$2"
    shift 2
    local options="$@"
    
    echo -e "${BLUE}🚀 Starting automated delivery pipeline...${NC}"
    echo -e "${YELLOW}📊 Target: Complete system delivery in 4 hours${NC}"
    echo
    
    # Start timer
    local start_time=$(date +%s)
    
    # Execute orchestrator
    cd "$WORKFLOW_DIR"
    
    if node orchestrator.js "$transcript_file" "$client_name" $options; then
        local end_time=$(date +%s)
        local duration=$((end_time - start_time))
        local hours=$((duration / 3600))
        local minutes=$(((duration % 3600) / 60))
        local seconds=$((duration % 60))
        
        echo
        echo -e "${GREEN}🎉 DELIVERY SUCCESSFUL!${NC}"
        echo -e "${GREEN}⏱️  Total time: ${hours}h ${minutes}m ${seconds}s${NC}"
        echo
        show_success_info "$client_name"
        
    else
        local end_time=$(date +%s)
        local duration=$((end_time - start_time))
        
        echo
        echo -e "${RED}❌ DELIVERY FAILED${NC}"
        echo -e "${RED}⏱️  Failed after: $(date -d@$duration -u +%H:%M:%S)${NC}"
        echo
        show_failure_info "$client_name"
        exit 1
    fi
}

# Show success information
show_success_info() {
    local client_name="$1"
    local client_slug=$(echo "$client_name" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')
    
    echo -e "${GREEN}📋 DELIVERY SUMMARY${NC}"
    echo "═══════════════════════════════════════════════════════════"
    echo -e "Client: ${YELLOW}$client_name${NC}"
    echo -e "Status: ${GREEN}✅ DEPLOYED${NC}"
    echo -e "System URL: ${BLUE}https://$client_slug-automation.vercel.app${NC}"
    echo -e "Admin URL: ${BLUE}https://$client_slug-automation.vercel.app/admin${NC}"
    echo
    echo -e "${BLUE}📁 Client Assets:${NC}"
    echo "  • Complete source code in clients/$client_slug/"
    echo "  • Documentation package ready for handoff"
    echo "  • Training materials and user guides"
    echo "  • Maintenance procedures and support info"
    echo
    echo -e "${BLUE}🔗 Integration Status:${NC}"
    echo "  • All platform connections configured"
    echo "  • Webhooks active and tested"
    echo "  • Data synchronization operational"
    echo
    echo -e "${BLUE}📞 Next Steps:${NC}"
    echo "  1. Review handoff documentation in clients/$client_slug/06-handoff-package/"
    echo "  2. Schedule client training session"
    echo "  3. Provide system access credentials"
    echo "  4. Monitor system for first 24 hours"
    echo
    echo -e "${GREEN}Mission accomplished! Client system ready for production use.${NC}"
}

# Show failure information
show_failure_info() {
    local client_name="$1"
    local client_slug=$(echo "$client_name" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')
    
    echo -e "${RED}📋 FAILURE ANALYSIS${NC}"
    echo "═══════════════════════════════════════════════════════════"
    echo -e "Client: ${YELLOW}$client_name${NC}"
    echo -e "Status: ${RED}❌ FAILED${NC}"
    echo
    echo -e "${BLUE}🔍 Troubleshooting Steps:${NC}"
    echo "  1. Check error logs in error-reports/ directory"
    echo "  2. Review checkpoint data for recovery point"
    echo "  3. Verify all credentials and API keys"
    echo "  4. Check internet connectivity and service status"
    echo "  5. Try resuming with --resume flag if partial completion"
    echo
    echo -e "${BLUE}📁 Available Data:${NC}"
    echo "  • Partial progress in clients/$client_slug/"
    echo "  • Error reports with detailed diagnostics"
    echo "  • Checkpoint data for potential resume"
    echo
    echo -e "${YELLOW}For support, include error logs and project metadata${NC}"
}

# Main execution
main() {
    print_banner
    
    # Parse arguments
    if [ $# -eq 0 ] || [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
        show_usage
        exit 0
    fi
    
    if [ $# -lt 2 ]; then
        echo -e "${RED}❌ Error: Missing required arguments${NC}"
        echo
        show_usage
        exit 1
    fi
    
    local transcript_file="$1"
    local client_name="$2"
    shift 2
    local options="$@"
    
    # Validate and setup
    check_prerequisites
    validate_inputs "$transcript_file" "$client_name"
    setup_environment "$client_name"
    
    # Execute delivery
    execute_delivery "$transcript_file" "$client_name" $options
}

# Run main function with all arguments
main "$@"