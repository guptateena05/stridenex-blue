#!/usr/bin/env node
/**
 * Translation completeness & quality check across all 23 supported locales
 * and 12 modular JSON namespaces.
 */
const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.resolve(__dirname, '../src/localization/locales');

const LANGUAGES = [
  'en', 'hi', 'bn', 'mr', 'gu', 'pa', 'ta', 'te', 'kn', 'ml', 'or', 'as',
  'ur', 'sa', 'ks', 'kok', 'mni', 'ne', 'sd', 'brx', 'doi', 'mai', 'sat',
];

const NAMESPACES = [
  'common', 'auth', 'onboarding', 'home', 'jobs', 'applications',
  'work', 'profile', 'notifications', 'help', 'settings', 'labels',
];

// Values intentionally kept uniform across scripts (brand name, numeric thresholds, email format example)
const ALLOWED_UNIVERSAL_VALUES = new Set([
  'StrideNex Blue',
  'worker@example.com',
  '25',
  '₹15,000+',
  '₹20,000+',
  '₹25,000+',
]);

function flattenObject(obj, prefix = '') {
  const result = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(result, flattenObject(v, key));
    } else {
      result[key] = v;
    }
  }
  return result;
}

function extractVars(str) {
  if (typeof str !== 'string') return [];
  const matches = str.match(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g) || [];
  return matches.map(m => m.replace(/[{} ]/g, '')).sort();
}

let errors = 0;
let totalKeysChecked = 0;

// Load English reference baseline
const enMaps = {};
for (const ns of NAMESPACES) {
  const filePath = path.join(LOCALES_DIR, 'en', `${ns}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`MISSING BASELINE: ${filePath}`);
    process.exit(1);
  }
  enMaps[ns] = flattenObject(JSON.parse(fs.readFileSync(filePath, 'utf8')));
}

for (const lang of LANGUAGES) {
  if (lang === 'en') continue;
  for (const ns of NAMESPACES) {
    const filePath = path.join(LOCALES_DIR, lang, `${ns}.json`);
    if (!fs.existsSync(filePath)) {
      console.error(`[${lang}/${ns}] Missing file: ${filePath}`);
      errors++;
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
      console.error(`[${lang}/${ns}] Invalid JSON: ${e.message}`);
      errors++;
      continue;
    }

    const flat = flattenObject(parsed);
    const ref = enMaps[ns];

    for (const [key, enVal] of Object.entries(ref)) {
      totalKeysChecked++;
      if (!(key in flat)) {
        console.error(`[${lang}/${ns}] Missing key: ${key}`);
        errors++;
        continue;
      }
      const val = flat[key];
      if (typeof val !== 'string' || val.trim().length === 0) {
        console.error(`[${lang}/${ns}] Empty translation for key: ${key}`);
        errors++;
        continue;
      }
      if (
        val.trim() === String(enVal).trim() &&
        !ALLOWED_UNIVERSAL_VALUES.has(String(enVal).trim())
      ) {
        console.error(`[${lang}/${ns}] Untranslated (identical to EN) for ${key}: "${val}"`);
        errors++;
      }
      const enVars = extractVars(enVal);
      const trVars = extractVars(val);
      if (JSON.stringify(enVars) !== JSON.stringify(trVars)) {
        console.error(
          `[${lang}/${ns}] Variable mismatch for ${key}: expected [${enVars.join(',')}] got [${trVars.join(',')}]`,
        );
        errors++;
      }
    }

    for (const key of Object.keys(flat)) {
      if (!(key in ref)) {
        console.error(`[${lang}/${ns}] Extra unknown key: ${key}`);
        errors++;
      }
    }
  }
}

if (errors > 0) {
  console.error(`\nFAILED: ${errors} translation issue(s) found across ${totalKeysChecked} key checks.`);
  process.exit(1);
}

console.log(
  `PASS: All ${LANGUAGES.length} languages x ${NAMESPACES.length} namespaces verified cleanly (${totalKeysChecked} localized keys checked, 0 errors).`,
);
