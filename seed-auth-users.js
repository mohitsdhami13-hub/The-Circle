const users = [
  { name: "Yash Trivedi", email: "yash.trivedi@example.com" },
  { name: "Ishita Bhatia", email: "ishita.bhatia@example.com" },
  { name: "Devansh Rathi", email: "devansh.rathi@example.com" },
  { name: "Simran Kaur", email: "simran.kaur@example.com" },
  { name: "Harsh Vyas", email: "harsh.vyas@example.com" },
  { name: "Tanvi Deshmukh", email: "tanvi.deshmukh@example.com" },
  { name: "Kabir Ahluwalia", email: "kabir.ahluwalia@example.com" },
  { name: "Ritika Saxena", email: "ritika.saxena@example.com" },
  { name: "Om Yadav", email: "om.yadav@example.com" },
  { name: "Aarushi Bansal", email: "aarushi.bansal@example.com" },
  { name: "Manav Chopra", email: "manav.chopra@example.com" },
  { name: "Shreya Iyengar", email: "shreya.iyengar@example.com" },
  { name: "Yuvraj Thakur", email: "yuvraj.thakur@example.com" },
  { name: "Palak Mishra", email: "palak.mishra@example.com" },
  { name: "Dhruv Kulkarni", email: "dhruv.kulkarni@example.com" }
];

async function seed() {
  for (const user of users) {
    try {
      const res = await fetch("https://aware-vole-859.eu-west-1.convex.site/api/auth/sign-up/email", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Origin": "https://the-circle-gold.vercel.app",
        },
        body: JSON.stringify({ ...user, password: "TestPass123!" })
      });
      const data = await res.json().catch(() => null);
      console.log(`Seeded ${user.email}:`, res.status, data);
    } catch (e) {
      console.error(`Failed to seed ${user.email}:`, e);
    }
  }
}

seed();
