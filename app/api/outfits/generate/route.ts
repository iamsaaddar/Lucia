import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient } from '@/lib/gemini';
import { sanitizeOutfit } from '@/lib/wardrobe';

const OUTFIT_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Short stylish outfit title, 2-3 words max.' },
    description: { type: 'string', description: 'One-sentence fashion note describing the look.' },
    moodSuggestion: {
      type: 'string',
      enum: ['golden-hour', 'coral-dusk', 'studio-clean', 'ocean-night'],
    },
    top: {
      type: 'object',
      properties: {
        style: {
          type: 'string',
          enum: [
            'crop-sunset',
            'tank',
            'bomber-crop',
            'jumpsuit-top',
            'silk-halter',
            'corset',
            'hoodie-crop',
          ],
        },
        primaryColor: { type: 'string', description: 'Hex color #RRGGBB' },
        secondaryColor: { type: 'string', description: 'Hex color #RRGGBB' },
        accentColor: { type: 'string', description: 'Hex color #RRGGBB' },
        fabric: {
          type: 'string',
          enum: ['cotton', 'denim', 'silk', 'leather', 'knit', 'metallic'],
        },
        pattern: {
          type: 'string',
          enum: [
            'solid',
            'sunset-stripe',
            'palm-print',
            'denim-wash',
            'camo',
            'tie-dye',
            'leopard',
            'checkered',
            'geometric',
          ],
        },
        roughness: { type: 'number', description: 'PBR roughness 0.15 to 0.95' },
        metalness: { type: 'number', description: 'PBR metalness 0.0 to 0.9' },
        sheen: { type: 'number', description: 'Fabric sheen 0.0 to 1.0' },
        graphicText: { type: 'string', description: 'Optional short uppercase chest print, max 8 chars.' },
      },
      required: [
        'style',
        'primaryColor',
        'secondaryColor',
        'accentColor',
        'fabric',
        'pattern',
        'roughness',
        'metalness',
        'sheen',
      ],
    },
    bottom: {
      type: 'object',
      properties: {
        style: {
          type: 'string',
          enum: [
            'denim-shorts',
            'cargo-pants',
            'jumpsuit-pants',
            'mini-skirt',
            'evening-skirt',
            'biker-shorts',
            'wide-trousers',
          ],
        },
        primaryColor: { type: 'string', description: 'Hex color #RRGGBB' },
        secondaryColor: { type: 'string', description: 'Hex color #RRGGBB' },
        accentColor: { type: 'string', description: 'Hex color #RRGGBB' },
        fabric: {
          type: 'string',
          enum: ['cotton', 'denim', 'silk', 'leather', 'knit', 'metallic'],
        },
        pattern: {
          type: 'string',
          enum: [
            'solid',
            'sunset-stripe',
            'palm-print',
            'denim-wash',
            'camo',
            'tie-dye',
            'leopard',
            'checkered',
            'geometric',
          ],
        },
        roughness: { type: 'number', description: 'PBR roughness 0.15 to 0.95' },
        metalness: { type: 'number', description: 'PBR metalness 0.0 to 0.9' },
        sheen: { type: 'number', description: 'Fabric sheen 0.0 to 1.0' },
      },
      required: [
        'style',
        'primaryColor',
        'secondaryColor',
        'accentColor',
        'fabric',
        'pattern',
        'roughness',
        'metalness',
        'sheen',
      ],
    },
    shoes: {
      type: 'object',
      properties: {
        style: {
          type: 'string',
          enum: ['sneakers', 'heels', 'combat-boots', 'slides', 'high-tops'],
        },
        primaryColor: { type: 'string', description: 'Hex color #RRGGBB' },
        secondaryColor: { type: 'string', description: 'Hex color #RRGGBB' },
        soleColor: { type: 'string', description: 'Hex color #RRGGBB' },
      },
      required: ['style', 'primaryColor', 'secondaryColor', 'soleColor'],
    },
    hair: {
      type: 'object',
      properties: {
        style: {
          type: 'string',
          enum: ['wavy-down', 'messy-bun', 'high-ponytail', 'shoulder-bob'],
        },
        color: { type: 'string', description: 'Hex color #RRGGBB' },
        highlightColor: { type: 'string', description: 'Hex color #RRGGBB' },
      },
      required: ['style', 'color', 'highlightColor'],
    },
    accessories: {
      type: 'object',
      properties: {
        hoops: { type: 'boolean' },
        necklace: { type: 'boolean' },
        sunglasses: { type: 'string', enum: ['none', 'aviator', 'cateye', 'visor'] },
        belt: { type: 'boolean' },
        anklet: { type: 'boolean' },
        metalColor: { type: 'string', description: 'Hex color #RRGGBB' },
      },
      required: ['hoops', 'necklace', 'sunglasses', 'belt', 'anklet', 'metalColor'],
    },
  },
  required: ['name', 'description', 'moodSuggestion', 'top', 'bottom', 'shoes', 'hair', 'accessories'],
};

const SYSTEM_INSTRUCTION = `You are a lead fashion director for a sunlit South Florida / Vice City 3D character studio styling a Lucia Caminos-inspired character.
Translate the user's outfit request into a cohesive, wearable 3D garment specification JSON object matching the schema exactly.
Rules:
- Use rich, realistic fashion hex colors (#RRGGBB). Avoid muddy greys unless requested.
- Match fabric physically: silk (roughness 0.25-0.38, sheen 0.85-0.98), leather (roughness 0.35-0.48, metalness 0.08-0.18), metallic/sequin (roughness 0.18-0.32, metalness 0.72-0.9), cotton/denim/knit (roughness 0.8-0.95, metalness 0.0).
- Keep hair realistic dark brunette/espresso/chestnut/caramel unless the prompt explicitly requests a dye color.
- Ensure strong contrast between primaryColor, secondaryColor, and accentColor when using non-solid patterns.
- Choose moodSuggestion to flatter the outfit (golden-hour, coral-dusk, studio-clean, or ocean-night).`;

export async function POST(req: NextRequest) {
  let body: { prompt?: unknown; currentOutfit?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (prompt.length < 3) {
    return NextResponse.json(
      { error: 'Describe the outfit in at least a few words.' },
      { status: 400 }
    );
  }
  if (prompt.length > 400) {
    return NextResponse.json(
      { error: 'Prompt is too long. Keep it under 400 characters.' },
      { status: 400 }
    );
  }

  let ai;
  try {
    ai = getGeminiClient();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server API key is not configured.';
    return NextResponse.json(
      { error: `${message} Check Settings > Secrets.` },
      { status: 500 }
    );
  }

  try {
    const contextSnippet =
      body.currentOutfit && typeof body.currentOutfit === 'object'
        ? `\nCurrent outfit context (you may change everything freely if requested): ${JSON.stringify(body.currentOutfit).slice(0, 600)}`
        : '';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: `Design a 3D outfit based on this request: "${prompt}"${contextSnippet}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: OUTFIT_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'The model returned an empty outfit response. Please try again.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText);
    const outfit = sanitizeOutfit({
      ...parsed,
      source: 'ai',
      createdAt: Date.now(),
    });

    return NextResponse.json({ outfit });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate outfit.';
    const lower = message.toLowerCase();
    const status =
      lower.includes('429') || lower.includes('resource_exhausted')
        ? 429
        : lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key')
        ? 403
        : 502;
    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}
