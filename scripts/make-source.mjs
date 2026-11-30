// Source AltStore / FlareStore / SideStore pour la dernière build de Lumio Trail.
// Usage : node scripts/make-source.mjs <version> <tag> <ipa>
import { statSync, writeFileSync } from 'node:fs';

const [version, tag, ipa = 'lumio-trail-unsigned.ipa'] = process.argv.slice(2);
const repo = process.env.GITHUB_REPOSITORY || 'nono7444/-lumio-trail';
const size = statSync(ipa).size;
const date = new Date().toISOString();
const downloadURL = `https://github.com/${repo}/releases/download/${tag}/${ipa}`;
const iconURL = `https://raw.githubusercontent.com/${repo}/main/resources/icon.png`;

const app = {
  name: 'Lumio Trail',
  bundleIdentifier: 'lol.wawanono.lumiotrail',
  developerName: 'Norman',
  subtitle: 'Trail · plans du livre',
  localizedDescription: 'Plans trail court, long et ultra personnalisés, renfo kettlebell, nutrition, export COROS et partage entre frères.',
  iconURL,
  tintColor: '#34E2A6',
  category: 'utilities',
  version,
  versionDate: date,
  downloadURL,
  size,
  versions: [{ version, buildVersion: version.split('.').pop(), date, size, downloadURL, minOSVersion: '15.0', localizedDescription: `Build ${tag}` }],
  appPermissions: { entitlements: [], privacy: {} },
};

writeFileSync('altstore.json', JSON.stringify({
  name: 'Lumio Trail',
  identifier: 'lol.wawanono.lumiotrail.source',
  sourceURL: `https://github.com/${repo}/releases/latest/download/altstore.json`,
  subtitle: 'Trail · plans du livre',
  iconURL,
  tintColor: '#34E2A6',
  apps: [app],
  news: [],
}, null, 2));
console.log(`altstore.json : Lumio Trail ${version} → ${downloadURL} (${size} octets)`);
