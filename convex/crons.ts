import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";


const crons = cronJobs();


crons.interval(
  "expire-loops",
  { minutes: 15 },
  internal.tradeLoops.expireLoops
);

export default crons;
