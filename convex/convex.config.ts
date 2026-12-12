import {defineApp} from "convex/server";
import {v} from "convex/values";
import auth from "@convex-dev/auth/convex.config.js";
import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import authUsername from "@convex-dev/auth/components/username/convex.config.js";

const app=defineApp({env:{
  GROK_API_KEY:v.optional(v.string()),
  GROK_BASE_URL:v.optional(v.string()),
  GROK_MODEL:v.optional(v.string()),
  EXA_API_KEY:v.optional(v.string()),
  ELEVENLABS_API_KEY:v.optional(v.string()),
  ELEVENLABS_THAI_VOICE_ID:v.optional(v.string()),
  ELEVENLABS_TTS_MODEL:v.optional(v.string())
}});
app.use(auth);
app.use(authPassword);
app.use(authUsername);
export default app;
