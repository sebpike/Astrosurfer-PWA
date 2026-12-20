exports.handler = async function (event) {
  const key = process.env.PWS_API_KEY;
  if (!key) {
    return { statusCode: 500, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "PWS_API_KEY environment variable is not configured" }) };
  }
  const type = event.queryStringParameters?.type;
  const endpoint = type === "history" ? "all/1day" : type === "current" ? "current" : null;
  if (!endpoint) {
    return { statusCode: 400, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "Use type=current or type=history" }) };
  }
  const url = new URL("https://api.weather.com/v2/pws/observations/" + endpoint);
  url.search = new URLSearchParams({
    stationId: "ICOCORKK2",
    format: "json",
    units: "m",
    numericPrecision: "decimal",
    apiKey: key
  }).toString();
  try {
    const response = await fetch(url.toString(), { headers: { accept: "application/json" } });
    const body = await response.text();
    return {
      statusCode: response.status,
      headers: { "content-type": "application/json", "cache-control": "no-store", "access-control-allow-origin": "*" },
      body
    };
  } catch (error) {
    return { statusCode: 502, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "Weather Underground request failed" }) };
  }
};