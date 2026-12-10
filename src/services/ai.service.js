const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});



async function generateRecommendations(data) {
    const prompt = `
        You are an experienced maternal healthcare assistant.

        Analyze the following patient.

        Age: ${data.age}

        Trimester: ${data.trimester}

        Pregnancy Status: ${data.pregnancyStatus}

        Counselling Responses:

        ${JSON.stringify(data.responses, null, 2)}

        Return ONLY valid JSON in this format:

        {
        "riskLevel": "low | medium | high",
        "recommendations": [],
        "followUpDays": number
        }

        Do not return explanations.
        Do not use markdown.
        Do not wrap the JSON in code blocks.
        `;
    let response;
    try {
        response = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: prompt
        });
    } catch (error) {
        console.error("Error calling AI model:", error);
        throw new Error("AI service error: " + error.message);
    }

    if (!response || typeof response.text !== "string" || !response.text.trim()) {
        throw new Error("Empty response from AI model");
    }

    let jsonResponse;
    try {
        jsonResponse = JSON.parse(response.text);
    } catch (error) {
        console.error("Error parsing JSON response:", error);
        throw new Error("Invalid JSON response from AI model");
    }

    const validRiskLevels = ["low", "medium", "high"];
    const normalizedRisk = typeof jsonResponse?.riskLevel === "string" ? jsonResponse.riskLevel.toLowerCase() : "";
    const followUpDays = Number(jsonResponse?.followUpDays);

    if (
        !jsonResponse ||
        typeof jsonResponse !== "object" ||
        !validRiskLevels.includes(normalizedRisk) ||
        !Array.isArray(jsonResponse.recommendations) ||
        !Number.isFinite(followUpDays) ||
        followUpDays < 0
    ) {
        throw new Error("Invalid response structure from AI model");
    }

    return jsonResponse;
}


module.exports = { generateRecommendations }