const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#339af0;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#228be6;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="28" fill="url(#grad)"/>
  <circle cx="64" cy="52" r="28" fill="none" stroke="white" stroke-width="6"/>
  <path d="M48 52 L64 52 M64 52 L76 52 M64 40 L64 64" stroke="white" stroke-width="5" stroke-linecap="round"/>
  <path d="M44 80 L84 80" stroke="white" stroke-width="4" stroke-linecap="round"/>
  <path d="M48 90 L80 90" stroke="white" stroke-width="4" stroke-linecap="round"/>
  <path d="M52 100 L76 100" stroke="white" stroke-width="4" stroke-linecap="round"/>
  <circle cx="84" cy="28" r="16" fill="#ff6b6b"/>
  <path d="M78 24 L90 32 M90 24 L78 32" stroke="white" stroke-width="3" stroke-linecap="round"/>
</svg>`;

const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir);
}

const svgPath = path.join(iconsDir, 'icon.svg');
fs.writeFileSync(svgPath, svgContent);

const sizes = [16, 48, 128];

sizes.forEach(size => {
  const pngPath = path.join(iconsDir, `icon${size}.png`);
  try {
    execSync(`sips -s format png -z ${size} ${size} "${svgPath}" --out "${pngPath}"`);
    console.log(`Created icon${size}.png`);
  } catch (error) {
    console.log(`sips not available, creating placeholder for icon${size}.png`);
    const placeholder = Buffer.alloc(size * size * 4);
    fs.writeFileSync(pngPath, placeholder);
  }
});

console.log('Icon generation complete!');
