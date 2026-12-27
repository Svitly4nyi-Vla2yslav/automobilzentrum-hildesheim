// Check the staged Git tree without printing credential values.
import {spawnSync} from 'node:child_process';
const git = (...args) => spawnSync('git', args, {encoding:'utf8', maxBuffer:16*1024*1024});
const entries = git('ls-files','-z');
if (entries.status !== 0) {
  console.error('Unable to inspect Git index.');
  process.exit(1);
}
const issues = new Set(entries.stdout.split('\0').filter(path => {
  const name = path.split('/').pop();
  return name !== '.env.example' && /^\.env(?:\.|$)/.test(name) ||
    /firebase-adminsdk.*\.json$|(?:^|-)service-account\.json$/i.test(name);
}));
const template = git('show',':.env.example');
if (template.status === 0 && template.stdout.split(/\r?\n/).some(line => /^[A-Za-z_][A-Za-z0-9_]*=.+/.test(line))) issues.add('.env.example');
const matched = git('grep','-I','-l','-E','--cached','AIza[0-9A-Za-z_-]{35}|-----BEGIN ([A-Z]+ )?PRIVATE KEY-----','--','.');
if (matched.status === 0) matched.stdout.trim().split('\n').filter(Boolean).forEach(path=>issues.add(path));
else if (matched.status !== 1) {
  console.error('Unable to scan staged files.');
  process.exit(1);
}
if (issues.size) {
  console.error('Blocked: possible credential or populated environment file in Git index:', [...issues].join(', '));
  process.exit(1);
}
console.log('Git index: no tracked private environment files, populated template, Google API keys or private-key headers detected.');
