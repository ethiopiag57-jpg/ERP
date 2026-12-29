const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const archiveDir = path.join(rootDir, 'docs', 'archive');

if (!fs.existsSync(archiveDir)) {
  fs.mkdirSync(archiveDir, { recursive: true });
}

const keepFiles = new Set([
  'README.md',
  'START_HERE.md',
  'DEMO_ACCOUNTS.md',
  'Hotel_Management_System_Project_Proposal.md',
  'LICENSE',
]);

const files = fs.readdirSync(rootDir);
let movedCount = 0;

for (const file of files) {
  const fullPath = path.join(rootDir, file);
  const stat = fs.statSync(fullPath);

  if (stat.isFile() && (file.endsWith('.md') || file.endsWith('.txt'))) {
    if (!keepFiles.has(file)) {
      const destPath = path.join(archiveDir, file);
      fs.renameSync(fullPath, destPath);
      movedCount++;
      console.log(`Moved: ${file}`);
    }
  }
}

console.log(`\nSuccessfully archived ${movedCount} files to docs/archive/`);
