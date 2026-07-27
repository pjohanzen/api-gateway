/**
 * config-loader.js — Dynamic JSON configuration loader
 *
 * Loads, caches, and hot-reloads JSON configuration files from the /config
 * directory. Provides a simple API for the rest of the application to access
 * configuration without directly reading files.
 *
 * Usage:
 *   const { getConfig, reloadConfig, reloadAll } = require('./config-loader');
 *   const appConfig = getConfig('app');       // loads config/app.json
 *   const pdConfig  = getConfig('pipedrive'); // loads config/pipedrive.json
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const CONFIG_DIR = path.join(__dirname, '..', '..', 'config');

/** In-memory cache of loaded configurations */
const cache = {};

/** Default values when a config file is missing or empty */
const DEFAULTS = {
  app: {
    version: '1.5.0',
    environment: 'development',
    defaultPort: 3000,
  },
  pipedrive: {
    pipeline_id: null,
    stage_id: null,
    owner_id: null,
    duplicateStrategy: ['email'],
  },
  kindred: {
    name: 'Kindred',
    enabled: true,
    secret: '',
    fieldMapping: {
      caseId: 'caseId',
      firstName: 'firstName',
      lastName: 'lastName',
      email: 'email',
      phone: 'phone',
      funeralHome: 'funeralHome',
      director: 'director',
      serviceDate: 'serviceDate',
      caseStatus: 'caseStatus',
    },
  },
  gather: {
    name: 'Gather',
    enabled: true,
    secret: 'whsec_gather_7718FEqiz2JzVdBP4r90XRCK',
    fieldMapping: {
      caseId: 'id',
      firstName: 'deceased.firstName',
      lastName: 'deceased.lastName',
      email: 'deceased.email',
      phone: 'deceased.phone',
      funeralHome: 'location.name',
      director: 'service.director',
      serviceDate: 'service.date',
      caseStatus: 'status',
      address: 'location.address',
      city: 'location.city',
      state: 'location.state',
      zip: 'location.zip'
    },
    triggerType: 'At Need',
    pipeline_id: null,
    stage_id: null,
    owner_id: null,
    duplicateStrategy: ['email']
  },
  passare: {
    name: 'Passare',
    enabled: true,
    secret: '',
    fieldMapping: {},
  },
  srs: {
    name: 'SRS',
    enabled: true,
    secret: '',
    fieldMapping: {},
  },
};

/**
 * Load a configuration file from disk.
 *
 * @param {string} name — Config name (e.g. 'app', 'pipedrive', 'kindred')
 * @returns {Object}    — Parsed configuration merged with defaults
 */
function loadConfig(name) {
  const filePath = path.join(CONFIG_DIR, `${name}.json`);

  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      // Merge defaults with file values (file values take precedence)
      const defaults = DEFAULTS[name] || {};
      return { ...defaults, ...parsed };
    }
  } catch (error) {
    logger.error(`Failed to load config/${name}.json: ${error.message}`);
  }

  // Return defaults if file missing or parse failed
  return DEFAULTS[name] || {};
}

/**
 * Get a configuration by name. Returns the cached version if available,
 * otherwise loads from disk and caches.
 *
 * @param {string} name — Config name (e.g. 'app', 'pipedrive', 'kindred')
 * @returns {Object}    — Configuration object
 */
function getConfig(name) {
  if (!cache[name]) {
    cache[name] = loadConfig(name);
  }
  return cache[name];
}

/**
 * Force-reload a specific configuration from disk, updating the cache.
 *
 * @param {string} name — Config name to reload
 * @returns {Object}    — Fresh configuration object
 */
function reloadConfig(name) {
  cache[name] = loadConfig(name);
  logger.info(`Configuration reloaded: ${name}`);
  return cache[name];
}

/**
 * Reload all known configurations from disk.
 */
function reloadAll() {
  const configFiles = ['app', 'pipedrive', 'kindred', 'gather', 'passare', 'srs'];
  for (const name of configFiles) {
    cache[name] = loadConfig(name);
  }
  logger.info('All configurations reloaded');
}

/**
 * Save a configuration to disk and update the cache.
 *
 * @param {string} name   — Config name
 * @param {Object} config — Configuration object to save
 */
function saveConfig(name, config) {
  const filePath = path.join(CONFIG_DIR, `${name}.json`);

  try {
    // Ensure config directory exists
    if (!fs.existsSync(CONFIG_DIR)) {
      fs.mkdirSync(CONFIG_DIR, { recursive: true });
    }

    fs.writeFileSync(filePath, JSON.stringify(config, null, 2) + '\n', 'utf8');
    cache[name] = config;
    logger.info(`Configuration saved: ${name}`);
  } catch (error) {
    logger.error(`Failed to save config/${name}.json: ${error.message}`);
    throw error;
  }
}

// Watch config folder for changes to hot-reload them in memory
try {
  if (fs.existsSync(CONFIG_DIR)) {
    fs.watch(CONFIG_DIR, (eventType, filename) => {
      if (filename && filename.endsWith('.json')) {
        const name = path.basename(filename, '.json');
        try {
          cache[name] = loadConfig(name);
          logger.info(`Configuration hot-reloaded from disk: ${name}`);
        } catch (e) {
          logger.error(`Failed to hot-reload config: ${filename}: ${e.message}`);
        }
      }
    });
  }
} catch (error) {
  logger.error(`Failed to start config directory watcher: ${error.message}`);
}

module.exports = { getConfig, reloadConfig, reloadAll, saveConfig };
