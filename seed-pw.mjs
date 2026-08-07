import { chromium } from 'playwright';

const users = [
  { name: "Yash Trivedi", email: "yash.trivedi@example.com", id: "Yash" },
  { name: "Ishita Bhatia", email: "ishita.bhatia@example.com", id: "Ishita" },
  { name: "Devansh Rathi", email: "devansh.rathi@example.com", id: "Devansh" },
  { name: "Simran Kaur", email: "simran.kaur@example.com", id: "Simran" },
  { name: "Harsh Vyas", email: "harsh.vyas@example.com", id: "Harsh" },
  { name: "Tanvi Deshmukh", email: "tanvi.deshmukh@example.com", id: "Tanvi" },
  { name: "Kabir Ahluwalia", email: "kabir.ahluwalia@example.com", id: "Kabir" },
  { name: "Ritika Saxena", email: "ritika.saxena@example.com", id: "Ritika" },
  { name: "Om Yadav", email: "om.yadav@example.com", id: "Om" },
  { name: "Aarushi Bansal", email: "aarushi.bansal@example.com", id: "Aarushi" },
  { name: "Manav Chopra", email: "manav.chopra@example.com", id: "Manav" },
  { name: "Shreya Iyengar", email: "shreya.iyengar@example.com", id: "Shreya" },
  { name: "Yuvraj Thakur", email: "yuvraj.thakur@example.com", id: "Yuvraj" },
  { name: "Palak Mishra", email: "palak.mishra@example.com", id: "Palak" },
  { name: "Dhruv Kulkarni", email: "dhruv.kulkarni@example.com", id: "Dhruv" }
];

async function seed() {
  const browser = await chromium.launch({ headless: true });
  
  for (const user of users) {
    const page = await browser.newPage();
    try {
      console.log(`Seeding ${user.name}...`);
      await page.goto('http://localhost:3000/auth/sign-up');
      await page.fill('#signup-name', user.name);
      
      // select university
      await page.click('button:has-text("Select a university...")');
      await page.fill('input[placeholder="Search universities..."]', 'Example');
      await page.click('li:has-text("Example University")');
      
      const collegeId = user.email.split('@')[0];
      await page.fill('#signup-collegeId', collegeId);
      
      await page.fill('#signup-password', 'TestPass123!');
      
      await Promise.all([
        page.waitForNavigation({ url: '**/dashboard**', timeout: 10000 }),
        page.click('button[type="submit"]')
      ]);
      console.log(`Successfully seeded ${user.name}`);
    } catch (e) {
      console.error(`Failed for ${user.name}:`, e.message);
    } finally {
      await page.close();
    }
  }
  
  await browser.close();
}

seed();
