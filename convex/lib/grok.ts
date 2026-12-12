import {env} from "../_generated/server";
import OpenAI from "openai";
export function getGrok() {
  if(!env.GROK_API_KEY) throw new Error("Grok API is not configured");
  return new OpenAI({apiKey:env.GROK_API_KEY,baseURL:env.GROK_BASE_URL??"https://api.x.ai/v1",timeout:85000,maxRetries:0});
}
export const grokModel=()=>env.GROK_MODEL??"grok-4.7";
