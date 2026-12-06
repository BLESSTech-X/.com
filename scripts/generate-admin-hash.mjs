import { randomBytes, pbkdf2Sync } from "node:crypto";

if (!process.stdin.isTTY) {
  console.error("Run this script in an interactive terminal.");
  process.exit(1);
}
process.stdout.write("Enter a new admin password (minimum 14 characters): ");
process.stdin.setRawMode(true);
process.stdin.resume();
let password = "";
process.stdin.on("data", chunk => {
  for (const byte of chunk) {
    if (byte === 3) process.exit(1);
    if (byte === 13 || byte === 10) {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
      if (password.length < 14) {
        console.error("Use at least 14 characters. No hash was generated.");
        process.exit(1);
      }
      const salt = randomBytes(16);
      const hash = pbkdf2Sync(password, salt, 310000, 32, "sha256");
      console.log("ADMIN_PASSWORD_HASH=" + salt.toString("base64url") + "." + hash.toString("base64url"));
      console.log("Store this value as a Cloudflare Pages secret. Do not commit it.");
      password = "";
      process.exit(0);
    }
    if (byte === 127 || byte === 8) password = password.slice(0, -1);
    else if (byte >= 32) password += String.fromCharCode(byte);
  }
});
