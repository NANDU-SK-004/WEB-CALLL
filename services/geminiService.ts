import { GoogleGenAI } from "@google/genai";
import { TranscriptSegment } from "../types";

export const generateMeetingInsight = async (transcripts: TranscriptSegment[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Format transcript for the prompt
  const conversationText = transcripts
    .slice(-15) // Context window of last 15 segments
    .map(t => `[${t.timestamp}] ${t.speaker}: ${t.text}`)
    .join('\n');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an accessibility assistant for a video meeting. 
      Analyze the following recent transcript segments and provide a concise, 1-sentence summary of the current topic and any action items detected.
      
      Transcript:
      ${conversationText}
      
      Output JSON format: {"summary": "string", "sentiment": "positive|neutral|negative"}`,
    });
    
    return response.text || "";
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return "Unable to generate insights at this moment.";
  }
};

export const analyzeFrameForGestures = async (base64Image: string): Promise<{gesture: string, meaning: string}> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Using flash for speed/vision capabilities
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: 'image/jpeg',
                            data: base64Image
                        }
                    },
                    {
                        text: "Analyze this webcam frame from a video meeting. Does the person appear to be making a specific hand gesture (Thumbs Up, Raised Hand, OK Sign, Waving, etc.)? If yes, identify it and its likely meaning in a meeting context. Return ONLY a JSON string: {\"gesture\": \"Thumbs Up\" | \"None\" | \"Raised Hand\" ..., \"meaning\": \"Agreement\" | \"...\"}."
                    }
                ]
            }
        });

        const text = response.text?.replace(/```json|```/g, '').trim();
        if (!text) return { gesture: "None", meaning: "" };
        return JSON.parse(text);
    } catch (e) {
        console.error("Gemini Vision Error:", e);
        return { gesture: "None", meaning: "" };
    }
}