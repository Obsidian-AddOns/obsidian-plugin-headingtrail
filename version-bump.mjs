import { readFileSync, writeFileSync } from 'node:fs';

// Runs as the npm "version" lifecycle script: copies the new package.json
// version into manifest.json so both files never diverge.
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
manifest.version = version;
writeFileSync('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
