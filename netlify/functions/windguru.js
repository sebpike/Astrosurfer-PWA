exports.handler = async function (event) {
  const key = process.env.WINDGURU_API_KEY;
  if (!key) return { statusCode: 500, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "WINDGURU_API_KEY is not configured in Netlify" }) };
  const type = event.queryStringParameters?.type || "mix";
  const spotId = String(event.queryStringParameters?.spot || "47757");
  if (!/^\d+$/.test(spotId)) return { statusCode: 400, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "Invalid Windguru spot ID" }) };
  if (type !== "mix" && type !== "spot" && type !== "waves") return { statusCode: 400, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "Use type=mix, type=spot or type=waves" }) };
  const endpoint = type === "mix" ? `/v1/forecast/spot/${spotId}/mix` : `/v1/forecast/spot/${spotId}`;
  try {
    if (type === "waves") {
      const waveUrl = new URL(`https://api.windguru.cz/v1/forecast/spot/${spotId}`);
      waveUrl.searchParams.append("models", "gfswh");
      waveUrl.searchParams.append("models", "mfwam");
      const waveResponse = await fetch(waveUrl.toString(), {
        headers: { "Authorization": "Bearer " + key, "Accept": "application/json" }
      });
      const waveBody = await waveResponse.text();
      return {
        statusCode: waveResponse.status,
        headers: { "content-type": "application/json", "cache-control": "public, max-age=900" },
        body: waveBody
      };
    }
    const response = await fetch("https://api.windguru.cz" + endpoint, {
      headers: { "Authorization": "Bearer " + key, "Accept": "application/json" }
    });
    const body = await response.text();
    return {
      statusCode: response.status,
      headers: { "content-type": "application/json", "cache-control": "public, max-age=900" },
      body
    };
  } catch (error) {
    return { statusCode: 502, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "Windguru API request failed" }) };
  }
};
