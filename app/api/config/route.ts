import {launchAt} from "@/lib/tourn-config";
import {proxyToBackend} from "@/lib/backend";
export async function GET(request:Request){const proxied=await proxyToBackend(request);if(proxied)return proxied;return Response.json({name:"Tourn",launchAt,leaderboardMetric:"profile_views"})}
