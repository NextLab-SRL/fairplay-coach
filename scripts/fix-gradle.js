import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const gradleFile = path.join(__dirname, '../android/capacitor-cordova-android-plugins/build.gradle');

if (fs.existsSync(gradleFile)) {
  let content = fs.readFileSync(gradleFile, 'utf8');
  
  // Safe replacement of the specific flatDir block using regex that handles newlines/spaces
  // Matches flatDir { ... } block specifically with the libs content
  const flatDirRegex = /flatDir\s*\{\s*dirs 'src\/main\/libs', 'libs'\s*\}/;
  
  if (flatDirRegex.test(content)) {
    const match = content.match(flatDirRegex);
    if (match) {
        // Comment out the whole block
        const replaced = `// ${match[0].replace(/\n/g, '\n// ')}`;
        content = content.replace(flatDirRegex, replaced);
        fs.writeFileSync(gradleFile, content);
        console.log('✅ Commented out flatDir in capacitor-cordova-android-plugins/build.gradle');
    }
  } else {
    console.log('Build file already patched or flatDir pattern not found.');
  }
} else {
  console.error('File not found:', gradleFile);
}
