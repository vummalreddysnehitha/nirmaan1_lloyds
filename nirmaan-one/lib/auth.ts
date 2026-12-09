import "dotenv/config";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { pool } from "./db";

export const auth = betterAuth({
  database: pool,

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },

  plugins: [admin()],
});