const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const connectors = {};

function scanConnectors() {
  const connectorsDir = __dirname;
  const entries = fs.readdirSync(connectorsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const slug = entry.name;
      const configPath = path.join(connectorsDir, slug, 'config.json');
      const indexPath = path.join(connectorsDir, slug, 'index.js');
      
      let config = {};
      let moduleExports = {};

      if (fs.existsSync(configPath)) {
        try {
          config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        } catch (err) {
          logger.error(`[Registry] Failed to parse config for ${slug}: ${err.message}`);
        }
      } else {
        // Fallback for legacy connectors until fully migrated
        try {
          const { getConfig } = require('../config/config-loader');
          config = getConfig(slug) || {};
        } catch (e) {
          // Ignore
        }
      }

      if (fs.existsSync(indexPath)) {
        try {
          moduleExports = require(indexPath);
        } catch (err) {
          logger.error(`[Registry] Failed to load module for ${slug}: ${err.message}`);
        }
      }

      // Extract or set defaults for versioning
      const versionData = moduleExports.version || config.version || {
        current: "1.0",
        supported: "1.x",
        releaseDate: "2024",
        status: config.enabled === false ? "Planned" : "Production",
        compatibility: "v2.0+"
      };
      
      // Ensure it's an object, not just a string
      const version = typeof versionData === 'string' ? { current: versionData, status: config.enabled === false ? "Planned" : "Production" } : versionData;

      // Extract capabilities
      const capabilities = moduleExports.capabilities 
        ? moduleExports.capabilities() 
        : (config.capabilities || ["webhooks", "mapping", "retryQueue"]);

      // Automatically construct metadata
      connectors[slug] = {
        slug,
        config,
        hooks: moduleExports,
        metadata: moduleExports.metadata ? { ...moduleExports.metadata(), version, capabilities } : {
          id: slug,
          name: config.name || slug,
          version,
          capabilities,
          type: config.enabled === false ? 'planned' : 'production'
        },
        health: moduleExports.health || function() {
          return { status: config.enabled === false ? 'down' : 'up' };
        }
      };
      
      logger.info(`[Registry] Loaded connector: ${slug}`);
    }
  }
}

// Initial scan
scanConnectors();

function getConnector(crmName) {
  const key = (crmName || '').toLowerCase();
  return connectors[key] || null;
}

function listConnectors() {
  return Object.keys(connectors).filter(k => k !== 'generic');
}

function hasConnector(crmName) {
  return connectors.hasOwnProperty((crmName || '').toLowerCase());
}

module.exports = { getConnector, listConnectors, hasConnector, connectors, scanConnectors };
