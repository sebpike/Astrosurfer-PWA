exports.handler = async function (event) {
  const key = process.env.WINDGURU_API_KEY;
  if (!key) return { statusCode: 500, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "WINDGURU_API_KEY is not configured in Netlify" }) };
  const type = event.queryStringParameters?.type || "mix";
  if (type !== "mix" && type !== "spot" && type !== "waves") return { statusCode: 400, headers: { "content-type": "application/json" }, body: JSON.stringify({ error: "Use type=mix, type=spot or type=waves" }) };
  const endpoint = type === "mix" ? "/v1/forecast/spot/47757/mix" : "/v1/forecast/spot/47757";
  try {
    if (type === "waves") {
      const headers = { "Authorization": "Bearer " + key, "Accept": "application/json" };
      const mr = await fetch("https://api.windguru.cz/v1/models", { headers });
      if (!mr.ok) return { statusCode: mr.status, headers: { "content-type": "application/json" }, body: await mr.text() };
      const modelData = await mr.json();
      const waveModels = (modelData.models || []).filter(m => m.wave === true && m.in_plan !== false);
      if (!waveModels.length) return { statusCode: 200, headers: { "content-type": "application/json", "cache-control": "public, max-age=900" }, body: JSON.stringify({ error: "No wave-capable models are available to this API plan", available: (modelData.models || []).filter(m => m.wave).map(m => ({model:m.model,name:m.name,in_plan:m.in_plan})) }) };
      const selected = waveModels[0];
      const waveUrl = new URL("https://api.windguru.cz/v1/forecast/spot/47757");
      waveUrl.searchParams.set("models", selected.model);
      const wr = await fetch(waveUrl.toString(), { headers });
      const waveBody = await wr.text();
      if (!wr.ok) return { statusCode: wr.status, headers: { "content-type": "application/json" }, body: waveBody };
      return { statusCode: 200, headers: { "content-type": "application/json", "cache-control": "public, max-age=900" }, body: JSON.stringify({ ...JSON.parse(waveBody), selected_wave_model: selected }) };
    }
    if (type === "waves") {
      const waveUrl = new URL("https://api.windguru.cz/v1/forecast/spot/47757");
      waveUrl.searchParams.append("models", "gwam");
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
