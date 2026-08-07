import { ConvexHttpClient } from "convex/browser";


const client = new ConvexHttpClient("https://aware-vole-859.eu-west-1.convex.cloud");

async function run() {
  const users = [
    { email: "123456789@cuchd.in", name: "maze", id: "k179gjkeh4ez9cy6mt916nrcrd8c1jn5" },
    { email: "yash.trivedi@example.com", name: "Yash Trivedi", id: "k17fxsa5w069hyf89sd5dwnz0n8c0dtr" },
    { email: "ishita.bhatia@example.com", name: "Ishita Bhatia", id: "k17czs2p07ab2kpf7827cg8hvx8c11zz" }
  ];
  
  console.log("Calling mutation...");
  try {
    const res = await client.mutation("seedHack:seedHackActivity", { users });
    console.log(res);
  } catch (e) {
    console.error(e);
  }
}

run();
