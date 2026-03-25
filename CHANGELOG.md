# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-03-25

### Added
- **Discovery Tools** (2 new tools)
  - `birst_get_dashboard` - Get detailed dashboard information
  - `birst_get_report` - Get detailed report information

- **Infrastructure Tools** (6 new tools)
  - `birst_create_variable` - Create a new variable
  - `birst_update_variable` - Update a variable
  - `birst_delete_variable` - Delete a variable
  - `birst_delete_join` - Delete a join relationship
  - `birst_delete_source` - Delete a source
  - `birst_add_hierarchy_level` - Add level to hierarchy

- **Job Tracking Tools** (2 new tools)
  - `birst_get_job_status` - Get status of a running/completed job
  - `birst_job_action` - Cancel or clear job status

- **Package Management Tools** (5 new tools)
  - `birst_list_packages` - List packages in a space
  - `birst_list_available_packages` - List packages available for import
  - `birst_import_package` - Import a package into a space
  - `birst_create_package` - Create a new package
  - `birst_delete_package` - Delete a package

- **Administration Tools** (1 new tool)
  - `birst_space_action` - Perform space actions (replicate, publish, clear cache, etc.)

### Changed
- Updated README with comprehensive tool documentation organized in 7 tiers
- Enhanced documentation for query tool safeguards
- Improved listVariables tool to include GUIDs for CRUD operations

### Total Tools
- 41 tools enabled by default (up to 46 with optional GenAI and ICW features)

## [1.0.0] - 2026-03-23

### Added
- Initial release of Infor Birst MCP Server
- Core discovery, infrastructure, workflow, and administration tools
- Support for multiple Birst environments (TST, PRD, TRN)
- ION API authentication
- Optional GenAI and ICW query tools (disabled by default)
