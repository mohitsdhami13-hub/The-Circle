const https = require('https');

https.get('https://the-circle-gold.vercel.app', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    // Look for scripts
    const scriptRegex = /<script src="(\/_next\/static\/chunks\/[a-zA-Z0-9-_\.]+)"/g;
    const scripts = [];
    let match;
    while ((match = scriptRegex.exec(data)) !== null) {
      scripts.push(match[1]);
    }
    
    let found = false;
    let pending = scripts.length;
    if (pending === 0) console.log("No scripts found");
    
    scripts.forEach(script => {
      https.get(`https://the-circle-gold.vercel.app${script}`, (sRes) => {
        let sData = '';
        sRes.on('data', chunk => sData += chunk);
        sRes.on('end', () => {
          const urlMatch = sData.match(/https:\/\/[a-z0-9-]+\.convex\.cloud/g);
          if (urlMatch) {
            console.log(`Found in ${script}:`, urlMatch[0]);
            found = true;
          }
          pending--;
          if (pending === 0 && !found) console.log("Not found in any script");
        });
      });
    });
  });
});
