const { ConvexHttpClient } = require("convex/browser");

// We use the prod url since Vercel might be using it
const client = new ConvexHttpClient("https://happy-otter-123.convex.cloud");

async function run() {
  try {
    const offers = await client.query("offers:listAllUnlocked");
    console.log(`Fetched ${offers.length} offers`);
    for (const offer of offers) {
      if (!offer.skill) {
        console.log(`Offer ${offer._id} is missing skill!`, offer);
      } else if (!offer.skill.category) {
        console.log(`Offer ${offer._id} skill is missing category!`, offer.skill);
      }
    }
    console.log("Check complete.");
  } catch (err) {
    console.error("Query failed:", err.message);
  }
}
run();
