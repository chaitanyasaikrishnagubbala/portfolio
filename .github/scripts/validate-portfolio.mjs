#!/usr/bin/env node
/**
 * Strict schema & safety validator for frontend/public/data/portfolio.json.
 *
 * Usage:
 *   node .github/scripts/validate-portfolio.mjs <path-to-json>
 *   node .github/scripts/validate-portfolio.mjs --stdin --write <output-path>
 */
import fs from 'node:fs';
import path from 'node:path';

const MAX_BYTES = 256 * 1024; // 256 KB hard limit
const ALLOWED_TOP_KEYS = new Set([
  'meta',
  'profile',
  'skills',
  'projects',
  'certifications',
  'education',
  'achievements',
  'experience',
  'customSections',
]);
const ALLOWED_SKILL_CATEGORIES = new Set([
  'languages',
  'backend',
  'database',
  'frontend',
  'core',
  'tools',
]);

const errors = [];

const fail = (msg) => errors.push(msg);

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const assertString = (obj, key, { required = false, max = 500, label = key } = {}) => {
  const val = obj?.[key];
  if (val === undefined || val === null || val === '') {
    if (required) fail(`${label} is required and must be a non-empty string.`);
    return;
  }
  if (typeof val !== 'string') {
    fail(`${label} must be a string.`);
    return;
  }
  if (val.length > max) {
    fail(`${label} exceeds maximum length of ${max} characters.`);
  }
};

const assertSafeUrl = (val, label) => {
  if (val === undefined || val === null || val === '') return;
  if (typeof val !== 'string') {
    fail(`${label} must be a string.`);
    return;
  }
  const trimmed = val.trim();
  if (!trimmed) return;
  if (trimmed.length > 500) {
    fail(`${label} exceeds maximum length of 500 characters.`);
    return;
  }
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/')
  ) {
    return;
  }
  fail(`${label} must start with https://, http://, mailto:, or / (got unsafe URL scheme).`);
};

const assertStringArray = (val, label, { maxItems = 50, maxLen = 400 } = {}) => {
  if (val === undefined) return;
  if (!Array.isArray(val)) {
    fail(`${label} must be an array of strings.`);
    return;
  }
  if (val.length > maxItems) {
    fail(`${label} exceeds max items (${maxItems}).`);
    return;
  }
  val.forEach((item, i) => {
    if (typeof item !== 'string') {
      fail(`${label}[${i}] must be a string.`);
    } else if (item.length > maxLen) {
      fail(`${label}[${i}] exceeds ${maxLen} characters.`);
    }
  });
};

const validatePortfolio = (data) => {
  if (!isPlainObject(data)) {
    fail('Root value must be a JSON object.');
    return;
  }

  for (const key of Object.keys(data)) {
    if (!ALLOWED_TOP_KEYS.has(key)) {
      fail(`Unexpected top-level key: "${key}".`);
    }
  }

  // Profile
  if (!isPlainObject(data.profile)) {
    fail('profile must be an object.');
  } else {
    const p = data.profile;
    assertString(p, 'fullName', { required: true, max: 150, label: 'profile.fullName' });
    assertString(p, 'shortName', { max: 80, label: 'profile.shortName' });
    assertString(p, 'role', { required: true, max: 200, label: 'profile.role' });
    assertStringArray(p.typingRoles, 'profile.typingRoles', { maxItems: 12, maxLen: 120 });
    assertString(p, 'summary', { required: true, max: 1000, label: 'profile.summary' });
    assertString(p, 'bio', { max: 3000, label: 'profile.bio' });
    assertString(p, 'extendedBio', { max: 3000, label: 'profile.extendedBio' });
    assertString(p, 'educationDegree', { max: 200, label: 'profile.educationDegree' });
    assertString(p, 'college', { max: 150, label: 'profile.college' });
    assertString(p, 'collegeFullName', { max: 250, label: 'profile.collegeFullName' });
    assertString(p, 'cgpa', { max: 40, label: 'profile.cgpa' });
    assertString(p, 'graduationStatus', { max: 200, label: 'profile.graduationStatus' });
    assertString(p, 'location', { max: 150, label: 'profile.location' });
    assertString(p, 'availabilityBadge', { max: 150, label: 'profile.availabilityBadge' });
    assertString(p, 'email', { max: 150, label: 'profile.email' });
    assertString(p, 'dsaSolved', { max: 40, label: 'profile.dsaSolved' });
    assertString(p, 'codechefHandle', { max: 80, label: 'profile.codechefHandle' });
    assertSafeUrl(p.resumeUrl, 'profile.resumeUrl');
    assertSafeUrl(p.githubUrl, 'profile.githubUrl');
    assertSafeUrl(p.linkedinUrl, 'profile.linkedinUrl');
    assertSafeUrl(p.leetcodeUrl, 'profile.leetcodeUrl');
    assertSafeUrl(p.codechefUrl, 'profile.codechefUrl');
  }

  // Generic array section check
  const checkArray = (key, maxItems, fn) => {
    const arr = data[key];
    if (!Array.isArray(arr)) {
      fail(`${key} must be an array.`);
      return;
    }
    if (arr.length > maxItems) {
      fail(`${key} exceeds max items (${maxItems}).`);
      return;
    }
    arr.forEach((item, idx) => {
      if (!isPlainObject(item)) {
        fail(`${key}[${idx}] must be an object.`);
        return;
      }
      fn(item, `${key}[${idx}]`);
    });
  };

  checkArray('skills', 150, (item, loc) => {
    assertString(item, 'name', { required: true, max: 120, label: `${loc}.name` });
    if (!ALLOWED_SKILL_CATEGORIES.has(item.category)) {
      fail(`${loc}.category must be one of: ${[...ALLOWED_SKILL_CATEGORIES].join(', ')}.`);
    }
    assertString(item, 'description', { max: 400, label: `${loc}.description` });
    if (item.level !== undefined && (typeof item.level !== 'number' || item.level < 0 || item.level > 100)) {
      fail(`${loc}.level must be a number between 0 and 100.`);
    }
  });

  checkArray('projects', 50, (item, loc) => {
    assertString(item, 'title', { required: true, max: 160, label: `${loc}.title` });
    assertString(item, 'subtitle', { max: 200, label: `${loc}.subtitle` });
    assertString(item, 'description', { required: true, max: 1500, label: `${loc}.description` });
    assertString(item, 'longDescription', { max: 4000, label: `${loc}.longDescription` });
    assertStringArray(item.stack, `${loc}.stack`, { maxItems: 30, maxLen: 80 });
    assertStringArray(item.features, `${loc}.features`, { maxItems: 30, maxLen: 250 });
    assertStringArray(item.architecture, `${loc}.architecture`, { maxItems: 30, maxLen: 350 });
    assertSafeUrl(item.githubUrl, `${loc}.githubUrl`);
    assertSafeUrl(item.demoUrl, `${loc}.demoUrl`);
    assertSafeUrl(item.imageUrl, `${loc}.imageUrl`);
    assertString(item, 'status', { max: 60, label: `${loc}.status` });
  });

  checkArray('certifications', 50, (item, loc) => {
    assertString(item, 'title', { required: true, max: 200, label: `${loc}.title` });
    assertString(item, 'issuer', { max: 150, label: `${loc}.issuer` });
    assertString(item, 'date', { max: 80, label: `${loc}.date` });
    assertString(item, 'description', { max: 1000, label: `${loc}.description` });
    assertSafeUrl(item.credentialUrl, `${loc}.credentialUrl`);
  });

  checkArray('education', 20, (item, loc) => {
    assertString(item, 'degree', { required: true, max: 200, label: `${loc}.degree` });
    assertString(item, 'institution', { required: true, max: 250, label: `${loc}.institution` });
    assertString(item, 'location', { max: 150, label: `${loc}.location` });
    assertString(item, 'duration', { max: 120, label: `${loc}.duration` });
    assertString(item, 'scoreLabel', { max: 60, label: `${loc}.scoreLabel` });
    assertString(item, 'score', { max: 60, label: `${loc}.score` });
    assertString(item, 'highlight', { max: 300, label: `${loc}.highlight` });
    assertString(item, 'description', { max: 1500, label: `${loc}.description` });
  });

  checkArray('achievements', 50, (item, loc) => {
    assertString(item, 'title', { required: true, max: 200, label: `${loc}.title` });
    assertString(item, 'category', { max: 120, label: `${loc}.category` });
    assertString(item, 'description', { max: 1500, label: `${loc}.description` });
    assertString(item, 'year', { max: 40, label: `${loc}.year` });
    assertStringArray(item.highlights, `${loc}.highlights`, { maxItems: 20, maxLen: 250 });
  });

  checkArray('experience', 30, (item, loc) => {
    assertString(item, 'title', { required: true, max: 200, label: `${loc}.title` });
    assertString(item, 'type', { max: 120, label: `${loc}.type` });
    assertStringArray(item.details, `${loc}.details`, { maxItems: 20, maxLen: 250 });
  });

  checkArray('customSections', 20, (item, loc) => {
    assertString(item, 'title', { required: true, max: 150, label: `${loc}.title` });
    assertString(item, 'badge', { max: 100, label: `${loc}.badge` });
    assertString(item, 'subtitle', { max: 500, label: `${loc}.subtitle` });
    if (item.published !== undefined && typeof item.published !== 'boolean') {
      fail(`${loc}.published must be a boolean.`);
    }
    if (item.items !== undefined) {
      if (!Array.isArray(item.items)) {
        fail(`${loc}.items must be an array.`);
      } else {
        item.items.forEach((sub, si) => {
          const sloc = `${loc}.items[${si}]`;
          if (!isPlainObject(sub)) {
            fail(`${sloc} must be an object.`);
            return;
          }
          assertString(sub, 'heading', { required: true, max: 200, label: `${sloc}.heading` });
          assertString(sub, 'description', { max: 1500, label: `${sloc}.description` });
          assertString(sub, 'tag', { max: 80, label: `${sloc}.tag` });
          assertSafeUrl(sub.link, `${sloc}.link`);
        });
      }
    }
  });
};

// CLI Execution
const args = process.argv.slice(2);
const useEnv = args.includes('--from-env');
const writeIdx = args.indexOf('--write');
const writePath = writeIdx !== -1 ? args[writeIdx + 1] : null;
const filePath = !useEnv && args[0] && !args[0].startsWith('--') ? args[0] : null;

let rawText = '';
if (useEnv) {
  rawText = process.env.PORTFOLIO_JSON || '';
  if (!rawText) {
    console.error('PORTFOLIO_JSON environment variable is empty.');
    process.exit(1);
  }
} else if (filePath) {
  rawText = fs.readFileSync(path.resolve(filePath), 'utf8');
} else {
  console.error('Usage: validate-portfolio.mjs <file> OR --from-env --write <output>');
  process.exit(1);
}

if (Buffer.byteLength(rawText, 'utf8') > MAX_BYTES) {
  console.error(`Payload exceeds ${MAX_BYTES} bytes limit.`);
  process.exit(1);
}

let parsed;
try {
  parsed = JSON.parse(rawText);
} catch (err) {
  console.error(`Invalid JSON: ${err.message}`);
  process.exit(1);
}

validatePortfolio(parsed);

if (errors.length > 0) {
  console.error('Portfolio JSON validation failed:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

if (writePath) {
  const normalized = {
    meta: {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    },
    profile: parsed.profile,
    skills: parsed.skills,
    projects: parsed.projects,
    certifications: parsed.certifications,
    education: parsed.education,
    achievements: parsed.achievements,
    experience: parsed.experience,
    customSections: parsed.customSections,
  };
  const resolvedOut = path.resolve(writePath);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  fs.writeFileSync(resolvedOut, JSON.stringify(normalized, null, 2) + '\n', 'utf8');
  console.log(`Validated and wrote ${resolvedOut}`);
} else {
  console.log('Portfolio JSON validation passed.');
}
