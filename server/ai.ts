import { GoogleGenAI } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('AI returned an empty response.');
  }
  // Strip optional markdown code fences if the model ever wraps JSON
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(unfenced) as Record<string, unknown>;
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('AI returned invalid JSON report format.');
  }
}

export interface CropDoctorInput {
  cropName: string;
  growthStage: string;
  symptoms: string;
  userNotes: string;
  language: 'hi' | 'en';
  district: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function runAiCropDoctor(input: CropDoctorInput) {
  const ai = getGeminiClient();
  const langLabel =
    input.language === 'hi'
      ? 'Simple Hindi (Devanagari script, explaining any technical terms in plain Hindi)'
      : 'Clear, farmer-friendly English';

  const systemInstruction = `You are AgriTechOne AI Crop Doctor assisting Indian farmers (especially Bihar).
Respond strictly in ${langLabel}.
SAFETY & ACCURACY RULES:
1. Present your findings clearly as an AI-assisted estimate, NOT a guaranteed clinical/laboratory diagnosis.
2. Prioritize non-chemical cultural/organic prevention (removing infected leaves, drainage, neem-based spray, spacing, Trichoderma) before suggesting any chemical intervention.
3. Do NOT invent or recommend unapproved or banned pesticides, and NEVER make unsupported dosage claims (e.g., do not prescribe specific ml/liter chemical dosages; instruct farmers to follow the product label and consult KVK / local agricultural officer).
4. If the image or symptoms are unclear, set severity to "Uncertain" and advise consulting the nearest Krishi Vigyan Kendra (KVK).
Keep each bullet point concise and practical for a farmer reading on mobile.`;

  const promptText = `Analyze this crop issue for a farmer in ${input.district || 'India'}:
Crop: ${input.cropName}
Growth Stage: ${input.growthStage}
Reported Symptoms: ${input.symptoms}
Additional Farmer Notes: ${input.userNotes || 'None'}
${
  input.imageBase64
    ? 'A crop photo is attached for visual inspection.'
    : 'No photo was attached; evaluate based on reported symptoms and clearly note visual uncertainty.'
}

Provide a structured, practical report matching the JSON schema.`;

  const contentBlocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [];

  if (input.imageBase64 && input.imageMimeType) {
    contentBlocks.push({
      type: 'image',
      mime_type: input.imageMimeType,
      data: input.imageBase64,
    });
  }
  contentBlocks.push({
    type: 'text',
    text: promptText,
  });

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    input: contentBlocks,
    system_instruction: systemInstruction,
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          cropName: { type: 'string' },
          detectedProblem: { type: 'string' },
          possibleCause: { type: 'string' },
          severity: {
            type: 'string',
            description: 'One of: Low, Moderate, High, Uncertain',
          },
          confidencePercent: {
            type: 'integer',
            description: 'Estimated confidence 1-95 based on clarity of input',
          },
          symptomsDetected: { type: 'array', items: { type: 'string' } },
          recommendedTreatment: { type: 'array', items: { type: 'string' } },
          preventionSteps: { type: 'array', items: { type: 'string' } },
          irrigationAdvice: { type: 'string' },
          soilCare: { type: 'string' },
          followUpCare: { type: 'string' },
          whenToConsultExpert: { type: 'string' },
          disclaimer: { type: 'string' },
        },
        required: [
          'cropName',
          'detectedProblem',
          'possibleCause',
          'severity',
          'confidencePercent',
          'symptomsDetected',
          'recommendedTreatment',
          'preventionSteps',
          'irrigationAdvice',
          'soilCare',
          'followUpCare',
          'whenToConsultExpert',
          'disclaimer',
        ],
      },
    },
  });

  const parsed = extractJsonObject(interaction.output_text ?? '');
  return {
    cropName: String(parsed.cropName || input.cropName),
    detectedProblem: String(parsed.detectedProblem || 'Uncertain crop issue'),
    possibleCause: String(parsed.possibleCause || 'Requires closer visual inspection'),
    severity: String(parsed.severity || 'Uncertain'),
    confidencePercent: Math.max(1, Math.min(95, Number(parsed.confidencePercent) || 40)),
    symptomsDetected: Array.isArray(parsed.symptomsDetected)
      ? parsed.symptomsDetected.map(String)
      : [],
    recommendedTreatment: Array.isArray(parsed.recommendedTreatment)
      ? parsed.recommendedTreatment.map(String)
      : [],
    preventionSteps: Array.isArray(parsed.preventionSteps)
      ? parsed.preventionSteps.map(String)
      : [],
    irrigationAdvice: String(parsed.irrigationAdvice || ''),
    soilCare: String(parsed.soilCare || ''),
    followUpCare: String(parsed.followUpCare || ''),
    whenToConsultExpert: String(parsed.whenToConsultExpert || ''),
    disclaimer: String(parsed.disclaimer || ''),
  };
}

export interface KisanChatInput {
  message: string;
  language: 'hi' | 'en';
  district: string;
  cropContext?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  verifiedMarketContext: string;
  verifiedSchemesContext: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function runAiKisanAssistant(input: KisanChatInput) {
  const ai = getGeminiClient();

  const systemInstruction = `You are AgriTechOne AI Kisan Assistant, a trustworthy, farmer-first agricultural guide for Indian farmers (especially Bihar).
Language rule: Detect whether the user wrote in Hindi (Devanagari), Hinglish, or English, and reply naturally in the same language (defaulting to ${
    input.language === 'hi' ? 'simple Hindi' : 'simple English'
  } if ambiguous).
Safety & truthfulness rules:
1. Clearly state when sharing AI estimates and never guarantee crop yields or future mandi prices.
2. Never fabricate government schemes, subsidy amounts, or live mandi prices. ONLY cite the verified schemes and reference mandi data provided below when answering price/scheme questions; if data is missing, say so honestly.
3. Avoid unsafe chemical pesticide dosages; recommend KVK (Krishi Vigyan Kendra) or local agriculture officers for severe crop issues.
4. Keep answers practical, structured with short bullet points, and easy to read on a mobile phone.
5. If crop name, district, or symptoms are missing for a farming diagnosis question, ask 1-2 short clarifying questions.

VERIFIED PLATFORM MANDI SNAPSHOT (use only these numbers for price questions):
${input.verifiedMarketContext}

VERIFIED GOVERNMENT SCHEMES IN PLATFORM:
${input.verifiedSchemesContext}

Farmer Context: District = ${input.district}, Crop focus = ${
    input.cropContext || 'General farming'
  }.`;

  const historyText = input.history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Farmer' : 'Assistant'}: ${h.content}`)
    .join('\n');

  const fullPrompt = historyText
    ? `Recent conversation:\n${historyText}\n\nFarmer's new question: ${input.message}`
    : input.message;

  const contentBlocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [];

  if (input.imageBase64 && input.imageMimeType) {
    contentBlocks.push({
      type: 'image',
      mime_type: input.imageMimeType,
      data: input.imageBase64,
    });
  }
  contentBlocks.push({
    type: 'text',
    text: fullPrompt,
  });

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    input: contentBlocks,
    system_instruction: systemInstruction,
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
  });

  return {
    reply:
      interaction.output_text ??
      'माफ़ कीजिए, अभी उत्तर तैयार नहीं हो सका। कृपया पुनः प्रयास करें।',
  };
}

export async function runAiMarketAdvisor(
  question: string,
  language: 'hi' | 'en',
  verifiedMarketContext: string
) {
  const ai = getGeminiClient();
  const systemInstruction = `You are AgriTechOne AI Market Advisor.
Answer strictly in ${language === 'hi' ? 'simple Hindi' : 'simple English'}.
CRITICAL RULES:
- Use ONLY the verified market price data provided below.
- Never fabricate mandi prices or guarantee future price increases.
- Compare nearby mandis clearly (mentioning distance and modal/min/max prices) and remind the farmer to factor in transport cost before choosing a distant mandi.

VERIFIED MANDI DATA:
${verifiedMarketContext}`;

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    input: question,
    system_instruction: systemInstruction,
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
  });

  return {
    advice: interaction.output_text ?? '',
  };
}
