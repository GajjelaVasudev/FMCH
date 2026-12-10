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
    const response = await ai.models.generateContent({
    model: "gemini-3.6-flash",
    contents: prompt
    });

    try {
        const jsonResponse = JSON.parse(response.text);
        return jsonResponse;

    } catch (error) {
        console.error("Error parsing JSON response:", error);
        throw new Error("Invalid JSON response from AI model");
    }
}


module.exports = { generateRecommendations }