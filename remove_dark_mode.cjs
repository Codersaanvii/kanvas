const fs = require('fs');
const path = require('path');

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf-8');
  const initialContent = content;

  // Regex to match dark:... classes
  // It matches "dark:" followed by any non-whitespace, non-quote characters
  const darkClassRegex = /\bdark:[^\s"'`{}]+/g;
  
  content = content.replace(darkClassRegex, '');
  
  // Clean up any double spaces or dangling spaces left by the removal
  content = content.replace(/  +/g, ' ');
  content = content.replace(/ \}/g, '}');
  content = content.replace(/ \`/g, '`');
  content = content.replace(/ \"/g, '"');
  content = content.replace(/ \'/g, "'");

  if (content !== initialContent) {
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`Updated ${filePath}`);
  }
}

function traverseDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      traverseDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      processFile(fullPath);
    }
  }
}

traverseDir('./src');
console.log('Done stripping dark classes.');
