import { randomBytes, pbkdf2Sync } from "node:crypto";
import { createInterface } from "node:readline";

const rl = createInterface({ input: process.stdin, output: process.stdout });
rl.question("Enter the initial admin password: ", password => {
  rl.close();
  if (password.length < 14) {
    console.error("Use at least 14 characters. No hash was generated.");
    process.exit(1);
  }
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(password, salt, 310000, 32, "sha256");
  console.log("\nADMIN_PASSWORD_HASH=");
  console.log(salt.toString("base64url") + "." + hash.toString("base64url"));
  console.log("\nStore this value as a Cloudflare Pages secret. Do not commit it.");
});
